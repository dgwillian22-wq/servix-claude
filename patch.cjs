const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetStart = content.indexOf(`          <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>\n            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>\n              <label style={{ position: "relative", cursor: "pointer" }}>`);
const targetEnd = content.indexOf(`        </div>\n        {activeChat && <ChatModal`);

if (targetStart === -1 || targetEnd === -1) {
    console.log("Not found target blocks");
    process.exit(1);
}

const replacement = `          {/* Tabs Menu */}
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 16, marginBottom: 16 }}>
            {["visao", "agenda", "mensagens", "perfil"].map(t => (
              <button key={t} onClick={() => setBizTab(t)} style={{ padding: "8px 16px", borderRadius: 100, border: "none", background: bizTab === t ? T.amber : T.card, color: bizTab === t ? T.bg : T.text, fontWeight: 700, whiteSpace: "nowrap", textTransform: "capitalize", cursor: "pointer", transition: "all 0.2s" }}>
                {t === "visao" ? "Visão Geral" : t}
                {t === "mensagens" && bizChats.length > 0 ? \` (\${bizChats.length})\` : ''}
                {t === "agenda" && bizBks.length > 0 ? \` (\${bizBks.length})\` : ''}
              </button>
            ))}
          </div>

          {bizTab === "visao" && (
            <div style={{ animation: "fadeIn 0.4s ease" }}>
              <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    <label style={{ position: "relative", cursor: "pointer" }}>
                      {userBiz.photoURL ? (
                        <img src={userBiz.photoURL} alt="Logo" style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: 64, height: 64, borderRadius: 12, background: \`\${T.dim}22\`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>🏢</div>
                      )}
                      <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, "photoURL")} style={{ display: "none" }} disabled={uploading}/>
                      {uploading && <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10 }}>...</div>}
                    </label>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: T.cream, fontSize: 18, fontWeight: 700, margin: "0 0 4px" }}>{userBiz.name}</div>
                      <div style={{ color: T.muted, fontSize: 13 }}>{userBiz.cat} • {userBiz.city}</div>
                    </div>
                  </div>
                </div>

                <div style={{ paddingTop: 20, borderTop: \`1px solid \${T.border}\`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ color: T.muted, fontSize: 11, marginBottom: 4, fontWeight: 600 }}>PLANO ATUAL</div>
                    <div style={{ color: userBiz.plan === "premium" ? T.amber : userBiz.plan === "basic" ? "#60A5FA" : T.muted, fontWeight: 800, textTransform: "uppercase" }}>{userBiz.plan}</div>
                  </div>
                  <button onClick={onPlans} style={{ background: "none", border: \`1px solid \${T.border}\`, borderRadius: 8, padding: "6px 12px", color: T.cream, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Mudar Plano</button>
                </div>
              </div>

              <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Métricas Principais</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={{ background: T.surface, padding: 16, borderRadius: 12, textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                     <div style={{ color: T.muted, fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Total Pedidos</div>
                     <div style={{ color: T.amber, fontSize: 32, fontWeight: 800, lineHeight: 1 }}>{bizBks.length}</div>
                  </div>
                  <div style={{ background: T.surface, padding: 16, borderRadius: 12, textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                     <div style={{ color: T.muted, fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Serviços Fechados</div>
                     <div style={{ color: T.green, fontSize: 32, fontWeight: 800, lineHeight: 1 }}>{bizBks.filter(b => b.status === "Concluído" || b.status === "evaluated").length}</div>
                  </div>
                  <div style={{ background: T.surface, padding: 16, borderRadius: 12, textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                     <div style={{ color: T.muted, fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Cliques</div>
                     <div style={{ color: T.cream, fontSize: 32, fontWeight: 800, lineHeight: 1 }}>{userBiz.clicks || 0}</div>
                  </div>
                  <div style={{ background: T.surface, padding: 16, borderRadius: 12, textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                     <div style={{ color: T.muted, fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Visualizações</div>
                     <div style={{ color: T.cream, fontSize: 32, fontWeight: 800, lineHeight: 1 }}>{userBiz.views || 0}</div>
                  </div>
                </div>
              </div>

              <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Crescimento de Acessos</h3>
                <div style={{ width: "100%", height: 220, marginLeft: -24 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={[
                      { name: 'Seg', visitas: Math.round((userBiz?.views||10)*0.1), cliques: Math.round((userBiz?.clicks||5)*0.1) },
                      { name: 'Ter', visitas: Math.round((userBiz?.views||10)*0.15), cliques: Math.round((userBiz?.clicks||5)*0.15) },
                      { name: 'Qua', visitas: Math.round((userBiz?.views||10)*0.12), cliques: Math.round((userBiz?.clicks||5)*0.12) },
                      { name: 'Qui', visitas: Math.round((userBiz?.views||10)*0.2), cliques: Math.round((userBiz?.clicks||5)*0.2) },
                      { name: 'Sex', visitas: Math.round((userBiz?.views||10)*0.25), cliques: Math.round((userBiz?.clicks||5)*0.25) },
                      { name: 'Sáb', visitas: Math.round((userBiz?.views||10)*0.3), cliques: Math.round((userBiz?.clicks||5)*0.3) },
                      { name: 'Dom', visitas: Math.round((userBiz?.views||10)*0.4), cliques: Math.round((userBiz?.clicks||5)*0.4) },
                    ]}>
                      <XAxis dataKey="name" stroke={T.muted} fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke={T.muted} fontSize={12} tickLine={false} axisLine={false} width={30} />
                      <Tooltip contentStyle={{ background: T.surface, border: \`1px solid \${T.border}\`, borderRadius: 8, color: T.cream }} />
                      <Line type="monotone" dataKey="visitas" stroke={T.amber} strokeWidth={3} dot={{ r: 4, fill: T.amber, strokeWidth: 0 }} />
                      <Line type="monotone" dataKey="cliques" stroke={T.coral} strokeWidth={3} dot={{ r: 4, fill: T.coral, strokeWidth: 0 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div onClick={onRev} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: T.card, padding: 20, borderRadius: 16, border: \`1px solid \${T.border}\`, cursor: "pointer", marginBottom: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <span style={{ fontSize: 24 }}>📈</span>
                  <div>
                    <div style={{ color: T.cream, fontWeight: 700 }}>Modelo de Receita</div>
                    <div style={{ color: T.muted, fontSize: 13 }}>Como a plataforma funciona</div>
                  </div>
                </div>
                <span style={{ color: T.muted }}>→</span>
              </div>
            </div>
          )}

          {bizTab === "agenda" && (
            <div style={{ marginBottom: 20, animation: "fadeIn 0.4s ease" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                 <h3 style={{ color: T.cream, fontSize: 18, fontWeight: 700, margin: 0 }}>Agenda ({bizBks.length})</h3>
                 <span style={{ color: T.amber, fontSize: 12, fontWeight: 700, background: T.amberSoft, padding: "4px 8px", borderRadius: 8 }}>{bizBks.filter(b => ["Aprovado", "Em Andamento"].includes(b.status)).length} Pendentes</span>
              </div>
              {bizBks.length === 0 ? (
                <div style={{ background: T.card, borderRadius: 16, padding: 40, border: \`1px dashed \${T.border}\`, textAlign: "center", color: T.muted }}>
                   Nenhum pedido recebido ainda.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {bizBks.map((b: any) => (
                    <div key={b.id} style={{ background: T.card, borderRadius: 16, padding: 16, border: \`1px solid \${b.status === "Aguardando confirmação" ? T.coral : T.border}\`, position: "relative", overflow: "hidden" }}>
                      {b.status === "Aguardando confirmação" && <div style={{ position: "absolute", top: 0, left: 0, width: 4, bottom: 0, background: T.coral }} />}
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                         <span style={{ color: T.amber, fontSize: 12, fontWeight: 700, background: T.amberSoft, padding: "4px 8px", borderRadius: 8 }}>{b.status}</span>
                         <span style={{ color: T.muted, fontSize: 12, fontWeight: 600 }}>{b.date} • {b.timePref}</span>
                      </div>
                      <div style={{ color: T.cream, fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{b.userName || "Cliente"}</div>
                      {b.clientPhone && (
                        <div style={{ marginBottom: 12 }}>
                           <a href={\`https://wa.me/55\${b.clientPhone.replace(/\\D/g,'')}\`} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 100, background: \`\${T.green}22\`, color: T.green, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>
                             📞 {b.clientPhone}
                           </a>
                        </div>
                      )}
                      <div style={{ color: T.text, fontSize: 14, marginBottom: 16, background: T.surface, padding: "12px 16px", borderRadius: 12, fontStyle: "italic", borderLeft: \`2px solid \${T.border}\` }}>"{b.desc}"</div>
                      
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={() => updateBookingStatus(b.id, "Aprovado")} disabled={b.status !== "Aguardando confirmação"} style={{ flex: 1, padding: "10px 0", background: b.status === "Aguardando confirmação" ? T.amber : T.surface, border: "none", borderRadius: 12, color: b.status === "Aguardando confirmação" ? T.bg : T.muted, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>Aprovar</button>
                        <button onClick={() => updateBookingStatus(b.id, "Em Andamento")} disabled={b.status !== "Aprovado"} style={{ flex: 1, padding: "10px 0", background: b.status === "Aprovado" ? "#60A5FA" : T.surface, border: "none", borderRadius: 12, color: b.status === "Aprovado" ? T.bg : T.muted, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>Iniciar</button>
                        <button onClick={() => updateBookingStatus(b.id, "Concluído")} disabled={b.status !== "Em Andamento"} style={{ flex: 1, padding: "10px 0", background: b.status === "Em Andamento" ? T.green : T.surface, border: "none", borderRadius: 12, color: b.status === "Em Andamento" ? T.bg : T.muted, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>Finalizar</button>
                      </div>
                      {b.status !== "Cancelado" && b.status !== "Concluído" && b.status !== "evaluated" && (
                        <button onClick={() => { if(window.confirm("Deseja realmente cancelar este pedido?")) updateBookingStatus(b.id, "Cancelado"); }} style={{ width: "100%", marginTop: 12, padding: "10px 0", background: "transparent", border: \`1px solid \${T.coral}44\`, borderRadius: 12, color: T.coral, fontWeight: 700, cursor: "pointer" }}>Cancelar Pedido</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {bizTab === "mensagens" && (
            <div style={{ marginBottom: 20, animation: "fadeIn 0.4s ease" }}>
              <h3 style={{ color: T.cream, fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Mensagens ({bizChats.length})</h3>
              {bizChats.length === 0 ? (
                <div style={{ background: T.card, borderRadius: 16, padding: 40, border: \`1px dashed \${T.border}\`, textAlign: "center", color: T.muted }}>
                  Nenhum chat iniciado ainda.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {bizChats.map(chat => {
                    const otherUserId = chat.participants.find((p: string) => p !== userBiz.ownerId);
                    return (
                      <div key={chat.id} onClick={() => setActiveChat({ id: chat.id, userId: otherUserId, businessId: userBiz.id, ownerId: userBiz.ownerId })} style={{ background: T.card, borderRadius: 16, padding: 16, border: \`1px solid \${T.border}\`, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                           <div style={{ color: T.cream, fontWeight: 700, marginBottom: 4 }}>Cliente Final</div>
                           <div style={{ color: T.text, fontSize: 13 }}>{chat.latest}</div>
                        </div>
                        <span style={{ color: T.amber }}>→</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {bizTab === "perfil" && (
            <div style={{ animation: "fadeIn 0.4s ease" }}>
              <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                 <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Informações Gerais</h3>
                 {(() => {
                    const updateField = (field: string, val: string) => {
                       if (userBiz[field] === val) return;
                       const updated = { ...userBiz, [field]: val };
                       const tags = [...new Set(\`\${updated.name} \${updated.desc || ''} \${updated.cat || ''}\`.split(/\\s+/).map(w => w.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase()).filter(w => w.length > 2))];
                       updateDoc(doc(db, "businesses", userBiz.id), { [field]: val, tags, updatedAt: serverTimestamp() });
                    };
                    const CATS = [
                      { id: "Assistência", label: "Assistência Técnica", icon: "🛠️" },
                      { id: "Beleza e Estética", label: "Beleza e Estética", icon: "💅" },
                      { id: "Diaristas e Limpeza", label: "Diaristas/Limpeza", icon: "🧹" },
                      { id: "Manutenção", label: "Manutenção Predial", icon: "🔧" },
                      { id: "Pet Shop e Vet", label: "Pet Shop / Vet", icon: "🐶" },
                      { id: "Reformas", label: "Reformas", icon: "🏗️" },
                      { id: "Saúde", label: "Saúde", icon: "🩺" },
                      { id: "Serviços Gerais", label: "Serviços Gerais", icon: "📋" },
                      { id: "Alimentação", label: "Alimentação / Delivery", icon: "🍔" },
                    ];
                    const isCustomCat = !CATS.find(c => c.id === userBiz.cat) && userBiz.cat;
                    return (
                      <>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>NOME DA EMPRESA</div>
                           <input placeholder="Nome da Empresa" defaultValue={userBiz.name || ""} onBlur={e => updateField("name", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                         </div>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>NICHO / SEGMENTO</div>
                           <select value={isCustomCat ? "outros" : (userBiz.cat || "")} onChange={e => {
                              if(e.target.value === "outros") updateField("cat", "Outros Serviços");
                              else updateField("cat", e.target.value);
                           }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, marginBottom: 12, outline: "none" }}>
                             <option value="" disabled>Selecione um segmento principal</option>
                             {CATS.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                             <option value="outros">✨ Personalizar Nicho...</option>
                           </select>
                           {isCustomCat && (
                              <input placeholder="Ex: Adestrador de Cães" defaultValue={userBiz.cat} onBlur={e => updateField("cat", e.target.value || "Serviços Gerais")} style={{ width: "100%", padding: 14, borderRadius: 12, background: \`\${T.amber}11\`, border: \`1px solid \${T.amber}55\`, color: T.amber, fontSize: 15, outline: "none" }} />
                           )}
                         </div>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>SOBRE OS SERVIÇOS</div>
                           <textarea placeholder="Descrição curta (ex: Especialista em ar-condicionado...)" defaultValue={userBiz.desc || ""} onBlur={e => updateField("desc", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, minHeight: 100, outline: "none" }} />
                         </div>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>CONTATO</div>
                           <input placeholder="Telefone (WhatsApp)" defaultValue={userBiz.phone || ""} onBlur={e => updateField("phone", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none", marginBottom: 8 }} />
                           <input placeholder="E-mail" type="email" defaultValue={userBiz.email || ""} onBlur={e => updateField("email", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                         </div>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>ENDEREÇO</div>
                           <input placeholder="Endereço Completo (Rua, Número, CEP)" defaultValue={userBiz.address || ""} onBlur={e => updateField("address", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                         </div>
                         <div style={{ marginBottom: 12 }}>
                           <div style={{ color: T.muted, fontSize: 12, marginBottom: 4, fontWeight: 600 }}>HORÁRIO DE FUNCIONAMENTO</div>
                           <input placeholder="Horário (ex: Seg a Sex, 08h-18h)" defaultValue={userBiz.hours || ""} onBlur={e => updateField("hours", e.target.value)} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                         </div>
                      </>
                    );
                 })()}
                 
                 <div style={{ marginTop: 24 }}>
                   <div style={{ color: T.muted, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>REDES SOCIAIS / SITES</div>
                   {["basic", "premium"].includes(userBiz.plan) ? (
                     <>
                       <input placeholder="Site (opcional)" defaultValue={userBiz.website || ""} onBlur={e => { if(e.target.value !== userBiz.website) updateDoc(doc(db, "businesses", userBiz.id), { website: e.target.value, updatedAt: serverTimestamp() }) }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none", marginBottom: 8 }} />
                       <input placeholder="Instagram (opcional) ex: @nome" defaultValue={userBiz.instagram || ""} onBlur={e => { if(e.target.value !== userBiz.instagram) updateDoc(doc(db, "businesses", userBiz.id), { instagram: e.target.value, updatedAt: serverTimestamp() }) }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                     </>
                   ) : (
                     <div style={{ background: \`\${T.surface}\`, padding: 16, borderRadius: 12, border: \`1px dashed \${T.border}\`, color: T.muted, fontSize: 13, textAlign: "center" }}>
                       ⭐ Assine um plano Pro (Básico ou Premium) para adicionar Links de Site e Instagram no seu perfil.
                     </div>
                   )}
                 </div>
              </div>

              {/* Banner configuration (Premium only) */}
              {userBiz.plan === "premium" && (
                <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                  <div style={{ color: T.cream, fontWeight: 700, marginBottom: 12 }}>Banner de Capa (Premium)</div>
                  <label style={{ position: "relative", cursor: "pointer", display: "block" }}>
                    {userBiz.bannerURL ? (
                      <img src={userBiz.bannerURL} alt="Banner" style={{ width: "100%", height: 120, borderRadius: 12, objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "100%", height: 120, borderRadius: 12, background: \`\${T.dim}22\`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: T.muted }}>Toque para Adicionar Capa</div>
                    )}
                    <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, "bannerURL")} style={{ display: "none" }} disabled={uploading}/>
                  </label>
                </div>
              )}

              {/* Gallery */}
              {["basic", "premium"].includes(userBiz.plan) && (
                <div style={{ background: T.card, borderRadius: 16, border: \`1px solid \${T.border}\`, padding: 20, marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ color: T.cream, fontWeight: 700 }}>Fotos na Galeria</div>
                    <div style={{ color: T.muted, fontSize: 12 }}>{(userBiz.gallery || []).length} / {userBiz.plan === "premium" ? 5 : 2}</div>
                  </div>
                  <div style={{ display: "flex", gap: 10, overflowX: "auto" }}>
                    {(userBiz.gallery || []).map((img: string, idx: number) => (
                      <div key={idx} style={{ position: "relative", minWidth: 80, height: 80 }}>
                        <img src={img} style={{ width: 80, height: 80, borderRadius: 12, objectFit: "cover" }} />
                        <button onClick={() => {
                           const newGallery = userBiz.gallery.filter((_: any, i: number) => i !== idx);
                           updateDoc(doc(db, "businesses", userBiz.id), { gallery: newGallery, updatedAt: serverTimestamp() });
                        }} style={{ position: "absolute", top: -6, right: -6, background: T.coral, color: "#fff", border: "none", borderRadius: "50%", width: 24, height: 24, fontSize: 10, cursor: "pointer" }}>✕</button>
                      </div>
                    ))}
                    
                    {(!userBiz.gallery || userBiz.gallery.length < (userBiz.plan === "premium" ? 5 : 2)) && (
                       <label style={{ minWidth: 80, height: 80, borderRadius: 12, background: \`\${T.dim}22\`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: T.muted, cursor: "pointer", transition: "background 0.2s" }} onMouseOver={e=>e.currentTarget.style.background=\`\${T.dim}44\`} onMouseOut={e=>e.currentTarget.style.background=\`\${T.dim}22\`}>
                         +
                         <input type="file" accept="image/*" onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if(!file) return;
                            setUploading(true);
                            try {
                               const b64 = await compressImage(file, 600, 600);
                               await updateDoc(doc(db, "businesses", userBiz.id), { gallery: [...(userBiz.gallery || []), b64], updatedAt: serverTimestamp() });
                            } catch(err) { console.error(err); alert("Erro ao adicionar foto."); }
                            finally { setUploading(false); }
                         }} style={{ display: "none" }} disabled={uploading}/>
                       </label>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
`;

content = content.slice(0, targetStart) + replacement + content.slice(targetEnd);

fs.writeFileSync('src/App.tsx', content);
console.log("Success");
