const { createCanvas, loadImage, registerFont } = require('canvas');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const BACKGROUND_PATH = path.join(__dirname, '../assets/testimoni-background.png');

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
    const canvas = createCanvas(800, 400);
    const ctx = canvas.getContext('2d');

    // Load background
    const background = await loadImage(BACKGROUND_PATH);
    ctx.drawImage(background, 0, 0, 800, 400);

    // Download and draw user avatar
    const avatarBuffer = await downloadImage(user.displayAvatarURL({ size: 256, extension: 'png' }));
    const avatar = await loadImage(avatarBuffer);
    
    // Draw avatar circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(100, 100, 70, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, 30, 30, 140, 140);
    ctx.restore();

    // Draw border around avatar
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(100, 100, 70, 0, Math.PI * 2);
    ctx.stroke();

    // Draw display name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    const displayName = user.globalName || user.username;
    ctx.fillText(displayName, 100, 220);

    // Draw user ID
    ctx.fillStyle = '#cccccc';
    ctx.font = '14px Arial';
    ctx.fillText(user.id, 100, 245);

    // Draw testimonial text on the right side
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px Arial';
    ctx.textAlign = 'left';
    
    const maxWidth = 550;
    const lineHeight = 28;
    const x = 220;
    let y = 80;

    const words = reviewText.split(' ');
    let line = '';

    for (const word of words) {
      const testLine = line + word + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && line !== '') {
        ctx.fillText(line, x, y);
        line = word + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);

    // Draw stars
    const starY = y + 40;
    ctx.font = '30px Arial';
    ctx.textAlign = 'left';
    const stars = '⭐'.repeat(rating);
    ctx.fillText(stars, x, starY);

    // Draw rating text
    ctx.fillStyle = '#cccccc';
    ctx.font = '16px Arial';
    ctx.fillText(`${rating}/5`, x + ctx.measureText(stars).width + 10, starY);

    return canvas.toBuffer('image/png');
  } catch (error) {
    console.error('Error generating testimonial image:', error);
    throw error;
  }
}

module.exports = {
  generateTestimonialImage,
};
