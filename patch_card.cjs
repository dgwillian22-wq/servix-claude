const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. In config: Add inputs for catchphrase and tags
const configEndMarker = `                 <div style={{ marginTop: 24 }}>
                   <div style={{ color: T.muted, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>REDES SOCIAIS / SITES</div>`;

const newConfigFields = `
                 {/* Frase de Efeito (Apenas Premium/Basic) */}
                 <div style={{ marginTop: 24 }}>
                   <div style={{ color: T.muted, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>FRASE DE DESTAQUE</div>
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

                 <div style={{ marginTop: 24 }}>
                   <div style={{ color: T.muted, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>TAGS DE SERVIÇOS (Tela Inicial)</div>
                   <input placeholder="Separe as tags por vírgula. Ex: Consultoria, Reformas..." defaultValue={userBiz.customTags?.join(', ') || ""} onBlur={e => { 
                     const tagsArr = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                     updateDoc(doc(db, "businesses", userBiz.id), { customTags: tagsArr, updatedAt: serverTimestamp() }) 
                   }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: \`1px solid \${T.border}\`, color: T.cream, fontSize: 15, outline: "none" }} />
                   <div style={{ fontSize: 12, color: T.muted, marginTop: 8, lineHeight: 1.4 }}>
                      As tags aparecem abaixo do seu nome na tela inicial (máximo de 4).<br/>
                      Dica: No plano Premium, a primeira tag pode ser o seu WhatsApp em verde se você preencheu o telefone no seu perfil.
                   </div>
                 </div>

                 <div style={{ marginTop: 24 }}>
                   <div style={{ color: T.muted, fontSize: 12, marginBottom: 8, fontWeight: 600 }}>REDES SOCIAIS / SITES</div>`;

code = code.replace(configEndMarker, newConfigFields);

// 2. In function Card: show tags and catchphrase
const cardStart = code.indexOf('function Card({c,fav,onFav,onPick}: any){');
const cardEnd = code.indexOf('// ─── ADMIN');

if (cardStart === -1 || cardEnd === -1) {
  console.log("Card function not found");
  process.exit(1);
}

const newCardCode = `function Card({c,fav,onFav,onPick}: any){
  const cat=CATS.find(x=>x.id===c.cat);
  const IconOrImage = c.photoURL ? (
    <img src={c.photoURL} alt="Logo" style={{width:"100%",height:"100%",borderRadius:14,objectFit:"cover"}} />
  ) : (
    c.icon || cat?.icon || "💼"
  );

  const TAG_COLORS = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#F472B6", "#14B8A6", "#FB923C"];
  const displayTags = [];
  if (c.plan === "premium" && c.phone) {
    displayTags.push({ text: \`💬 \${c.phone}\`, color: "#22c55e" });
  }
  const sourceTags = c.customTags && c.customTags.length > 0 ? c.customTags : c.tags || [];
  for (let i = 0; i < sourceTags.length; i++) {
    if (displayTags.length >= 4) break;
    const t = sourceTags[i];
    if (!displayTags.find(x => x.text === t)) {
      displayTags.push({ text: t, color: TAG_COLORS[displayTags.length % TAG_COLORS.length] });
    }
  }

  return(
    <div onClick={onPick} style={{background:T.card,borderRadius:32,cursor:"pointer",border:c.plan==="premium"?\`1px solid \${T.amber}44\`:\`1px solid \${T.border}\`,position:"relative",animation:"fadeUp .35s ease both", overflow: "hidden"}}>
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
            <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6}}>
              {c.name}
              {c.plan==="premium" && <span title="Empresa Classificada Premium">🏆</span>}
            </h3>
            {c.plan !== "free" && c.catchphrase && (
              <div style={{color: c.catchphraseColor || T.amber, fontSize: 13, fontWeight: 700, marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>
                {c.catchphrase}
              </div>
            )}
            <p style={{color: T.muted, fontSize: 12, margin: "0 0 10px", display: "flex", alignItems: "center", gap: 6, opacity: 0.8}}>
              {cat?.label || c.cat} • {c.city || "Nacional"}
            </p>
            {/* Tags na Home */}
            <div style={{display: "flex", flexWrap: "wrap", gap: 6}}>
               {displayTags.map((tag, i) => (
                 <span key={i} style={{ background: \`\${tag.color}15\`, border: \`1px solid \${tag.color}40\`, color: tag.color, padding: "4px 8px", borderRadius: 8, fontSize: 11, fontWeight: 600 }}>
                    {tag.text}
                 </span>
               ))}
            </div>
          </div>
        </div>
        <div style={{display: "flex", alignItems: "center", gap: 8, marginTop: 12}}>
          <span style={{color: T.amber, fontSize: 13, fontWeight: 700}}>★ {c.rating || 0}</span>
          <span style={{color: T.dim, fontSize: 11}}>({c.revCount || c.rev || 0} aval.)</span>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN
`;

code = code.slice(0, cardStart) + newCardCode + code.slice(cardEnd + 12); // +12 to skip '// ─── ADMIN'

// 3. Match Detail catchphrase
const catchPhraseDetailStart = code.indexOf('<div style={{ color: T.amber, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>');
if (catchPhraseDetailStart !== -1) {
    const replacement = `{(c.plan !== 'free' && c.catchphrase) && (
              <div style={{ color: c.catchphraseColor || T.amber, fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                 ✨ {c.catchphrase}
              </div>
           )}`;
    const catchPhraseDetailEnd = code.indexOf('</div>', catchPhraseDetailStart) + 6;
    code = code.slice(0, catchPhraseDetailStart) + replacement + code.slice(catchPhraseDetailEnd);
}

// Also update Detail tags to use customTags if available
const detailTagsStart = code.indexOf('c.tags.map((t: string, i: number)');
if(detailTagsStart !== -1) {
    code = code.replace(/\{c\.tags && c\.tags\.length > 0 \? \(/, `{(c.customTags || c.tags) && (c.customTags || c.tags).length > 0 ? (`);
    code = code.replace(/c\.tags\.map\(\(t: string, i: number\)/, `(c.customTags || c.tags).map((t: string, i: number)`);
}

fs.writeFileSync('src/App.tsx', code);
console.log("Success");
