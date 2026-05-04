const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const sosStart = content.indexOf('// ─── SOS / URGÊNCIA ───────────────────────────────────────────');
if (sosStart === -1) { console.error('SOS start not found'); process.exit(1); }

const navStart = content.indexOf('// ─── NAV ───────────────────────────────────────────────────────');
if (navStart === -1) { console.error('NAV start not found'); process.exit(1); }

const newRadar = `// ─── RADAR & SOS ──────────────────────────────────────────────────
function Radar({ user, businesses, setTab, toast, radarReqs, userMode }: any) {
  const [view, setView] = useState(userMode === "biz" ? "pro" : "client");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Outros");
  const [isSOS, setIsSOS] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [success, setSuccess] = useState(false);
  const [propState, setPropState] = useState<any>({}); 

  const myBiz = businesses.find((b:any) => b.ownerId === user?.uid);
  const isPro = !!myBiz;
  const isPremium = myBiz?.plan === "premium";

  const handlePost = async () => {
     if(!desc) return toast("Descreva o que precisa.", "err");
     if (isSOS && (!address || !phone)) return toast("Endereço e Contato são origatórios no SOS.", "err");
     try {
       await addDoc(collection(db, "radar_requests"), {
         userId: user?.uid,
         userName: user?.displayName || user?.name || "Usuário",
         desc,
         cat: category,
         isSOS,
         address,
         phone,
         status: "Aberto",
         proposals: [],
         createdAt: serverTimestamp()
       });
       setSuccess(true);
       setDesc("");
       setAddress("");
       setPhone("");
       setIsSOS(false);
       setTimeout(() => setSuccess(false), 4000);
       toast(isSOS ? "SOS ONDEMAND ATIVADO! Socorristas a caminho!" : "Pedido transmitido!");
     } catch(e) {
       toast("Erro ao postar. Tente novamente.", "err");
     }
  };

  const submitProposal = async (req: any) => {
     const price = propState[req.id]?.price;
     const msg = propState[req.id]?.msg;
     if(!price || !msg) return toast("Preencha valor e estimativa de tempo.", "err");
     try {
       const proposal = {
         bizId: myBiz.id,
         bizName: myBiz.name,
         price,
         msg,
         status: "Pendente"
       };
       await updateDoc(doc(db, "radar_requests", req.id), {
         proposals: arrayUnion(proposal)
       });
       toast("Proposta enviada!");
       setPropState({ ...propState, [req.id]: { ...propState[req.id], open: false } });
     } catch(e) {
       toast("Erro ao enviar.", "err");
     }
  };

  const acceptProposal = async (reqId: string, prop: any) => {
     if(!window.confirm(\`Deseja aceitar o serviço de \${prop.bizName} por \${prop.price}?\`)) return;
     try {
       await updateDoc(doc(db, "radar_requests", reqId), {
         status: "Fechado",
         winner: prop.bizName
       });
       toast("Proposta aceita! O prestador foi notificado.");
     } catch(e) {
       toast("Erro ao aceitar.", "err");
     }
  };

  const myReqs = radarReqs.filter((r:any) => r.userId === user?.uid);
  const othersReqs = radarReqs.filter((r:any) => r.userId !== user?.uid && r.status === "Aberto");

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 20, paddingBottom: 100 }}>
       <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20}}>
         <h2 style={{color:isSOS?T.coral:T.amber, fontSize:22, fontWeight:800, margin:0, display:"flex", alignItems:"center", gap:8}}>
           {isSOS ? <AlertTriangle size={24}/> : <Activity size={24}/>} {isSOS ? 'Emergência' : 'Radar'}
         </h2>
         {isPro && (
           <div style={{display:"flex", background:T.surface, borderRadius: 8, overflow:"hidden", border:\`1px solid \${T.border}\`}}>
              <div onClick={()=>setView("client")} style={{padding:"6px 16px", background:view==="client"?T.dim:"transparent", color:view==="client"?T.cream:T.muted, fontSize:13, fontWeight:700, cursor:"pointer"}}>Pedir</div>
              <div onClick={()=>setView("pro")} style={{padding:"6px 16px", background:view==="pro"?T.dim:"transparent", color:view==="pro"?T.amber:T.muted, fontSize:13, fontWeight:700, cursor:"pointer"}}>Disputar</div>
           </div>
         )}
       </div>

       {view === "client" ? (
         <>
           <div style={{background:T.card, padding:20, borderRadius:16, border:\`1px solid \${isSOS ? T.coral : T.border}\`, marginBottom:24, boxShadow: isSOS ? \`0 0 30px \${T.coral}15\` : "none", transition: "all 0.3s"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 16}}>
                 <div style={{color:T.cream, fontSize:16, fontWeight:700}}>Novo Pedido</div>
                 <button onClick={()=>setIsSOS(!isSOS)} style={{background: isSOS ? T.coral : T.surface, color: isSOS ? "#fff" : T.text, border: isSOS ? "none" : \`1px solid \${T.border}\`, padding:"6px 12px", borderRadius:20, fontSize:12, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap: 6, animation: isSOS ? "pulsate 1.5s infinite" : "none"}}>
                    <Zap size={14} fill={isSOS ? "#fff" : "transparent"} /> MODO SOS
                 </button>
              </div>

              {isSOS && <div style={{color:T.coral, fontSize:13, marginBottom:16, fontWeight:600}}><AlertTriangle size={14}/> Profissionais Premium da região serão ativados IMEDIATAMENTE.</div>}

              <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder={isSOS ? "Qual a urgência? Ex: Vazamento grave, porta travou..." : "Ex: Preciso de uma diarista até sexta..."} style={{width:"100%", background:T.surface, border:\`1px solid \${T.border}\`, padding:16, borderRadius:12, color:T.cream, outline:"none", minHeight:90, resize:"none", marginBottom:12}} />
              <select value={category} onChange={e=>setCategory(e.target.value)} style={{width:"100%", background:T.surface, border:\`1px solid \${T.border}\`, padding:12, borderRadius:12, color:T.cream, outline:"none", marginBottom:16}}>
                 <option>Encanador</option>
                 <option>Eletricista</option>
                 <option>Chaveiro</option>
                 <option>Pintor</option>
                 <option>Outros</option>
              </select>

              {isSOS && (
                 <div style={{display:"flex", flexDirection:"column", gap:12, marginBottom:16}}>
                   <input type="text" placeholder="Seu Endereço Completo" value={address} onChange={e=>setAddress(e.target.value)} style={{width:"100%", background:T.surface, border:\`1px solid \${T.border}\`, padding:14, borderRadius:12, color:T.cream, outline:"none"}} />
                   <input type="text" placeholder="Seu WhatsApp" value={phone} onChange={e=>setPhone(e.target.value)} style={{width:"100%", background:T.surface, border:\`1px solid \${T.border}\`, padding:14, borderRadius:12, color:T.cream, outline:"none"}} />
                 </div>
              )}

              <button disabled={!desc} onClick={handlePost} style={{width:"100%", background: isSOS ? T.coral : (desc?T.amber:T.dim), color:desc?"#000":"#666", padding:"16px", borderRadius:12, border:"none", fontWeight:800, fontSize:15, cursor:desc?"pointer":"not-allowed", display:"flex", justifyContent:"center", gap:6, alignItems:"center"}}>{isSOS ? "ACIONAR SOS EMERGÊNCIA" : "Transmitir no Radar"}</button>
           </div>

           <h3 style={{color:T.cream, fontSize:16, fontWeight:700, marginBottom:16}}>Meus Pedidos & Orçamentos</h3>
           {myReqs.map((r:any) => (
             <div key={r.id} style={{background:T.surface, padding:20, borderRadius:16, border:\`1px solid \${r.isSOS ? T.coral : T.border}\`, marginBottom:16}}>
               <div style={{display:"flex", justifyContent:"space-between", marginBottom:8}}>
                 <div style={{background: r.isSOS ? T.coral : T.amberSoft, color: r.isSOS ? "#fff" : T.amber, padding:"4px 10px", borderRadius:8, fontSize:11, fontWeight:800}}>{r.isSOS ? 'SOS EMERGÊNCIA' : r.cat}</div>
                 <div style={{color:r.status==="Aberto"?"#34D399":T.muted, fontSize:12, fontWeight:700}}>{r.status}</div>
               </div>
               <div style={{color:T.cream, fontSize:15, marginBottom:16}}>{r.desc}</div>
               
               {r.winner && <div style={{background:\`\${T.green}15\`, padding:12, borderRadius:8, color:T.green, fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:6, marginBottom:12}}><CheckCircle size={16}/> Fechado com {r.winner}</div>}

               {r.proposals && r.proposals.length > 0 && r.status === "Aberto" && (
                 <div>
                   <h4 style={{fontSize:13, color:T.muted, marginBottom:8}}>Propostas recebidas ({r.proposals.length})</h4>
                   <div style={{display:"flex", flexDirection:"column", gap:8}}>
                     {r.proposals.map((p:any, i:number) => (
                       <div key={i} style={{background:T.card, border:\`1px solid \${T.border}\`, padding:12, borderRadius:12}}>
                          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4}}>
                            <div style={{color:T.cream, fontWeight:700, fontSize:14}}>{p.bizName}</div>
                            <div style={{color:T.amber, fontWeight:800}}>{p.price}</div>
                          </div>
                          <div style={{color:T.muted, fontSize:13, marginBottom:12}}>{p.msg}</div>
                          <button onClick={()=>acceptProposal(r.id, p)} style={{background:T.green, color:"#fff", padding:"8px", width:"100%", borderRadius:8, border:"none", fontWeight:700, cursor:"pointer"}}>Aceitar Proposta de {p.price}</button>
                       </div>
                     ))}
                   </div>
                 </div>
               )}
             </div>
           ))}
           {myReqs.length === 0 && <div style={{color:T.muted, fontSize:13, textAlign:"center", padding:20, background:T.surface, borderRadius:12}}>Você não tem pedidos ativos.</div>}
         </>
       ) : (
         <>
           <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20}}>
             <div style={{background:T.card, padding:16, borderRadius:12, border:\`1px solid \${T.border}\`, textAlign:"center"}}>
               <div style={{fontSize:24, color:T.cream, fontWeight:900}}>{othersReqs.filter((r:any) => !r.isSOS).length}</div>
               <div style={{fontSize:12, color:T.muted}}>Leads Radar</div>
             </div>
             <div style={{background:T.card, padding:16, borderRadius:12, border:\`1px solid \${T.coral}\`, textAlign:"center", boxShadow: \`0 4px 15px \${T.coral}15\`}}>
               <div style={{fontSize:24, color:T.coral, fontWeight:900, animation:othersReqs.filter((r:any) => r.isSOS).length>0?'pulsate 1.5s infinite':'none'}}>{othersReqs.filter((r:any) => r.isSOS).length}</div>
               <div style={{fontSize:12, color:T.coral}}>Sinais SOS</div>
             </div>
           </div>

           {othersReqs.sort((a:any, b:any) => (b.isSOS?1:0) - (a.isSOS?1:0)).map((r:any) => {
             const canViewSOS = !r.isSOS || isPremium;
             const isSOS = r.isSOS;

             return (
               <div key={r.id} style={{background:T.card, padding:20, borderRadius:16, border:\`1px solid \${isSOS ? T.coral : T.border}\`, marginBottom:16}}>
                 <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12}}>
                    <div style={{display:"flex", alignItems:"center", gap:8}}>
                       <div style={{width:32, height:32, background:T.surface, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", color: isSOS ? T.coral : T.amber, fontWeight:700, fontSize:14}}>{r.userName?.[0] || "U"}</div>
                       <div>
                         <div style={{color:T.cream, fontSize:14, fontWeight:700}}>{r.userName || "Usuário"}</div>
                         <div style={{color:T.muted, fontSize:11}}>Agora mesmo</div>
                       </div>
                    </div>
                    {isSOS ? (
                      <div style={{background:T.coral, color:"#fff", padding:"4px 8px", borderRadius:6, fontSize:10, fontWeight:900, animation: "pulsate 1.5s infinite"}}>EMERGÊNCIA</div>
                    ) : (
                      <div style={{background:T.surface, color:T.amber, padding:"4px 8px", borderRadius:6, fontSize:10, fontWeight:700}}>{r.cat}</div>
                    )}
                 </div>
                 
                 {!canViewSOS ? (
                    <div style={{background:T.surface, padding:20, borderRadius:12, textAlign:"center"}}>
                       <Lock size={24} color={T.coral} style={{marginBottom:8, margin:"0 auto"}}/>
                       <div style={{color:T.cream, fontSize:14, fontWeight:700, marginBottom:4}}>Sinal de Socorro Blindado</div>
                       <div style={{color:T.muted, fontSize:12, marginBottom:16}}>Apenas empresas Premium podem atender chamados de urgência (SOS).</div>
                       <button onClick={()=>setTab("biz")} style={{background:T.coral, color:"#fff", padding:"8px 16px", borderRadius:8, border:"none", fontWeight:700, cursor:"pointer"}}>Fazer Upgrade</button>
                    </div>
                 ) : (
                    <>
                       <div style={{color:T.cream, fontSize:15, marginBottom:isSOS ? 8 : 16}}>{r.desc}</div>
                       {isSOS && (
                          <div style={{background:\`\${T.coral}15\`, padding:12, borderRadius:8, marginBottom:16}}>
                             <div style={{color:T.coral, fontSize:13, fontWeight:700, marginBottom:4, display:"flex", alignItems:"center", gap:4}}><MapPin size={14}/> {r.address || "Endereço não informado"}</div>
                             <div style={{color:T.cream, fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:4}}><Phone size={14}/> {r.phone || "Contato não informado"}</div>
                          </div>
                       )}

                       {propState[r.id]?.open ? (
                          <div style={{background:T.surface, padding:16, borderRadius:12}}>
                             <h4 style={{margin:"0 0 12px 0", color:T.cream, fontSize:14}}>Nova Proposta</h4>
                             <input placeholder="Ex: R$ 150,00 ou A Combinar" value={propState[r.id]?.price||""} onChange={e=>setPropState({...propState, [r.id]: {...propState[r.id], price: e.target.value}})} style={{width:"100%", padding:12, borderRadius:8, border:\`1px solid \${T.border}\`, background:T.bg, color:T.cream, outline:"none", marginBottom:8, fontSize:13}} />
                             <input placeholder="Ex: Chego em 10 min" value={propState[r.id]?.msg||""} onChange={e=>setPropState({...propState, [r.id]: {...propState[r.id], msg: e.target.value}})} style={{width:"100%", padding:12, borderRadius:8, border:\`1px solid \${T.border}\`, background:T.bg, color:T.cream, outline:"none", marginBottom:12, fontSize:13}} />
                             <div style={{display:"flex", gap:8}}>
                               <button onClick={()=>setPropState({...propState, [r.id]: {open:false}})} style={{flex:1, padding:"12px", background:T.dim, color:T.text, border:"none", borderRadius:8, cursor:"pointer", fontWeight:600}}>Cancelar</button>
                               <button onClick={()=>submitProposal(r)} style={{flex:1, padding:"12px", background:T.amber, color:"#000", border:"none", borderRadius:8, cursor:"pointer", fontWeight:700}}>Enviar Proposta</button>
                             </div>
                          </div>
                       ) : (
                          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                            <div style={{color:T.muted, fontSize:12, fontWeight:600}}>{r.proposals?.length || 0} na disputa</div>
                            {r.proposals?.some((p:any) => p.bizId === myBiz.id) ? (
                               <div style={{color:"#34D399", fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:4}}><CheckCircle size={14}/> Proposta Enviada</div>
                            ) : (
                               <button onClick={()=>setPropState({...propState, [r.id]: {open:true}})} style={{background:isSOS?T.coral:T.amber, color:isSOS?"#fff":"#000", fontWeight:800, padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontSize:13}}>Fazer Proposta</button>
                            )}
                          </div>
                       )}
                    </>
                 )}
               </div>
             );
           })}
           {othersReqs.length === 0 && <div style={{textAlign:"center", color:T.muted, padding:40, background:T.surface, borderRadius: 16, border:\`1px dashed \${T.border}\`}}>Aguardando novos chamados de clientes...</div>}
         </>
       )}
    </motion.div>
  );
}
\n`;

content = content.substring(0, sosStart) + newRadar + content.substring(navStart);
fs.writeFileSync('src/App.tsx', content);

console.log("Replaced successfully!");
