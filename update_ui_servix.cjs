const fs = require('fs');

let content = fs.readFileSync('src/Servix.tsx', 'utf8');

// Update topbar to show Filter overlay click
content = content.replace(
  /<div className="tic"><Settings size=\{18\} \/><\/div>/,
  `<div className="tic" onClick={() => setShowFilterPanel(true)}><Search size={18} /></div>`
);

// Append Filter Panel and replace matches listing
content = content.replace(
  /\{tab === "matches" && \([\s\S]*? \)\}/,
  `{tab === "matches" && (
                <div style={{ flex: 1, overflowY: "auto" }}>
                  {pendingRequests.length > 0 && userType === 'pro' && (
                    <div style={{ padding: 16 }}>
                      <h4 style={{ fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t2)", marginBottom: 16 }}>Solicitações Pendentes</h4>
                      {pendingRequests.map(req => (
                        <div key={req.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, background: "var(--bg3)", padding: 12, borderRadius: 16 }}>
                          <img src={req.fromImg || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 16, fontWeight: 800 }}>{req.fromName}</div>
                            <div style={{ fontSize: 12, color: "var(--t2)" }}>Quer contratar você</div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => rejectRequest(req)} style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--bg2)", color: "var(--t2)", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={16} /></button>
                            <button onClick={() => acceptRequest(req)} style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--green)", color: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}><Check size={16} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {myMatches.length === 0 ? (
                    <div style={{ padding: 40, textAlign: "center" }}>
                      <div style={{ fontSize: 60, marginBottom: 16 }}>💬</div>
                      <h3 style={{ fontSize: 20, fontWeight: 800 }}>Nenhum match ainda</h3>
                      <p style={{ color: "var(--t2)", fontSize: 14 }}>{userType === 'client' ? "Continue curtindo para encontrar profissionais!" : "Aguarde novas solicitações."}</p>
                    </div>
                  ) : (
                    <div>
                      {myMatches.length > 0 && <h4 style={{ padding: "16px 16px 0", fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t2)" }}>Suas Conexões</h4>}
                      {myMatches.map(m => (
                        <div key={m.matchId} onClick={() => setActiveChat(m)} style={{ padding: 16, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
                          <div style={{ width: 56, height: 56, borderRadius: "50%", overflow: "hidden", border: "2px solid var(--tinder-red)" }}>
                            <img src={m.img || m.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 16, fontWeight: 800 }}>{m.name}</div>
                            <div style={{ fontSize: 13, color: "var(--t2)" }}>Nova conexão! Envie uma mensagem.</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}`
);

// Add Filter Overlay
content = content.replace(
  /<nav style=\{\{ display: "flex", background: "var\(--bg\)", borderTop: "1px solid var\(--border\)", padding: "8px 0 16px" \}\}>/,
  `{/* Filter Panel overlay */}
            <AnimatePresence>
              {showFilterPanel && (
                <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--bg2)", zIndex: 150, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: "24px", display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <h3 style={{ fontSize: 20, fontWeight: 900 }}>Radar de Profissionais</h3>
                    <button onClick={() => setShowFilterPanel(false)} style={{ background: "transparent", color: "var(--t2)" }}><X size={24} /></button>
                  </div>
                  
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Buscar por nome ou profissão</div>
                    <div style={{ position: "relative" }}>
                      <Search size={18} style={{ position: "absolute", left: 16, top: 14, color: "var(--t2)" }} />
                      <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Ex: Eletricista, Encanador" style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: "12px 16px 12px 44px", color: "#FFF", fontSize: 15, outline: "none" }} />
                    </div>
                  </div>

                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Filtro Rápido</div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      {["Hidráulica", "Elétrica", "Limpeza", "Frete", "Reformas", "Beleza"].map(cat => (
                        <div key={cat} onClick={() => setFilterCategory(filterCategory === cat ? "" : cat)} style={{ padding: "8px 16px", borderRadius: 20, border: \`2px solid \${filterCategory === cat ? 'var(--tinder-red)' : 'var(--border)'}\`, background: filterCategory === cat ? 'rgba(254,60,114,0.1)' : 'transparent', color: filterCategory === cat ? 'var(--tinder-red)' : 'var(--t2)', fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                          {cat}
                        </div>
                      ))}
                    </div>
                  </div>

                  <button onClick={() => setShowFilterPanel(false)} style={{ width: "100%", padding: 16, borderRadius: 16, background: "var(--grad)", color: "#fff", fontSize: 16, fontWeight: 900, marginTop: "auto" }}>Aplicar Filtros</button>
                </motion.div>
              )}
            </AnimatePresence>
            
            <nav style={{ display: "flex", background: "var(--bg)", borderTop: "1px solid var(--border)", padding: "8px 0 16px" }}>`
);


// Better card details
content = content.replace(
  /<div className="cinfo hide-scrollbar">[\s\S]*?<\/div>\n    <\/motion\.div>/,
  `<div className="cinfo hide-scrollbar">
        <div style={{ display: "flex", gap: 12, color: "var(--t2)", fontSize: 13, marginBottom: 16, fontWeight: 600 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Star size={14} color="#FFD700" /> {pro.rating || "5.0"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={14} /> {pro.distance || "5km"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Wrench size={14} /> {pro.proData?.experience || "5 anos"}</span>
        </div>
        <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>Sobre mim</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.6, marginBottom: 16 }}>{pro.bio || "Ofereço serviços de qualidade com garantia de satisfação. Entre em contato!"}</div>
        
        <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: "12px", border: "1px solid var(--border)" }}>
           <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><MessageCircle size={14} color="var(--tinder-pink)" /> Última Avaliação</div>
           <div style={{ display: "flex", gap: 2, marginBottom: 4 }}><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /></div>
           <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontStyle: "italic" }}>"Excelente atendimento! Muito profissional e rápido. Recomendo muito!"</div>
           <div style={{ fontSize: 10, color: "var(--t3)", marginTop: 6 }}>— Carlos (Cliente)</div>
        </div>
      </div>
    </motion.div>`
);


fs.writeFileSync('src/Servix.tsx', content);
console.log('UI patch applied');
