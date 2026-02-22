/**
 * generate_icons.js
 * Run this once with Node.js to generate simple PNG icons for the extension.
 * Usage: node generate_icons.js
 *
 * Requires the 'canvas' npm package:
 *   npm install canvas
 *
 * If you don't want to install canvas, you can use any image editor to create
 * simple 16×16, 48×48, and 128×128 PNG files in the icons/ directory.
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir);

const sizes = [16, 48, 128];

for (const size of sizes) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#5b7fff');
    grad.addColorStop(1, '#8b5cf6');

    ctx.fillStyle = grad;
    ctx.roundRect(0, 0, size, size, size * 0.2);
    ctx.fill();

    // Star character
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${size * 0.55}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦', size / 2, size / 2 + size * 0.03);

    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), buffer);
    console.log(`Created icon${size}.png`);
}
