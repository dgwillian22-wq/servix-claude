import React, { useState, useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform, useAnimation, PanInfo, AnimatePresence } from "motion/react";
import { LogOut } from "lucide-react";
import "./SwipeApp.css";

const PROVIDERS = [
  { id:"1", name:"João Silva", age:34, emoji:"⚡", image:"https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop", bg:"#1a1a2e", service:"Eletricista", dist:"0.8km", rating:"4.97", jobs:312, tags:["NR-10","Certificado","Urgência"], compat:96, color:"#4DBBFF", bio:"Eletricista há 12 anos, especialista em instalações residenciais e comerciais." },
  { id:"2", name:"Ana Moura", age:29, emoji:"✨", image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=600&fit=crop", bg:"#1a2a1e", service:"Personal Shopper", dist:"1.2km", rating:"4.98", jobs:287, tags:["Moda","Plus size","Premium"], compat:93, color:"#FF4488", bio:"Consultora de moda e personal shopper. Transformo looks e auto-estima!" },
  { id:"3", name:"Carlos Neto", age:41, emoji:"🔧", image:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=600&fit=crop", bg:"#2a1a1a", service:"Encanador", dist:"2.1km", rating:"4.92", jobs:445, tags:["Hidráulica","Gás","Obra"], compat:88, color:"#FF8C00", bio:"Encanador master com 15 anos de experiência. Atendo emergências 24h." },
  { id:"4", name:"Fernanda Lima", age:26, emoji:"🌿", image:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=600&fit=crop", bg:"#1e2a1a", service:"Faxineira Eco", dist:"0.5km", rating:"4.95", jobs:203, tags:["Eco","Pontual","Confiável"], compat:91, color:"#1ADB88", bio:"Limpeza profissional com produtos 100% sustentáveis. Ambiente limpo e verde!" },
  { id:"5", name:"Rodrigo Costa", age:37, emoji:"🎨", image:"https://images.unsplash.com/photo-1521119989659-a83eee488004?w=400&h=600&fit=crop", bg:"#2a1a2a", service:"Pintor Profissional", dist:"3.4km", rating:"4.89", jobs:178, tags:["Textura","Grafiato","Decoração"], compat:79, color:"#C084FC", bio:"Pintor decorador especializado em texturas e efeitos especiais para ambientes." },
  { id:"6", name:"Bianca Torres", age:31, emoji:"💻", image:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=600&fit=crop", bg:"#1a1e2a", service:"Técnica em TI", dist:"1.8km", rating:"4.96", jobs:321, tags:["Redes","PC","Câmeras"], compat:87, color:"#38BDF8", bio:"Suporte técnico residencial e empresarial. Manutenção de redes, câmeras e PCs." },
];

const INITIAL_LIKES = [
  { name:"Lucas M.",   emoji:"🔨", bg:"#2a1a1a", blur:true  },
  { name:"Patrícia S.",emoji:"💆", bg:"#1a2a2a", blur:false },
  { name:"Roberto A.", emoji:"🌱", bg:"#1a2a1a", blur:true  },
  { name:"Camila P.",  emoji:"🎭", bg:"#2a1a2a", blur:true  },
  { name:"Marcelo V.", emoji:"🚗", bg:"#1a1a2a", blur:true  },
  { name:"Sophia L.",  emoji:"🍕", bg:"#2a2a1a", blur:false },
];

const INITIAL_MATCHES = [
  { id:1, name:"João Silva",  image:"https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&h=100&fit=crop", bg:"#1a1a2e", online:true,  time:"2min",  msg:"Oi! Vi que você precisa de um eletricista.", unread:2 },
  { id:2, name:"Fernanda Lima", image:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop", bg:"#1e2a1a", online:true,  time:"1h",   msg:"Tenho horário amanhã às 9h, fica bom?", unread:1 },
  { id:4, name:"Ana Moura",  image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop", bg:"#1a2a1e", online:true,  time:"ontem", msg:"Que bom que gostou! Até sábado então 🎉", unread:0 },
];

function Card({ provider, isFront, onSwipe, index }: any) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-15, 15]);
  const handleEnd = (e: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 100) {
      if (info.offset.x > 0) onSwipe("like", provider);
      else onSwipe("nope", provider);
    } else if (info.offset.y < -100 && Math.abs(info.offset.x) < 80) {
      onSwipe("super", provider);
    }
  };

  const scale = React.useMemo(() => {
    if (index === 0) return 1;
    if (index === 1) return 0.96;
    if (index === 2) return 0.92;
    return 0.9;
  }, [index]);

  const translateY = React.useMemo(() => {
    if (index === 0) return 0;
    if (index === 1) return 10;
    if (index === 2) return 20;
    return 30;
  }, [index]);

  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-20, -100], [0, 1]);
  const superOpacity = useTransform(y, [-20, -100], [0, 1]);

  return (
    <motion.div
      style={{
        position: 'absolute',
        width: '100%',
        height: '100%',
        zIndex: 10 - index,
        x: isFront ? x : 0,
        y: isFront ? y : translateY,
        rotate: isFront ? rotate : 0,
        scale: isFront ? 1 : scale,
        filter: isFront ? 'none' : `brightness(${1 - index * 0.15})`
      }}
      drag={isFront ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={handleEnd}
      className="scard"
      whileTap={isFront ? { cursor: 'grabbing' } : {}}
      transition={isFront ? { type: "spring", stiffness: 300, damping: 20 } : { duration: 0.2 }}
    >
      <div className="card-photo">
        <div className="card-photo-bg" style={{background: provider.bg}}></div>
        <div style={{width:'100%', height:'100%', background: provider.bg, display:'flex', alignItems:'center', justifyContent:'center'}}>
          {provider.image ? (
            <img src={provider.image} style={{width:'100%', height:'100%', objectFit:'cover'}} alt={provider.name} />
          ) : (
            <div className="card-emoji">{provider.emoji}</div>
          )}
        </div>
        <div className="card-photo-bottom"></div>
        <div className="card-compat">⚡ {provider.compat}%</div>
        
        {isFront && (
          <>
            <motion.div className="stamp stamp-like" style={{ opacity: likeOpacity }}>CURTIR</motion.div>
            <motion.div className="stamp stamp-nope" style={{ opacity: nopeOpacity }}>NOPE</motion.div>
            <motion.div className="stamp stamp-super" style={{ opacity: superOpacity }}>⭐ SUPER</motion.div>
          </>
        )}
      </div>
      <div className="card-info2">
        <div className="card-name-row">
          <div className="card-name">{provider.name}</div>
          <div className="card-age">{provider.age}</div>
          <div className="card-verified">✅</div>
        </div>
        <div className="card-sub">🔧 {provider.service} &nbsp;·&nbsp; 📍 {provider.dist} &nbsp;·&nbsp; ⭐ {provider.rating}</div>
        <div className="card-tags">{provider.tags.map((t: string) => <span key={t} className="ctag">{t}</span>)}</div>
        <div style={{marginTop:10, fontSize:12, color: "rgba(255,255,255,0.6)", lineHeight: 1.5}}>{provider.bio}</div>
      </div>
    </motion.div>
  );
}

export default function SwipeApp({ user, onLogout }: any) {
  const [tab, setTab] = useState("discover");
  const [cards, setCards] = useState([...PROVIDERS]);
  const [showMatch, setShowMatch] = useState<any>(null);
  const [activeChat, setActiveChat] = useState<number | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [matches, setMatches] = useState([...INITIAL_MATCHES]);
  const [chatMsg, setChatMsg] = useState("");

  const handleSwipe = (action: string, provider: any) => {
    setCards(prev => prev.slice(1));
    if (action === "like" && Math.random() < 0.6) {
      setTimeout(() => setShowMatch(provider), 300);
      setMatches(prev => [{...provider, id: Date.now(), msg: "Deu match!", unread:0, online:true, time:"agora"}, ...prev]);
    } else if (action === "super") {
      setTimeout(() => setShowMatch(provider), 300);
      setMatches(prev => [{...provider, id: Date.now(), msg: "Deu match!", unread:0, online:true, time:"agora"}, ...prev]);
    }
  };

  const popCard = () => {
    if (cards.length > 0) handleSwipe("nope", cards[0]);
  };

  const navItem = (id: string, icon: any, label: string) => (
    <button className={`nav-item ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
      {icon}
      <span>{label}</span>
      {id === "matches" && matches.some(m => m.unread > 0) && <div className="badge">{matches.reduce((a,c) => a + (c.unread||0), 0)}</div>}
    </button>
  );

  return (
    <div className="swipe-app-container">
      <div className="sascreens">
        {/* DISCOVER */}
        <div className={`sascreen ${tab === 'discover' ? 'active' : ''}`} id="sadiscover">
          <div className="satopbar">
            <div className="satopbar-icon" onClick={() => setFilterOpen(true)}>⚙️</div>
            <div className="satopbar-logo">SwipeServ</div>
            <div className="satopbar-icons">
              <div className="satopbar-icon">🔔</div>
            </div>
          </div>
          <div className="card-area">
            <div className="card-stack">
              <AnimatePresence>
                {cards.slice(0, 3).map((p, i) => (
                   <Card key={p.id} provider={p} isFront={i === 0} index={i} onSwipe={handleSwipe} />
                )).reverse()}
              </AnimatePresence>
              {cards.length === 0 && (
                <div className="empty-state">
                  <div className="emoji">🎉</div>
                  <h3>Você viu todo mundo!</h3>
                  <p>Amplie seus filtros para mais prestadores.</p>
                  <button onClick={() => setCards([...PROVIDERS])}>Recarregar</button>
                </div>
              )}
            </div>
          </div>
          <div className="saactions">
            <button className="act-btn sm nope" onClick={() => setCards([PROVIDERS[PROVIDERS.length-1], ...cards])}>⏪</button>
            <button className="act-btn lg nope" onClick={popCard}>❌</button>
            <button className="act-btn lg super" onClick={() => cards.length && handleSwipe("super", cards[0])}>⭐</button>
            <button className="act-btn lg like" onClick={() => cards.length && handleSwipe("like", cards[0])}>💚</button>
            <button className="act-btn sm boost" onClick={() => alert("Boost!")}>⚡</button>
          </div>
        </div>

        {/* LIKES */}
        <div className={`sascreen ${tab === 'likes' ? 'active' : ''}`} id="salikes">
           <div className="satopbar" style={{justifyContent:"center"}}><div className="satopbar-logo">Curtidas</div></div>
           <div className="likes-header"><h2>Quem curtiu você</h2><p>{INITIAL_LIKES.length} pessoas curtiram seu perfil hoje</p></div>
           <div className="likes-unlock"><h3>✨ SwipeServ Gold</h3><p>Veja quem curtiu você e dê match!</p><button>Ver as curtidas</button></div>
           <div className="likes-grid">
             {INITIAL_LIKES.map((l, i) => (
                <div key={i} className={`like-card ${l.blur?'blurred':''}`}>
                  <div className="like-photo" style={{background: l.bg}}>{l.emoji}</div>
                  <div className="like-grad"></div>
                  {l.blur ? <div className="like-lock">🔒</div> : <div className="like-badge">❤️</div>}
                  <div className="like-name">{l.blur ? '???' : l.name}<span>{l.blur ? 'Desbloqueie' : 'Curtiu você'}</span></div>
                </div>
             ))}
           </div>
        </div>

        {/* MATCHES */}
        <div className={`sascreen ${tab === 'matches' ? 'active' : ''}`} id="samatches">
           <div className="satopbar" style={{justifyContent:"center"}}><div className="satopbar-logo">Matches</div></div>
           <div className="matches-new">
             <h3>Novos matches</h3>
             <div className="new-matches">
               {matches.map(m => (
                 <div key={m.id} className="new-match" onClick={() => { setActiveChat(m.id); setTab("chat"); setMatches(prev => prev.map(x => x.id === m.id ? { ...x, unread: 0 } : x)); }}>
                   <div className="new-match-av" style={{background: m.bg}}>
                     {m.emoji}
                     {m.online && <div className="online-dot"></div>}
                   </div>
                   <div className="new-match-name">{m.name.split(' ')[0]}</div>
                 </div>
               ))}
             </div>
           </div>
           <div className="msg-list">
             <div className="msg-section-title">Mensagens</div>
             {matches.map(m => (
               <div key={m.id} className={`msg-item ${m.unread ? 'msg-unread' : ''}`} onClick={() => { setActiveChat(m.id); setTab("chat"); setMatches(prev => prev.map(x => x.id === m.id ? { ...x, unread: 0 } : x)); }}>
                  <div className="msg-av" style={{background: m.bg}}>
                    {m.emoji}
                    {m.online && <div className="msg-online"></div>}
                  </div>
                  <div className="msg-body">
                    <div className="msg-top"><div className="msg-name">{m.name}</div><div className="msg-time">{m.time}</div></div>
                    <div className="msg-preview">{m.msg}</div>
                  </div>
                  {m.unread > 0 && <div className="msg-dot"></div>}
               </div>
             ))}
           </div>
        </div>

        {/* CHAT */}
        {activeChat && (
          <div className={`sascreen ${tab === 'chat' ? 'active' : ''}`} id="sachat">
            {(() => {
               const m = matches.find(x => x.id === activeChat);
               if (!m) return null;
               return (
                 <div style={{display:'flex',flexDirection:'column',height:'100%'}}>
                   <div className="chat-header">
                     <button className="chat-back" onClick={() => setTab("matches")}>←</button>
                     <div className="chat-av" style={{background: m.bg}}>{m.emoji}</div>
                     <div className="chat-info"><div className="name">{m.name}</div><div className="status">{m.online ? 'Online' : 'Offline'}</div></div>
                     <div className="chat-actions"><button className="chat-action">📹</button><button className="chat-action">📞</button></div>
                   </div>
                   <div className="chat-msgs-area">
                      <div className="chat-match-banner"><p>🎉 Vocês deram match! Inicie o atendimento.</p></div>
                      <div className="bubble-wrap theirs"><div className="bubble theirs">{m.msg}</div></div>
                   </div>
                   <div className="chat-input-row">
                      <input className="chat-input" placeholder="Mensagem..." value={chatMsg} onChange={e => setChatMsg(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && chatMsg.trim()) setChatMsg(""); }} />
                      <button className="send-btn" onClick={() => { if (chatMsg.trim()) setChatMsg(""); }}>▶</button>
                   </div>
                 </div>
               )
            })()}
          </div>
        )}

        {/* PROFILE */}
        <div className={`sascreen ${tab === 'profile' ? 'active' : ''}`} id="saprofile">
          <div className="satopbar"><div style={{width:38}}></div><div className="satopbar-logo">Perfil</div><div className="satopbar-icon">⚙️</div></div>
          <div className="profile-hero">
             <div className="profile-av">👤</div>
             <div className="profile-name">{user?.displayName || "Você"}</div>
             <div className="profile-role">Cliente · São Paulo, SP</div>
             <div className="profile-stats">
               <div className="pst"><div className="pst-val">47</div><div className="pst-lbl">Swipes</div></div>
               <div className="pst"><div className="pst-val">{matches.length}</div><div className="pst-lbl">Matches</div></div>
               <div className="pst"><div className="pst-val">4.9★</div><div className="pst-lbl">Score</div></div>
             </div>
          </div>
          <div className="profile-section">
             <h3>Meu perfil</h3>
             <div className="profile-edit-card">
               <div className="pec-item"><div className="pec-icon" style={{background:"#1a2a3a"}}>📍</div><div className="pec-body"><div className="pec-label">Localização</div><div className="pec-val">São Paulo, SP · 5km</div></div><span className="pec-arrow">›</span></div>
             </div>
          </div>
          <div className="premium-card">
            <h3>⚡ SwipeServ Gold</h3>
            <p>Veja quem curtiu você e dê Super Likes ilimitados.</p>
            <button>Assinar por R$29/mês</button>
          </div>
          <button className="logout-btn" onClick={onLogout}><LogOut size={16} /> Sair da conta</button>
        </div>

      </div>

      <div className="sanav">
        {navItem("discover", <svg viewBox="0 0 24 24"><path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-2a8 8 0 100-16 8 8 0 000 16z" fill="white"/></svg>, "Descobrir")}
        {navItem("likes", <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06z" fill="white"/></svg>, "Curtidas")}
        {navItem("matches", <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" fill="white"/></svg>, "Matches")}
        {navItem("profile", <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" fill="white"/></svg>, "Perfil")}
      </div>

      <AnimatePresence>
        {showMatch && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="match-overlay show"
          >
            <div className="match-sparks">🎉</div>
            <div className="match-title">É um Match!</div>
            <div className="match-sub">Você e <span>{showMatch.name}</span> gostaram um do outro</div>
            <div className="match-avatars">
               <div className="match-av you">👤</div>
               <div className="match-heart">❤️</div>
               <div className="match-av them" style={{background: showMatch.bg}}>{showMatch.emoji}</div>
            </div>
            <button className="match-btn" onClick={() => { setShowMatch(null); setActiveChat(showMatch.id); setTab("chat"); }}>💬 Enviar mensagem</button>
            <button className="match-skip" onClick={() => setShowMatch(null)}>Continuar procurando</button>
          </motion.div>
        )}
        
        {filterOpen && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="safilter-backdrop show" onClick={() => setFilterOpen(false)} />
        )}
      </AnimatePresence>
      <div className={`safilter-panel ${filterOpen ? 'open' : ''}`}>
         <div className="filter-handle"></div>
         <div className="filter-title">Filtros</div>
         <div className="filter-group"><div className="filter-label">Distância máxima</div><input type="range" /></div>
         <button className="filter-apply" onClick={() => setFilterOpen(false)}>Aplicar</button>
      </div>
    </div>
  );
}
