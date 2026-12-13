const Jimp = require('jimp');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const BACKGROUND_PATH = path.join(__dirname, '../assets/testimoni-background.jpg');

async function downloadImage(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download image: ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

async function generateTestimonialImage(user, reviewText, rating) {
  try {
    // Load background
    const background = await Jimp.read(BACKGROUND_PATH);
    
    // Download and load user avatar
    const avatarBuffer = await downloadImage(user.displayAvatarURL({ size: 256, extension: 'png' }));
    const avatar = await Jimp.read(avatarBuffer);
    
    // Resize avatar to 140x140
    avatar.resize(140, 140);
    
    // Create circular mask for avatar
    const mask = new Jimp(140, 140, 0x00000000);
    const maskCtx = mask.bitmap.data;
    for (let y = 0; y < 140; y++) {
      for (let x = 0; x < 140; x++) {
        const dx = x - 70;
        const dy = y - 70;
        if (dx * dx + dy * dy <= 70 * 70) {
          maskCtx[(y * 140 + x) * 4 + 3] = 255;
        }
      }
    }
    avatar.mask(mask, 0, 0);
    
    // Draw avatar on background (left side)
    background.composite(avatar, 30, 30);
    
    // Draw white border around avatar
    const border = new Jimp(144, 144, 0x00000000);
    const borderCtx = border.bitmap.data;
    for (let y = 0; y < 144; y++) {
      for (let x = 0; x < 144; x++) {
        const dx = x - 72;
        const dy = y - 72;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= 70 && dist <= 72) {
          borderCtx[(y * 144 + x) * 4] = 255;
          borderCtx[(y * 144 + x) * 4 + 1] = 255;
          borderCtx[(y * 144 + x) * 4 + 2] = 255;
          borderCtx[(y * 144 + x) * 4 + 3] = 255;
        }
      }
    }
    background.composite(border, 28, 28);
    
    // Load font for text
    const font = await Jimp.loadFont(Jimp.FONT_SANS_24B_BLACK);
    const smallFont = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);
    const textFont = await Jimp.loadFont(Jimp.FONT_SANS_18_WHITE);
    const starFont = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
    
    // Draw display name
    const displayName = user.globalName || user.username;
    const nameWidth = Jimp.measureText(font, displayName);
    const nameX = 100 - nameWidth / 2;
    background.print(font, nameX, 220, displayName);
    
    // Draw user ID
    const idText = user.id;
    const idWidth = Jimp.measureText(smallFont, idText);
    const idX = 100 - idWidth / 2;
    background.print(smallFont, idX, 245, idText);
    
    // Draw testimonial text on the right side
    const maxWidth = 550;
    const lineHeight = 28;
    const x = 220;
    let y = 80;
    
    const words = reviewText.split(' ');
    let line = '';
    
    for (const word of words) {
      const testLine = line + word + ' ';
      const lineWidth = Jimp.measureText(textFont, testLine);
      if (lineWidth > maxWidth && line !== '') {
        background.print(textFont, x, y, line);
        line = word + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    background.print(textFont, x, y, line);
    
    // Draw stars
    const starY = y + 40;
    const stars = '⭐'.repeat(rating);
    background.print(starFont, x, starY, stars);
    
    // Draw rating text
    const ratingText = `${rating}/5`;
    const starWidth = Jimp.measureText(starFont, stars);
    background.print(smallFont, x + starWidth + 10, starY + 8, ratingText);
    
    return await background.getBufferAsync('image/png');
  } catch (error) {
    console.error('Error generating testimonial image:', error);
    throw error;
  }
}

module.exports = {
  generateTestimonialImage,
};
