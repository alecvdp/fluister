const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'dist');
const destDir = path.join(__dirname, '..', 'src-tauri', 'target', 'release', 'bundle', 'macos', 'Fluister.app', 'Contents', 'Resources');

// Files to copy
const files = ['index.html', 'styles.css', 'app.js'];

console.log('Copying frontend files to bundle...');

files.forEach(file => {
    const srcPath = path.join(srcDir, file);
    const destPath = path.join(destDir, file);
    
    if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
        console.log(`  Copied: ${file}`);
    } else {
        console.log(`  Warning: ${file} not found in dist/`);
    }
});

console.log('Done!');
