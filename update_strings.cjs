const fs = require('fs');
let code = fs.readFileSync('src/Servix.tsx', 'utf-8');
code = code.replace(/\\\`/g, '\`');
code = code.replace(/\\\$/g, '$');
fs.writeFileSync('src/Servix.tsx', code);
console.log('Fixed interpolated strings in Servix.tsx');
