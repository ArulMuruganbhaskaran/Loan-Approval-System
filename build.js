const fs = require('fs-extra');
const path = require('path');
const { minify: terserMinify } = require('terser');
const CleanCSS = require('clean-css');

const DIST_DIR = path.join(__dirname, 'dist');
const PUB_DIR = path.join(__dirname, 'public');

async function build() {
  console.log('🚀 Starting production build...');

  // 1. Clean and recreate dist
  await fs.emptyDir(DIST_DIR);
  console.log('✅ Cleaned dist directory.');

  // 2. Copy all files first
  await fs.copy(PUB_DIR, DIST_DIR);
  console.log('✅ Copied raw assets.');

  // 3. Minify JS
  const getFiles = (dir, ext) => fs.readdirSync(dir).filter(f => f.endsWith(ext)).map(f => path.join(dir, f));
  
  const jsFiles = getFiles(path.join(DIST_DIR, 'js'), '.js');
  for (const file of jsFiles) {
    const code = await fs.readFile(file, 'utf8');
    const result = await terserMinify(code);
    await fs.writeFile(file, result.code);
  }
  console.log(`✅ Minified ${jsFiles.length} JavaScript files.`);

  // 4. Minify CSS
  const cssFiles = getFiles(path.join(DIST_DIR, 'css'), '.css');
  for (const file of cssFiles) {
    const code = await fs.readFile(file, 'utf8');
    const result = new CleanCSS({ level: 2 }).minify(code);
    await fs.writeFile(file, result.styles);
  }
  console.log(`✅ Minified ${cssFiles.length} CSS files.`);

  // 5. Minify HTML (Basic strip)
  const htmlFiles = getFiles(DIST_DIR, '.html');
  for (const file of htmlFiles) {
    let code = await fs.readFile(file, 'utf8');
    // Remove extra whitespace/newlines between > and <
    code = code.replace(/>\s+</g, '><');
    // Remove comments
    code = code.replace(/<!--[\s\S]*?-->/g, '');
    await fs.writeFile(file, code);
  }
  console.log(`✅ Minified ${htmlFiles.length} HTML templates.`);

  console.log('🎉 Build completed successfully! Production assets ready in /dist');
}

build().catch(err => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});
