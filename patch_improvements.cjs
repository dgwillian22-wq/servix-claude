const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. UPDATE CSS VARIABLES FOR ORANGE/WHITE
code = code.replace(/--bg: #FAFAF7;[\s\S]*?--green: #3B925D;/g, `--bg: #FFFFFF;
  --surface: #F9FAFB;
  --card: #FFFFFF;
  --border: #F3F4F6;
  --amber: #EA580C;
  --amberSoft: rgba(234,88,12,0.15);
  --coral: #EF4444;
  --coralSoft: rgba(239,68,68,0.15);
  --cream: #111827;
  --text: #374151;
  --muted: #6B7280;
  --dim: #E5E7EB;
  --green: #22C55E;`);

// 2. FIX DETAIL BANNER
code = code.replace(/<div style={{ position: "sticky", top: 0, zIndex: 10 }}>[\s\S]*?<div style={{ marginTop: "-60px", height: 160,/g, `<div style={{ position: "absolute", top: 16, left: 16, right: 16, zIndex: 10, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(4px)" }}>
                 <span style={{ color: "#fff", fontSize: 18, fontWeight: 'bold' }}>←</span>
              </div>
              <div onClick={onFav} style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(4px)" }}>
                 <span style={{ fontSize: 16 }}>{fav ? "❤️" : "🤍"}</span>
              </div>
         </div>
         <div style={{ height: 200,`);

// 3. FIX OVERLAP OF AGENDAR BUTTON
code = code.replace(/<div style={{ padding: "44px 20px 180px" }}>/g, '<div style={{ padding: "50px 20px 240px" }}>'); 

// 4. FIX RATING CALC AND DISPLAY
code = code.replace(/const rating = \(\(bData\.rating \|\| 0\) \* \(bData\.revCount \|\| 0\) \+ score\) \/ revCount;/g, `const rating = ((bData.rating || 5.0) * ((bData.revCount || 1) - 1) + score) / revCount;`);
code = code.replace(/{c\.rating \? c\.rating\.toFixed\(1\) : "5\.0"}/g, '{c.revCount ? (c.rating||5).toFixed(1) : "5.0"}');

// 5. FIX SATISFACTION PERCENTAGE
code = code.replace(/<div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>98%<\/div>\n\s*<div style={{ color: T.muted, fontSize: 12 }}>Satisfação<\/div>/g, `<div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>{Math.round(((c.revCount ? (c.rating||5) : 5) / 5) * 100)}%</div>\n              <div style={{ color: T.muted, fontSize: 12 }}>Satisfação</div>`);

// 6. RATING DEFAULT ON CARD
code = code.replace(/★ {c\.rating \|\| 0}/g, '★ {c.revCount ? (c.rating||5).toFixed(1) : "5.0"}');

fs.writeFileSync('src/App.tsx', code);
console.log("Fixes applied");
