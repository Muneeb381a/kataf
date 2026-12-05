// Prepares the Al-Kausar logo files from the round badge artwork (transparent PNG).
// The badge sits on a white disc so it stays readable on dark backgrounds.
// Usage: node scripts/logos.mjs <badge.png>
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("Pass the path of the logo PNG");

const SIZE = 800;
const disc = Buffer.from(
  `<svg width="${SIZE}" height="${SIZE}"><circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}" fill="#ffffff"/></svg>`,
);
const art = await sharp(src)
  .trim({ threshold: 5 })
  .resize({ width: SIZE - 24, height: SIZE - 24, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
const badge = await sharp(disc).composite([{ input: art, gravity: "centre" }]).png().toBuffer();

for (const [file, size] of [
  ["public/logo/alkausar.png", 800],
  ["public/logo/alkausar-mark.png", 320],
  ["app/icon.png", 256],
  ["app/apple-icon.png", 180],
]) {
  await sharp(badge).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
  console.log(file, size);
}
