const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add state in Servix
const servixDefStr = `export default function Servix() {
  const [screen, setScreen] = useState("splash");
  const [user, setUser]     = useState(null as any);
  const [tab, setTab]       = useState("home");`;

const servixDefReplace = `export default function Servix() {
  const [screen, setScreen] = useState("splash");
  const [user, setUser]     = useState(null as any);
  const [tab, setTab]       = useState("home");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");`;

code = code.replace(servixDefStr, servixDefReplace);

// Pass to Home
const runHomeStr = `<Home user={user} locationName={locationName} list={combinedList} q={q} setQ={setQ} isSearchingWeb={isSearchingWeb} cat={cat} setCat={setCat} favs={favs} fav={fav} pick={pick} onReg={() => {setTab("prof"); setTimeout(() => setModal("reg"), 50);}} onRev={()=>setModal("rev")} onLoc={()=>setModal("loc")} setTab={setTab} userBiz={userBiz} unreadChats={unreadChats} onChatClick={(c:any)=>{setTargetBooking({ id: c.bookingId, bizId: c.bizId, userId: c.userId, bizName: c.bizName }); setTab("bks");}} userMode={userMode} />`;

const runHomeReplace = runHomeStr.replace('<Home ', '<Home viewMode={viewMode} setViewMode={setViewMode} ');

code = code.replace(runHomeStr, runHomeReplace);

// Pass to Home implementation
const homeDefStr = `function Home({user,locationName,list,q,setQ,isSearchingWeb,cat,setCat,favs,fav,pick,onReg,onRev,onLoc,setTab,userBiz,unreadChats,onChatClick,userMode}: any){`;

const homeDefReplace = `function Home({user,locationName,list,q,setQ,isSearchingWeb,cat,setCat,favs,fav,pick,onReg,onRev,onLoc,setTab,userBiz,unreadChats,onChatClick,userMode,viewMode,setViewMode}: any){`;
code = code.replace(homeDefStr, homeDefReplace);

// Render toggle and adapt CSS in Home
const listTitleSearch = `<div style={{display:"flex", alignItems:"center", justifyContent: "space-between", marginBottom:16}}>
           <div style={{display:"flex", alignItems:"center", gap:12}}>
             <div style={{width: 3, height: 24, background: "#34D399", borderRadius: 4}} />
             <div>
               <div style={{color:T.cream, fontWeight:700, fontSize:18, fontFamily:FD}}>Na Plataforma</div>
               <div style={{color:T.muted, fontSize:12, marginTop:2}}>Verificados • Avaliados • Prontos para contratar</div>
             </div>
           </div>
           {isSearchingWeb && <span style={{fontSize:12,color:T.amber,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Sparkles size={12}/> Buscando na Web...</span>}
        </div>`;

const listTitleReplace = `<div style={{display:"flex", alignItems:"flex-start", justifyContent: "space-between", marginBottom:16}}>
           <div style={{display:"flex", alignItems:"center", gap:12}}>
             <div style={{width: 3, height: 24, background: "#34D399", borderRadius: 4}} />
             <div>
               <div style={{color:T.cream, fontWeight:700, fontSize:18, fontFamily:FD}}>Na Plataforma</div>
               <div style={{color:T.muted, fontSize:12, marginTop:2}}>Verificados • Prontos</div>
             </div>
           </div>
           <div style={{display:"flex", flexDirection: "column", gap: 6, alignItems: "flex-end"}}>
             <div style={{display:"flex", background:T.card, borderRadius:8, overflow:"hidden", border:\`1px solid \${T.surface}\`}}>
                <button onClick={() => setViewMode("list")} style={{padding:"6px 10px", background:viewMode==="list"?T.surface:"transparent", color:viewMode==="list"?T.amber:T.muted, border:"none", cursor:"pointer"}}><LayoutGrid size={16} style={{transform: "rotate(90deg)"}}/></button>
                <button onClick={() => setViewMode("grid")} style={{padding:"6px 10px", background:viewMode==="grid"?T.surface:"transparent", color:viewMode==="grid"?T.amber:T.muted, border:"none", cursor:"pointer"}}><LayoutGrid size={16}/></button>
             </div>
             {isSearchingWeb && <span style={{fontSize:12,color:T.amber,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Sparkles size={12}/> Buscando...</span>}
           </div>
        </div>`;

code = code.replace(listTitleSearch, listTitleReplace);

const gridMapSearch = `<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
          {list.map((c: any)=><Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}`;

const gridMapReplace = `<div style={{display:"grid",gridTemplateColumns:viewMode==="grid"?"repeat(auto-fill, minmax(150px, 1fr))":"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
          {list.map((c: any)=><Card key={c.id} c={c} fav={favs.includes(c.id)} viewMode={viewMode} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}`;
          
code = code.replace(gridMapSearch, gridMapReplace);

// Handle card
const cardDefSearch = `function Card({c,fav,onFav,onPick}: any){`;
const cardDefReplace = `function Card({c,fav,onFav,onPick,viewMode="list"}: any){`;
code = code.replace(cardDefSearch, cardDefReplace);


const cardContentSearch = `<div onClick={onPick} style={{background:T.card,borderRadius:32,cursor:"pointer",border:c.plan==="premium"?\`1px solid \${T.amberSoft}\`:\`1px solid \${T.border}\`,position:"relative",animation:"fadeUp .35s ease both", overflow: "hidden"}}>
      <div style={{position: "relative"}}>
        {c.plan==="premium" && c.bannerURL ? (
           <div style={{width: "100%", height: 100, backgroundImage: \`url(\${c.bannerURL})\`, backgroundSize: "cover", backgroundPosition: "center"}} />
        ) : null}
        {c.plan==="premium"&&<div style={{position:"absolute",top:12,right:12,background:T.amber,color:T.bg,fontSize:9,padding:"3px 9px",borderRadius:20,fontWeight:800,letterSpacing:.3}}>DESTAQUE</div>}
      </div>
      <div style={{padding: 16, marginTop: c.plan === "premium" && c.bannerURL ? -20 : 0}}>
        <div style={{display: "flex", gap: 14, alignItems: "flex-start"}}>
          <div style={{width:56,height:56,borderRadius:14,background:\`\${cat?.color || T.dim}22\`,display:"flex",alignItems:"center",justifyContent:"center",fontSize: c.photoURL ? 0 : 28, zIndex: 1, border: \`2px solid \${T.card}\`, flexShrink: 0}}>
            {IconOrImage}
          </div>
          <div style={{flex: 1, paddingBottom: 2, minWidth: 0}}>
            <h3 style={{color: T.cream, fontSize: 17, fontWeight: 800, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6, whiteSpace:"nowrap", textOverflow:"ellipsis", overflow:"hidden"}}>
              {c.name} {c.verified && <BadgeCheck size={16} color="#3b82f6" fill="#3b82f6" style={{color:"#fff"}}/>}
            </h3>
            <div style={{color: T.muted, fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 4}}><Compass size={13}/> {c.city}</div>
            
            <div style={{display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12}}>
              {displayTags.map((t, i) => (
                <span key={i} style={{background:\`\${t.color}15\`, color:t.color, fontSize:11, fontWeight:700, padding:"4px 8px", borderRadius:6, display:"flex", alignItems:"center", gap:4}}>{t.icon} {t.text}</span>
              ))}
              {c.tags?.includes("24h") && <span style={{background: "#F8717115", color: "#F87171", fontSize: 11, fontWeight: 700, padding: "4px 8px", borderRadius: 6, display: "flex", alignItems: "center", gap: 4}}><Zap size={10} color="#F87171" fill="#F87171"/> 24h</span>}
            </div>
          </div>
          <div onClick={(e)=>{e.stopPropagation();onFav();}} style={{padding:6,margin:"-6px -6px 0 0",zIndex:2,cursor:"pointer"}}>
            <Heart size={20} fill={fav ? "#EF4444" : "none"} color={fav ? "#EF4444" : T.muted} />
          </div>
        </div>
        
        {c.desc && <div style={{color: T.text, fontSize: 14, lineHeight: 1.5, marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"}}>{c.desc}</div>}
        
        <div style={{display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, paddingTop: 14, borderTop: \`1px solid \${T.surface}\`}}>
          {sourceTags.slice(0, 3).map((t: string) => (
            <span key={t} style={{background: T.surface, color: T.muted, fontSize: 11, padding: "3px 8px", borderRadius: 100}}>{t}</span>
          ))}
          {sourceTags.length > 3 && <span style={{background: T.surface, color: T.muted, fontSize: 11, padding: "3px 8px", borderRadius: 100}}>+{sourceTags.length - 3}</span>}
        </div>
      </div>
    </div>`;

const cardContentReplace = `<div onClick={onPick} style={{background:T.card,borderRadius: viewMode === "grid" ? 24 : 32,cursor:"pointer",border:c.plan==="premium"?\`1px solid \${T.amberSoft}\`:\`1px solid \${T.border}\`,position:"relative",animation:"fadeUp .35s ease both", overflow: "hidden", display: "flex", flexDirection: "column"}}>
      <div style={{position: "relative"}}>
        {c.plan==="premium" && c.bannerURL ? (
           <div style={{width: "100%", height: viewMode === "grid" ? 80 : 100, backgroundImage: \`url(\${c.bannerURL})\`, backgroundSize: "cover", backgroundPosition: "center"}} />
        ) : null}
        {c.plan==="premium"&&<div style={{position:"absolute",top:8,right:8,background:T.amber,color:T.bg,fontSize:9,padding:"3px 7px",borderRadius:20,fontWeight:800,letterSpacing:.3}}>PRO</div>}
      </div>
      
      {viewMode === "grid" ? (
        <div style={{padding: 12, marginTop: c.plan === "premium" && c.bannerURL ? -20 : 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", flex: 1}}>
          <div style={{width:50,height:50,borderRadius:14,background:\`\${cat?.color || T.dim}22\`,display:"flex",alignItems:"center",justifyContent:"center",fontSize: c.photoURL ? 0 : 24, zIndex: 1, border: \`2px solid \${T.card}\`, flexShrink: 0, marginBottom: 8}}>
            {IconOrImage}
          </div>
          <h3 style={{color: T.cream, fontSize: 15, fontWeight: 800, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 4, width: "100%", justifyContent: "center"}}>
            <span style={{whiteSpace:"nowrap", textOverflow:"ellipsis", overflow:"hidden"}}>{c.name}</span>
          </h3>
          <div style={{color: T.muted, fontSize: 11, marginBottom: 8, display: "flex", alignItems: "center", gap: 4}}><Compass size={11}/> {c.city}</div>
          
          <div style={{marginTop: "auto", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTop: \`1px solid \${T.surface}\`}}>
             <div style={{display:"flex", gap:4}}>
               {c.verified && <BadgeCheck size={14} color="#3b82f6" fill="#3b82f6" style={{color:"#fff", flexShrink:0}}/>}
               {c.tags?.includes("24h") && <span style={{color: "#F87171", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 2}}><Zap size={10} color="#F87171" fill="#F87171"/> 24h</span>}
             </div>
             <div onClick={(e)=>{e.stopPropagation();onFav();}} style={{zIndex:2,cursor:"pointer", padding: 4}}>
               <Heart size={16} fill={fav ? "#EF4444" : "none"} color={fav ? "#EF4444" : T.muted} />
             </div>
          </div>
        </div>
      ) : (
        <div style={{padding: 16, marginTop: c.plan === "premium" && c.bannerURL ? -20 : 0}}>
          <div style={{display: "flex", gap: 14, alignItems: "flex-start"}}>
            <div style={{width:56,height:56,borderRadius:14,background:\`\${cat?.color || T.dim}22\`,display:"flex",alignItems:"center",justifyContent:"center",fontSize: c.photoURL ? 0 : 28, zIndex: 1, border: \`2px solid \${T.card}\`, flexShrink: 0}}>
              {IconOrImage}
            </div>
            <div style={{flex: 1, paddingBottom: 2, minWidth: 0}}>
              <h3 style={{color: T.cream, fontSize: 17, fontWeight: 800, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6, whiteSpace:"nowrap", textOverflow:"ellipsis", overflow:"hidden"}}>
                {c.name} {c.verified && <BadgeCheck size={16} color="#3b82f6" fill="#3b82f6" style={{color:"#fff"}}/>}
              </h3>
              <div style={{color: T.muted, fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 4}}><Compass size={13}/> {c.city}</div>
              
              <div style={{display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12}}>
                {displayTags.map((t, i) => (
                  <span key={i} style={{background:\`\${t.color}15\`, color:t.color, fontSize:11, fontWeight:700, padding:"4px 8px", borderRadius:6, display:"flex", alignItems:"center", gap:4}}>{t.icon} {t.text}</span>
                ))}
                {c.tags?.includes("24h") && <span style={{background: "#F8717115", color: "#F87171", fontSize: 11, fontWeight: 700, padding: "4px 8px", borderRadius: 6, display: "flex", alignItems: "center", gap: 4}}><Zap size={10} color="#F87171" fill="#F87171"/> 24h</span>}
              </div>
            </div>
            <div onClick={(e)=>{e.stopPropagation();onFav();}} style={{padding:6,margin:"-6px -6px 0 0",zIndex:2,cursor:"pointer"}}>
              <Heart size={20} fill={fav ? "#EF4444" : "none"} color={fav ? "#EF4444" : T.muted} />
            </div>
          </div>
          
          {c.desc && <div style={{color: T.text, fontSize: 14, lineHeight: 1.5, marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"}}>{c.desc}</div>}
          
          <div style={{display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, paddingTop: 14, borderTop: \`1px solid \${T.surface}\`}}>
            {sourceTags.slice(0, 3).map((t: string) => (
              <span key={t} style={{background: T.surface, color: T.muted, fontSize: 11, padding: "3px 8px", borderRadius: 100}}>{t}</span>
            ))}
            {sourceTags.length > 3 && <span style={{background: T.surface, color: T.muted, fontSize: 11, padding: "3px 8px", borderRadius: 100}}>+{sourceTags.length - 3}</span>}
          </div>
        </div>
      )}
    </div>`;
  
code = code.replace(cardContentSearch, cardContentReplace);


fs.writeFileSync('src/App.tsx', code);
