import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';
import { createCanvas, loadImage } from 'canvas';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The new source image provided by the user
const SOURCE_IMAGE_URL = 'https://horizons-cdn.hostinger.com/ff5778a7-db0a-4995-93db-ce141de82e77/18081eea67e8950dee6999e685c7d42c.jpg';
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const SOURCE_IMAGE_PATH = path.join(PUBLIC_DIR, 'source-logo.jpg');

// Configuration for requested icons - saved directly in public/ root as requested
const ICON_CONFIG = [
  { size: 16, name: 'favicon-16x16.png' },
  { size: 32, name: 'favicon-32x32.png' },
  { size: 180, name: 'apple-touch-icon.png' },
  { size: 192, name: 'icon-192x192.png' },
  { size: 512, name: 'icon-512x512.png' }
];

// Ensure public directory exists
if (!fs.existsSync(PUBLIC_DIR)) {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
}

async function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download image: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(filepath, () => {}); 
      reject(err);
    });
  });
}

async function generateIcons() {
  try {
    console.log('Downloading source image...');
    await downloadImage(SOURCE_IMAGE_URL, SOURCE_IMAGE_PATH);
    console.log('Download complete.');

    console.log(`Loading image from ${SOURCE_IMAGE_PATH}...`);
    const image = await loadImage(SOURCE_IMAGE_PATH);

    for (const config of ICON_CONFIG) {
      const { size, name } = config;
      const canvas = createCanvas(size, size);
      const ctx = canvas.getContext('2d');

      // Fill background with white to ensure no transparency artifacts
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      
      // Draw image resized (contain)
      const scale = Math.min(size / image.width, size / image.height);
      const x = (size / 2) - (image.width / 2) * scale;
      const y = (size / 2) - (image.height / 2) * scale;
      
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, x, y, image.width * scale, image.height * scale);

      const buffer = canvas.toBuffer('image/png');
      const outputPath = path.join(PUBLIC_DIR, name);

      fs.writeFileSync(outputPath, buffer);
      console.log(`Generated: ${name}`);
    }

    // Generate favicon.ico (using 32x32 content)
    // While true multi-res .ico requires specialized libraries, a 32x32 PNG renamed to .ico 
    // is a standard fallback that works in all modern browsers.
    const favicon32Path = path.join(PUBLIC_DIR, 'favicon-32x32.png');
    if (fs.existsSync(favicon32Path)) {
      fs.copyFileSync(favicon32Path, path.join(PUBLIC_DIR, 'favicon.ico'));
      console.log('Generated: favicon.ico (copy of favicon-32x32.png)');
    }

    console.log('✅ All icons generated successfully in public/ root!');

  } catch (error) {
    console.error('Error generating icons:', error);
    process.exit(1);
  }
}

generateIcons();