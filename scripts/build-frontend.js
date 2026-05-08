const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const files = ['index.html', 'styles.css', 'app.js'];

fs.mkdirSync(distDir, { recursive: true });

for (const file of files) {
    const source = path.join(srcDir, file);
    const destination = path.join(distDir, file);

    if (!fs.existsSync(source)) {
        throw new Error(`Missing frontend source file: ${source}`);
    }

    fs.copyFileSync(source, destination);
    console.log(`Built ${file}`);
}

console.log('Frontend files copied from src/ to dist/.');
