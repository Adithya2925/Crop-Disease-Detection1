const fs = require('fs');
const path = require('path');
const srcDir = 'C:/Users/adi76/.gemini/antigravity/brain/a1d6c526-ebe0-4f3f-8df2-b54cfb28e84f';
const destDir = 'c:/Users/adi76/Desktop/Crop Disease Detection/frontend/public/images';
let out = '';
if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
fs.readdirSync(srcDir).filter(f => f.startsWith('tomato_') && f.endsWith('.png')).forEach(file => {
  fs.copyFileSync(path.join(srcDir, file), path.join(destDir, file));
  out += 'Copied ' + file + '\n';
});
fs.writeFileSync('copy_out.txt', out);
