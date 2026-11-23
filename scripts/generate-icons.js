import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const svgPath = path.join(projectRoot, 'public', 'icons', 'icon.svg');
const iconsDir = path.join(projectRoot, 'public', 'icons');
const androidResDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res');

async function generate() {
  console.log('Generating PWA & Mobile icons from:', svgPath);
  const svgBuffer = fs.readFileSync(svgPath);

  // 1. PWA & Web Icons
  const targets = [
    { name: 'icon-192x192.png', size: 192 },
    { name: 'icon-512x512.png', size: 512 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'favicon-32x32.png', size: 32 },
  ];

  for (const target of targets) {
    const outPath = path.join(iconsDir, target.name);
    await sharp(svgBuffer)
      .resize(target.size, target.size)
      .png()
      .toFile(outPath);
    console.log(`✓ Created: ${target.name} (${target.size}x${target.size})`);
  }

  // Maskable Icons
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(iconsDir, 'icon-maskable-512x512.png'));
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(iconsDir, 'icon-maskable-192x192.png'));

  // Copy to public root
  fs.copyFileSync(path.join(iconsDir, 'apple-touch-icon.png'), path.join(projectRoot, 'public', 'apple-touch-icon.png'));
  fs.copyFileSync(path.join(iconsDir, 'favicon-32x32.png'), path.join(projectRoot, 'public', 'favicon.png'));
  fs.copyFileSync(svgPath, path.join(projectRoot, 'public', 'favicon.svg'));

  // 2. Android Native Mipmap Icons
  if (fs.existsSync(androidResDir)) {
    const mipmaps = [
      { dir: 'mipmap-mdpi', size: 48 },
      { dir: 'mipmap-hdpi', size: 72 },
      { dir: 'mipmap-xhdpi', size: 96 },
      { dir: 'mipmap-xxhdpi', size: 144 },
      { dir: 'mipmap-xxxhdpi', size: 192 },
    ];

    for (const m of mipmaps) {
      const targetDir = path.join(androidResDir, m.dir);
      if (fs.existsSync(targetDir)) {
        await sharp(svgBuffer)
          .resize(m.size, m.size)
          .png()
          .toFile(path.join(targetDir, 'ic_launcher.png'));
        await sharp(svgBuffer)
          .resize(m.size, m.size)
          .png()
          .toFile(path.join(targetDir, 'ic_launcher_round.png'));
        console.log(`✓ Updated Android icon: ${m.dir} (${m.size}x${m.size})`);
      }
    }
  }

  console.log('All icons generated successfully!');
}

generate().catch(console.error);
