const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add alpha CSS vars
code = code.replace(/--surface: #F8FAFC;/g, `--surface: #F8FAFC;\n  --surface-alpha: rgba(248, 250, 252, 0.9);`);
code = code.replace(/--surface: #1C1915;/g, `--surface: #1C1915;\n  --surface-alpha: rgba(28, 25, 21, 0.9);`);

// Update JS object
code = code.replace(/dim:      "var\(--dim\)",\n  green:    "var\(--green\)"/g, `dim:      "var(--dim)",
  green:    "var(--green)",
  surfaceAlpha: "var(--surface-alpha)"`);

// Replace where we appended EE or 88 to T.surface, T.bg, etc.
code = code.replace(/\$\{T\.surface\}EE/g, '${T.surfaceAlpha}');
code = code.replace(/\$\{T\.surface\}88/g, '${T.surfaceAlpha}');
code = code.replace(/\$\{T\.bg\}EE/g, '${T.surfaceAlpha}');

// Fix transparent Hex appends to T.amber -> use amberSoft
code = code.replace(/\`\$\{T\.amber\}22\`/g, 'T.amberSoft');
code = code.replace(/\`\$\{T\.amber\}12\`/g, 'T.amberSoft');
code = code.replace(/\`\$\{T\.amber\}18\`/g, 'T.amberSoft');
code = code.replace(/\`\$\{T\.amber\}11\`/g, 'T.amberSoft');
code = code.replace(/\`radial-gradient\(circle, \$\{T\.amber\}18, \$\{T\.surface\}\)\`/g, `\`radial-gradient(circle, \${T.amberSoft}, \${T.surface})\``);

// Same for T.dim append
code = code.replace(/\`\$\{T\.dim\}22\`/g, '"#ccc3"');
code = code.replace(/\`\$\{T\.dim\}44\`/g, '"#ccc5"');
code = code.replace(/\`\$\{T\.dim\}88\`/g, '"#ccc8"');

// Fix button overlap padding
code = code.replace(/padding: "50px 20px 240px"/g, 'padding: "50px 20px 100px"'); // We don't need 240px if the button is properly overlapping

fs.writeFileSync('src/App.tsx', code);
console.log("Patch 3 applied");
