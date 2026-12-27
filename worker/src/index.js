/**
 * Nile Smile Concierge — Secure Clinical X-Ray / CBCT Upload Worker
 * Supports STORAGE_MODE="telegram" (no card required, <= 50 MB/file via Bot API)
 * and STORAGE_MODE="r2" (private R2 bucket streaming upload + optional Telegram alert).
 *
 * Secrets (set with `npx wrangler secret put <NAME>`):
 *   TURNSTILE_SECRET_KEY   (required)
 *   TELEGRAM_BOT_TOKEN     (required for telegram mode; optional alert in r2 mode)
 *   TELEGRAM_CHAT_ID       (required for telegram mode; optional alert in r2 mode)
 */

const MAX_FILES = 3;
const MAX_SINGLE_BYTES = 20 * 1024 * 1024;  // 20 MB per file (safe on Free Worker 128 MB isolate + Telegram 50 MB cap)
const MAX_TOTAL_BYTES = 25 * 1024 * 1024;   // 25 MB combined per submission
const MAX_REQUEST_BYTES = 27 * 1024 * 1024; // Overhead buffer for multipart boundaries
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function parseAllowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || 'https://nilesmileconcierge.com,https://www.nilesmileconcierge.com')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin, allowed) {
  const allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0] || 'https://nilesmileconcierge.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
}

function jsonResponse(payload, status, headers) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function sanitizeFilename(name, index) {
  const raw = String(name || `scan_${index + 1}`).split(/[\\/]/).pop() || `scan_${index + 1}`;
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_').slice(0, 96);
  return cleaned || `scan_${index + 1}`;
}

function detectAllowedFileType(head, filename) {
  const lower = filename.toLowerCase();
  const hasExt = (exts) => exts.some((ext) => lower.endsWith(ext));

  // JPEG: FF D8 FF
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    head.length >= 8 &&
    head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47 &&
    head[4] === 0x0d && head[5] === 0x0a && head[6] === 0x1a && head[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // WEBP: RIFF....WEBP
  if (
    head.length >= 12 &&
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
    head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  // PDF: %PDF-
  if (
    head.length >= 5 &&
    head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46 && head[4] === 0x2d
  ) {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  // DICOM: DICM at byte offset 128
  if (
    head.length >= 132 &&
    head[128] === 0x44 && head[129] === 0x49 && head[130] === 0x43 && head[131] === 0x4d
  ) {
    return { mime: 'application/dicom', ext: '.dcm' };
  }
  // ZIP (CBCT export folder) — require explicit .zip extension as well
  if (
    hasExt(['.zip']) &&
    head.length >= 4 &&
    head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04
  ) {
    return { mime: 'application/zip', ext: '.zip' };
  }
  return null;
}

function makeCaseRef() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `NSC-${day}-${rand}`;
}

async function verifyTurnstile(token, ip, env, allowedOrigins) {
  if (!token || token.length > 2048) return { ok: false, reason: 'missing-token' };
  if (!env.TURNSTILE_SECRET_KEY) return { ok: false, reason: 'missing-secret-config' };

  const body = new URLSearchParams();
  body.set('secret', env.TURNSTILE_SECRET_KEY);
  body.set('response', token);
  if (ip) body.set('remoteip', ip);

  const res = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return { ok: false, reason: 'siteverify-http-error' };
  const data = await res.json();
  if (!data || data.success !== true) {
    return { ok: false, reason: 'turnstile-rejected' };
  }

  // Test secret keys always return hostname "example.com", so only enforce hostname outside test mode.
  if (String(env.TURNSTILE_TEST_MODE || 'false') !== 'true') {
    const allowedHosts = allowedOrigins.map((u) => {
      try { return new URL(u).hostname.toLowerCase(); } catch { return ''; }
    }).filter(Boolean);
    const actualHost = String(data.hostname || '').toLowerCase();
    if (actualHost && allowedHosts.length && !allowedHosts.includes(actualHost)) {
      return { ok: false, reason: 'hostname-mismatch' };
    }
  }
  return { ok: true };
}

async function sendTelegramMessage(env, text) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text: text.slice(0, 4000),
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error('telegram-sendMessage-failed');
}

async function sendTelegramDocument(env, file, safeName, caption) {
  const fd = new FormData();
  fd.append('chat_id', env.TELEGRAM_CHAT_ID);
  fd.append('caption', caption.slice(0, 1000));
  fd.append('document', file, safeName);
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendDocument`, {
    method: 'POST',
    body: fd,
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error('telegram-sendDocument-failed');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowed = parseAllowedOrigins(env);
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      const mode = String(env.STORAGE_MODE || 'telegram').toLowerCase();
      const storageConfigured = mode === 'r2'
        ? Boolean(env.CASES_BUCKET)
        : mode === 'telegram'
          ? Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID)
          : false;
      const turnstileConfigured = Boolean(env.TURNSTILE_SECRET_KEY);
      return jsonResponse({
        ok: true,
        mode,
        storageConfigured,
        turnstileConfigured,
        ready: storageConfigured && turnstileConfigured,
      }, 200, headers);
    }

    if (request.method !== 'POST' || url.pathname !== '/api/case-upload') {
      return jsonResponse({ ok: false, error: 'Not found' }, 404, headers);
    }

    if (origin && !allowed.includes(origin)) {
      return jsonResponse({ ok: false, error: 'Origin not allowed' }, 403, headers);
    }

    const contentType = request.headers.get('Content-Type') || '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return jsonResponse({ ok: false, error: 'Expected multipart/form-data' }, 415, headers);
    }

    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (contentLength > MAX_REQUEST_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large (max 25 MB total).' }, 413, headers);
    }

    let formData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid form payload.' }, 400, headers);
    }

    const turnstileToken = String(formData.get('cf-turnstile-response') || '').trim();
    const clientIp = request.headers.get('CF-Connecting-IP') || '';
    let tv;
    try {
      tv = await verifyTurnstile(turnstileToken, clientIp, env, allowed);
    } catch {
      return jsonResponse({ ok: false, error: 'Verification service temporarily unavailable.' }, 502, headers);
    }
    if (!tv.ok) {
      return jsonResponse({ ok: false, error: 'Security check failed. Please retry the verification.' }, 403, headers);
    }

    const cleanField = (k, max = 160) => String(formData.get(k) || '').trim().slice(0, max);
    const name = cleanField('name', 120);
    const email = cleanField('email', 160);
    const phone = cleanField('phone', 40);
    const country = cleanField('country', 40);
    const treatment = cleanField('treatment', 120);
    const lang = cleanField('lang', 10) || 'en';

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ ok: false, error: 'Please enter a valid name and email address.' }, 400, headers);
    }

    const rawFiles = formData.getAll('files').filter((f) => f && typeof f === 'object' && 'size' in f && f.size > 0);
    if (rawFiles.length > MAX_FILES) {
      return jsonResponse({ ok: false, error: `Maximum ${MAX_FILES} files per submission.` }, 400, headers);
    }

    let totalBytes = 0;
    const validatedFiles = [];
    for (let i = 0; i < rawFiles.length; i++) {
      const f = rawFiles[i];
      if (f.size > MAX_SINGLE_BYTES) {
        return jsonResponse({ ok: false, error: 'Each file must be 20 MB or smaller.' }, 413, headers);
      }
      totalBytes += f.size;
      if (totalBytes > MAX_TOTAL_BYTES) {
        return jsonResponse({ ok: false, error: 'Combined files must be 25 MB or smaller.' }, 413, headers);
      }
      const head = new Uint8Array(await f.slice(0, 136).arrayBuffer());
      const safeName = sanitizeFilename(f.name, i);
      const detected = detectAllowedFileType(head, safeName);
      if (!detected) {
        return jsonResponse({ ok: false, error: 'Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, DICOM (.dcm), or CBCT ZIP.' }, 415, headers);
      }
      validatedFiles.push({ file: f, safeName, mime: detected.mime, size: f.size });
    }

    const caseRef = makeCaseRef();
    const submittedAt = new Date().toISOString();
    const mode = String(env.STORAGE_MODE || 'telegram').toLowerCase();

    const summaryText = [
      `New Case Review — ${caseRef}`,
      `Lang: ${lang.toUpperCase()}`,
      `Name: ${name}`,
      `Country: ${country || '-'}`,
      `Treatment: ${treatment || '-'}`,
      `Email: ${email}`,
      `Phone: ${phone || '-'}`,
      `Files: ${validatedFiles.length}`,
      `Time (UTC): ${submittedAt}`,
    ].join('\n');

    try {
      if (mode === 'r2') {
        if (!env.CASES_BUCKET) {
          return jsonResponse({ ok: false, error: 'Storage binding is not configured.' }, 500, headers);
        }
        const stored = [];
        for (let i = 0; i < validatedFiles.length; i++) {
          const item = validatedFiles[i];
          const key = `cases/${caseRef}/${String(i + 1).padStart(2, '0')}_${item.safeName}`;
          await env.CASES_BUCKET.put(key, item.file.stream(), {
            httpMetadata: { contentType: item.mime },
            customMetadata: { caseRef, originalName: item.safeName, lang },
          });
          stored.push({ key, name: item.safeName, mime: item.mime, size: item.size });
        }
        const metaKey = `cases/${caseRef}/metadata.json`;
        await env.CASES_BUCKET.put(
          metaKey,
          JSON.stringify({ caseRef, submittedAt, lang, name, country, treatment, email, phone, files: stored }, null, 2),
          { httpMetadata: { contentType: 'application/json; charset=utf-8' } }
        );
        // Optional instant ping via Telegram if secrets are present
        if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
          await sendTelegramMessage(env, `${summaryText}\nStored in private R2 bucket (${stored.length} file(s)).`).catch(() => {});
        }
      } else {
        if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
          return jsonResponse({ ok: false, error: 'Notification credentials are not configured.' }, 500, headers);
        }
        await sendTelegramMessage(env, summaryText);
        for (let i = 0; i < validatedFiles.length; i++) {
          const item = validatedFiles[i];
          await sendTelegramDocument(
            env,
            item.file,
            `${caseRef}_${i + 1}_${item.safeName}`,
            `${caseRef} | File ${i + 1}/${validatedFiles.length} | ${name}`
          );
        }
      }
    } catch {
      return jsonResponse({ ok: false, error: 'Upload failed. Please send your scan directly via WhatsApp.' }, 502, headers);
    }

    return jsonResponse(
      { ok: true, caseRef, filesReceived: validatedFiles.length, mode },
      200,
      headers
    );
  },
};