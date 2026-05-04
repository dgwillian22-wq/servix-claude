const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const detailSearch = `      {/* Fixed Bottom Bar - Reduced size */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: \`\${T.surfaceAlpha}\`, padding: "12px 16px", display: "flex", gap: 10, borderTop: \`1px solid \${T.border}\`, zIndex: 10, backdropFilter: "blur(10px)", paddingBottom: "max(12px, env(safe-area-inset-bottom))", width: 300, marginLeft: 3, marginTop: 10, marginBottom: -430, marginRight: 5 }}>
         <button onClick={() => {
            updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {});
            onBook();
         }} style={{ flex: 1, padding: "12px", background: T.amber, color: "#000", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, boxShadow: "0 4px 12px rgba(0,0,0,0.3)", marginLeft: 25 }}>
           📅 Agendar
         </button>
         {c.phone && (
            <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {})} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ width: 44, height: 44, background: T.card, border: \`1px solid \${T.border}\`, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 12, textDecoration: "none", flexShrink: 0 }}>
               <span style={{ fontSize: 20, color: T.green }}>📱</span>
            </a>
         )}
         {(!auth.currentUser || auth.currentUser.uid !== c.ownerId) && (
           <button onClick={() => setShowChat(true)} style={{ width: 44, height: 44, background: T.card, border: \`1px solid \${T.border}\`, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 12, cursor: "pointer", flexShrink: 0, color: T.text }}>
              <MessageCircle size={20} />
           </button>
         )}
      </div>`;

// We remove the old broken bottom bar. We will insert the "Discreet floating button" at the top instead!
code = code.replace(detailSearch, '');

// Also insert the Top Bar!
const topBarSearch = `<div style={{ position: "absolute", top: 16, left: 16, right: 16, display: "flex", justifyContent: "space-between", zIndex: 10 }}>`;
const topBarReplace = `<div style={{ position: "fixed", top: 16, left: 16, right: 16, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 100 }}>
              <div onClick={onClose} style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)" }}>
                 <span style={{ fontSize: 18, display: "flex", color: "#fff" }}><ChevronRight size={24} style={{ transform: "rotate(180deg)" }} /></span>
              </div>
              
              <div style={{display: "flex", gap: 8}}>
                 <button onClick={() => {
                    updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {});
                    onBook();
                 }} style={{ padding: "8px 16px", background: "rgba(245, 158, 11, 0.9)", color: "#000", border: "none", borderRadius: 100, fontSize: 13, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 4, backdropFilter: "blur(8px)", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
                   📅 Agendar
                 </button>
                 {c.phone && (
                    <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {})} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ width: 36, height: 36, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", textDecoration: "none", backdropFilter: "blur(8px)" }}>
                       <span style={{ fontSize: 16, color: T.green }}>📱</span>
                    </a>
                 )}
                 {(!auth.currentUser || auth.currentUser.uid !== c.ownerId) && (
                   <button onClick={() => setShowChat(true)} style={{ width: 36, height: 36, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", cursor: "pointer", color: "#fff", border: "none", backdropFilter: "blur(8px)" }}>
                      <MessageCircle size={16} />
                   </button>
                 )}
              </div>
              <div onClick={onFav} style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)", marginLeft: 8 }}>
                 <span style={{ fontSize: 18, display: "flex", color: fav ? "#EF4444" : "#fff" }}><Heart size={18} fill={fav ? "#EF4444" : "none"} /></span>
              </div>
         </div>`;

const searchTopBarOld = `<div style={{ position: "absolute", top: 16, left: 16, right: 16, display: "flex", justifyContent: "space-between", zIndex: 10 }}>
              <div onClick={onClose} style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)" }}>
                 <span style={{ fontSize: 18, display: "flex", color: "#fff" }}><ChevronRight size={24} style={{ transform: "rotate(180deg)" }} /></span>
              </div>
              <div onClick={onFav} style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)" }}>
                 <span style={{ fontSize: 18, display: "flex", color: fav ? "#EF4444" : "#fff" }}><Heart size={18} fill={fav ? "#EF4444" : "none"} /></span>
              </div>
         </div>`;

code = code.replace(searchTopBarOld, topBarReplace);

// Wait, what if searchTopBarOld didn't match cleanly? I will just use string replace.
fs.writeFileSync('src/App.tsx', code);
