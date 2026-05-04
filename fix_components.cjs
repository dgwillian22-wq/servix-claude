const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const components = `
function Chip({ active, color, onClick, children }: any) {
  return (
    <button onClick={onClick} style={{ background: active ? \`\${color}33\` : T.card, border: \`1px solid \${active ? color : T.border}\`, color: active ? color : T.muted, padding: "8px 16px", borderRadius: 100, fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
      {children}
    </button>
  );
}

function Search({ favs, fav, pick, businesses, locationName, onLoc }: any) {
  const [q, setQ] = useState("");
  const filtered = businesses.filter((b: any) => 
    (b.name?.toLowerCase().includes(q.toLowerCase()) || b.cat?.toLowerCase().includes(q.toLowerCase()) || b.customTags?.some((t:string) => t.toLowerCase().includes(q.toLowerCase())) || b.tags?.some((t:string) => t.toLowerCase().includes(q.toLowerCase())))
    && (b.isOnline || !locationName || locationName === "Brasil" || (b.city || "").toLowerCase() === locationName.toLowerCase())
  );
  return (
    <div style={{ padding: 20 }}>
      <h2 style={{color:T.cream, fontSize:22, fontWeight:700, marginBottom:8}}>Busca Avançada</h2>
      <p style={{color:T.muted, fontSize:14, marginBottom:20}}>Pesquise por profissionais ou empresas em {locationName}</p>
      <input placeholder="Buscar por nome, categoria ou tag..." value={q} onChange={e => setQ(e.target.value)} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.text, fontSize:15, outline: "none", marginBottom: 20 }} />
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
         {filtered.map((c: any) => <Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
      </div>
      {filtered.length===0 && (
         <div style={{textAlign:"center", padding:"40px 0", color:T.muted}}>Nenhum profissional encontrado.</div>
      )}
    </div>
  );
}

function WebSearch({ locationName, onLoc }: any) {
  return (
    <div style={{ padding: 20, textAlign: "center" }}>
       <h2 style={{color:T.cream, fontSize:22, fontWeight:700, marginBottom:8}}>Busca na Web</h2>
       <p style={{color:T.muted, fontSize:14}}>A busca na internet será disponibilizada em breve.</p>
    </div>
  );
}

function Bookings({ bks, userChats, onRate, onCancel }: any) {
  return (
    <div style={{ padding: 20 }}>
       <h2 style={{color:T.cream, fontSize:22, fontWeight:700, marginBottom:20}}>Meus Pedidos & Chats</h2>
       <div style={{display:"flex", flexDirection:"column", gap:16}}>
          {bks.length===0 && <div style={{color:T.muted}}>Nenhum pedido encontrado.</div>}
          {bks.map((b: any) => (
             <div key={b.id} style={{background:T.card, borderRadius:16, border:\`1px solid \${T.border}\`, padding:16}}>
                <div style={{fontWeight:700, color:T.cream, fontSize:16, marginBottom:4}}>{b.businessName || "Serviço"}</div>
                <div style={{color:T.amber, fontWeight:600, fontSize:14, marginBottom:8}}>Status: {b.status}</div>
                {b.query && <div style={{color:T.muted, fontSize:13, marginBottom:12}}>Detalhes: {b.query}</div>}
                <div style={{display:"flex", gap:10}}>
                   {(b.status === "Concluído" || b.status === "Finalizado") && (
                      <button onClick={()=>onRate(b)} style={{background:T.amber, color:"#000", border:"none", padding:"8px 16px", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Avaliar Serviço</button>
                   )}
                   {(b.status === "Aguardando confirmação" || b.status === "Pendente") && (
                      <button onClick={()=>onCancel(b.id)} style={{background:T.surface, border:\`1px solid \${T.dim}\`, color:T.muted, padding:"8px 16px", borderRadius:8, fontWeight:600, cursor:"pointer"}}>Cancelar</button>
                   )}
                </div>
             </div>
          ))}
       </div>
    </div>
  );
}

function Profile({ user, isDark, toggleDark, onLogout, setTab, favs, fav, pick, businesses }: any) {
  const [subScreen, setSubScreen] = useState("Favoritos");
  const myFavs = businesses.filter((b:any) => favs.includes(b.id));

  return (
    <div style={{ padding: 20 }}>
       <div style={{display:"flex", alignItems:"center", gap:16, marginBottom:24}}>
          <img src={user?.photoURL || "https://ui-avatars.com/api/?name=User"} style={{width:64, height:64, borderRadius:"50%"}} />
          <div>
            <div style={{color:T.cream, fontSize:20, fontWeight:800}}>{user?.displayName || "Usuário"}</div>
            <div style={{color:T.muted, fontSize:14}}>{user?.email}</div>
          </div>
       </div>
       <div style={{display:"flex", gap:10, marginBottom:24}}>
          <button onClick={() => setSubScreen("Favoritos")} style={{padding:"8px 16px", background:subScreen==="Favoritos"?T.surface:"transparent", color:subScreen==="Favoritos"?T.amber:T.muted, border:"none", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Favoritos</button>
          <button onClick={() => setSubScreen("Configurações")} style={{padding:"8px 16px", background:subScreen==="Configurações"?T.surface:"transparent", color:subScreen==="Configurações"?T.amber:T.muted, border:"none", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Configurações</button>
       </div>
       {subScreen === "Favoritos" && (
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
             {myFavs.map((c:any) => <Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
             {myFavs.length===0 && <div style={{color:T.muted}}>Nenhum favorito ainda.</div>}
          </div>
       )}
       {subScreen === "Configurações" && (
          <div style={{background:T.card, borderRadius:16, border:\`1px solid \${T.border}\`, overflow:"hidden"}}>
             <div onClick={toggleDark} style={{padding:16, borderBottom:\`1px solid \${T.border}\`, display:"flex", justifyContent:"space-between", cursor:"pointer", color:T.text}}>
                Tema {isDark ? "Escuro" : "Claro"} <span style={{fontSize:20}}>{isDark ? "🌙" : "☀️"}</span>
             </div>
             <div onClick={onLogout} style={{padding:16, display:"flex", justifyContent:"space-between", cursor:"pointer", color:T.coral, fontWeight:700}}>
                Sair da Conta <span style={{color:T.coral}}>→</span>
             </div>
          </div>
       )}
    </div>
  );
}

function Business({ onReg, onPlans, onRev, userBizs, user }: any) {
  if (userBizs.length === 0) {
    return (
      <div style={{ padding: 20, textAlign: "center" }}>
        <h2 style={{color:T.cream, fontSize:22, fontWeight:700, marginBottom:16}}>Seja Parceiro</h2>
        <p style={{color:T.muted, fontSize:15, marginBottom:24}}>Cadastre sua empresa e ofereça seus serviços na nossa plataforma.</p>
        <button onClick={onReg} style={{background:T.amber, color:"#000", fontWeight:800, padding:"16px 32px", border:"none", borderRadius:12, fontSize:16, cursor:"pointer"}}>Cadastrar Empresa</button>
      </div>
    );
  }

  const userBiz = userBizs[0];

  return (
    <div style={{ padding: 20, paddingBottom: 100 }}>
       <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20}}>
          <h2 style={{color:T.cream, fontSize:22, fontWeight:700, margin:0}}>Meu Negócio</h2>
          <button onClick={onPlans} style={{background:"transparent", border:\`1px solid \${T.amber}\`, color:T.amber, borderRadius:100, padding:"6px 16px", fontSize:13, fontWeight:700, cursor:"pointer"}}>Meu Plano: {userBiz.plan}</button>
       </div>

       <div style={{background:T.card, padding:20, borderRadius:16, border:\`1px solid \${T.border}\`, marginBottom:24}}>
          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>INFORMAÇÕES BÁSICAS</div>
          <input placeholder="Nome" defaultValue={userBiz.name} onBlur={e => e.target.value !== userBiz.name && updateDoc(doc(db, "businesses", userBiz.id), { name: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:\`1px solid \${T.border}\`, color:T.cream, fontSize:15, outline:"none", marginBottom:12}} />
          <textarea placeholder="Descrição" defaultValue={userBiz.desc} onBlur={e => e.target.value !== userBiz.desc && updateDoc(doc(db, "businesses", userBiz.id), { desc: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:\`1px solid \${T.border}\`, color:T.cream, fontSize:15, outline:"none", marginBottom:12, minHeight:80}} />
          <input placeholder="Telefone / WhatsApp" defaultValue={userBiz.phone} onBlur={e => e.target.value !== userBiz.phone && updateDoc(doc(db, "businesses", userBiz.id), { phone: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:\`1px solid \${T.border}\`, color:T.cream, fontSize:15, outline:"none"}} />
       </div>

       <div style={{background:T.card, padding:20, borderRadius:16, border:\`1px solid \${T.border}\`}}>
          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>PERSONALIZAÇÃO E TAGS</div>
          <div style={{fontSize:13, color:T.muted, marginBottom:16}}>As tags aparecem abaixo do seu nome na tela inicial. (Máximo de 4)</div>
          <input placeholder="Separe as tags por vírgula. Ex: Consultoria, Reformas..." defaultValue={userBiz.customTags?.join(', ') || ""} onBlur={e => { 
             const tagsArr = e.target.value.split(',').map((t:string) => t.trim()).filter(Boolean);
             updateDoc(doc(db, "businesses", userBiz.id), { customTags: tagsArr, updatedAt: serverTimestamp() }) 
          }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none", marginBottom:20 }} />

          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>FRASE DE DESTAQUE</div>
          {(userBiz.plan === "premium" || userBiz.plan === "basic") ? (
             <>
                <input placeholder="Ex: Especialista em exclusividades..." defaultValue={userBiz.catchphrase || ""} onBlur={e => { if(e.target.value !== userBiz.catchphrase) updateDoc(doc(db, "businesses", userBiz.id), { catchphrase: e.target.value, updatedAt: serverTimestamp() }) }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none", marginBottom: 12 }} />
                <div style={{display: 'flex', gap: 10, alignItems: 'center'}}>
                  <span style={{ fontSize: 13, color: T.muted }}>Cor da frase:</span>
                  {["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#22c55e"].map(color => (
                    <div key={color} onClick={() => updateDoc(doc(db, "businesses", userBiz.id), { catchphraseColor: color, updatedAt: serverTimestamp() })} style={{ width: 28, height: 28, borderRadius: '50%', background: color, cursor: 'pointer', border: userBiz.catchphraseColor === color ? '2px solid white' : '2px solid transparent', transition: 'all 0.2s', transform: userBiz.catchphraseColor === color ? 'scale(1.1)' : 'scale(1)' }} />
                  ))}
                </div>
             </>
          ) : (
             <div style={{ background: \`\${T.surface}\`, padding: 16, borderRadius: 12, border: \`1px dashed \${T.border}\`, color: T.muted, fontSize: 13, textAlign: "center" }}>
                ⭐ Assine um plano Pro para adicionar uma Frase de Destaque colorida junto ao seu nome.
             </div>
          )}
       </div>
    </div>
  );
}

// ─── ADMIN PANEL
`;

code = code.replace('// ─── ADMIN PANEL', components);

// Fix the undefined crashing bugs:
code = code.replace(/\(c.customTags \|\| c.tags\).length > 0/g, '(c.customTags || c.tags)?.length > 0');

// Fix Detail overlapping:
code = code.replace(/padding: "44px 20px 100px"/g, 'padding: "44px 20px 180px"');
code = code.replace(/paddingBottom: "max\\(12px, env\\(safe-area-inset-bottom\\)\\)"/g, 'paddingBottom: "max(24px, env(safe-area-inset-bottom))"');

fs.writeFileSync('src/App.tsx', code);
console.log("Components Restored!");
