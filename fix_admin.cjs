const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
code = code.replace('// ─── ADMIN\n PANEL', '// ─── ADMIN PANEL');
fs.writeFileSync('src/App.tsx', code);
