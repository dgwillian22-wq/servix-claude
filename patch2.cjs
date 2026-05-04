const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Change onSnapshot to getDocs for 'businesses' to save DB quota
code = code.replace(
  /const unsub = onSnapshot\(qBiz, \(snap\) => \{([\s\S]*?)\}, \(e: any\) => \{[\s\S]*?\}\);\n\s*return unsub;/m,
  `getDocs(qBiz).then((snap) => {
        const bs: any[] = [];
        snap.forEach(d => bs.push({ ...d.data(), id: d.id }));
        setBusinesses(bs);
      }).catch((e: any) => handleFirestoreError(e, OperationType.LIST, "businesses"));`
);

// 2. We want a white/orange minimalist sophisticated UI
code = code.replace(/--bg: #FFFFFF;[\s\S]*?--green: #22C55E;/g, `--bg: #FFFFFF;
  --surface: #F8FAFC;
  --card: #FFFFFF;
  --border: #F1F5F9;
  --amber: #F97316;
  --amberSoft: rgba(249, 115, 22, 0.1);
  --coral: #EF4444;
  --coralSoft: rgba(239, 68, 68, 0.1);
  --cream: #0F172A;
  --text: #334155;
  --muted: #64748B;
  --dim: #E2E8F0;
  --green: #10B981;`);

fs.writeFileSync('src/App.tsx', code);
console.log("Patch 2 applied");
