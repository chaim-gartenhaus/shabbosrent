import fs from 'fs';
import path from 'path';
import https from 'https';
import { createCanvas, loadImage } from 'canvas';

// Updated source URL
const sourceUrl = 'https://horizons-cdn.hostinger.com/ff5778a7-db0a-4995-93db-ce141de82e77/07e66f3f7a0ebc70967e72ffe8722635.jpg';
const publicDir = 'public';

// Ensure public directory exists
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir);
}

// Define the icons to generate
const icons = [
  { name: 'logo.png', size: 512 }, // Base high-res logo, used for 192x192 as well by scaling or just separate file
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'favicon.ico', size: 48 }, // Using png content for ico file
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'android-chrome-192x192.png', size: 192 },
  { name: 'android-chrome-512x512.png', size: 512 }
];

async function downloadImage(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      const data = [];
      res.on('data', (chunk) => data.push(chunk));
      res.on('end', () => resolve(Buffer.concat(data)));
      res.on('error', reject);
    });
  });
}

async function generateIcons() {
  console.log('Downloading new logo image...');
  try {
    const imageBuffer = await downloadImage(sourceUrl);
    const image = await loadImage(imageBuffer);

    console.log('Generating icons...');
    
    for (const icon of icons) {
      const canvas = createCanvas(icon.size, icon.size);
      const ctx = canvas.getContext('2d');
      
      // Clear canvas
      ctx.clearRect(0, 0, icon.size, icon.size);
      
      // Calculate dimensions to keep aspect ratio and center
      // For this specific logo (rectangular with whitespace), we might want to fill or fit.
      // 'fit' is usually safer to avoid cropping text.
      const scale = Math.min(icon.size / image.width, icon.size / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      const x = (icon.size - w) / 2;
      const y = (icon.size - h) / 2;
      
      // Optional: fill background with white if transparent
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, icon.size, icon.size);

      // Draw image
      ctx.drawImage(image, x, y, w, h);

      // Save file
      const buffer = canvas.toBuffer('image/png');
      const filePath = path.join(publicDir, icon.name);
      
      fs.writeFileSync(filePath, buffer);
      
      console.log(`Generated ${icon.name}`);
    }
    
    // Also specifically create the requested "logo.png" at 192 size if needed, 
    // or just copy the 512 one. Let's make a specific logo.png that acts as the main logo.
    // The previous loop created logo.png at 512x512. That's good.
    
    console.log('All icons generated successfully!');
    
  } catch (error) {
    console.error('Error generating icons:', error);
  }
}

generateIcons();