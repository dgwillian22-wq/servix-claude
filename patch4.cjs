const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace all broken CSS variables + hex endings with valid alpha
// We already have T.amberSoft, let's use it for borders and backgrounds
code = code.replace(/\$\{T\.amber\}88/g, '${T.amberSoft}'); // Actually dropShadow doesn't matter too much, just use soft
code = code.replace(/\$\{T\.amber\}66/g, '${T.amberSoft}');
code = code.replace(/\$\{T\.amber\}28/g, '${T.amberSoft}');
code = code.replace(/\$\{T\.amber\}44/g, '${T.amberSoft}');
code = code.replace(/\$\{T\.amber\}30/g, '${T.amberSoft}');
code = code.replace(/\$\{T\.amber\}33/g, '${T.amberSoft}');
code = code.replace(/\$\{T\.amber\}22/g, '${T.amberSoft}');

code = code.replace(/\$\{T\.coral\}44/g, '${T.coralSoft}');
code = code.replace(/\$\{T\.coral\}22/g, '${T.coralSoft}');

// Replace p.color44 if p is from plans
code = code.replace(/\$\{p\.color\}44/g, '${p.color}44'); // If p.color is hex, it's fine! Let's check: p.color is "#A78BFA", so it's a hex! Safe.

// For color33 inside Search/Chips
// active ? \`\${color}33\` : T.card
// Since \`color\` is a hex from CATS array, this is totally valid.

fs.writeFileSync('src/App.tsx', code);
console.log("Patch 4 applied");
