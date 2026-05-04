const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace the HEADER section of Home
const homeHeaderSearchStr = `{/* HEADER */}
      <div style={{background:\`linear-gradient(180deg,\${T.surface} 0%,\${T.bg} 100%)\`,padding:"54px 20px 20px",position:"relative"}}>
        <div style={{position:"absolute",top:0,left:0,right:0,height:160,background:\`radial-gradient(ellipse at 50% 0%, \${T.amber}12, transparent 70%)\`,pointerEvents:"none"}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,position:"relative"}}>
          <div>
            <div onClick={onLoc} style={{color:T.muted,fontSize:12,letterSpacing:.5,display:"flex",alignItems:"center",gap:4,cursor:"pointer"}}>
              <span style={{display: "flex", color:T.amber}}><MapPin size={14} /></span> {locationName} <span style={{color:T.amber}}>▾</span>
            </div>
            <h2 style={{fontFamily:FD,color:T.cream,fontSize:22,fontWeight:700,margin:"4px 0 0",letterSpacing:-.3}}>Olá, {userMode === "biz" && userBiz?.name ? userBiz.name : (user?.name ? user.name.split(" ")[0] : (user?.email?.split('@')[0] || "Usuário"))}</h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {userBiz && (
              <button onClick={() => setTab("biz")} style={{ background: T.card, border: \`1px solid \${T.amberSoft}\`, color: T.amber, fontSize: 12, fontWeight: 700, padding: "6px 12px", borderRadius: 100, cursor: "pointer", transition: "all .2s" }}>
                Painel Empresa
              </button>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              {unreadChats?.length > 0 && (
                <div onClick={() => {
                   if (onChatClick) onChatClick(unreadChats[0]);
                }} style={{ background: T.coral, color: "#fff", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 6, animation: "notif 0.5s ease, pulse 2s infinite", cursor: "pointer", boxShadow: \`0 4px 12px \${T.coralSoft}\` }}>
                  <MessageCircle size={14} /> {unreadChats.length}
                </div>
              )}
              <div style={{ position: "relative", cursor: "pointer" }} onClick={() => setTab("prof")}>
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="User" style={{width:44,height:44,borderRadius:"50%",objectFit:"cover",boxShadow:\`0 4px 16px \${T.amberSoft}\`}} />
                ) : (
                  <div style={{width:44,height:44,borderRadius:"50%",background:\`linear-gradient(135deg,\${T.amber},\${T.coral})\`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,fontWeight:800,color:T.bg,fontFamily:FD,boxShadow:\`0 4px 16px \${T.amberSoft}\`}}>{user?.name?.[0]}</div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div style={{position:"relative"}}>
          <span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:16}}>🔍</span>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar serviços, profissionais..." style={{width:"100%",background:T.card,border:\`1px solid \${T.border}\`,borderRadius:14,padding:"13px 40px 13px 42px",color:T.text,fontSize:14,outline:"none",fontFamily:FB}}/>
          {q&&<button onClick={()=>setQ("")} style={{position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:20}}>×</button>}
        </div>
      </div>`;

const homeHeaderReplaceStr = `{/* HEADER */}
      <div style={{background:T.bg,padding:"44px 20px 20px",position:"relative"}}>
        {/* City Input */}
        <div onClick={onLoc} style={{position:"relative", marginBottom: 12, cursor:"pointer"}}>
          <input readOnly value={locationName === "Brasil" ? "" : locationName} placeholder="Cidade" style={{width:"100%",background:T.card,border:\`1px solid \${T.surface}\`,borderRadius:14,padding:"14px 16px",color:T.cream,fontSize:15,outline:"none",fontFamily:FB,cursor:"pointer"}}/>
        </div>
        
        {/* Search Input */}
        <div style={{position:"relative", marginBottom: 16}}>
          <span style={{position:"absolute",left:16,top:"50%",transform:"translateY(-50%)",fontSize:18}}>🔍</span>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar serviços, profissionais..." style={{width:"100%",background:T.card,border:\`1px solid \${T.surface}\`,borderRadius:14,padding:"14px 40px 14px 46px",color:T.cream,fontSize:15,outline:"none",fontFamily:FB}}/>
          {q&&<button onClick={()=>setQ("")} style={{position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:20}}>×</button>}
        </div>
        
        {/* CATEGORIES CHIPS (from image) */}
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {CATS.filter(c => c.id !== "online" && c.id !== "aulas" && c.id !== "seguranca").map(c=>(
             <button key={c.id} onClick={()=>setCat(cat===c.id?null:c.id)} style={{background:cat===c.id?\`\${c.color}22\`:"transparent", border:\`1px solid \${cat===c.id?c.color:T.surface}\`, color:cat===c.id?c.color:T.muted, padding:"6px 14px", borderRadius:100, fontSize:13, fontWeight:600, cursor:"pointer", transition:"all 0.2s"}}>
               {c.label}
             </button>
          ))}
        </div>
      </div>`;

code = code.replace(homeHeaderSearchStr, homeHeaderReplaceStr);

// Now the sub-header
const listHeaderSearchStr = `{/* LIST */}
      <div style={{padding:"0 20px"}}>
        <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:14,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span>{cat?CATS.find(c=>c.id===cat)?.label:"Todos os Serviços"} <span style={{color:T.muted,fontWeight:400,fontSize:13,fontFamily:FB}}>({list.length})</span></span>
          {isSearchingWeb && <span style={{fontSize:12,color:T.amber,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Sparkles size={12}/> Buscando na Web...</span>}
        </div>`;

const platformBizes = list.filter(c => !c.isWeb).length;
const webBizes = list.filter(c => c.isWeb).length;

const listHeaderReplaceStr = `{/* LIST */}
      <div style={{padding:"0 20px", marginTop: 8}}>
        {/* Mockup filter badges */}
        <div style={{display:"flex", gap:10, marginBottom:24, overflowX:"auto", paddingBottom:4}}>
           <div style={{background:"#064E3B", border:"1px solid #059669", color:"#34D399", padding:"6px 14px", borderRadius:100, fontSize:12, fontWeight:700, whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:4}}>
             <CheckCircle size={12}/> {list.filter((c:any)=>!c.isWeb).length} na plataforma
           </div>
           <div style={{background:"#451A03", border:"1px solid #D97706", color:"#FBBF24", padding:"6px 14px", borderRadius:100, fontSize:12, fontWeight:700, whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:4}}>
             <Globe size={12}/> {list.filter((c:any)=>c.isWeb).length} no Google
           </div>
           <div style={{background:"#1F2937", border:"1px solid #374151", color:"#9CA3AF", padding:"6px 14px", borderRadius:100, fontSize:12, fontWeight:700, whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:4}}>
             <Zap size={12} color="#FBBF24"/> 14ms
           </div>
        </div>

        <div style={{display:"flex", alignItems:"center", gap:12, marginBottom:16}}>
           <div style={{width: 3, height: 24, background: "#34D399", borderRadius: 4}} />
           <div>
             <div style={{color:T.cream, fontWeight:700, fontSize:18, fontFamily:FD}}>Na Plataforma</div>
             <div style={{color:T.muted, fontSize:12, marginTop:2}}>Verificados • Avaliados • Prontos para contratar</div>
           </div>
        </div>`;

code = code.replace(listHeaderSearchStr, listHeaderReplaceStr);

// We need to hide the old cats and promo stuff
const catsSearchStr = `{/* CATS */}
      <div style={{padding:"0 20px 18px"}}>
        <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:12}}>Categorias</div>
        <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
          <Chip active={!cat} color={T.amber} onClick={()=>setCat(null)}><span style={{display: "flex", alignItems: "center", gap: 4}}><Sparkles size={14} /> Todos</span></Chip>
          {CATS.map(c=><Chip key={c.id} active={cat===c.id} color={c.color} onClick={()=>setCat(cat===c.id?null:c.id)}>{c.icon} {c.label}</Chip>)}
        </div>
      </div>`;
code = code.replace(catsSearchStr, "");

const promoSearchStr = `{/* PROMO */}
      <div onClick={onReg} style={{margin:"0 20px 20px",background:\`linear-gradient(135deg,\${T.amber} 0%,\${T.coral} 100%)\`,borderRadius:18,padding:"16px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:14,boxShadow:\`0 8px 32px \${T.amberSoft}\`, animation: "fadeUp .5s ease" }}>
        <span style={{color: T.cream, filter:"drop-shadow(0 2px 8px rgba(0,0,0,0.3))"}}><Rocket size={32} /></span>
        <div style={{flex:1}}>
          <div style={{color:T.bg,fontWeight:800,fontSize:14,fontFamily:FD}}>Quer aumentar suas vendas?</div>
          <div style={{color:"rgba(18,16,14,0.65)",fontSize:12}}>Cadastre sua empresa e alcance milhares de clientes</div>
        </div>
        <span style={{color:T.bg,fontSize:20,fontWeight:800}}>→</span>
      </div>`;
code = code.replace(promoSearchStr, "");

fs.writeFileSync('src/App.tsx', code);
