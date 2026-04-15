const fs = require('fs');
const path = require('path');
const d = path.join(__dirname, 'public');
fs.readdirSync(d).filter(f => f.endsWith('.html')).forEach(f => {
  let p = path.join(d, f);
  let c = fs.readFileSync(p, 'utf8');
  if(!c.includes('js/chat.js')) {
    c = c.replace('</body>', '  <script src="js/chat.js"></script>\n</body>');
    fs.writeFileSync(p, c);
    console.log('Injected into ' + f);
  }
});
