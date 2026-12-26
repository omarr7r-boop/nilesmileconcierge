const assert = require('node:assert/strict');
const { test } = require('node:test');
const workerPromise = import('../src/index.js').then((module) => module.default);

test('health remains unavailable until Turnstile and Telegram storage are configured', async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request('https://worker.example/health'), {
    STORAGE_MODE: 'telegram',
    ALLOWED_ORIGINS: 'https://nilesmileconcierge.com'
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.ready, false);
  assert.equal(body.storageConfigured, false);
  assert.equal(body.turnstileConfigured, false);
});

test('health reports ready only when Turnstile and selected storage are configured', async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request('https://worker.example/health'), {
    STORAGE_MODE: 'telegram',
    TELEGRAM_BOT_TOKEN: 'configured-token',
    TELEGRAM_CHAT_ID: 'configured-chat',
    TURNSTILE_SECRET_KEY: 'configured-secret',
    ALLOWED_ORIGINS: 'https://nilesmileconcierge.com'
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.ready, true);
  assert.equal(body.storageConfigured, true);
  assert.equal(body.turnstileConfigured, true);
});

test('unknown storage mode never reports ready', async () => {
  const worker = await workerPromise;
  const response = await worker.fetch(new Request('https://worker.example/health'), {
    STORAGE_MODE: 'unknown',
    TURNSTILE_SECRET_KEY: 'configured-secret',
    ALLOWED_ORIGINS: 'https://nilesmileconcierge.com'
  });
  const body = await response.json();

  assert.equal(body.ready, false);
  assert.equal(body.storageConfigured, false);
});