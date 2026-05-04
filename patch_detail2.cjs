const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const targetStart = code.indexOf('function Detail({ c, fav, onFav, onBook, onClose }: any) {');
const targetEnd = code.indexOf('// ─── RATING MODAL ──────────────────────────────────────────────');

if (targetStart === -1 || targetEnd === -1) {
  console.log("Not found target blocks");
  process.exit(1);
}

const newDetail = `function Detail({ c, fav, onFav, onBook, onClose }: any) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState("servicos");

  useEffect(() => {
    if (!c || !c.id) return;
    try {
      updateDoc(doc(db, "businesses", c.id), { views: increment(1) }).catch(() => {});
      const qRev = query(collection(db, "bookings"), where("businessId", "==", c.id), where("status", "==", "evaluated"));
      const unsub = onSnapshot(qRev, snap => {
        const revs: any[] = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.score) {
            revs.push({ id: d.id, author: data.userName || "Cliente", score: data.score, desc: data.review || "Bom serviço.", date: "Recente" });
          }
        });
        setReviews(revs);
      });
      return unsub;
    } catch(e) {}
  }, [c.id]);

  const cat = CATS.find(x => x.id === c.cat);
  const IconOrImage = c.photoURL ? (
    <img onClick={() => setViewImage(c.photoURL)} src={c.photoURL} alt="Logo" style={{width:"100%",height:"100%",borderRadius:16,objectFit:"cover", cursor: "pointer"}} />
  ) : (
    <span style={{ fontSize: 32 }}>{c.icon || cat?.icon || "💼"}</span>
  );

  const TAG_COLORS = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#F472B6", "#14B8A6", "#FB923C"];
  
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 100, overflowY: "auto", animation: "slideIn .3s ease both" }}>
      {viewImage && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setViewImage(null)}>
          <button onClick={() => setViewImage(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.2)", border: "none", color: "#fff", fontSize: 24, width: 44, height: 44, borderRadius: "50%", cursor: "pointer", backdropFilter: "blur(4px)" }}>×</button>
          <img src={viewImage} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 16 }} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {/* Top Banner and Header */}
      <div style={{ position: "relative" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 10 }}>
           <div style={{ padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", background: c.bannerURL ? 'rgba(0,0,0,0.5)' : T.amber, borderBottom: c.bannerURL ? "none" : \`1px solid \${T.border}\`, backdropFilter: "blur(5px)" }}>
              <div onClick={onClose} style={{ width: 36, height: 36, borderRadius: "50%", background: T.amber, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.3)" }}>
                 <span style={{ color: "#000", fontSize: 18, fontWeight: 'bold' }}>←</span>
              </div>
              <div onClick={onFav} style={{ width: 36, height: 36, borderRadius: "50%", background: T.amber, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.3)" }}>
                 <span style={{ fontSize: 16 }}>{fav ? "❤️" : "🤍"}</span>
              </div>
           </div>
        </div>
        <div style={{ marginTop: "-60px", height: 160, background: c.bannerURL ? \`url(\${c.bannerURL}) center/cover\` : \`linear-gradient(135deg, \${T.surface}, \${T.card})\` }} />
        <div style={{ position: "absolute", top: 110, left: 20, width: 72, height: 72, borderRadius: 16, background: T.surface, border: \`4px solid \${T.bg}\`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: \`0 4px 12px rgba(0,0,0,0.5)\` }}>
           {IconOrImage}
        </div>
      </div>

      <div style={{ padding: "44px 20px 100px" }}>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, margin: "0 0 8px", display: "flex", alignItems: "center", gap: 8 }}>
          {c.name}
          {c.plan === "premium" && <span title="Empresa Classificada Premium">🏆</span>}
        </h2>
        <p style={{ color: T.muted, fontSize: 14, lineHeight: 1.5, margin: "0 0 12px" }}>{c.desc}</p>
        
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
           {c.address && <div style={{ color: T.muted, fontSize: 13 }}>📍 <span style={{ color: T.text }}>{c.address.split(',')[0]}</span></div>}
           <div style={{ color: T.amber, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              ✨ Especialista em exclusividades
           </div>
        </div>

        <div style={{ height: 1, background: T.border, marginBottom: 20 }} />

        {/* Stats */}
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
           <div style={{ textAlign: "center" }}>
              <div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>{c.rating ? c.rating.toFixed(1) : "5.0"}</div>
              <div style={{ color: T.muted, fontSize: 12 }}>Nota</div>
           </div>
           <div style={{ textAlign: "center" }}>
              <div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>{c.revCount || c.rev || 0}</div>
              <div style={{ color: T.muted, fontSize: 12 }}>Projetos</div>
           </div>
           <div style={{ textAlign: "center" }}>
              <div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>98%</div>
              <div style={{ color: T.muted, fontSize: 12 }}>Satisfação</div>
           </div>
           <div style={{ textAlign: "center" }}>
              <div style={{ color: T.cream, fontSize: 22, fontWeight: 800, fontFamily: FD }}>{c.years || 1}</div>
              <div style={{ color: T.muted, fontSize: 12 }}>Anos</div>
           </div>
        </div>

        <div style={{ height: 1, background: T.border, marginBottom: 20 }} />

        {/* Segmented Control */}
        <div style={{ display: "flex", background: T.card, borderRadius: 12, padding: 4, marginBottom: 24, border: \`1px solid \${T.border}\` }}>
           <button onClick={() => setActiveTab("servicos")} style={{ flex: 1, padding: "10px 0", borderRadius: 8, background: activeTab === "servicos" ? T.surface : "transparent", color: activeTab === "servicos" ? "#A78BFA" : T.muted, border: "none", fontWeight: 700, cursor: "pointer", transition: "all .2s" }}>
              Serviços
           </button>
           <button onClick={() => setActiveTab("portfolio")} style={{ flex: 1, padding: "10px 0", borderRadius: 8, background: activeTab === "portfolio" ? T.surface : "transparent", color: activeTab === "portfolio" ? "#A78BFA" : T.muted, border: "none", fontWeight: 700, cursor: "pointer", transition: "all .2s" }}>
              Portfólio
           </button>
           <button onClick={() => setActiveTab("avaliacoes")} style={{ flex: 1, padding: "10px 0", borderRadius: 8, background: activeTab === "avaliacoes" ? T.surface : "transparent", color: activeTab === "avaliacoes" ? "#A78BFA" : T.muted, border: "none", fontWeight: 700, cursor: "pointer", transition: "all .2s" }}>
              Avaliações ({reviews.length})
           </button>
        </div>

        {/* Tabs Content */}
        {activeTab === "servicos" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
             <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Tags de serviços</h3>
             <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 28 }}>
                {c.tags && c.tags.length > 0 ? (
                  c.tags.map((t: string, i: number) => {
                    const tagColor = TAG_COLORS[i % TAG_COLORS.length];
                    return (
                      <span key={t} style={{ background: \`\${tagColor}15\`, border: \`1px solid \${tagColor}40\`, color: tagColor, padding: "6px 14px", borderRadius: 100, fontSize: 13, fontWeight: 600 }}>{t}</span>
                    )
                  })
                ) : (
                  <span style={{ color: T.muted, fontSize: 13 }}>Nenhuma tag definida.</span>
                )}
                {/* Premium WhatsApp Tag */}
                {c.plan === "premium" && c.phone && (
                  <a onClick={(e) => { e.stopPropagation(); updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {}); }} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ textDecoration: "none", background: \`#22c55e15\`, border: \`1px solid #22c55e40\`, color: "#22c55e", padding: "6px 14px", borderRadius: 100, fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    💬 {c.phone}
                  </a>
                )}
             </div>

             <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Planos e serviços</h3>
             <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                   <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{ fontSize: 24 }}>✨</div>
                      <div>
                         <div style={{ color: T.cream, fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Serviço Principal</div>
                         <div style={{ color: T.muted, fontSize: 12 }}>{cat?.label || c.cat || "Prestação de serviço"}</div>
                      </div>
                   </div>
                   <div style={{ color: "#A78BFA", fontWeight: 800, fontSize: 16 }}>{c.price || "Consulte"}</div>
                </div>
                <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                   <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{ fontSize: 24 }}>💬</div>
                      <div>
                         <div style={{ color: T.cream, fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Consultoria especial</div>
                         <div style={{ color: T.muted, fontSize: 12 }}>Tire suas dúvidas e analise viabilidade</div>
                      </div>
                   </div>
                   <div style={{ color: "#A78BFA", fontWeight: 800, fontSize: 16 }}>A Combinar</div>
                </div>
             </div>
             
             {c.hours && (
               <div style={{ marginTop: 24, padding: "16px", background: T.card, borderRadius: 12, border: \`1px solid \${T.border}\` }}>
                 <div style={{ display: "flex", gap: 12, alignItems: "center" }}><span style={{ fontSize: 18 }}>🕒</span><div style={{ color: T.cream, fontSize: 14 }}>{c.hours}</div></div>
               </div>
             )}
          </div>
        )}

        {activeTab === "portfolio" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
             {["basic", "premium"].includes(c.plan) && c.gallery && c.gallery.length > 0 ? (
               <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                 {c.gallery.map((img: string, i: number) => (
                   <img onClick={() => setViewImage(img)} key={i} src={img} style={{ width: "100%", height: "auto", minHeight: 200, borderRadius: 16, objectFit: "cover", border: \`1px solid \${T.border}\`, cursor: "pointer" }} />
                 ))}
               </div>
             ) : (
               <div style={{ textAlign: "center", color: T.muted, padding: 40, border: \`1px dashed \${T.border}\`, borderRadius: 16 }}>
                 Nenhuma foto no portfólio ainda.
               </div>
             )}
             
             <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
                {c.website && <a href={c.website.startsWith('http') ? c.website : \`https://\${c.website}\`} target="_blank" rel="noreferrer" style={{ background: T.surface, padding: "8px 16px", borderRadius: 100, color: T.amber, textDecoration: "none", fontSize: 13, border: \`1px solid \${T.border}\` }}>🌐 Website</a>}
                {c.instagram && <a href={\`https://instagram.com/\${c.instagram.replace('@', '')}\`} target="_blank" rel="noreferrer" style={{ background: T.surface, padding: "8px 16px", borderRadius: 100, color: "#E1306C", textDecoration: "none", fontSize: 13, border: \`1px solid \${T.border}\` }}>📸 @{c.instagram.replace('@', '')}</a>}
             </div>
          </div>
        )}

        {activeTab === "avaliacoes" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
             {reviews.length === 0 ? (
                <div style={{ color: T.muted, fontSize: 14, textAlign: "center", padding: 40, border: \`1px dashed \${T.border}\`, borderRadius: 16 }}>Nenhuma avaliação ainda. Seja o primeiro a avaliar após o serviço!</div>
             ) : (
               <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                 {reviews.map((r: any) => (
                   <div key={r.id} style={{ background: T.card, padding: 16, borderRadius: 16, border: \`1px solid \${T.border}\` }}>
                     <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                       <div style={{ color: T.cream, fontWeight: 600 }}>{r.author}</div>
                       <div style={{ color: T.muted, fontSize: 12 }}>{r.date}</div>
                     </div>
                     <div style={{ display: "flex", gap: 2, marginBottom: 8 }}>
                        {[...Array(5)].map((_, i) => <span key={i} style={{ color: i < r.score ? T.amber : T.surface }}>⭐</span>)}
                     </div>
                     <div style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>"{r.desc}"</div>
                   </div>
                 ))}
               </div>
             )}
          </div>
        )}

      </div>
      
      {/* Fixed Bottom Bar - Reduced size */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: \`\${T.surface}EE\`, padding: "12px 16px", display: "flex", gap: 10, borderTop: \`1px solid \${T.border}\`, zIndex: 10, backdropFilter: "blur(10px)", paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
         <button onClick={() => {
            updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {});
            onBook();
         }} style={{ flex: 1, padding: "12px", background: T.amber, color: "#000", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
           📅 Agendar
         </button>
         {c.phone && (
            <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {})} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ width: 44, height: 44, background: T.card, border: \`1px solid \${T.border}\`, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 12, textDecoration: "none", flexShrink: 0 }}>
               <span style={{ fontSize: 20, color: T.green }}>📱</span>
            </a>
         )}
         {(!auth.currentUser || auth.currentUser.uid !== c.ownerId) && (
           <button onClick={() => setShowChat(true)} style={{ width: 44, height: 44, background: T.card, border: \`1px solid \${T.border}\`, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 12, cursor: "pointer", flexShrink: 0 }}>
              <span style={{ fontSize: 20 }}>💬</span>
           </button>
         )}
      </div>

      {showChat && <ChatModal user={auth.currentUser} business={c} isBusinessOwner={false} onClose={() => setShowChat(false)} />}
    </div>
  );
}
`;

code = code.slice(0, targetStart) + newDetail + code.slice(targetEnd);

fs.writeFileSync('src/App.tsx', code);
console.log("Success");
