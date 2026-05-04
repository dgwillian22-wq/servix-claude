const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const detailStart = `// ─── DETAIL ──────────────────────────────────────────────────`;
const detailEnd = `// ─── RATING MODAL ──────────────────────────────────────────────`;

const oldDetailLines = code.substring(code.indexOf(detailStart), code.indexOf(detailEnd));

const newDetail = `// ─── DETAIL ──────────────────────────────────────────────────
function Detail({ c, fav, onFav, onBook, onClose }: any) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [activeTab, setActiveTab] = useState("servicos");
  const [isDesktop, setIsDesktop] = useState(window.innerWidth > 768);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth > 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
    <span style={{ display: "flex", color: T.text }}>{c.icon || cat?.icon || <Briefcase size={32} />}</span>
  );

  const TAG_COLORS = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#F472B6", "#14B8A6", "#FB923C"];
  
  const isPremium = c.plan === "premium";
  const isBasic = c.plan === "basic" || isPremium;
  const isFree = c.plan === "free" || !c.plan;

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: isDesktop ? "rgba(0,0,0,0.8)" : T.bg, zIndex: 100, overflowY: "auto", animation: "fadeIn .3s ease both", display: "flex", justifyContent: "center" }}>
      
      {viewImage && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.95)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setViewImage(null)}>
          <button onClick={() => setViewImage(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", fontSize: 24, width: 44, height: 44, borderRadius: "50%", cursor: "pointer", backdropFilter: "blur(4px)" }}>×</button>
          <img src={viewImage} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 16 }} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {/* Main Container - Constrained Width on Desktop */}
      <div style={{ width: "100%", maxWidth: 800, background: T.bg, minHeight: "100vh", position: "relative", display: "flex", flexDirection: "column" }}>

         {/* Top Bar Floating Buttons */}
         <div style={{ position: "fixed", top: "max(16px, env(safe-area-inset-top))", left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 800, padding: "0 16px", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 100, pointerEvents: "none" }}>
              <div onClick={onClose} style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)", pointerEvents: "auto", border: "1px solid rgba(255,255,255,0.1)" }}>
                 <span style={{ fontSize: 24, display: "flex", color: "#fff" }}><ChevronRight size={24} style={{ transform: "rotate(180deg)" }} /></span>
              </div>
              
              <div style={{display: "flex", gap: 8, pointerEvents: "auto"}}>
                 <button onClick={() => {
                    updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {});
                    onBook();
                 }} style={{ padding: "8px 20px", background: "rgba(245, 158, 11, 0.95)", color: "#000", border: "none", borderRadius: 100, fontSize: 14, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, backdropFilter: "blur(8px)", boxShadow: "0 8px 16px rgba(245, 158, 11, 0.3)" }}>
                   📅 Agendar
                 </button>
                 {c.phone && (
                    <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {})} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ width: 44, height: 44, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", textDecoration: "none", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.1)" }}>
                       <span style={{ fontSize: 20, color: T.green }}>📱</span>
                    </a>
                 )}
                 {(!auth.currentUser || auth.currentUser.uid !== c.ownerId) && (
                   <button onClick={() => setShowChat(true)} style={{ width: 44, height: 44, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", cursor: "pointer", color: "#fff", border: "1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(8px)" }}>
                      <MessageCircle size={20} />
                   </button>
                 )}
                 <div onClick={onFav} style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(8px)", marginLeft: 8, border: "1px solid rgba(255,255,255,0.1)" }}>
                    <span style={{ fontSize: 20, display: "flex", color: fav ? "#EF4444" : "#fff" }}><Heart size={20} fill={fav ? "#EF4444" : "none"} /></span>
                 </div>
              </div>
         </div>

        {/* Dynamic Banner */}
        <div style={{ position: "relative" }}>
           <div style={{ height: isPremium ? (isDesktop ? 340 : 280) : (isDesktop ? 240 : 180), width: "100%", background: (c.bannerURL && isBasic) ? \`url(\${c.bannerURL}) center/cover\` : \`linear-gradient(135deg, \${T.surface}, \${T.card})\`, position: "relative" }}>
             {/* Gradient overlay for blending */}
             <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "50%", background: \`linear-gradient(to top, \${T.bg}, transparent)\` }} />
           </div>
           
           <div style={{ position: "absolute", bottom: -24, left: 24, width: isPremium ? 100 : 80, height: isPremium ? 100 : 80, borderRadius: 24, background: T.surface, border: \`4px solid \${T.bg}\`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: \`0 8px 24px rgba(0,0,0,0.2)\`, zIndex: 10 }}>
              {IconOrImage}
           </div>
        </div>

        {/* Content Container */}
        <div style={{ padding: "40px 24px 120px", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h2 style={{ fontFamily: FD, color: T.cream, fontSize: isPremium ? 32 : 26, margin: "0 0 8px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {c.name}
                {isPremium && <span title="Empresa Classificada Premium" style={{display: "flex", color: T.amber, background: \`\${T.amber}15\`, padding: "4px 8px", borderRadius: 100, fontSize: 12, alignItems: "center", gap: 4}}><Trophy size={14} fill={T.amber} /> PREMIUM</span>}
                {c.verified && <span title="Conta Verificada" style={{display: "flex", color: "#3b82f6", background: "#3b82f615", padding: "4px 8px", borderRadius: 100, fontSize: 12, alignItems: "center", gap: 4}}><BadgeCheck size={14} fill="#3b82f6" style={{color:"#fff"}} /> Verificado</span>}
              </h2>
              <p style={{ color: T.muted, fontSize: 16, lineHeight: 1.6, margin: "0 0 16px", maxWidth: 640 }}>{c.desc}</p>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
               {isBasic && c.address && (
                  <div style={{ color: T.muted, fontSize: 14, display: "flex", alignItems: "center", gap: 6, background: T.surface, padding: "8px 12px", borderRadius: 8 }}>
                     <span style={{color: T.amber, display: "flex"}}><MapPin size={16} /></span>
                     <span style={{ color: T.cream }}>{c.address.split(',')[0]}</span>
                  </div>
               )}
               {isBasic && c.website && (
                  <a href={c.website.startsWith('http') ? c.website : \`https://\${c.website}\`} target="_blank" rel="noreferrer" style={{ color: "#60A5FA", fontSize: 14, textDecoration: "none", display: "flex", alignItems: "center", gap: 6, background: T.surface, padding: "8px 12px", borderRadius: 8 }}>
                     <Globe size={16} /> Website Oficial
                  </a>
               )}
            </div>
          </div>
          
          {isPremium && c.catchphrase && (
             <div style={{ color: c.catchphraseColor || T.amber, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 10, padding: "20px", background: \`linear-gradient(90deg, \${(c.catchphraseColor || T.amber)}15, transparent)\`, borderRadius: 16, borderLeft: \`4px solid \${c.catchphraseColor || T.amber}\`, margin: "16px 0 32px" }}>
                <span style={{display: "flex", alignItems: "center", alignSelf: "flex-start", marginTop: 2}}><Sparkles size={20} /></span> 
                <span style={{ fontStyle: "italic", lineHeight: 1.4 }}>"{c.catchphrase}"</span>
             </div>
          )}

          {/* Dynamic Stats Grid */}
          <div style={{ display: "grid", gridTemplateColumns: isPremium ? "repeat(4, 1fr)" : "repeat(2, 1fr)", gap: 12, marginBottom: 32, marginTop: 24 }}>
             <div style={{ background: T.card, border: \`1px solid \${T.border}\`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Star size={20} fill={T.amber} color={T.amber} /> {c.revCount ? (c.rating||5).toFixed(1) : "5.0"}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Avaliação Média</div>
             </div>
             <div style={{ background: T.card, border: \`1px solid \${T.border}\`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Briefcase size={20} color="#34D399" /> {c.revCount || c.rev || 0}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Projetos Concluídos</div>
             </div>
             <div style={{ background: T.card, border: \`1px solid \${T.border}\`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Heart size={20} color="#F472B6" /> {Math.round(((c.revCount ? (c.rating||5) : 5) / 5) * 100)}%
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Clientes Satisfeitos</div>
             </div>
             <div style={{ background: T.card, border: \`1px solid \${T.border}\`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Clock size={20} color="#A78BFA" /> {c.years || 1} {c.years > 1 ? "Anos" : "Ano"}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>No Mercado</div>
             </div>
          </div>

          <div style={{ height: 1, background: T.border, marginBottom: 32 }} />

          {/* Segmented Control */}
          <div style={{ display: "flex", background: T.card, borderRadius: 16, padding: 6, marginBottom: 32, border: \`1px solid \${T.border}\`, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
             <button onClick={() => setActiveTab("servicos")} style={{ flex: 1, padding: "12px 0", borderRadius: 12, background: activeTab === "servicos" ? T.surface : "transparent", color: activeTab === "servicos" ? "#A78BFA" : T.muted, border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", transition: "all .2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Briefcase size={18} /> Serviços
             </button>
             {isPremium && (
               <button onClick={() => setActiveTab("portfolio")} style={{ flex: 1, padding: "12px 0", borderRadius: 12, background: activeTab === "portfolio" ? T.surface : "transparent", color: activeTab === "portfolio" ? "#A78BFA" : T.muted, border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", transition: "all .2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                  <ImageIcon size={18} /> Portfólio
               </button>
             )}
             <button onClick={() => setActiveTab("avaliacoes")} style={{ flex: 1, padding: "12px 0", borderRadius: 12, background: activeTab === "avaliacoes" ? T.surface : "transparent", color: activeTab === "avaliacoes" ? "#A78BFA" : T.muted, border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", transition: "all .2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Star size={18} /> Avaliações ({reviews.length})
             </button>
          </div>

          {/* Tabs Content */}
          <div style={{ animation: "fadeIn .3s ease" }}>
             {activeTab === "servicos" && (
                <div>
                   <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 32 }}>
                      {(c.customTags || c.tags) && (c.customTags || c.tags)?.length > 0 ? (
                        (c.customTags || c.tags).map((t: string, i: number) => {
                          const tagColor = TAG_COLORS[i % TAG_COLORS.length];
                          return (
                            <span key={t} style={{ background: \`\${tagColor}15\`, border: \`1px solid \${tagColor}40\`, color: tagColor, padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 600 }}>{t}</span>
                          )
                        })
                      ) : (
                        <span style={{ color: T.muted, fontSize: 14 }}>Nenhuma tag definida.</span>
                      )}
                      
                      {isBasic && c.hours && (
                         <span style={{ background: \`\${T.amber}15\`, border: \`1px solid \${T.amber}40\`, color: T.amber, padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                           <Clock size={16} /> {c.hours}
                         </span>
                      )}
                      
                      {isPremium && c.phone && (
                        <a onClick={(e) => { e.stopPropagation(); updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {}); }} href={\`https://wa.me/55\${c.phone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ textDecoration: "none", background: \`#22c55e15\`, border: \`1px solid #22c55e40\`, color: "#22c55e", padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <MessageCircle size={16} /> Falar WhatsApp
                        </a>
                      )}
                   </div>

                   <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Categorias de Atuação</h3>
                   <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
                      <div style={{ background: T.card, borderRadius: 20, border: \`1px solid \${T.border}\`, padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                         <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                            <div style={{ fontSize: 24, padding: 12, borderRadius: 12, background: \`\${T.amber}15\`, color: T.amber, display: "flex" }}><Sparkles size={24} /></div>
                            <div>
                               <div style={{ color: T.cream, fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Especialidade Principal</div>
                               <div style={{ color: T.muted, fontSize: 14 }}>{cat?.label || c.cat || "Prestação de serviço"}</div>
                            </div>
                         </div>
                         <div style={{ color: "#A78BFA", fontWeight: 800, fontSize: 18, background: "#A78BFA15", padding: "8px 16px", borderRadius: 100 }}>{c.price || "Consulte"}</div>
                      </div>
                      
                      {isPremium && (
                        <div style={{ background: T.card, borderRadius: 20, border: \`1px solid \${T.border}\`, padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                           <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                              <div style={{ fontSize: 24, padding: 12, borderRadius: 12, background: \`\${T.surface}\`, color: T.text, display: "flex" }}><MessageCircle size={24} /></div>
                              <div>
                                 <div style={{ color: T.cream, fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Consultoria Express</div>
                                 <div style={{ color: T.muted, fontSize: 14 }}>Análise, orçamento detalhado ou visita</div>
                              </div>
                           </div>
                           <div style={{ color: T.muted, fontWeight: 800, fontSize: 16, border: \`1px solid \${T.border}\`, padding: "8px 16px", borderRadius: 100 }}>A Combinar</div>
                        </div>
                      )}
                   </div>
                </div>
             )}

             {activeTab === "portfolio" && isPremium && (
                <div>
                   <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Galeria de Projetos</h3>
                   {c.gallery && c.gallery.length > 0 ? (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
                         {c.gallery.map((img: string, i: number) => (
                           <div key={i} onClick={() => setViewImage(img)} style={{ width: "100%", aspectRatio: "1/1", borderRadius: 20, overflow: "hidden", cursor: "pointer", border: \`1px solid \${T.border}\`, position: "relative" }}>
                             <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s" }} />
                           </div>
                         ))}
                      </div>
                   ) : (
                      <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: \`1px dashed \${T.border}\` }}>
                         <div style={{ fontSize: 40, marginBottom: 12 }}>📷</div>
                         <div style={{ color: T.muted, fontSize: 16 }}>Esta empresa ainda não adicionou fotos do portfólio.</div>
                      </div>
                   )}
                </div>
             )}

             {activeTab === "portfolio" && !isPremium && (
                <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: \`1px dashed \${T.border}\` }}>
                   <div style={{ color: T.amber, display: "flex", justifyContent: "center", marginBottom: 16 }}><Trophy size={48} /></div>
                   <div style={{ color: T.cream, fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Galeria Premium</div>
                   <div style={{ color: T.muted, fontSize: 15, maxWidth: 400, margin: "0 auto" }}>Este recurso é exclusivo para empresas com o Plano Premium.</div>
                </div>
             )}

             {activeTab === "avaliacoes" && (
                <div>
                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
                      <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, margin: 0 }}>O que os clientes dizem</h3>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, background: T.card, padding: "8px 16px", borderRadius: 100, border: \`1px solid \${T.border}\` }}>
                         <span style={{ color: T.cream, fontSize: 18, fontWeight: 800 }}>{c.revCount ? (c.rating||5).toFixed(1) : "5.0"}</span>
                         <Star size={16} fill={T.amber} color={T.amber} />
                      </div>
                   </div>
                   
                   {reviews.length === 0 ? (
                      <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: \`1px dashed \${T.border}\` }}>
                         <div style={{ fontSize: 40, marginBottom: 12 }}>⭐</div>
                         <div style={{ color: T.muted, fontSize: 16 }}>Nenhuma avaliação ainda. Seja o primeiro a contratar e avaliar!</div>
                      </div>
                   ) : (
                      <div style={{ display: "grid", gridTemplateColumns: isDesktop ? "1fr 1fr" : "1fr", gap: 16 }}>
                         {reviews.map(r => (
                           <div key={r.id} style={{ background: T.card, padding: 20, borderRadius: 20, border: \`1px solid \${T.border}\` }}>
                             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                               <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                 <div style={{ width: 40, height: 40, borderRadius: "50%", background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", color: T.cream, fontWeight: 800, fontSize: 16 }}>
                                   {r.author.charAt(0)}
                                 </div>
                                 <div>
                                   <div style={{ color: T.cream, fontWeight: 700, fontSize: 15 }}>{r.author}</div>
                                   <div style={{ color: T.muted, fontSize: 12 }}>{r.date}</div>
                                 </div>
                               </div>
                               <div style={{ display: "flex", gap: 2 }}>
                                  {[...Array(5)].map((_, i) => <span key={i} style={{ display: "flex", color: i < r.score ? T.amber : T.surface }}><Star fill={i < r.score ? T.amber : T.surface} size={14} /></span>)}
                               </div>
                             </div>
                             <div style={{ color: T.text, fontSize: 15, lineHeight: 1.6 }}>"{r.desc}"</div>
                           </div>
                         ))}
                      </div>
                   )}
                </div>
             )}
          </div>
        </div>
      </div>
      
      {showChat && <ChatModal user={auth.currentUser} business={c} isBusinessOwner={false} onClose={() => setShowChat(false)} />}
    </div>
  );
}
`;

code = code.replace(oldDetailLines, newDetail);

fs.writeFileSync('src/App.tsx', code);
