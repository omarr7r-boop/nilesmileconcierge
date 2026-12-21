const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const images = [
  'images/hero-pyramids-480.jpg',
  'images/hero-pyramids-768.jpg',
  'images/hero-pyramids-1280.jpg',
  'images/hero-pyramids-1920.jpg',
  'images/dr-omar.png'
];

(async () => {
  for (const img of images) {
    if (!fs.existsSync(img)) { console.log('skip: ' + img); continue; }
    const out = img.replace(/\.(jpg|png)$/, '.webp');
    await sharp(img).webp({ quality: 80 }).toFile(out);
    const inSize = fs.statSync(img).size;
    const outSize = fs.statSync(out).size;
    console.log(`${img} → ${out}: ${inSize} → ${outSize} bytes`);
  }
})();
