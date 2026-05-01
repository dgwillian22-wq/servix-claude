import { useState, useEffect } from "react";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot, collection, query, getDocs, updateDoc, serverTimestamp, where, addDoc, orderBy, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./lib/firebase";
import { GoogleGenAI } from "@google/genai";


const T = {
  bg:       "var(--bg)",
  surface:  "var(--surface)",
  card:     "var(--card)",
  border:   "var(--border)",
  amber:    "var(--amber)",
  amberSoft:"var(--amberSoft)",
  coral:    "var(--coral)",
  coralSoft:"var(--coralSoft)",
  cream:    "var(--cream)",
  muted:    "var(--muted)",
  dim:      "var(--dim)",
  green:    "var(--green)",
  text:     "var(--text)",
};

const FD = "'Outfit', sans-serif";
const FB = "'Inter', ui-sans-serif, system-ui, sans-serif";

const GF = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;600;700;800;900&display=swap');
:root {
  --bg: #FAFAF7;
  --surface: #F2EDE4;
  --card: #FFFFFF;
  --border: #E8DFD5;
  --amber: #E26822;
  --amberSoft: rgba(226,104,34,0.15);
  --coral: #C74B36;
  --coralSoft: rgba(199,75,54,0.15);
  --cream: #1C1915;
  --text: #4A433A;
  --muted: #8A7E72;
  --dim: #D1C7BA;
  --green: #3B925D;
}
.dark {
  --bg: #12100E;
  --surface: #1C1915;
  --card: #231F1B;
  --border: #2E2922;
  --amber: #F5A623;
  --amberSoft: rgba(245,166,35,0.15);
  --coral: #FF6B4A;
  --coralSoft: rgba(255,107,74,0.15);
  --cream: #FDF6EC;
  --text: #EDE8E0;
  --muted: #8A7E72;
  --dim: #3D3730;
  --green: #52C882;
}
*{box-sizing:border-box;-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{display:none}
input::placeholder,textarea::placeholder{color:#8A7E72}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideIn{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes notif{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
`;

const CATS = [
  {id:"limpeza",   icon:"🧹",label:"Limpeza",   color:"#F5A623"},
  {id:"eletrica",  icon:"⚡", label:"Elétrica",  color:"#FFD700"},
  {id:"hidraulica",icon:"🔧",label:"Hidráulica",color:"#60A5FA"},
  {id:"pintura",   icon:"🎨",label:"Pintura",   color:"#FF6B4A"},
  {id:"jardim",    icon:"🌿",label:"Jardim",    color:"#52C882"},
  {id:"mudanca",   icon:"📦",label:"Mudança",   color:"#C084FC"},
  {id:"ar",        icon:"❄️", label:"Ar-Cond.", color:"#38BDF8"},
  {id:"info",      icon:"💻",label:"Informática",color:"#94A3B8"},
  {id:"online",    icon:"🌐",label:"Online / Remoto",color:"#10B981"},
  {id:"aulas",     icon:"📚",label:"Aulas / Tutoria",color:"#F43F5E"},
  {id:"seguranca", icon:"🔒",label:"Segurança", color:"#FB923C"},
];

const COS: any[] = [];

const PLANS = [
  {id:"free",   name:"Gratuito",price:"R$ 0",     period:"/mês",color:T.muted,  features:["Perfil e descrições", "Horários e WhatsApp", "Sem Site ou Redes Sociais no Perfil", "Sem galeria de fotos"],cta:"Começar Grátis"},
  {id:"basic",  name:"Básico",  price:"R$ 49,90", period:"/mês",color:"#60A5FA",features:["Link para Site e Instagram", "Até 5 fotos na galeria", "Avaliações visíveis", "Badge de Verificado"],cta:"Assinar Básico"},
  {id:"premium",name:"Premium", price:"R$ 129,90",period:"/mês",color:T.amber,  features:["Destaque no Topo das Buscas", "Banner de capa profissional", "Até 10 fotos na galeria","Selo Super Pro"],cta:"Assinar Premium",popular:true},
];

const REV = [
  {icon:"💰",title:"Assinaturas Mensais",   desc:"Planos Básico (R$49,90) e Premium (R$129,90)",         tag:"Recorrente"},
  {icon:"🎯",title:"Destaque em Busca",      desc:"Empresas pagam para aparecer no topo dos resultados",  tag:"Por período"},
  {icon:"📊",title:"Comissão por Lead",      desc:"5% sobre contratos fechados via plataforma",           tag:"Por transação"},
  {icon:"✅",title:"Verificação Express",    desc:"Taxa R$29,90 para verificação rápida do negócio",      tag:"Por empresa"},
  {icon:"📣",title:"Anúncios Patrocinados",  desc:"Campanhas de marketing segmentadas dentro do app",     tag:"CPM / CPC"},
];

// ─── ROOT ────────────────────────────────────────────────────
export default function Servix() {
  const [screen, setScreen] = useState("splash");
  const [user, setUser]     = useState(null as any);
  const [tab, setTab]       = useState("home");
  const [chatTarget, setChatTarget] = useState<any>(null);
  const [q, setQ]           = useState("");
  const [cat, setCat]       = useState<string | null>(null);
  const [comp, setComp]     = useState<any>(null);
  const [favs, setFavs]     = useState<number[]>([2,5]);
  const [bks, setBks]       = useState<any[]>([]);
  const [notif, setNotif]   = useState<any>(null);
  const [modal, setModal]   = useState<string | null>(null);
  const [targetBooking, setTargetBooking] = useState<any>(null);
  const [step, setStep]     = useState(1);
  const [form, setForm]     = useState({name:"",phone:"",city:"",desc:"",cat:"",plan:"free", isOnline: false, hours: "", website: "", instagram: ""});
  const [bookingData, setBookingData] = useState({ date: "", time: "Manhã", desc: "" });
  const [isDark, setIsDark] = useState(false);
  const [locationName, setLocationName] = useState("Buscando local...");

  const requestLocation = () => {
    setLocationName("Buscando local...");
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`, {
            headers: {
              "Accept-Language": "pt-BR",
            }
          });
          const data = await res.json();
          const pCity = data.address.city || data.address.town || data.address.village || data.address.county || data.address.state_district || "Local Desconhecido";
          let pState = data.address.state || "";
          
          const statesMap: Record<string, string> = {
            "Acre": "AC", "Alagoas": "AL", "Amapá": "AP", "Amazonas": "AM", "Bahia": "BA", "Ceará": "CE", "Distrito Federal": "DF",
            "Espírito Santo": "ES", "Goiás": "GO", "Maranhão": "MA", "Mato Grosso": "MT", "Mato Grosso do Sul": "MS", "Minas Gerais": "MG",
            "Pará": "PA", "Paraíba": "PB", "Paraná": "PR", "Pernambuco": "PE", "Piauí": "PI", "Rio de Janeiro": "RJ", "Rio Grande do Norte": "RN",
            "Rio Grande do Sul": "RS", "Rondônia": "RO", "Roraima": "RR", "Santa Catarina": "SC", "São Paulo": "SP", "Sergipe": "SE", "Tocantins": "TO"
          };
          if (statesMap[pState]) pState = statesMap[pState];

          setLocationName(`${pCity}${pState ? `, ${pState}` : ''}`);
          setForm(prev => ({ ...prev, city: `${pCity}${pState ? `, ${pState}` : ''}` }));
        } catch(e) {
          setLocationName("São Paulo, SP");
        }
      }, () => {
        setLocationName("São Paulo, SP");
      });
    } else {
      setLocationName("São Paulo, SP");
    }
  };

  useEffect(() => {
    requestLocation();
  }, []);

  const [businesses, setBusinesses] = useState<any[]>(COS);
  const [authChecking, setAuthChecking] = useState(true);
  const toast = (m: string,t="ok") => { setNotif({m,t}); setTimeout(()=>setNotif(null),3000); };

  useEffect(() => {
    let userUnsub: any;
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setScreen("app");
        const userRef = doc(db, "users", u.uid);
        try {
          const ud = await getDoc(userRef);
          if (!ud.exists()) {
            const baseUser: any = { uid: u.uid, name: u.displayName || "Usuário", email: u.email || "", createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
            if (u.photoURL) baseUser.photoURL = u.photoURL;
            await setDoc(userRef, baseUser);
          }
        } catch(e) { handleFirestoreError(e, OperationType.GET, `users/${u.uid}`); }

        // Start listening to the user doc
        userUnsub = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
             setUser(docSnap.data());
          }
        });

      } else {
        if(userUnsub) userUnsub();
        setUser(null);
        setScreen(p => p !== "splash" ? "landing" : p);
      }
      setAuthChecking(false);
    });
    setTimeout(() => { setScreen(p => p === "splash" ? "landing" : p); }, 2600);
    return () => {
      unsub();
      if(userUnsub) userUnsub();
    };
  }, []);

  useEffect(() => {
    if (authChecking) return;
    try {
      const qBiz = collection(db, "businesses");
      const unsub = onSnapshot(qBiz, (snap) => {
        const bs: any[] = [];
        snap.forEach(d => bs.push({ ...d.data(), id: d.id }));
        setBusinesses(bs);
      }, (e: any) => { handleFirestoreError(e, OperationType.LIST, "businesses"); });
      return unsub;
    } catch(e) {}
  }, [authChecking]);

  useEffect(() => {
    if (!user) {
      setBks([]);
      return;
    }
    try {
      const qBks = query(collection(db, "bookings"), where("userId", "==", user.uid));
      const unsub = onSnapshot(qBks, (snap) => {
        const docs: any[] = [];
        snap.forEach(d => docs.push({ ...d.data(), id: d.id }));
        const enriched = docs.map(b => {
          const biz = businesses.find((bz: any) => bz.id === b.businessId) || COS.find((bz: any) => bz.id === b.businessId) || {};
          return { ...biz, ...b, uid: b.id };
        }).sort((a,b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.() || 0);
        setBks(enriched);
      }, (e: any) => { handleFirestoreError(e, OperationType.LIST, "bookings"); });
      return unsub;
    } catch(e) {}
  }, [user, businesses]);

  const loginGoogle = async () => { 
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast("Bem-vindo ao Servix! 🎉"); 
    } catch (e: any) { toast(`Erro: ${e.message}`, "err"); }
  };
  
  const loginEmail = async (email: string, pass: string, isCreate: boolean) => {
    try {
      if (isCreate) await createUserWithEmailAndPassword(auth, email, pass);
      else await signInWithEmailAndPassword(auth, email, pass);
      toast("Bem-vindo ao Servix! 🎉"); 
    } catch (e: any) { toast(`Erro: ${e.message}`, "err"); }
  };
  const logout = async () => { await signOut(auth); setScreen("login"); };

  const book = async (c: any) => {
    if(!user) return;
    try {
      const bId = Date.now().toString();
      const payload = {
        id: bId,
        userId: user.uid,
        userName: user.name || "Usuário",
        userPhoto: user.photoURL || null,
        businessId: c.id,
        businessOwnerId: c.ownerId,
        businessName: c.name,
        businessIcon: c.icon || "💼",
        status: "pending",
        date: bookingData.date || new Date().toLocaleDateString("pt-BR"),
        timePref: bookingData.time,
        desc: bookingData.desc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, "bookings", bId), payload);
      setBks(p=>[...p,{...c,status:"Aguardando confirmação",date:payload.date,timePref:payload.timePref,desc:payload.desc,uid:bId}]);
      toast("Pedido enviado! ✅");
      setModal(null);
      setComp(null);
      setBookingData({ date: "", time: "Manhã", desc: "" });
    } catch(e) {
      handleFirestoreError(e, OperationType.CREATE, "bookings");
      toast("Erro ao enviar pedido", "err");
    }
  };
  const fav   = (id: number) => setFavs(p=>p.includes(id)?p.filter(f=>f!==id):[...p,id]);

  const filtered = businesses.filter(c=>{
    const qs=q.toLowerCase();
    const locMatch = c.isOnline || (c.city && locationName.toLowerCase().includes(c.city.toLowerCase())) || locationName === "Brasil" || locationName === "Buscando local...";
    return locMatch && (!q || c.name.toLowerCase().includes(qs) || (c.tags || []).some((t: string)=>t.toLowerCase().includes(qs))) && (!cat || c.cat===cat);
  }).sort((a,b)=>(b.plan==="premium"?1:0)-(a.plan==="premium"?1:0)||b.rating-a.rating);

  if(screen==="splash") return <div className={isDark?"dark":""}><Splash isDark={isDark}/></div>;
  if(screen==="landing") return <div className={isDark?"dark":""}><Landing isDark={isDark} onLogin={() => setScreen("login")} onReg={() => { setScreen("login"); setTimeout(() => setModal("rev"), 500); }} /></div>;
  if(screen==="login")  return <div className={isDark?"dark":""}><Login isDark={isDark} loginGoogle={loginGoogle} loginEmail={loginEmail} onRev={()=>setModal("rev")} onBack={() => setScreen("landing")}/></div>;

  return(
    <div className={isDark?"dark":""}>
      <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,fontFamily:FB,position:"relative",overflow:"hidden", transition:"background 0.3s ease"}}>
      <style>{GF}</style>
      {notif && <Toast m={notif.m} t={notif.t}/>}
      {comp  && <Detail c={comp} fav={favs.includes(comp.id)} onFav={()=>fav(comp.id)} onBook={()=>setModal("book")} onChat={()=>{setChatTarget(comp); setTab("msgs"); setModal(null); setComp(null);}} onClose={()=>setComp(null)}/>}
      {modal==="book" && <BookingModal c={comp} bookingData={bookingData} setBookingData={setBookingData} onClose={()=>setModal(null)} onConfirm={()=>book(comp)} />}
      {modal==="rate" && targetBooking && <RatingModal c={targetBooking} onClose={()=>setModal(null)} onConfirm={async (score: number, desc: string) => {
        try {
          await updateDoc(doc(db, "bookings", targetBooking.uid), { status: "evaluated", score, review: desc });
          setBks(p => p.map(b => b.uid === targetBooking.uid ? { ...b, status: "evaluated" } : b));
          toast("Avaliação enviada!");
          setModal(null);
        } catch(e) {
          handleFirestoreError(e, OperationType.UPDATE, "bookings");
        }
      }} />}
      {modal==="loc" && <div style={{ position: "absolute", zIndex: 300, top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "flex-end" }}>
        <div style={{ width: "100%", background: T.bg, padding: "24px 20px 40px", borderRadius: "24px 24px 0 0" }}>
           <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
             <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 700 }}>Alterar Localização</h3>
             <button onClick={()=>setModal(null)} style={{ background: "none", border: "none", color: T.muted, fontSize: 20 }}>×</button>
           </div>
           <input autoFocus placeholder="Digite sua cidade ou estado" value={locationName === "Buscando local..." ? "" : locationName} onChange={e => setLocationName(e.target.value)} style={{ width: "100%", padding: 16, borderRadius: 16, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16, marginBottom: 16 }} />
           
           <button onClick={() => { requestLocation(); setModal(null); }} style={{ width: "100%", padding: 16, borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, color: T.text, fontSize: 16, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
             <span>📍</span> Usar minha localização GPS
           </button>

           <button onClick={()=>setModal(null)} style={{ width: "100%", padding: 16, borderRadius: 16, background: T.amber, border: "none", color: T.bg, fontSize: 16, fontWeight: 700 }}>Confirmar</button>
        </div>
      </div>}
      {modal==="reg" && <RegModal step={step} setStep={setStep} form={form} setForm={setForm} onClose={()=>{setModal(null);setStep(1);}} onDone={async ()=>{
        try {
           const bid = Date.now().toString();
           const ref = doc(db, "businesses", bid);
           await setDoc(ref, {
              id: bid,
              ownerId: user.uid,
              name: form.name,
              cat: form.cat,
              city: form.isOnline ? "Brasil" : form.city,
              isOnline: form.isOnline || form.city.toLowerCase() === "brasil",
              desc: form.desc,
              plan: form.plan,
              photoURL: "",
              bannerURL: "",
              gallery: [],
              tags: [],
              rating: 0,
              revCount: 0,
              hours: form.hours || "",
              website: form.website || "",
              instagram: form.instagram || "",
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
           });
           toast("Empresa cadastrada! 🎊");
           setModal(null);
           setStep(1);
        } catch(e) { handleFirestoreError(e, OperationType.CREATE, "businesses"); toast("Erro ao cadastrar", "err"); }
      }}/>}
      {modal==="plans" && <PlansModal onClose={()=>setModal(null)} onPick={async (p: string) => {
        const myBiz = businesses.find(b => b.ownerId === user?.uid);
        if (myBiz) {
          try {
            await updateDoc(doc(db, "businesses", myBiz.id), { plan: p, updatedAt: serverTimestamp() });
            toast(`Plano alterado para ${p.toUpperCase()} ✅`);
          } catch(e) {
            handleFirestoreError(e, OperationType.UPDATE, "businesses");
            toast("Erro ao alterar plano", "err");
          }
        } else {
          setForm({...form, plan: p});
          toast(`Plano selecionado ✅`);
        }
        setModal(null);
      }}/>}
      {modal==="rev" && <RevModal onClose={()=>setModal(null)}/>}

      <div style={{height:"100vh",overflowY:"auto"}}>
        {tab==="home"  && <Home user={user} locationName={locationName} list={filtered} q={q} setQ={setQ} cat={cat} setCat={setCat} favs={favs} fav={fav} pick={setComp} onReg={()=>setModal("reg")} onRev={()=>setModal("rev")} onLoc={()=>setModal("loc")} />}
        {tab==="srch"  && <Search favs={favs} fav={fav} pick={setComp} businesses={businesses} locationName={locationName} onLoc={()=>setModal("loc")} />}
        {tab==="web"   && <WebSearch locationName={locationName} onLoc={()=>setModal("loc")} />}
        {tab==="msgs"  && <Messages user={user} businesses={businesses} chatTarget={chatTarget} setChatTarget={setChatTarget} />}
        {tab==="bks"   && <Bookings bks={bks} onRate={(b: any) => { setTargetBooking(b); setModal("rate"); }} />}
        {tab==="biz"   && <Business onReg={()=>setModal("reg")} onPlans={()=>setModal("plans")} onRev={()=>setModal("rev")} userBiz={businesses.find(b => b.ownerId === user?.uid)} user={user}/>}
        {tab==="prof"  && <Profile user={user} isDark={isDark} toggleDark={() => setIsDark(!isDark)} onLogout={logout} setTab={setTab} favs={favs} fav={fav} pick={setComp} businesses={businesses} />}
        {tab==="admin" && <AdminPanel user={user} businesses={businesses} setTab={setTab} />}
        <div style={{height:90}}/>
      </div>
      <Nav tab={tab} setTab={setTab} badge={bks.filter(b=>b.status==="Aguardando confirmação").length} user={user} />
    </div>
    </div>
  );
}

// ─── SPLASH ──────────────────────────────────────────────────
function Splash({ isDark }: any){
  return(
    <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:FB,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",width:400,height:400,borderRadius:"50%",background:`radial-gradient(circle, ${T.amber}22, transparent 70%)`,top:"5%",left:"50%",transform:"translateX(-50%)",pointerEvents:"none"}}/>
      <div style={{animation:"pulse 2s ease-in-out infinite",textAlign:"center",position:"relative"}}>
        <img src="/SERVIX.png" alt="Servix Logo" style={{ width: 280, maxWidth: "80%", marginBottom: 12 }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
        <div className="fallback-logo" style={{fontSize:80,filter:`drop-shadow(0 0 36px ${T.amber}88)`,marginBottom:12, display: "none"}}>⚡</div>
        <div className="fallback-logo" style={{fontFamily:FD,fontSize:56,fontWeight:900,color:T.cream,letterSpacing:-2,lineHeight:1, display: "none"}}>Servix</div>
        <div style={{color:T.muted,fontSize:14,marginTop:12,letterSpacing:2}}>SEU SERVIÇO, NA HORA CERTA</div>
        <div style={{ background: `${T.dim}44`, color: T.cream, fontSize: 12, padding: "6px 12px", borderRadius: 20, marginTop: 16, display: "inline-block", fontWeight: 600, border: `1px solid ${T.border}` }}>🇧🇷 Do Oiapoque ao Chuí</div>
      </div>
      <div style={{position:"absolute",bottom:60,display:"flex",gap:6}}>
        {[0,1,2].map(i=><div key={i} style={{width:i===0?28:7,height:7,borderRadius:4,background:i===0?T.amber:T.dim,transition:"all .3s"}}/>)}
      </div>
    </div>
  );
}

// ─── LANDING PAGE ────────────────────────────────────────────
function Landing({ isDark, onLogin, onReg }: any) {
  return (
    <div style={{ width: "100%", margin: "0 auto", height: "100vh", background: "#FFFFFF", display: "flex", flexDirection: "column", fontFamily: FB, overflowY: "auto", position: "relative" }}>
      
      {/* Header */}
      <header style={{ padding: "16px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "rgba(255, 255, 255, 0.95)", backdropFilter: "blur(12px)", zIndex: 100, borderBottom: "1px solid #F0F0F0" }}>
         <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="/SERVIX.png" alt="Servix" style={{ height: 48 }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
            <span className="fallback-logo" style={{ fontSize: 24, display: "none" }}>⚡</span>
            <span className="fallback-logo" style={{ fontFamily: FD, fontSize: 24, fontWeight: 900, color: "#111", letterSpacing: -1, display: "none" }}>Servix</span>
         </div>
         <div style={{ display: "flex", gap: 16 }}>
            <button onClick={onReg} style={{ background: "transparent", color: "#666", padding: "10px 20px", border: "none", fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "all .2s" }} onMouseEnter={(e)=>e.currentTarget.style.color="#111"} onMouseLeave={(e)=>e.currentTarget.style.color="#666"}>Sou Profissional</button>
            <button onClick={onLogin} style={{ background: "#FF6A00", color: "#FFF", padding: "10px 28px", border: "none", borderRadius: 24, fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "all .2s", boxShadow: "0 4px 12px rgba(255,106,0,0.2)" }} onMouseEnter={(e)=>e.currentTarget.style.background="#E65C00"} onMouseLeave={(e)=>e.currentTarget.style.background="#FF6A00"}>Entrar</button>
         </div>
      </header>

      {/* Hero */}
      <section style={{ padding: "100px 24px 80px", position: "relative", zIndex: 10, background: "#FFFFFF" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto", textAlign: "center" }}>
          <img src="/SERVIX.png" alt="Servix" style={{ height: 160, margin: "0 auto 40px", display: "block" }} />
          <div style={{ background: "rgba(255,106,0,0.1)", display: "inline-block", padding: "8px 20px", borderRadius: 24, color: "#FF6A00", fontWeight: 800, fontSize: 15, marginBottom: 32, border: "1px solid rgba(255,106,0,0.2)", textTransform: "uppercase", letterSpacing: 1 }}>✨ O marketplace de serviços do Brasil</div>
          <h1 style={{ fontFamily: FD, fontSize: "clamp(48px, 8vw, 76px)", fontWeight: 900, color: "#111", lineHeight: 1.05, marginBottom: 24, letterSpacing: -2 }}>
            Resolva qualquer problema.<br/><span style={{ color: "#FF6A00" }}>Rápido e seguro.</span>
          </h1>
          <p style={{ color: "#555", fontSize: "clamp(18px, 4vw, 24px)", lineHeight: 1.5, marginBottom: 56, maxWidth: 700, marginInline: "auto", fontWeight: 500 }}>
            Conectamos você aos melhores profissionais da sua região. De encanadores a diaristas, encontre quem você precisa com avaliações reais.
          </p>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center", marginBottom: 32 }}>
            <button onClick={onLogin} style={{ background: "#FF6A00", color: "#FFF", padding: "22px 48px", border: "none", borderRadius: 36, fontWeight: 800, fontSize: 20, cursor: "pointer", boxShadow: "0 16px 40px rgba(255,106,0,0.3)", display: "flex", alignItems: "center", gap: 12, transition: "transform .2s" }} onMouseEnter={(e)=>e.currentTarget.style.transform="scale(1.05)"} onMouseLeave={(e)=>e.currentTarget.style.transform="scale(1)"}>
              Buscar Profissionais <span>→</span>
            </button>
            <button onClick={onReg} style={{ background: "#FFF", color: "#333", padding: "22px 48px", border: "2px solid #E0E0E0", borderRadius: 36, fontWeight: 700, fontSize: 20, cursor: "pointer", display: "flex", alignItems: "center", gap: 12, transition: "all .2s" }} onMouseEnter={(e)=>{e.currentTarget.style.borderColor="#FF6A00"; e.currentTarget.style.color="#FF6A00"}} onMouseLeave={(e)=>{e.currentTarget.style.borderColor="#E0E0E0"; e.currentTarget.style.color="#333"}}>
              Trabalhar com o Servix
            </button>
          </div>
        </div>
      </section>

      {/* Grid de Serviços */}
      <section style={{ padding: "100px 24px", position: "relative", zIndex: 10, background: "linear-gradient(135deg, #FF6A00 0%, #FF8C00 100%)", color: "#FFF" }}>
         <div style={{ maxWidth: 1200, margin: "0 auto", textAlign: "center", marginBottom: 64 }}>
             <h2 style={{ fontFamily: FD, fontSize: 44, fontWeight: 900, letterSpacing: -1, marginBottom: 16 }}>Os serviços mais buscados</h2>
             <p style={{ fontSize: 20, opacity: 0.9, maxWidth: 600, margin: "0 auto", fontWeight: 500 }}>Profissionais qualificados prontos para te atender a qualquer momento.</p>
         </div>
         <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 32 }}>
            {[
              { img: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=800&auto=format&fit=crop", title: "Eletricistas", sub: "Instalações e reparos" },
              { img: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop", title: "Faxineiras", sub: "Limpeza residencial e comercial" },
              { img: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?q=80&w=800&auto=format&fit=crop", title: "Pintores", sub: "Pintura interna e externa" },
              { img: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=800&auto=format&fit=crop", title: "Encanadores", sub: "Manutenção e vazamentos" }
            ].map((item, i) => (
              <div key={i} style={{ borderRadius: 24, overflow: "hidden", height: 360, position: "relative", boxShadow: "0 24px 48px rgba(0,0,0,0.2)", cursor: "pointer", transition: "transform 0.3s", background: "#333" }} onMouseEnter={(e)=>e.currentTarget.style.transform="translateY(-12px)"} onMouseLeave={(e)=>e.currentTarget.style.transform="translateY(0)"}>
                <img src={item.img} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }} alt={item.title} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: 32, background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)" }}>
                   <strong style={{ color: "#FFF", fontSize: 28, fontFamily: FD, display: "block", marginBottom: 6 }}>{item.title}</strong>
                   <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 16, fontWeight: 500 }}>{item.sub}</span>
                </div>
              </div>
            ))}
         </div>
         <div style={{ textAlign: "center", marginTop: 48 }}>
           <button onClick={onLogin} style={{ background: "transparent", color: "#FFF", padding: "16px 32px", border: "2px solid rgba(255,255,255,0.4)", borderRadius: 32, fontWeight: 700, fontSize: 18, cursor: "pointer", transition: "all .2s" }} onMouseEnter={(e)=>e.currentTarget.style.background="rgba(255,255,255,0.1)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
             Ver todos os profissionais
           </button>
         </div>
      </section>

      {/* Como Funciona */}
      <section style={{ padding: "100px 24px", position: "relative", zIndex: 10, background: "#FFFFFF", borderBottom: "1px solid #F0F0F0" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 80 }}>
            <h2 style={{ fontFamily: FD, fontSize: 44, fontWeight: 900, color: "#111", letterSpacing: -1, marginBottom: 16 }}>Como o Servix funciona?</h2>
            <p style={{ color: "#666", fontSize: 20, maxWidth: 600, margin: "0 auto" }}>Três passos simples para resolver seu problema hoje mesmo.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 40 }}>
             <div style={{ textAlign: "center", padding: "0 20px" }}>
                <div style={{ width: 80, height: 80, background: "rgba(255,106,0,0.1)", color: "#FF6A00", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900, margin: "0 auto 24px" }}>1</div>
                <h3 style={{ fontFamily: FD, fontSize: 24, fontWeight: 800, color: "#111", marginBottom: 16 }}>Busque o serviço</h3>
                <p style={{ color: "#666", fontSize: 16, lineHeight: 1.6 }}>Digite o que você precisa e veja uma lista de profissionais qualificados perto de você.</p>
             </div>
             <div style={{ textAlign: "center", padding: "0 20px" }}>
                <div style={{ width: 80, height: 80, background: "rgba(255,106,0,0.1)", color: "#FF6A00", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900, margin: "0 auto 24px" }}>2</div>
                <h3 style={{ fontFamily: FD, fontSize: 24, fontWeight: 800, color: "#111", marginBottom: 16 }}>Compare opiniões</h3>
                <p style={{ color: "#666", fontSize: 16, lineHeight: 1.6 }}>Leia avaliações de outros clientes, veja fotos de serviços anteriores e escolha o melhor.</p>
             </div>
             <div style={{ textAlign: "center", padding: "0 20px" }}>
                <div style={{ width: 80, height: 80, background: "rgba(255,106,0,0.1)", color: "#FF6A00", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900, margin: "0 auto 24px" }}>3</div>
                <h3 style={{ fontFamily: FD, fontSize: 24, fontWeight: 800, color: "#111", marginBottom: 16 }}>Contrate no chat</h3>
                <p style={{ color: "#666", fontSize: 16, lineHeight: 1.6 }}>Converse diretamente pelo app, tire dúvidas, negocie valores e agende com total segurança.</p>
             </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: "100px 24px", position: "relative", zIndex: 10, background: "#FAFAFA" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 80 }}>
            <h2 style={{ fontFamily: FD, fontSize: 44, fontWeight: 900, color: "#111", letterSpacing: -1, marginBottom: 16 }}>Vantagens que você só encontra aqui</h2>
            <p style={{ color: "#666", fontSize: 20, maxWidth: 700, margin: "0 auto" }}>Nossa plataforma foi desenhada para a máxima segurança e comodidade.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 32 }}>
            {[
              { icon: "📍", title: "Busca Inteligente por GPS", desc: "Mostramos os profissionais que estão mais perto de você, economizando tempo e taxa de deslocamento." },
              { icon: "🛡️", title: "Identidades Verificadas", desc: "Processo rigoroso de aprovação de profissionais. Veja avaliações 100% reais de quem já contratou." },
              { icon: "💬", title: "Chat Integrado", desc: "Todo o histórico de conversas e orçamento fica salvo no aplicativo para sua segurança." }
            ].map((f, i) => (
              <div key={i} style={{ padding: 48, borderRadius: 32, background: "#FFF", border: "1px solid #EBEBEB", boxShadow: "0 12px 32px rgba(0,0,0,0.03)", transition: "transform .3s" }} onMouseEnter={(e)=>e.currentTarget.style.transform="translateY(-8px)"} onMouseLeave={(e)=>e.currentTarget.style.transform="translateY(0)"}>
                <div style={{ fontSize: 48, marginBottom: 24, display: "inline-block", background: "rgba(255,106,0,0.08)", padding: 20, borderRadius: 24 }}>{f.icon}</div>
                <h3 style={{ fontFamily: FD, fontSize: 26, fontWeight: 900, color: "#111", marginBottom: 16 }}>{f.title}</h3>
                <p style={{ color: "#555", fontSize: 17, lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section style={{ padding: "80px 24px 120px", position: "relative", zIndex: 10, background: "#FFFFFF" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", background: "#FF6A00", padding: "80px 40px", borderRadius: 40, textAlign: "center", position: "relative", overflow: "hidden", color: "#FFF", boxShadow: "0 32px 64px rgba(255,106,0,0.25)" }}>
          <div style={{ position: "absolute", top: -100, right: -100, width: 400, height: 400, background: `radial-gradient(circle, rgba(255,255,255,0.2), transparent 70%)` }} />
          <div style={{ position: "absolute", bottom: -100, left: -100, width: 300, height: 300, background: `radial-gradient(circle, rgba(255,255,255,0.15), transparent 70%)` }} />
          
          <h2 style={{ fontFamily: FD, fontSize: "clamp(36px, 6vw, 56px)", fontWeight: 900, marginBottom: 20, letterSpacing: -1, position: "relative" }}>Pronto para começar?</h2>
          <p style={{ color: "rgba(255,255,255,0.9)", fontSize: 22, fontWeight: 500, marginBottom: 48, marginInline: "auto", maxWidth: 600, position: "relative", lineHeight: 1.5 }}>
            Cadastre-se hoje gratuitamente e mude a forma como você resolve seus problemas.
          </p>
          <div style={{ display: "flex", gap: 20, justifyContent: "center", flexWrap: "wrap", position: "relative" }}>
            <button onClick={onLogin} style={{ background: "#FFF", color: "#FF6A00", padding: "20px 48px", border: "none", borderRadius: 36, fontWeight: 900, fontSize: 18, cursor: "pointer", boxShadow: "0 12px 32px rgba(0,0,0,0.15)", transition: "transform .2s" }} onMouseEnter={(e)=>e.currentTarget.style.transform="scale(1.05)"} onMouseLeave={(e)=>e.currentTarget.style.transform="scale(1)"}>
              Quero Contratar
            </button>
            <button onClick={onReg} style={{ background: "transparent", color: "#FFF", padding: "20px 48px", border: "2px solid rgba(255,255,255,0.5)", borderRadius: 36, fontWeight: 800, fontSize: 18, cursor: "pointer", transition: "all .2s" }} onMouseEnter={(e)=>e.currentTarget.style.background="rgba(255,255,255,0.1)"} onMouseLeave={(e)=>e.currentTarget.style.background="transparent"}>
              Quero Trabalhar
            </button>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer style={{ background: "#111", color: "#888", padding: "60px 24px", textAlign: "center", borderTop: "1px solid #222" }}>
        <img src="/SERVIX.png" alt="Servix" style={{ height: 48, margin: "0 auto 24px", filter: "grayscale(1) brightness(2)" }} onError={(e) => { e.currentTarget.style.display='none'; }} />
        <p style={{ marginBottom: 16 }}>© 2026 Servix Marketplace. Todos os direitos reservados.</p>
        <div style={{ display: "flex", gap: 24, justifyContent: "center", fontSize: 14 }}>
          <span style={{ cursor: "pointer" }}>Termos de Uso</span>
          <span style={{ cursor: "pointer" }}>Privacidade</span>
          <span style={{ cursor: "pointer" }}>Contato</span>
        </div>
      </footer>

    </div>
  );
}

// ─── LOGIN ───────────────────────────────────────────────────
function Login({isDark, loginGoogle, loginEmail, onRev, onBack}: any){
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [isCreate, setIsCreate] = useState(false);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");

  return(
    <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,display:"flex",flexDirection:"column",fontFamily:FB,position:"relative",overflow:"hidden"}}>
      <div style={{padding:"24px 28px", display: "flex", justifyContent: "flex-start", position: "relative", zIndex: 10}}>
        <button onClick={onBack} style={{background:T.surface, border:`1px solid ${T.border}`, padding: "8px 16px", borderRadius: 20, color:T.text, cursor:"pointer", fontFamily:FB, fontWeight:600, display: "flex", alignItems: "center", gap: 6}}>
          <span>←</span> Retornar
        </button>
      </div>
      <div style={{position:"absolute",width:500,height:500,borderRadius:"50%",background:`${T.amber}`,opacity:0.05,filter:"blur(120px)",top:-150,left:-100,pointerEvents:"none"}}/>
      <div style={{position:"absolute",width:400,height:400,borderRadius:"50%",background:`${T.coral}`,opacity:0.05,filter:"blur(100px)",bottom:60,right:-60,pointerEvents:"none"}}/>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"0 28px",position:"relative"}}>
        <img src="/SERVIX.png" alt="Servix Logo" style={{ width: 240, maxWidth: "80%", marginBottom: 16 }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
        <div className="fallback-logo" style={{fontSize:70,filter:`drop-shadow(0 0 28px ${T.amber}66)`,marginBottom:10, display: "none"}}>⚡</div>
        <h1 className="fallback-logo" style={{fontFamily:FD,fontSize:54,fontWeight:900,color:T.cream,margin:"0 0 6px",letterSpacing:-2, display: "none"}}>Servix</h1>
        <p style={{color:T.muted,fontSize:15,textAlign:"center",lineHeight:1.6,margin:"0 0 44px",maxWidth:280}}>O marketplace de serviços que conecta você a profissionais verificados</p>
        <div style={{width:"100%",maxWidth:360,display:"flex",flexDirection:"column",gap:12}}>
          {showEmailDialog ? (
            <div style={{ background: T.surface, padding: 20, borderRadius: 16, border: `1px solid ${T.border}`, display: "flex", flexDirection: "column", gap: 12 }}>
               <h3 style={{ margin: "0 0 8px", color: T.cream, fontSize: 18, fontFamily: FD }}>{isCreate ? "Criar Conta" : "Entrar com E-mail"}</h3>
               <input type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} style={{ padding: "12px 16px", borderRadius: 12, border: `1px solid ${T.border}`, background: T.bg, color: T.text, outline: "none" }} />
               <input type="password" placeholder="Senha" value={pass} onChange={e => setPass(e.target.value)} style={{ padding: "12px 16px", borderRadius: 12, border: `1px solid ${T.border}`, background: T.bg, color: T.text, outline: "none" }} />
               <button onClick={() => loginEmail(email, pass, isCreate)} style={{ background: T.amber, color: T.bg, padding: "12px", border: "none", borderRadius: 12, fontWeight: 700, fontSize: 16, cursor: "pointer", marginTop: 8 }}>{isCreate ? "Cadastrar" : "Entrar"}</button>
               <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 13 }}>
                 <span onClick={() => setIsCreate(!isCreate)} style={{ color: T.amber, cursor: "pointer" }}>{isCreate ? "Já tenho conta" : "Criar nova conta"}</span>
                 <span onClick={() => setShowEmailDialog(false)} style={{ color: T.muted, cursor: "pointer" }}>Voltar</span>
               </div>
            </div>
          ) : (
            <>
              <button onClick={loginGoogle} style={{background:T.cream,border:"none",borderRadius:16,padding:"15px 20px",fontSize:15,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:12,color:"#111",fontFamily:FB,boxShadow:`0 6px 28px ${T.amber}28`}}>
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                Continuar com Google
              </button>
              <button onClick={() => setShowEmailDialog(true)} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,padding:"14px 20px",fontSize:14,fontWeight:600,cursor:"pointer",color:T.text,fontFamily:FB}}>📧  Entrar com E-mail</button>
            </>
          )}
        </div>
        <div onClick={onRev} style={{marginTop:36,padding:"14px 20px",background:T.amberSoft,borderRadius:14,border:`1px solid ${T.amber}44`,maxWidth:360,width:"100%",cursor:"pointer"}}>
          <p style={{color:T.amber,fontSize:13,margin:0,textAlign:"center",fontWeight:600,lineHeight:1.6}}>🏢 Tem uma empresa? Cadastre-se agora<br/><span style={{color:T.muted,fontWeight:400,fontSize:12}}>💡 Veja como ganhar dinheiro com o Servix →</span></p>
        </div>
      </div>
      <p style={{color:T.dim,fontSize:11,textAlign:"center",padding:"0 28px 32px",lineHeight:1.7}}>Ao continuar você concorda com os <span style={{color:T.amber}}>Termos de Uso</span> e <span style={{color:T.amber}}>Política de Privacidade</span></p>
    </div>
  );
}

// ─── HOME ────────────────────────────────────────────────────
function Home({user,locationName,list,q,setQ,cat,setCat,favs,fav,pick,onReg,onRev,onLoc}: any){
  const feat=list.filter((c: any)=>c.feat);
  const [fi,setFi]=useState(0);
  useEffect(()=>{
    if(feat.length===0) return;
    const t=setInterval(()=>setFi(i=>(i+1)%feat.length),3600);
    return()=>clearInterval(t);
  },[feat.length]);
  return(
    <div style={{background:T.bg}}>
      {/* HEADER */}
      <div style={{background:`linear-gradient(180deg,${T.surface} 0%,${T.bg} 100%)`,padding:"54px 20px 20px",position:"relative"}}>
        <div style={{position:"absolute",top:0,left:0,right:0,height:160,background:`radial-gradient(ellipse at 50% 0%, ${T.amber}12, transparent 70%)`,pointerEvents:"none"}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,position:"relative"}}>
          <div>
            <div onClick={onLoc} style={{color:T.muted,fontSize:12,letterSpacing:.5,display:"flex",alignItems:"center",gap:4,cursor:"pointer"}}>
              <span style={{color:T.amber}}>📍</span> {locationName} <span style={{color:T.amber}}>▾</span>
            </div>
            <h2 style={{fontFamily:FD,color:T.cream,fontSize:22,fontWeight:700,margin:"4px 0 0",letterSpacing:-.3}}>Olá, {user?.name ? user.name.split(" ")[0] : (user?.email?.split('@')[0] || "Usuário")} 👋</h2>
          </div>
          {user?.photoURL ? (
            <img src={user.photoURL} alt="User" style={{width:44,height:44,borderRadius:"50%",objectFit:"cover",boxShadow:`0 4px 16px ${T.amber}44`}} />
          ) : (
            <div style={{width:44,height:44,borderRadius:"50%",background:`linear-gradient(135deg,${T.amber},${T.coral})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,fontWeight:800,color:T.bg,fontFamily:FD,boxShadow:`0 4px 16px ${T.amber}44`}}>{user?.name?.[0]}</div>
          )}
        </div>
        <div style={{position:"relative"}}>
          <span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:16}}>🔍</span>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar serviços, profissionais..." style={{width:"100%",background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:"13px 40px 13px 42px",color:T.text,fontSize:14,outline:"none",fontFamily:FB}}/>
          {q&&<button onClick={()=>setQ("")} style={{position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:20}}>×</button>}
        </div>
      </div>

      {/* PROMO */}
      <div onClick={onReg} style={{margin:"0 20px 20px",background:`linear-gradient(135deg,${T.amber} 0%,${T.coral} 100%)`,borderRadius:18,padding:"16px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:14,boxShadow:`0 8px 32px ${T.amber}30`, animation: "fadeUp .5s ease" }}>
        <span style={{fontSize:32,filter:"drop-shadow(0 2px 8px rgba(0,0,0,0.3))"}}>🚀</span>
        <div style={{flex:1}}>
          <div style={{color:T.bg,fontWeight:800,fontSize:14,fontFamily:FD}}>Quer aumentar suas vendas?</div>
          <div style={{color:"rgba(18,16,14,0.65)",fontSize:12}}>Cadastre sua empresa e alcance milhares de clientes</div>
        </div>
        <span style={{color:T.bg,fontSize:20,fontWeight:800}}>→</span>
      </div>

      {/* CATS */}
      <div style={{padding:"0 20px 18px"}}>
        <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:12}}>Categorias</div>
        <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
          <Chip active={!cat} color={T.amber} onClick={()=>setCat(null)}>✨ Todos</Chip>
          {CATS.map(c=><Chip key={c.id} active={cat===c.id} color={c.color} onClick={()=>setCat(cat===c.id?null:c.id)}>{c.icon} {c.label}</Chip>)}
        </div>
      </div>

      {/* CAROUSEL */}
      {!q&&!cat&&feat.length>0&&(
        <div style={{padding:"0 20px 24px"}}>
          <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:12}}>⭐ Em Destaque</div>
          <div onClick={()=>pick(feat[fi])} style={{background:T.card,borderRadius:32,padding:20,border:`1px solid ${T.amber}33`,cursor:"pointer",position:"relative",overflow:"hidden",boxShadow:`0 8px 32px rgba(0,0,0,0.4)`}}>
            <div style={{position:"absolute",width:160,height:160,borderRadius:"50%",background:`radial-gradient(circle,${T.amber}18,transparent 70%)`,top:-40,right:-20,pointerEvents:"none"}}/>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",position:"relative"}}>
              <div>
                <div style={{fontSize:52,marginBottom:10,filter:`drop-shadow(0 4px 12px ${T.amber}40)`}}>{feat[fi].icon}</div>
                <div style={{color:T.cream,fontWeight:700,fontSize:19,fontFamily:FD,marginBottom:4}}>{feat[fi].name}</div>
                <div style={{color:T.muted,fontSize:13,lineHeight:1.5,maxWidth:220}}>{feat[fi].desc}</div>
              </div>
              <span style={{background:T.amber,color:T.bg,fontSize:10,padding:"4px 12px",borderRadius:20,fontWeight:800,whiteSpace:"nowrap",letterSpacing:.3}}>{feat[fi].badge}</span>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:18,paddingTop:14,borderTop:`1px solid ${T.border}`}}>
              <div style={{display:"flex",gap:10}}>
                <span style={{color:T.amber,fontSize:13,fontWeight:700}}>★ {feat[fi].rating}</span>
                <span style={{color:T.muted,fontSize:13}}>({feat[fi].rev} avaliações)</span>
              </div>
              <span style={{color:T.amber,fontWeight:800,fontSize:15,fontFamily:FD}}>A partir de {feat[fi].price}</span>
            </div>
            <div style={{display:"flex",justifyContent:"center",gap:6,marginTop:14}}>
              {feat.map((_,i)=><div key={i} style={{width:i===fi?22:6,height:6,borderRadius:3,background:i===fi?T.amber:T.dim,transition:"all .3s"}}/>)}
            </div>
          </div>
        </div>
      )}

      {/* LIST */}
      <div style={{padding:"0 20px"}}>
        <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:14}}>
          {cat?CATS.find(c=>c.id===cat)?.label:"Todos os Serviços"} <span style={{color:T.muted,fontWeight:400,fontSize:13,fontFamily:FB}}>({list.length})</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
          {list.map((c: any)=><Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
          {list.length===0&&(
              <div style={{ textAlign: "center", padding: "40px 0" }}>
                 <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                 <div style={{ color: T.cream, fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Sem resultados em {locationName}</div>
                 <div style={{ color: T.muted, fontSize: 14, marginBottom: 20 }}>Tente buscar termos mais genéricos.</div>
                 {locationName !== "Brasil" && (
                   <button onClick={() => onLoc()} style={{ background: T.card, border: `1px solid ${T.border}`, padding: "12px 24px", borderRadius: 100, color: T.text, fontWeight: 600, cursor: "pointer" }}>Procurar Nacionalmente (Brasil)</button>
                 )}
              </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── CARD ────────────────────────────────────────────────────
function Card({c,fav,onFav,onPick}: any){
  const cat=CATS.find(x=>x.id===c.cat);
  const IconOrImage = c.photoURL ? (
    <img src={c.photoURL} alt="Logo" style={{width:"100%",height:"100%",borderRadius:14,objectFit:"cover"}} />
  ) : (
    c.icon || cat?.icon || "💼"
  );
  return(
    <div onClick={onPick} style={{background:T.card,borderRadius:32,padding:16,cursor:"pointer",border:c.plan==="premium"?`1px solid ${T.amber}44`:`1px solid ${T.border}`,position:"relative",animation:"fadeUp .35s ease both"}}>
      {c.plan==="premium"&&<div style={{position:"absolute",top:12,right:12,background:T.amber,color:T.bg,fontSize:9,padding:"3px 9px",borderRadius:20,fontWeight:800,letterSpacing:.3}}>DESTAQUE</div>}
      <div style={{display: "flex", gap: 14, alignItems: "center"}}>
        <div style={{width:56,height:56,borderRadius:14,background:`${cat?.color || T.dim}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize: c.photoURL ? 0 : 28}}>
          {IconOrImage}
        </div>
        <div style={{flex: 1}}>
          <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6}}>
            {c.name}
            {c.badge && <span style={{fontSize: 10, background: T.surface, color: T.cream, padding: "2px 6px", borderRadius: 8, fontWeight: 600, border: `1px solid ${T.border}`}}>🏆 {c.badge}</span>}
          </h3>
          <p style={{color: T.muted, fontSize: 13, margin: "0 0 6px", display: "flex", alignItems: "center", gap: 6}}>
            {cat?.label} • {c.isOnline ? <span style={{color: T.green, fontWeight: 600}}>🟢 Nacional (Online)</span> : c.city}
          </p>
          <div style={{display: "flex", alignItems: "center", gap: 8}}>
            <span style={{color: T.amber, fontSize: 13, fontWeight: 700}}>★ {c.rating || 0}</span>
            <span style={{color: T.dim, fontSize: 11}}>({c.revCount || c.rev || 0} aval.)</span>
          </div>
        </div>
      </div>
      <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.border}`}}>
        <span style={{color: T.cream, fontWeight: 800}}>{c.price || "A combinar"}</span>
        <button onClick={(e) => { e.stopPropagation(); onFav(); }} style={{background: "none", border: "none", fontSize: 20, color: fav ? T.coral : T.muted, cursor: "pointer"}}>
          {fav ? "❤️" : "🤍"}
        </button>
      </div>
    </div>
  );
}

// ─── CHIP ────────────────────────────────────────────────────
function Chip({ active, color, onClick, children }: any) {
  return (
    <button onClick={onClick} style={{
      background: active ? `${color}22` : T.card,
      border: `1px solid ${active ? color : T.border}`,
      color: active ? color : T.muted,
      borderRadius: 100,
      padding: "8px 16px",
      fontSize: 13,
      fontWeight: 600,
      cursor: "pointer",
      flexShrink: 0,
      transition: "all .2s"
    }}>
      {children}
    </button>
  );
}

// ─── EMPTY ───────────────────────────────────────────────────
function Empty({ icon, msg, sub }: any) {
  return (
    <div style={{ textAlign: "center", padding: "40px 20px" }}>
      <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.5 }}>{icon}</div>
      <div style={{ color: T.cream, fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{msg}</div>
      <div style={{ color: T.muted, fontSize: 14 }}>{sub}</div>
    </div>
  );
}

// ─── WEB SEARCH ──────────────────────────────────────────────
function WebSearch({ locationName, onLoc }: any) {
  const [city, setCity] = useState(locationName || "São Paulo");
  const [tags, setTags] = useState("");
  const [searchUrl, setSearchUrl] = useState("");
  
  const handleSearch = () => {
    if (!tags || !city) return;
    const query = `${tags} profissionais em ${city}`;
    // Using &igu=1 often allows Google search to be embedded in an iframe
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&igu=1`;
    setSearchUrl(url);
  };

  return (
    <div style={{ background: T.bg, minHeight: "100vh", paddingBottom: 100 }}>
      <div style={{ padding: "54px 20px 20px", background: T.surface, borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: 0 }}>Busca Inteligente no Google</h2>
        </div>
        <p style={{ color: T.muted, fontSize: 13, marginBottom: 24, lineHeight: 1.4 }}>
          Encontre profissionais disponíveis diretamente pelo Google. Insira as categorias ou palavras-chave desejadas e a cidade.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: T.muted, marginBottom: 4, display: "block" }}>CIDADE DA PESQUISA</label>
            <input 
              value={city} 
              onChange={e => setCity(e.target.value)} 
              placeholder="Ex: São Paulo" 
              style={{ width: "100%", padding: "14px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, color: T.text, fontSize: 15, outline: "none" }} 
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: T.muted, marginBottom: 4, display: "block" }}>TAGS / PROFISSÃO</label>
            <input 
              value={tags} 
              onChange={e => setTags(e.target.value)} 
              placeholder="Ex: Eletricista, Limpeza residencial, 24 horas..." 
              style={{ width: "100%", padding: "14px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, color: T.text, fontSize: 15, outline: "none" }} 
            />
          </div>

          <button 
            onClick={handleSearch} 
            disabled={!tags || !city} 
            style={{ 
              marginTop: 8,
              background: (!tags || !city) ? T.dim : "#4285F4", 
              color: T.bg, 
              padding: "16px", 
              borderRadius: 14, 
              border: "none", 
              fontWeight: 700, 
              fontSize: 16,
              cursor: (!tags || !city) ? "default" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              transition: "transform .2s"
            }}>
            🔍 Pesquisar Profissionais no Google
          </button>
        </div>
      </div>
      
      {searchUrl ? (
        <div style={{ height: "calc(100vh - 400px)", minHeight: 500, width: "100%" }}>
          <iframe 
            src={searchUrl} 
            title="Resultados da Busca Google"
            style={{ width: "100%", height: "100%", border: "none" }}
            allow="geolocation"
          />
        </div>
      ) : (
        <div style={{ padding: 40, textAlign: "center", color: T.muted, lineHeight: 1.6 }}>
          <span style={{ fontSize: 40, display: "block", marginBottom: 16 }}>🌍</span>
          Esta ferramenta utiliza o motor de busca do Google para encontrar os profissionais mais adequados na sua região com base nas tags informadas.
          <br/><br/>
          Faça a pesquisa acima e os resultados aparecerão logo aqui embaixo.
        </div>
      )}
    </div>
  );
}

// ─── SEARCH ──────────────────────────────────────────────────
function Search({ favs, fav, pick, businesses, locationName, onLoc }: any) {
  const [term, setTerm] = useState("");
  const filtered = businesses.filter((c: any) => {
    if (!term) return false;
    const qs = term.toLowerCase();
    const locLower = locationName.toLowerCase();
    const inName = c.name.toLowerCase().includes(qs);
    const inTags = (c.tags || []).some((t: string) => t.toLowerCase().includes(qs));
    const inCity = (c.city || "").toLowerCase().includes(qs);
    const isOnline = c.isOnline && ("online".includes(qs) || "brasil".includes(qs) || qs === "br");
    
    // Only return true if it matches search AND it is in the user's location (or online)
    const matchesLoc = c.isOnline || (c.city && c.city.toLowerCase().includes(locLower)) || locLower.includes(c.city?.toLowerCase() || "xxxxx");
    // If the query specifically includes the city, bypass the loc check
    const matchesQuery = inName || inTags || inCity || isOnline;
    
    // To be perfectly nationwide, if they type the city we return it, else we filter by their current location
    return matchesQuery && (inCity || matchesLoc || locationName === "Brasil");
  });
  
  return (
    <div style={{ background: T.bg, minHeight: "100vh" }}>
      <div style={{ padding: "54px 20px 20px", background: T.surface, borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: 0 }}>Buscar</h2>
          <div onClick={onLoc} style={{ color:T.muted, fontSize:12, letterSpacing:.5, display:"flex", alignItems:"center", gap:4, cursor:"pointer", background: T.card, padding: "6px 12px", borderRadius: 12, border: `1px solid ${T.border}` }}>
             <span style={{color:T.amber}}>📍</span> {locationName} <span style={{color:T.amber}}>▾</span>
          </div>
        </div>
        <div style={{ position: "relative" }}>
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="O que você precisa?" style={{ width: "100%", background: T.card, border: `1px solid ${T.border}`, borderRadius: 14, padding: "14px 40px", color: T.text, fontSize: 15, outline: "none" }} />
          <span style={{ position: "absolute", left: 14, top: 14, fontSize: 16 }}>🔍</span>
          {term && <button onClick={() => setTerm("")} style={{ position: "absolute", right: 14, top: 14, background: "none", border: "none", color: T.muted, fontSize: 18, cursor: "pointer" }}>×</button>}
        </div>
      </div>
      <div style={{ padding: 20 }}>
        {!term ? (
          <div>
            <div style={{ color: T.muted, fontSize: 13, marginBottom: 16 }}>BUSCAS POPULARES</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {["Limpeza", "Pintura", "Desentupimento", "Montador", "Eletricista"].map(t => (
                <Chip key={t} active={false} onClick={() => setTerm(t)}>{t}</Chip>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {filtered.map(c => <Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={() => fav(c.id)} onPick={() => pick(c)} />)}
            {filtered.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 0" }}>
                 <div style={{ fontSize: 40, marginBottom: 12 }}>🤷‍♂️</div>
                 <div style={{ color: T.cream, fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Nenhum serviço encontrado em {locationName}</div>
                 <div style={{ color: T.muted, fontSize: 14, marginBottom: 20 }}>Tente buscar termos mais genéricos.</div>
                 {locationName !== "Brasil" && (
                   <button onClick={() => onLoc()} style={{ background: T.card, border: `1px solid ${T.border}`, padding: "12px 24px", borderRadius: 100, color: T.text, fontWeight: 600, cursor: "pointer" }}>Procurar Nacionalmente (Brasil)</button>
                 )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── MESSAGES ────────────────────────────────────────────────
function Messages({ user, businesses, chatTarget, setChatTarget }: any) {
  const [activeChat, setActiveChat] = useState<any>(null);
  const [text, setText] = useState("");
  const [chats, setChats] = useState<any[]>([]);
  const [liveMsgs, setLiveMsgs] = useState<any[]>([]);

  // Fetch or create chat when target is passed
  useEffect(() => {
    if (chatTarget && user) {
      const chatId = `${user.uid}_${chatTarget.id}`;
      // Just set it as active chat temporarily, the actual fetch handles the rest
      setActiveChat({
        id: chatId,
        userId: user.uid,
        userName: user.name || "Usuário",
        businessId: chatTarget.id,
        businessName: chatTarget.name,
        icon: chatTarget.icon || "💼"
      });
    }
  }, [chatTarget, user]);

  // Load chat list
  useEffect(() => {
    if (!user) return;
    try {
      const qChats = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
      const unsub = onSnapshot(qChats, snap => {
        const docs: any[] = [];
        snap.forEach(d => docs.push({ ...d.data(), id: d.id }));
        docs.sort((a,b) => b.updatedAt?.toMillis?.() - a.updatedAt?.toMillis?.());
        setChats(docs);
      });
      return unsub;
    } catch(e) {}
  }, [user]);

  // Load messages for active chat
  useEffect(() => {
    if (!activeChat || !user) return;
    try {
      const qMsgs = query(collection(db, "chats", activeChat.id, "messages"), orderBy("createdAt", "asc"));
      const unsub = onSnapshot(qMsgs, snap => {
        const m: any[] = [];
        snap.forEach(d => m.push({ ...d.data(), id: d.id }));
        setLiveMsgs(m);
      });
      return unsub;
    } catch(e) {}
  }, [activeChat, user]);

  const sendMessage = async () => {
    if (!text.trim() || !activeChat || !user) return;
    const txt = text.trim();
    setText("");
    try {
      const isOwner = businesses.some((b: any) => b.id === activeChat.businessId && b.ownerId === user.uid);
      const senderKey = isOwner ? "biz" : "user";
      
      const chatRef = doc(db, "chats", activeChat.id);
      const chatSnap = await getDoc(chatRef);
      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          participants: [activeChat.userId, businesses.find((b:any)=>b.id===activeChat.businessId)?.ownerId].filter(Boolean),
          userId: activeChat.userId,
          userName: activeChat.userName,
          businessId: activeChat.businessId,
          businessName: activeChat.businessName,
          icon: activeChat.icon,
          latest: txt,
          updatedAt: serverTimestamp()
        });
      } else {
        await updateDoc(chatRef, {
          latest: txt,
          updatedAt: serverTimestamp()
        });
      }
      
      await addDoc(collection(db, "chats", activeChat.id, "messages"), {
        text: txt,
        sender: senderKey,
        senderId: user.uid,
        createdAt: serverTimestamp()
      });
    } catch(e) {
      console.error(e);
    }
  };

  if (activeChat) {
    return (
      <div style={{ position: "absolute", zIndex: 100, top: 0, left: 0, right: 0, bottom: 0, background: T.surface, display: "flex", flexDirection: "column", animation: "slideIn .3s ease both" }}>
        <div style={{ padding: "54px 20px 20px", background: T.bg, display: "flex", alignItems: "center", gap: 16, borderBottom: `1px solid ${T.border}` }}>
          <button onClick={() => {
            setActiveChat(null);
            setChatTarget?.(null);
          }} style={{ background: "none", border: "none", fontSize: 24, color: T.cream, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 20, background: `${T.amber}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{activeChat.icon || "💬"}</div>
            <div>
               <div style={{ color: T.cream, fontWeight: 700 }}>{activeChat.businessName || activeChat.userName}</div>
               <div style={{ color: T.green, fontSize: 11, fontWeight: 600 }}>Online</div>
            </div>
          </div>
        </div>
        
        <div style={{ flex: 1, padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
           {liveMsgs.map((m: any) => {
             const isMe = m.senderId === user?.uid;
             return (
             <div key={m.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", background: isMe ? T.amber : T.card, color: isMe ? T.bg : T.text, padding: "12px 16px", borderRadius: isMe ? "16px 16px 0 16px" : "16px 16px 16px 0", maxWidth: "80%", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
               <div style={{ fontWeight: isMe ? 600 : 400 }}>{m.text}</div>
             </div>
             );
           })}
           {liveMsgs.length === 0 && <div style={{ color: T.muted, textAlign: "center", marginTop: 40, fontSize: 13 }}>Envie uma mensagem para iniciar o chat</div>}
        </div>
        
        <div style={{ padding: "16px 20px 32px", background: T.bg, display: "flex", alignItems: "center", gap: 12, borderTop: `1px solid ${T.border}` }}>
          <input 
            value={text} 
            onChange={e => setText(e.target.value)} 
            onKeyDown={e => { if (e.key === "Enter") sendMessage(); }}
            placeholder="Mensagem..." 
            style={{ flex: 1, padding: "16px 20px", borderRadius: 24, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} 
          />
          <button onClick={sendMessage} style={{ width: 48, height: 48, borderRadius: 24, background: text.trim() ? T.amber : T.dim, color: text.trim() ? T.bg : T.muted, border: "none", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", cursor: text.trim() ? "pointer" : "default", transition: "all .2s" }}>
            ➤
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "54px 20px 20px", background: T.bg, minHeight: "100vh" }}>
      <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 20px" }}>Mensagens</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {chats.length === 0 && <Empty icon="💬" msg="Sem mensagens" sub="Você não possui conversas ativas." />}
        {chats.map(m => {
          const isOwner = businesses.some((b: any) => b.id === m.businessId && b.ownerId === user?.uid);
          const displayName = isOwner ? m.userName : m.businessName;
          return (
          <div key={m.id} onClick={() => setActiveChat(m)} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 0", borderBottom: `1px solid ${T.border}`, cursor: "pointer" }}>
            <div style={{ width: 50, height: 50, borderRadius: 25, background: `${T.amber}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>{m.icon || "💬"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <div style={{ color: T.cream, fontWeight: 600 }}>{displayName}</div>
              </div>
              <div style={{ color: T.muted, fontSize: 13, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical", overflow: "hidden", fontWeight: 400 }}>{m.latest}</div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── BOOKINGS ────────────────────────────────────────────────
function Bookings({ bks, onRate }: any) {
  const getStatusNumber = (status: string) => {
    if (status === "pending" || status === "Aguardando confirmação") return 1;
    if (status === "Aprovado" || status === "approved") return 2;
    if (status === "Em Andamento" || status === "in_progress") return 3;
    if (status === "Concluído" || status === "completed") return 4;
    return 1;
  };

  const statusList = ["Aguardando", "Aprovado", "Em Andamento", "Concluído"];

  return (
    <div style={{ padding: "54px 20px 20px", background: T.bg, minHeight: "100vh" }}>
      <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 20px" }}>Meus Pedidos</h2>
      {bks.length === 0 ? (
        <Empty icon="📅" msg="Nenhum pedido" sub="Você ainda não agendou nenhum serviço" />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          {bks.map((b: any) => {
            const step = getStatusNumber(b.status);
            return (
              <div key={b.uid} style={{ background: T.card, borderRadius: 16, padding: 16, border: `1px solid ${T.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ color: T.amber, fontSize: 12, fontWeight: 700, padding: "4px 8px", background: T.amberSoft, borderRadius: 8 }}>{b.status}</span>
                  <span style={{ color: T.muted, fontSize: 12 }}>{b.date}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: `${T.dim}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: b.photoURL ? 0 : 24, overflow: "hidden" }}>
                    {b.photoURL ? <img src={b.photoURL} alt="logo" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (b.icon || "💼")}
                  </div>
                  <div>
                    <div style={{ color: T.cream, fontWeight: 700 }}>{b.name}</div>
                    <div style={{ color: T.muted, fontSize: 13 }}>{b.cat}</div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 4, height: 6, marginBottom: 8 }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{ flex: 1, background: i <= step ? T.amber : T.surface, borderRadius: 4 }} />
                  ))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: T.muted, fontSize: 10, fontWeight: 600 }}>
                  {statusList.map((s, i) => <span key={s} style={{ color: i + 1 === step ? T.cream : T.muted }}>{s}</span>)}
                </div>

                {step === 4 && (
                  <button onClick={() => onRate(b)} style={{ marginTop: 16, width: "100%", padding: 12, background: "transparent", border: `1px solid ${T.amber}`, color: T.amber, borderRadius: 12, fontWeight: 600, cursor: "pointer" }}>Avaliar Serviço</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── BUSINESS ────────────────────────────────────────────────
function Business({ onReg, onPlans, onRev, userBiz, user }: any) {
  const [uploading, setUploading] = useState(false);
  const [bizBks, setBizBks] = useState<any[]>([]);

  useEffect(() => {
    if (!userBiz) return;
    try {
      const qBks = query(collection(db, "bookings"), where("businessId", "==", userBiz.id));
      const unsub = onSnapshot(qBks, (snap) => {
        const docs: any[] = [];
        snap.forEach(d => docs.push({ ...d.data(), id: d.id }));
        docs.sort((a,b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.() || 0);
        setBizBks(docs);
      });
      return unsub;
    } catch(e) {}
  }, [userBiz]);

  const updateBookingStatus = async (bId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "bookings", bId), { status: newStatus, updatedAt: serverTimestamp() });
    } catch(e) {
      console.error(e);
    }
  };

  const handlePhotoUpload = async (e: any, type: string) => {
    const file = e.target.files?.[0];
    if(!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `businesses/${userBiz.id}/${type}_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateDoc(doc(db, "businesses", userBiz.id), { [type]: url, updatedAt: serverTimestamp() });
      alert("Foto enviada com sucesso!");
    } catch(err) {
      console.error(err);
      alert("Erro ao enviar foto");
    } finally {
      setUploading(false);
    }
  };

  if (userBiz) {
    return (
      <div style={{ background: T.bg, minHeight: "100vh", paddingBottom: 100 }}>
        <div style={{ padding: "54px 20px 20px" }}>
          <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 24px" }}>Minha Empresa</h2>
          
          <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 20, marginBottom: 20 }}>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <label style={{ position: "relative", cursor: "pointer" }}>
                {userBiz.photoURL ? (
                  <img src={userBiz.photoURL} alt="Logo" style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover" }} />
                ) : (
                  <div style={{ width: 64, height: 64, borderRadius: 12, background: `${T.dim}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>🏢</div>
                )}
                <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, "photoURL")} style={{ display: "none" }} disabled={uploading}/>
                {uploading && <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10 }}>...</div>}
              </label>
              <div>
                <div style={{ color: T.cream, fontSize: 18, fontWeight: 700, margin: "0 0 4px" }}>{userBiz.name}</div>
                <div style={{ color: T.muted, fontSize: 13 }}>{userBiz.cat} • {userBiz.city}</div>
                <div style={{ color: T.amber, fontSize: 11, marginTop: 4, fontWeight: 600 }}>Toque no ícone para alterar logo</div>
              </div>
            </div>
            
            <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${T.border}` }}>
              <div style={{ color: T.muted, fontSize: 13, marginBottom: 8, fontWeight: 600 }}>PLANO ATUAL</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ color: userBiz.plan === "premium" ? T.amber : userBiz.plan === "basic" ? "#60A5FA" : T.muted, fontWeight: 800, textTransform: "uppercase" }}>{userBiz.plan}</div>
                <button onClick={onPlans} style={{ background: "none", border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 12px", color: T.cream, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Mudar Plano</button>
              </div>
            </div>
          </div>

          <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 20, marginBottom: 20 }}>
             <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Informações</h3>
             <input placeholder="Horário (ex: Seg a Sex, 08h-18h)" value={userBiz.hours || ""} onChange={e => updateDoc(doc(db, "businesses", userBiz.id), { hours: e.target.value })} style={{ width: "100%", padding: 12, borderRadius: 8, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 14, marginBottom: 12 }} />
             
             {["basic", "premium"].includes(userBiz.plan) ? (
               <>
                 <input placeholder="Site (opcional)" value={userBiz.website || ""} onChange={e => updateDoc(doc(db, "businesses", userBiz.id), { website: e.target.value })} style={{ width: "100%", padding: 12, borderRadius: 8, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 14, marginBottom: 12 }} />
                 <input placeholder="Instagram (opcional)" value={userBiz.instagram || ""} onChange={e => updateDoc(doc(db, "businesses", userBiz.id), { instagram: e.target.value })} style={{ width: "100%", padding: 12, borderRadius: 8, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 14 }} />
               </>
             ) : (
               <div style={{ background: T.bg, padding: 14, borderRadius: 8, border: `1px dashed ${T.border}`, color: T.muted, fontSize: 13, textAlign: "center" }}>
                 ⭐ Assine um plano Pro (Básico ou Premium) para adicionar Links de Site e Instagram no seu perfil.
               </div>
             )}
          </div>

          {/* Pedidos Recebidos */}
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ color: T.cream, fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Pedidos Recebidos ({bizBks.length})</h3>
            {bizBks.length === 0 ? (
              <div style={{ background: T.card, borderRadius: 16, padding: 20, border: `1px dashed ${T.border}`, textAlign: "center", color: T.muted }}>
                Nenhum pedido recebido ainda.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {bizBks.map((b: any) => (
                  <div key={b.id} style={{ background: T.card, borderRadius: 16, padding: 16, border: `1px solid ${T.border}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                       <span style={{ color: T.amber, fontSize: 12, fontWeight: 700, background: T.amberSoft, padding: "4px 8px", borderRadius: 8 }}>{b.status}</span>
                       <span style={{ color: T.muted, fontSize: 12 }}>{b.date} • {b.timePref}</span>
                    </div>
                    <div style={{ color: T.cream, fontWeight: 700, marginBottom: 4 }}>{b.userName || "Cliente"}</div>
                    <div style={{ color: T.text, fontSize: 14, marginBottom: 16 }}>"{b.desc}"</div>
                    
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => updateBookingStatus(b.id, "Aprovado")} style={{ flex: 1, padding: "8px 0", background: T.amber, border: "none", borderRadius: 8, color: T.bg, fontWeight: 700, cursor: "pointer", opacity: b.status === "Aguardando confirmação" ? 1 : 0.5 }}>Aprovar</button>
                      <button onClick={() => updateBookingStatus(b.id, "Em Andamento")} style={{ flex: 1, padding: "8px 0", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, color: T.cream, fontWeight: 700, cursor: "pointer", opacity: b.status === "Aprovado" ? 1 : 0.5 }}>Iniciar</button>
                      <button onClick={() => updateBookingStatus(b.id, "Concluído")} style={{ flex: 1, padding: "8px 0", background: T.green, border: "none", borderRadius: 8, color: T.bg, fontWeight: 700, cursor: "pointer", opacity: b.status === "Em Andamento" ? 1 : 0.5 }}>Concluir</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
            <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 16 }}>
              <div style={{ color: T.muted, fontSize: 12, marginBottom: 4 }}>Contatos</div>
              <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, 
              display: "flex", alignItems: "center", gap: 8 }}>
                12 <span style={{ color: T.green, fontSize: 12, fontWeight: 600 }}>+3 hoje</span>
              </div>
            </div>
            <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 16 }}>
              <div style={{ color: T.muted, fontSize: 12, marginBottom: 4 }}>Visitas (mês)</div>
              <div style={{ color: T.cream, fontSize: 24, fontWeight: 800 }}>348</div>
            </div>
          </div>

          <div onClick={onRev} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: T.card, padding: 20, borderRadius: 16, border: `1px solid ${T.border}`, cursor: "pointer", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 24 }}>📈</span>
              <div>
                <div style={{ color: T.cream, fontWeight: 700 }}>Modelo de Receita</div>
                <div style={{ color: T.muted, fontSize: 13 }}>Como a plataforma funciona</div>
              </div>
            </div>
            <span style={{ color: T.muted }}>→</span>
          </div>

          {/* Banner configuration (Premium only) */}
          {userBiz.plan === "premium" && (
            <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 20, marginBottom: 20 }}>
              <div style={{ color: T.cream, fontWeight: 700, marginBottom: 12 }}>Banner de Capa (Premium)</div>
              <label style={{ position: "relative", cursor: "pointer", display: "block" }}>
                {userBiz.bannerURL ? (
                  <img src={userBiz.bannerURL} alt="Banner" style={{ width: "100%", height: 120, borderRadius: 12, objectFit: "cover" }} />
                ) : (
                  <div style={{ width: "100%", height: 120, borderRadius: 12, background: `${T.dim}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: T.muted }}>Toque para Adicionar Capa</div>
                )}
                <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, "bannerURL")} style={{ display: "none" }} disabled={uploading}/>
              </label>
            </div>
          )}

          {/* Gallery (Basic & Premium) */}
          {["basic", "premium"].includes(userBiz.plan) && (
            <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 20, marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ color: T.cream, fontWeight: 700 }}>Fotos na Galeria</div>
                <div style={{ color: T.muted, fontSize: 12 }}>{(userBiz.gallery || []).length} / {userBiz.plan === "premium" ? 10 : 5}</div>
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
                
                {(!userBiz.gallery || userBiz.gallery.length < (userBiz.plan === "premium" ? 10 : 5)) && (
                   <label style={{ minWidth: 80, height: 80, borderRadius: 12, background: `${T.dim}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: T.muted, cursor: "pointer" }}>
                     +
                     <input type="file" accept="image/*" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if(!file) return;
                        setUploading(true);
                        try {
                           const storageRef = ref(storage, `businesses/${userBiz.id}/gallery_${Date.now()}`);
                           await uploadBytes(storageRef, file);
                           const url = await getDownloadURL(storageRef);
                           await updateDoc(doc(db, "businesses", userBiz.id), { gallery: [...(userBiz.gallery || []), url], updatedAt: serverTimestamp() });
                        } catch(err) { console.error(err); alert("Erro ao adicionar foto"); }
                        finally { setUploading(false); }
                     }} style={{ display: "none" }} disabled={uploading}/>
                   </label>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: T.bg, minHeight: "100vh" }}>
      <div style={{ padding: "60px 20px 40px", background: `linear-gradient(135deg, ${T.amber}11, ${T.coral}11)`, textAlign: "center" }}>
        <div style={{ fontSize: 60, marginBottom: 16 }}>💼</div>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 28, fontWeight: 800, margin: "0 0 12px" }}>Servix para Empresas</h2>
        <p style={{ color: T.text, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>Aumente seu faturamento conectando-se a clientes próximos que precisam do seu serviço agora.</p>
        <button onClick={onReg} style={{ background: T.amber, color: T.bg, border: "none", borderRadius: 12, padding: "14px 28px", fontSize: 16, fontWeight: 700, width: "100%", cursor: "pointer", boxShadow: `0 8px 24px ${T.amber}44` }}>Cadastrar meu Negócio</button>
      </div>

      <div style={{ padding: 20 }}>
        <div onClick={onPlans} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: T.card, padding: 20, borderRadius: 16, border: `1px solid ${T.border}`, marginBottom: 12, cursor: "pointer" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 24 }}>⭐</span>
            <div>
              <div style={{ color: T.cream, fontWeight: 700 }}>Ver Planos</div>
              <div style={{ color: T.muted, fontSize: 13 }}>Escolha como quer crescer</div>
            </div>
          </div>
          <span style={{ color: T.muted }}>→</span>
        </div>
        
        <div onClick={onRev} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: T.card, padding: 20, borderRadius: 16, border: `1px solid ${T.border}`, cursor: "pointer" }}>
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
    </div>
  );
}

// ─── PROFILE ─────────────────────────────────────────────────
function Profile({ user, isDark, toggleDark, onLogout, setTab, favs, fav, pick, businesses }: any) {
  const [uploading, setUploading] = useState(false);
  const [subScreen, setSubScreen] = useState<string | null>(null);

  const handlePhotoUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if(!file) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `users/${user.uid}/profile_${Date.now()}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateDoc(doc(db, "users", user.uid), { photoURL: url, updatedAt: serverTimestamp() });
    } catch(err) {
      console.error(err);
      alert("Erro ao enviar foto");
    } finally {
      setUploading(false);
    }
  };

  if (subScreen) {
    return (
      <div style={{ padding: "54px 20px 20px", background: T.bg, minHeight: "100vh" }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 32 }}>
          <button onClick={() => setSubScreen(null)} style={{ background: "none", border: "none", fontSize: 24, color: T.cream, cursor: "pointer" }}>←</button>
          <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: 0 }}>
            {subScreen}
          </h2>
        </div>

        {subScreen === "Favoritos" && (
          <div style={{ animation: "slideIn .3s ease both" }}>
            {(favs || []).length === 0 ? (
              <Empty icon="❤️" msg="Nenhum favorito" sub="Você não salvou serviços ainda." />
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
                {businesses.filter((b: any) => favs.includes(b.id)).map((c: any) => (
                  <Card key={c.id} c={c} fav={true} onFav={() => fav(c.id)} onPick={() => pick(c)} />
                ))}
              </div>
            )}
          </div>
        )}

        {subScreen === "Configurações" && (
          <div style={{ color: T.text, fontSize: 16, animation: "slideIn .3s ease both" }}>
            <p style={{ marginBottom: 16 }}>Nesta seção você pode alterar as configurações da sua conta.</p>
            <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, marginBottom: 16 }}>
              <div style={{ color: T.cream, fontWeight: 600 }}>Notificações Push</div>
              <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>Ativar alertas de serviços correspondentes aos seus interesses.</div>
              <button style={{ marginTop: 12, width: "100%", padding: 12, background: T.amber, color: T.bg, borderRadius: 10, border: "none", fontWeight: 600, cursor: "pointer" }}>Ativar Notificações</button>
            </div>
            <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}` }}>
              <div style={{ color: T.cream, fontWeight: 600 }}>Excluir Conta</div>
              <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>Esta ação é irreversível e removerá todos os seus dados.</div>
              <button style={{ marginTop: 12, width: "100%", padding: 12, background: "transparent", color: T.coral, border: `1px solid ${T.coral}`, borderRadius: 10, fontWeight: 600, cursor: "pointer" }}>Excluir Definitivamente</button>
            </div>
          </div>
        )}

        {subScreen === "Endereços" && (
          <div style={{ color: T.text, fontSize: 16, animation: "slideIn .3s ease both" }}>
            <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
              <span style={{ fontSize: 24, color: T.amber }}>📍</span>
              <div>
                <div style={{ color: T.cream, fontWeight: 600 }}>Casa</div>
                <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>Rua das Flores, 123 - São Paulo, SP</div>
              </div>
            </div>
            <button style={{ width: "100%", padding: 16, background: "transparent", color: T.amber, border: `1px dashed ${T.amber}`, borderRadius: 16, fontWeight: 600, fontSize: 16, cursor: "pointer" }}>
              + Adicionar Novo Endereço
            </button>
          </div>
        )}

        {subScreen === "Pagamentos" && (
          <div style={{ color: T.text, fontSize: 16, animation: "slideIn .3s ease both" }}>
            <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
              <span style={{ fontSize: 24, color: T.amber }}>💳</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: T.cream, fontWeight: 600 }}>Cartão de Crédito</div>
                <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>**** **** **** 1234</div>
              </div>
              <button style={{ background: "none", border: "none", color: T.coral, fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Remover</button>
            </div>
            <button style={{ width: "100%", padding: 16, background: "transparent", color: T.amber, border: `1px dashed ${T.amber}`, borderRadius: 16, fontWeight: 600, fontSize: 16, cursor: "pointer" }}>
              + Adicionar Novo Cartão
            </button>
            <div style={{ marginTop: 24, padding: 16, background: `linear-gradient(135deg, ${T.amber}22, ${T.coral}22)`, borderRadius: 16, border: `1px solid ${T.amber}44` }}>
              <div style={{ color: T.cream, fontWeight: 600, marginBottom: 8 }}>Saldo em Carteira</div>
              <div style={{ fontSize: 32, fontFamily: FD, color: T.amber, fontWeight: 800 }}>R$ 0,00</div>
            </div>
          </div>
        )}

        {subScreen === "Ajuda" && (
          <div style={{ color: T.text, fontSize: 16, animation: "slideIn .3s ease both" }}>
            <p style={{ marginBottom: 24 }}>Como podemos te ajudar hoje?</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {["Dúvidas Frequentes (FAQ)", "Falar com o Suporte", "Termos de Uso", "Política de Privacidade"].map(a => (
                <div key={a} style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, color: T.cream, display: "flex", justifyContent: "space-between", cursor: "pointer" }}>
                  {a} <span style={{ color: T.amber }}>→</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: "54px 20px 20px", background: T.bg, minHeight: "100vh" }}>
      <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 24px" }}>Perfil</h2>
      
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <label style={{ position: "relative", cursor: "pointer" }}>
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Profile" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: `linear-gradient(135deg, ${T.amber}, ${T.coral})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: "#FFF", fontWeight: 800 }}>
              {user?.name?.[0]}
            </div>
          )}
          <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: "none" }} disabled={uploading}/>
          {uploading && <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10 }}>...</div>}
        </label>
        <div>
          <div style={{ color: T.cream, fontSize: 20, fontWeight: 700 }}>{user?.name}</div>
          <div style={{ color: T.muted, fontSize: 14 }}>{user?.email}</div>
          <div style={{ color: T.amber, fontSize: 12, marginTop: 4 }}>Toque na foto para alterar</div>
        </div>
      </div>

      <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, overflow: "hidden", marginBottom: 24 }}>
        <div onClick={toggleDark} style={{ padding: 16, display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${T.border}`, color: T.text, cursor: "pointer", alignItems: "center" }}>
           Tema {isDark ? "Escuro" : "Claro"} <span style={{ fontSize: 20 }}>{isDark ? "🌙" : "☀️"}</span>
        </div>
        {["Favoritos", "Configurações", "Endereços", "Pagamentos", "Ajuda"].map((t, i) => (
          <div key={t} onClick={() => setSubScreen(t)} style={{ padding: 16, display: "flex", justifyContent: "space-between", borderBottom: i < 4 ? `1px solid ${T.border}` : "none", color: T.text, cursor: "pointer", alignItems: "center" }}>
            {t} <span style={{ color: T.muted }}>→</span>
          </div>
        ))}
      </div>

      <div onClick={() => setTab("biz")} style={{ background: `linear-gradient(135deg, ${T.amber}22, ${T.coral}22)`, borderRadius: 16, border: `1px solid ${T.amber}44`, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
         <div style={{ color: T.cream, fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>💼 Minha Empresa</div>
         <span style={{ color: T.amber }}>→</span>
      </div>

      <button onClick={onLogout} style={{ width: "100%", padding: 16, background: "transparent", border: `1px solid ${T.coral}44`, color: T.coral, borderRadius: 16, marginTop: 24, fontSize: 16, fontWeight: 600, cursor: "pointer" }}>
        Sair da Conta
      </button>
    </div>
  );
}

// ─── ADMIN PANEL ──────────────────────────────────────────────
function AdminPanel({ user, businesses, setTab }: any) {
  const [targetCollection, setTargetCollection] = useState<"users"|"businesses">("users");
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (targetCollection === "businesses") {
      setItems(businesses);
    } else {
      const unsub = onSnapshot(collection(db, "users"), (snap) => {
        const u: any[] = [];
        snap.forEach(d => u.push({ ...d.data(), id: d.id }));
        setItems(u);
      }, console.error);
      return unsub;
    }
  }, [targetCollection, businesses]);

  const removeDoc = async (id: string) => {
    if(!window.confirm("Certeza que deseja remover?")) return;
    try {
      await deleteDoc(doc(db, targetCollection, id));
      if (targetCollection === "users") {
        setItems(items.filter(i => i.id !== id));
        // Delete businesses of the user
        const qbiz = query(collection(db, "businesses"), where("ownerId", "==", id));
        const bizSnap = await getDocs(qbiz);
        bizSnap.forEach(d => deleteDoc(doc(db, "businesses", d.id)));
      }
      alert("Removido com sucesso. Por favor atualize a tela.");
    } catch(e: any) { alert(e.message); }
  };

  const filtered = items.filter(i => {
    const text = (targetCollection === "users" ? (i.name||"") + (i.email||"") : (i.name||"") + (i.cat||"")).toLowerCase();
    return text.includes(q.toLowerCase());
  });

  return (
    <div style={{ padding: "54px 20px 20px" }}>
      <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 20px" }}>Admin Panel</h2>
      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <button onClick={() => setTargetCollection("users")} style={{ flex: 1, padding: 12, borderRadius: 12, background: targetCollection === "users" ? T.amber : T.card, color: targetCollection === "users" ? T.bg : T.text, border: "none", fontWeight: 700 }}>Usuários</button>
        <button onClick={() => setTargetCollection("businesses")} style={{ flex: 1, padding: 12, borderRadius: 12, background: targetCollection === "businesses" ? T.amber : T.card, color: targetCollection === "businesses" ? T.bg : T.text, border: "none", fontWeight: 700 }}>Empresas</button>
      </div>
      <input type="text" placeholder="Buscar..." value={q} onChange={e=>setQ(e.target.value)} style={{ width: "100%", padding: "14px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, color: T.text, outline: "none", marginBottom: 20 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {filtered.map(item => (
          <div key={item.id} style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ color: T.cream, fontWeight: 700 }}>{item.name}</div>
              <div style={{ color: T.muted, fontSize: 13 }}>{targetCollection === "users" ? item.email : item.cat}</div>
            </div>
            <button onClick={() => removeDoc(item.id)} style={{ background: T.coral, color: "#fff", border: "none", padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Excluir</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── NAV ─────────────────────────────────────────────────────
function Nav({ tab, setTab, badge, user }: any) {
  const isAdmin = user?.email === "dgwillian22@gmail.com";
  const items = [
    { id: "home", icon: "🏠", label: "Início" },
    { id: "srch", icon: "🔍", label: "Busca" },
    { id: "web",  icon: "🌍", label: "Internet" },
    { id: "msgs", icon: "💬", label: "Chats" },
    { id: "bks",  icon: "📅", label: "Pedidos", badge },
    { id: "prof", icon: "👤", label: "Perfil" },
  ];
  if (isAdmin) items.push({ id: "admin", icon: "⚙️", label: "Admin" });
  return (
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: T.surface, borderTop: `1px solid ${T.border}`, display: "flex", padding: "12px 10px 24px", justifyContent: "space-around" }}>
      {items.map(i => (
        <div key={i.id} onClick={() => setTab(i.id)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", opacity: tab === i.id ? 1 : 0.5, position: "relative" }}>
          <span style={{ fontSize: 22 }}>{i.icon}</span>
          <span style={{ fontSize: 10, color: T.cream, fontWeight: tab === i.id ? 700 : 400 }}>{i.label}</span>
          {i.badge > 0 && <span style={{ position: "absolute", top: -4, right: 0, background: T.coral, color: "#fff", fontSize: 10, borderRadius: 10, padding: "2px 6px", fontWeight: 800 }}>{i.badge}</span>}
        </div>
      ))}
    </div>
  );
}

// ─── TOAST ───────────────────────────────────────────────────
function Toast({ m, t }: any) {
  return (
    <div style={{ position: "absolute", top: 40, left: "50%", transform: "translateX(-50%)", background: t === "ok" ? T.green : T.card, color: t === "ok" ? T.bg : T.cream, padding: "12px 24px", borderRadius: 100, fontSize: 14, fontWeight: 600, zIndex: 1000, boxShadow: "0 8px 16px rgba(0,0,0,0.3)", animation: "notif .3s ease both" }}>
      {m}
    </div>
  );
}

// ─── DETAIL ──────────────────────────────────────────────────
function Detail({ c, fav, onFav, onBook, onClose, onChat }: any) {
  const [reviews, setReviews] = useState<any[]>([]);

  useEffect(() => {
    if (!c || !c.id) return;
    try {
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
    <img src={c.photoURL} alt="Logo" style={{width:"100%",height:"100%",borderRadius:20,objectFit:"cover"}} />
  ) : (
    c.icon || cat?.icon || "💼"
  );
  const showBanner = c.plan === "premium" && c.bannerURL;
  
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 100, overflowY: "auto", animation: "slideIn .3s ease both" }}>
      {showBanner ? (
        <div style={{ position: "relative", width: "100%", height: 240, backgroundImage: `url(${c.bannerURL})`, backgroundSize: "cover", backgroundPosition: "center" }}>
          <div style={{ position: "absolute", top: 16, width: "100%", padding: "0 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <button onClick={onClose} style={{ background: "rgba(0,0,0,0.4)", borderRadius: "50%", width: 40, height: 40, border: "none", color: "#fff", fontSize: 20, cursor: "pointer", backdropFilter: "blur(4px)" }}>←</button>
            <button onClick={onFav} style={{ background: "rgba(0,0,0,0.4)", borderRadius: "50%", width: 40, height: 40, border: "none", fontSize: 20, cursor: "pointer", backdropFilter: "blur(4px)" }}>{fav ? "❤️" : "🤍"}</button>
          </div>
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 80, background: `linear-gradient(transparent, ${T.bg})` }} />
        </div>
      ) : (
        <div style={{ position: "sticky", top: 0, background: T.surface, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 10, borderBottom: `1px solid ${T.border}` }}>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.cream, fontSize: 24, cursor: "pointer" }}>←</button>
          <button onClick={onFav} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer" }}>{fav ? "❤️" : "🤍"}</button>
        </div>
      )}
      <div style={{ padding: 20, marginTop: showBanner ? -40 : 0, position: "relative", zIndex: 2 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div style={{ width: 80, height: 80, borderRadius: 20, background: `${cat?.color || T.amber}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: c.photoURL ? 0 : 40, border: `1px solid ${T.border}`, flexShrink: 0 }}>{IconOrImage}</div>
          <div>
            <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, margin: "0 0 8px" }}>{c.name}</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 6 }}>
              <div style={{ color: T.amber, fontWeight: 700, fontSize: 13 }}>★ {c.rating || 0} <span style={{ color: T.muted, fontWeight: 400 }}>({c.revCount || c.rev || 0})</span></div>
              <div style={{ color: T.muted, fontSize: 13 }}>•</div>
              <div style={{ color: T.muted, fontSize: 13 }}>{c.isOnline ? <span style={{color: T.green, fontWeight: 600}}>🟢 Nacional (Online)</span> : c.city || "Brasil"}</div>
            </div>
            <div style={{ color: T.text, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
               <span style={{ fontSize: 14 }}>{cat?.icon}</span> {cat?.label}
            </div>
          </div>
        </div>
        
        <p style={{ color: T.cream, fontSize: 15, lineHeight: 1.6, marginBottom: 24, padding: "0 4px" }}>{c.desc}</p>
        
        {(c.hours || c.website || c.instagram) && (
          <div style={{ background: T.card, borderRadius: 16, border: `1px solid ${T.border}`, padding: 16, marginBottom: 24 }}>
            {c.hours && <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: c.website || c.instagram ? 12 : 0 }}><span style={{ fontSize: 18 }}>🕒</span><div style={{ color: T.cream, fontSize: 14 }}>{c.hours}</div></div>}
            {["basic", "premium"].includes(c.plan) && (
              <>
                {c.website && <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: c.instagram ? 12 : 0 }}><span style={{ fontSize: 18 }}>🌐</span><a href={c.website.startsWith('http') ? c.website : `https://${c.website}`} target="_blank" rel="noreferrer" style={{ color: T.amber, fontSize: 14, textDecoration: "none" }}>{c.website}</a></div>}
                {c.instagram && <div style={{ display: "flex", gap: 12, alignItems: "center" }}><span style={{ fontSize: 18 }}>📸</span><a href={`https://instagram.com/${c.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" style={{ color: "#E1306C", fontSize: 14, textDecoration: "none" }}>@{c.instagram.replace('@', '')}</a></div>}
              </>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 32 }}>
          {(c.tags || []).map((t: string) => <span key={t} style={{ background: T.card, border: `1px solid ${T.border}`, padding: "6px 14px", borderRadius: 100, fontSize: 12, color: T.text }}>{t}</span>)}
        </div>

        {["basic", "premium"].includes(c.plan) && c.gallery && c.gallery.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>Galeria</h3>
            <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8 }}>
              {c.gallery.map((img: string, i: number) => (
                <img key={i} src={img} style={{ width: 140, height: 140, borderRadius: 16, objectFit: "cover", border: `1px solid ${T.border}`, flexShrink: 0 }} />
              ))}
            </div>
          </div>
        )}

        <div style={{ background: T.card, borderRadius: 16, padding: 16, marginBottom: 24 }}>
          <div style={{ color: T.muted, fontSize: 12, marginBottom: 8 }}>PREÇO ESTIMADO</div>
          <div style={{ color: T.cream, fontSize: 28, fontWeight: 800 }}>{c.price || "A combinar"}</div>
        </div>

        <div style={{ marginBottom: 40 }}>
          <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 16px" }}>Avaliações ({reviews.length})</h3>
          {reviews.length === 0 ? (
             <div style={{ color: T.muted, fontSize: 14 }}>Nenhuma avaliação ainda. Seja o primeiro a avaliar após o serviço!</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {reviews.map((r: any) => (
                <div key={r.id} style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}` }}>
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

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onChat} style={{ flex: 1, padding: 18, background: T.surface, color: T.cream, border: `1px solid ${T.border}`, borderRadius: 16, fontSize: 16, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            💬 Mensagem
          </button>
          <button onClick={onBook} style={{ flex: 2, padding: 18, background: T.amber, color: T.bg, border: "none", borderRadius: 16, fontSize: 16, fontWeight: 800, cursor: "pointer" }}>
            Solicitar Orçamento
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── RATING MODAL ──────────────────────────────────────────────
function RatingModal({ c, onClose, onConfirm }: any) {
  const [rating, setRating] = useState(0);
  const [desc, setDesc] = useState("");

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "flex-end", animation: "fadeUp .3s ease both" }}>
      <div style={{ width: "100%", background: T.bg, borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", animation: "slideIn .3s ease both" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 700 }}>Avaliar {c?.name}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 24, cursor: "pointer" }}>×</button>
        </div>
        
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 24 }}>
          {[1,2,3,4,5].map(i => (
            <span key={i} onClick={() => setRating(i)} style={{ fontSize: 40, cursor: "pointer", filter: rating >= i ? "none" : "grayscale(1) opacity(0.3)" }}>
              ⭐
            </span>
          ))}
        </div>

        <div>
          <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Deixe um comentário (opcional)</label>
          <textarea placeholder="Como foi o serviço?" value={desc} onChange={e => setDesc(e.target.value)} rows={3} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
        </div>

        <button onClick={() => onConfirm(rating, desc)} disabled={rating === 0} style={{ background: rating > 0 ? T.amber : T.dim, color: rating > 0 ? T.bg : T.muted, padding: 18, width: "100%", borderRadius: 16, border: "none", fontSize: 16, fontWeight: 800, marginTop: 24, cursor: rating > 0 ? "pointer" : "default" }}>
          Enviar Avaliação
        </button>
      </div>
    </div>
  );
}

// ─── BOOKING MODAL ───────────────────────────────────────────
function BookingModal({ c, bookingData, setBookingData, onClose, onConfirm }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "flex-end", animation: "fadeUp .3s ease both" }}>
      <div style={{ width: "100%", background: T.bg, borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", animation: "slideIn .3s ease both" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>Solicitar {c.name}</h3>
            <div style={{ color: T.amber, fontSize: 13, fontWeight: 600 }}>{c.price || "A combinar"}</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 24, cursor: "pointer", alignSelf: "flex-start" }}>×</button>
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Quando você precisa?</label>
            <input type="date" value={bookingData.date} onChange={e => setBookingData({ ...bookingData, date: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
          </div>
          
          <div>
            <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Qual o melhor horário?</label>
            <div style={{ display: "flex", gap: 8 }}>
              {["Manhã", "Tarde", "Noite"].map(t => (
                <button key={t} onClick={() => setBookingData({ ...bookingData, time: t })} style={{ flex: 1, padding: 12, background: bookingData.time === t ? `${T.amber}22` : T.surface, color: bookingData.time === t ? T.amber : T.text, border: `1px solid ${bookingData.time === t ? T.amber : T.border}`, borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>{t}</button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Detalhes (opcional)</label>
            <textarea placeholder="Ex: Ar condicionado parou de gelar após queda de luz..." value={bookingData.desc} onChange={e => setBookingData({ ...bookingData, desc: e.target.value })} rows={3} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
          </div>

          <button onClick={onConfirm} disabled={!bookingData.date} style={{ background: bookingData.date ? T.amber : T.dim, color: bookingData.date ? T.bg : T.muted, padding: 18, borderRadius: 16, border: "none", fontSize: 16, fontWeight: 800, marginTop: 10, cursor: bookingData.date ? "pointer" : "default" }}>Confirmar Pedido</button>
        </div>
      </div>
    </div>
  );
}

// ─── REG MODAL ───────────────────────────────────────────────
function RegModal({ step, setStep, form, setForm, onClose, onDone }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "flex-end" }}>
      <div style={{ width: "100%", background: T.bg, borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", animation: "slideIn .3s ease both" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 700 }}>Etapa {step} de 2</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 20 }}>×</button>
        </div>
        
        {step === 1 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <input placeholder="Nome da Empresa" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <select value={form.cat} onChange={e => setForm({ ...form, cat: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }}>
              <option value="">Selecione a Categoria</option>
              {CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <input placeholder="Cidade / Estado" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} disabled={form.isOnline} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, color: T.cream, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={form.isOnline} onChange={e => setForm({ ...form, isOnline: e.target.checked, city: e.target.checked ? "Brasil" : "" })} style={{ width: 18, height: 18 }} />
              Atendo de forma remota/online (Nacional)
            </label>
            <button onClick={() => setStep(2)} disabled={!form.name || !form.cat} style={{ background: form.name ? T.amber : T.dim, color: form.name ? T.bg : T.muted, padding: 16, borderRadius: 12, border: "none", fontSize: 16, fontWeight: 700, marginTop: 10 }}>Próximo</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <textarea placeholder="Descrição curta (ex: Especialista em ar-condicionado com 10 anos de exp...)" value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} rows={4} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <input placeholder="Telefone (WhatsApp)" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <input placeholder="Horário de Funcionamento (ex: Seg a Sex, 08h-18h)" value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <input placeholder="Site (opcional)" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <input placeholder="Instagram ou Rede Social (opcional)" value={form.instagram} onChange={e => setForm({ ...form, instagram: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            <button onClick={onDone} disabled={!form.desc || !form.phone} style={{ background: form.desc ? T.green : T.dim, color: form.desc ? T.bg : T.muted, padding: 16, borderRadius: 12, border: "none", fontSize: 16, fontWeight: 700, marginTop: 10 }}>Finalizar Cadastro</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PLANS MODAL ─────────────────────────────────────────────
function PlansModal({ onClose, onPick }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 200, padding: 20, overflowY: "auto", animation: "slideIn .3s ease both" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700 }}>Planos Pro</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 24 }}>×</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 40 }}>
        {PLANS.map(p => (
          <div key={p.id} style={{ border: `2px solid ${p.color}44`, borderRadius: 16, padding: 20, background: T.surface, position: "relative" }}>
            {p.popular && <div style={{ position: "absolute", top: -10, right: 20, background: p.color, color: T.bg, fontSize: 10, fontWeight: 800, padding: "4px 10px", borderRadius: 20 }}>MAIS POPULAR</div>}
            <h3 style={{ color: p.color, fontSize: 20, margin: "0 0 4px" }}>{p.name}</h3>
            <div style={{ fontSize: 28, color: T.cream, fontWeight: 800, marginBottom: 16 }}>{p.price} <span style={{ fontSize: 14, color: T.muted, fontWeight: 400 }}>{p.period}</span></div>
            <ul style={{ padding: 0, margin: "0 0 20px", listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
              {p.features.map(f => (
                <li key={f} style={{ color: T.text, fontSize: 14 }}>✓ {f}</li>
              ))}
            </ul>
            <button onClick={() => onPick(p.id)} style={{ width: "100%", background: p.color, color: p.id === "free" ? T.text : T.bg, border: "none", padding: 14, borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>{p.cta}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── REV MODAL ───────────────────────────────────────────────
function RevModal({ onClose }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 200, padding: 20, overflowY: "auto", animation: "fadeUp .3s ease both" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700 }}>Modelo de Receita</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 24 }}>×</button>
      </div>
      <p style={{ color: T.text, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>O Servix é uma plataforma gratuita para usuários. A monetização ocorre exclusivamente através dos prestadores de serviço (B2B).</p>
      
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {REV.map(r => (
          <div key={r.title} style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, display: "flex", gap: 14 }}>
            <div style={{ fontSize: 28 }}>{r.icon}</div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <div style={{ color: T.cream, fontWeight: 700 }}>{r.title}</div>
                <span style={{ fontSize: 10, background: T.surface, color: T.amber, padding: "2px 8px", borderRadius: 10 }}>{r.tag}</span>
              </div>
              <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.4 }}>{r.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
