import { useState, useEffect, useCallback, useRef } from "react";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot, collection, query, getDocs, updateDoc, serverTimestamp, where, addDoc, orderBy, deleteDoc, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./lib/firebase";
import Cropper from "react-easy-crop";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import ChatModal from "./components/ChatModal";
import { motion, AnimatePresence } from "motion/react";
import { 
  Brush, Zap, Droplet, Paintbrush, Leaf, Truck, Snowflake, Laptop, Globe, BookOpen, Lock, Activity,
  Briefcase, Heart, MessageCircle, Settings, Home as HomeIcon, Search as SearchIcon, Calendar, User as UserIcon, LogOut, Sun, Moon,
  Star, BadgeCheck, ChevronRight, X, Phone, CheckCircle, ShieldCheck, MapPin, Compass,
  DollarSign, PieChart, Volume2, Lightbulb, Rocket, Sparkles, Trophy,
  Building, LayoutGrid, CheckSquare, Plus, ArrowRight, Clock, ImageIcon
} from "lucide-react";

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
  surfaceAlpha: "var(--surface-alpha)",
  text:     "var(--text)",
};

const compressImage = (f: File, wMax=300, hMax=300): Promise<string> => {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width; let h = img.height;
        if(w>wMax){h*=wMax/w;w=wMax;}
        if(h>hMax){w*=hMax/h;h=hMax;}
        canvas.width=w; canvas.height=h;
        canvas.getContext("2d")?.drawImage(img,0,0,w,h);
        resolve(canvas.toDataURL("image/jpeg", 0.4));
      };
      img.src = ev.target?.result as string;
    };
    r.readAsDataURL(f);
  });
};

const getCroppedImg = (imageSrc: string, pixelCrop: any): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      const maxW = 800;
      let targetW = pixelCrop.width;
      let targetH = pixelCrop.height;
      if (targetW > maxW) {
         targetH = (maxW / targetW) * targetH;
         targetW = maxW;
      }
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('No context');
      ctx.drawImage(
        img,
        pixelCrop.x, pixelCrop.y,
        pixelCrop.width, pixelCrop.height,
        0, 0,
        targetW, targetH
      );
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => reject('Error loading image');
  });
};

const FD = "'Outfit', sans-serif";
const FB = "'Inter', ui-sans-serif, system-ui, sans-serif";

const GF = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;600;700;800;900&display=swap');
@keyframes blink { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.8; transform: scale(1.02); } 100% { opacity: 1; transform: scale(1); } }
@keyframes slideIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.03); } 100% { transform: scale(1); } }
@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
:root {
  --bg: #FFFFFF;
  --surface: #F8FAFC;
  --surface-alpha: rgba(248, 250, 252, 0.9);
  --card: #FFFFFF;
  --border: #F1F5F9;
  --amber: #F97316;
  --amberSoft: rgba(249, 115, 22, 0.1);
  --coral: #EF4444;
  --coralSoft: rgba(239, 68, 68, 0.1);
  --cream: #0F172A;
  --text: #334155;
  --muted: #64748B;
  --dim: #E2E8F0;
  --green: #10B981;
}
.dark {
  --bg: #12100E;
  --surface: #1C1915;
  --surface-alpha: rgba(28, 25, 21, 0.9);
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
  {id:"eletricista",icon: <Zap size={24} />, label:"Eletricista",  color:"#FFD700"},
  {id:"encanador",  icon: <Droplet size={24} />,label:"Encanador",color:"#60A5FA"},
  {id:"pintor",     icon: <Paintbrush size={24} />,label:"Pintor",   color:"#FF6B4A"},
  {id:"jardineiro", icon: <Leaf size={24} />,label:"Jardineiro",    color:"#52C882"},
  {id:"faxineira",  icon: <Brush size={24} />,label:"Faxineira",   color:"#F5A623"},
  {id:"marceneiro", icon: <Briefcase size={24} />,label:"Marceneiro", color:"#C084FC"},
  {id:"pedreiro",   icon: <Briefcase size={24} />,label:"Pedreiro", color:"#9CA3AF"},
  {id:"chaveiro",   icon: <Lock size={24} />,label:"Chaveiro", color:"#34D399"},
  {id:"mecanico",   icon: <Truck size={24} />,label:"Mecânico", color:"#F87171"},
  {id:"serralheiro",icon: <Briefcase size={24} />,label:"Serralheiro", color:"#A3A3A3"},
  {id:"online",    icon: <Globe size={24} />,label:"Online",color:"#10B981"},
  {id:"aulas",     icon: <BookOpen size={24} />,label:"Aulas / Tutoria",color:"#F43F5E"},
  {id:"seguranca", icon: <Lock size={24} />,label:"Segurança", color:"#FB923C"},
];

const COS: any[] = [];

const PLANS = [
  {id:"free",   name:"Gratuito",price:"R$ 0",     period:"/mês",color:T.muted,  features:["Perfil e descrições", "Horários e WhatsApp", "Acesso à Localização Google Maps", "Sem Site ou Redes Sociais no Perfil", "Sem galeria de fotos"],cta:"Começar Grátis"},
  {id:"basic",  name:"Básico",  price:"R$ 49,90", period:"/mês",color:"#60A5FA",features:["Link para Site e Instagram", "Até 2 fotos na galeria", "Avaliações visíveis", "Badge de Verificado"],cta:"Assinar Básico"},
  {id:"premium",name:"Premium", price:"R$ 129,90",period:"/mês",color:T.amber,  features:["Destaque no Topo das Buscas", "Banner de capa profissional", "Até 5 fotos na galeria","Chat Direto com Clientes","Selo Super Pro"],cta:"Assinar Premium",popular:true},
];

const REV = [
  {icon: <DollarSign size={20} />,title:"Assinaturas Mensais",   desc:"Planos Básico (R$49,90) e Premium (R$129,90)",         tag:"Recorrente"},
  {icon: <Star size={20} />,title:"Destaque em Busca",      desc:"Empresas pagam para aparecer no topo dos resultados",  tag:"Por período"},
  {icon: <PieChart size={20} />,title:"Comissão por Lead",      desc:"5% sobre contratos fechados via plataforma",           tag:"Por transação"},
  {icon: <BadgeCheck size={20} />,title:"Verificação Express",    desc:"Taxa R$29,90 para verificação rápida do negócio",      tag:"Por empresa"},
  {icon: <Volume2 size={20} />,title:"Anúncios Patrocinados",  desc:"Campanhas de marketing segmentadas dentro do app",     tag:"CPM / CPC"},
];

// ============================================================
// CAMADA DE CACHE — evita chamadas repetidas ao banco e à API
// ============================================================
const cache = {
  web: new Map(),      // cache da web: nicho → [resultados]
  TTL_MS: 5 * 60 * 1000, // 5 minutos

  setWeb(key: string, data: any[]) {
    this.web.set(key, { data, ts: Date.now() });
  },
  getWeb(key: string) {
    const entry = this.web.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts > this.TTL_MS) { this.web.delete(key); return null; }
    return entry.data;
  },
};

// ─── ROOT ────────────────────────────────────────────────────
export default function Servix() {
  const [screen, setScreen] = useState("splash");
  const [user, setUser]     = useState(null as any);
  const [tab, setTab]       = useState("home");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [q, setQ]           = useState("");
  const [cat, setCat]       = useState<string | null>(null);
  const [webBusinesses, setWebBusinesses] = useState<any[]>([]);
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [comp, setComp]     = useState<any>(null);
  const [favs, setFavs]     = useState<number[]>([2,5]);
  const [bks, setBks]       = useState<any[]>([]);
  const [notif, setNotif]   = useState<any>(null);
  const [modal, setModal]   = useState<string | null>(null);
  const [targetBooking, setTargetBooking] = useState<any>(null);
  const [bizNotifications, setBizNotifications] = useState<any[]>([]);
  const [unreadChats, setUnreadChats] = useState<any[]>([]);
  const [showUnreadToast, setShowUnreadToast] = useState(false);
  const [userChats, setUserChats] = useState<any[]>([]);
  const [userMode, setUserMode] = useState<"client" | "biz">("client");
  const [radarReqs, setRadarReqs] = useState<any[]>([]);
  const [sosReqs, setSosReqs] = useState<any[]>([]);
  const [step, setStep]     = useState(1);
  const [form, setForm]     = useState({name:"",phone:"",city:"",desc:"",cat:"", customCat:"", plan:"free", isOnline: false, hours: "", website: "", instagram: ""});
  const [bookingData, setBookingData] = useState({ date: "", time: "Manhã", desc: "", phone: "" });
  const [isDark, setIsDark] = useState(false);
  const [locationName, setLocationName] = useState("Brasil");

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
          setLocationName("Brasil");
        }
      }, () => {
        setLocationName("Brasil");
      });
    } else {
      setLocationName("Brasil");
    }
  };

  useEffect(() => {
    // Attempt auto-fetching GPS location on mount if possible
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
      getDocs(qBiz).then((snap) => {
        const bs: any[] = [];
        snap.forEach(d => bs.push({ ...d.data(), id: d.id }));
        setBusinesses(bs);
      }).catch((e: any) => handleFirestoreError(e, OperationType.LIST, "businesses"));
    } catch(e) {}
  }, [authChecking]);

  useEffect(() => {
    if (!user) return;
    try {
      const qMyBiz = query(collection(db, "businesses"), where("ownerId", "==", user.uid));
      const unsub = onSnapshot(qMyBiz, snap => {
        const myBizes: any[] = [];
        snap.forEach(d => myBizes.push({ ...d.data(), id: d.id }));
        setBusinesses(prev => {
          const newBs = [...prev];
          myBizes.forEach(ub => {
            const idx = newBs.findIndex(b => b.id === ub.id);
            if (idx >= 0) newBs[idx] = { ...newBs[idx], ...ub };
            else newBs.push(ub);
          });
          // Also remove deleted ones if we want (optional)
          return newBs;
        });
      });
      return unsub;
    } catch (e) {}
  }, [user]);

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

  useEffect(() => {
    if (!user) { setUnreadChats([]); setUserChats([]); return; }
    try {
      const qChats = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
      const unsub = onSnapshot(qChats, snap => {
         const unread: any[] = [];
         const allChats: any[] = [];
         snap.forEach(d => {
            const data = d.data();
            allChats.push({ ...data, id: d.id });
            if (data.lastSenderId && data.lastSenderId !== user.uid) {
               unread.push({ ...data, id: d.id });
            }
         });
         setUnreadChats(unread);
         setUserChats(allChats);
      });
      return unsub;
    } catch(err) {}
  }, [user]);

  useEffect(() => {
    if (!user) return;
    try {
      const qRadar = query(collection(db, "radar_requests"));
      const unsubR = onSnapshot(qRadar, snap => {
         const reqs: any[] = [];
         snap.forEach(d => {
             if (d.data().status === "Aberto") reqs.push({ ...d.data(), id: d.id });
         });
         setRadarReqs(reqs.sort((a,b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.() || 0));
      }, (error) => {
         handleFirestoreError(error, OperationType.GET, 'radar_requests');
      });
      const qSos = query(collection(db, "sos_requests"));
      const unsubS = onSnapshot(qSos, snap => {
         const reqs: any[] = [];
         snap.forEach(d => {
             if (d.data().status === "Aberto") reqs.push({ ...d.data(), id: d.id });
         });
         setSosReqs(reqs.sort((a,b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.() || 0));
      }, (error) => {
         handleFirestoreError(error, OperationType.GET, 'sos_requests');
      });
      return () => { unsubR(); unsubS(); };
    } catch(err) {}
  }, [user]);

  useEffect(() => {
    if (unreadChats.length > 0) {
      setShowUnreadToast(true);
      const t = setTimeout(() => setShowUnreadToast(false), 2500); // 2.5s for readability
      return () => clearTimeout(t);
    } else {
      setShowUnreadToast(false);
    }
  }, [unreadChats.length]);

  const loginGoogle = async () => { 
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Bem-vindo ao Servix! <Sparkles size={16} /></span>); 
    } catch (e: any) { toast(`Erro: ${e.message}`, "err"); }
  };
  
  const loginEmail = async (email: string, pass: string, isCreate: boolean) => {
    try {
      if (isCreate) await createUserWithEmailAndPassword(auth, email, pass);
      else await signInWithEmailAndPassword(auth, email, pass);
      toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Bem-vindo ao Servix! <Sparkles size={16} /></span>); 
    } catch (e: any) { toast(`Erro: ${e.message}`, "err"); }
  };
  useEffect(() => {
    const myBizIds = businesses.filter((b: any) => b.ownerId === user?.uid).map((b: any) => b.id);
    if (!user || myBizIds.length === 0) return;
    try {
      if (myBizIds.length <= 10) {
        const qBizBks = query(collection(db, "bookings"), where("businessId", "in", myBizIds));
        const unsub = onSnapshot(qBizBks, (snap) => {
          const docs: any[] = [];
          snap.forEach(d => {
             const data = d.data();
             if (data.status === "Aguardando confirmação" || data.status === "pending") {
                docs.push({ ...data, id: d.id });
             }
          });
          setBizNotifications(docs);
        });
        return unsub;
      }
    } catch(e) {}
  }, [user, businesses]);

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
        businessIcon: (c.icon || cat?.icon) ? (c.icon || cat?.icon) : "Briefcase",
        status: "Aguardando confirmação",
        date: bookingData.date || new Date().toLocaleDateString("pt-BR"),
        timePref: bookingData.time,
        desc: bookingData.desc,
        clientPhone: bookingData.phone || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(doc(db, "bookings", bId), payload);
      setBks(p=>[...p,{...c,status:"Aguardando confirmação",date:payload.date,timePref:payload.timePref,desc:payload.desc,uid:bId}]);
      toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Pedido enviado! <CheckCircle size={16} /></span>);
      setModal(null);
      setComp(null);
      setBookingData({ date: "", time: "Manhã", desc: "", phone: "" });
    } catch(e) {
      handleFirestoreError(e, OperationType.CREATE, "bookings");
      toast("Erro ao enviar pedido", "err");
    }
  };
  const fav   = (id: number) => setFavs(p=>p.includes(id)?p.filter(f=>f!==id):[...p,id]);

  useEffect(() => {
    if (!cat && !q) {
      setWebBusinesses([]);
      return;
    }
    
    // We only trigger web search if they explicitly type a query or select a category
    const tId = setTimeout(async () => {
      let label = "";
      if (cat) {
        label = CATS.find(x => x.id === cat)?.label || "";
      }
      if (q) label = label ? `${label} ${q}` : q;
      
      if (!label) return;
      
      const city = locationName === "Buscando local..." ? "Brasil" : locationName;
      const cacheKey = `${label}-${city}`;
      const cached = cache.getWeb(cacheKey);
      
      if (cached) {
         setWebBusinesses(cached);
         return;
      }
      
      setIsSearchingWeb(true);
      try {
        const response = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ city, catLabel: label })
        });
        const data = await response.json();
        
        if (!response.ok) {
           throw new Error(data.error || "Erro ao buscar na Web");
        }
        
        if (data.results && Array.isArray(data.results)) {
           const processed = data.results.map((r: any) => ({
             ...r,
             isWeb: true,
             id: "web_" + Math.random(),
             plan: "free",
             cat: cat || r.cat || "Web"
           }));
           cache.setWeb(cacheKey, processed);
           setWebBusinesses(processed);
        }
      } catch (e: any) {
        console.error(e);
        alert(e.message);
      } finally {
        setIsSearchingWeb(false);
      }
    }, 800);

    return () => clearTimeout(tId);
  }, [cat, q, locationName]);

  const filtered = businesses.filter(c=>{
    const normalize = (s: string) => s ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : "";
    const qs = normalize(q);
    const uLoc = normalize(locationName);
    const cLoc = normalize(c.city);
    const locMatch = c.isOnline || (c.city && (uLoc.includes(cLoc) || cLoc.includes(uLoc))) || locationName === "Brasil" || locationName === "Buscando local...";
    const catMatch = c.cat ? normalize(c.cat).includes(qs) : false;
    const descMatch = c.desc ? normalize(c.desc).includes(qs) : false;
    return locMatch && (!q || normalize(c.name).includes(qs) || descMatch || catMatch || (c.tags || []).some((t: string) => normalize(t).includes(qs)) || (c.customTags || []).some((t: string) => normalize(t).includes(qs))) && (!cat || c.cat === cat);
  }).sort((a,b)=>{
    const planP = (b.plan==="premium"?1:0) - (a.plan==="premium"?1:0);
    if(planP !== 0) return planP;
    return (b.rating || 0) - (a.rating || 0);
  });

  const combinedList = [...filtered, ...webBusinesses];

  return(
    <AnimatePresence mode="wait">
      {screen==="splash" && (
         <motion.div key="splash" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, scale: 0.98}} transition={{duration: 0.4}} className={isDark?"dark":""} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Splash isDark={isDark}/>
         </motion.div>
      )}
      {screen==="landing" && (
         <motion.div key="landing" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, y: -20}} transition={{duration: 0.4}} className={isDark?"dark":""} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Landing isDark={isDark} onLogin={() => setScreen("login")} onReg={() => { setScreen("login"); setTimeout(() => setModal("rev"), 500); }} />
         </motion.div>
      )}
      {screen==="login" && (
         <motion.div key="login" initial={{opacity: 0, scale: 0.98}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}} transition={{duration: 0.4}} className={isDark?"dark":""} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Login isDark={isDark} loginGoogle={loginGoogle} loginEmail={loginEmail} onRev={()=>setModal("rev")} onBack={() => setScreen("landing")}/>
         </motion.div>
      )}
      {screen==="app" && (
         <motion.div key="app" initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: 0.5}} className={isDark?"dark":""}>
            <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,fontFamily:FB,position:"relative",overflow:"hidden", transition:"background 0.3s ease"}}>
            <style>{GF}</style>
            
            {bizNotifications.length > 0 && tab !== "biz" && (
              <div style={{ position: "absolute", top: 20, right: 20, background: T.amber, color: T.bg, padding: "16px 20px", borderRadius: 16, zIndex: 9999, animation: "blink 1.5s infinite", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 32px rgba(255,106,0,0.4)" }} onClick={() => setTab("biz")}>
                <span style={{ fontSize: 24 }}>🔔</span>
                <div>
                   <div style={{ fontWeight: 800, fontSize: 16 }}>Novo Pedido!</div>
                   <div style={{ fontSize: 13, fontWeight: 600 }}>Você tem {bizNotifications.length} orçamento(s) aguardando.</div>
                </div>
              </div>
            )}

      {showUnreadToast && unreadChats.length > 0 && (
        <div style={{ position: "absolute", top: (bizNotifications.length > 0 && tab !== "biz") ? 100 : 20, right: 20, background: "#1F2937", color: "#fff", padding: "16px 20px", borderRadius: 16, zIndex: 9999, animation: "fadeIn 0.3s ease", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }} onClick={() => {
           if (businesses.some((b: any) => b.ownerId === user?.uid)) setTab("biz");
           else setTab("home");
        }}>
          <span style={{ fontSize: 24, display: "flex", alignItems: "center" }}><MessageCircle size={24} /></span>
          <div>
             <div style={{ fontWeight: 800, fontSize: 16 }}>Nova Mensagem!</div>
             <div style={{ fontSize: 13, fontWeight: 600 }}>Você tem {unreadChats.length} nova(s) mensagem(ns).</div>
          </div>
        </div>
      )}

      {notif && <Toast m={notif.m} t={notif.t}/>}
      {comp  && <Detail c={comp} fav={favs.includes(comp.id)} onFav={()=>fav(comp.id)} onBook={()=>setModal("book")} onSchedule={(c: any) => { setComp(c); setModal("schedule"); }} onClose={()=>setComp(null)}/>}
      {modal==="book" && <BookingModal c={comp} bookingData={bookingData} setBookingData={setBookingData} onClose={()=>setModal(null)} onConfirm={()=>book(comp)} />}
      {modal==="schedule" && comp && <ScheduleModal biz={comp} user={user} onClose={()=>setModal(null)} toast={toast} />}
      {modal==="chatTarget" && targetBooking && <ChatModal user={user} business={{ id: targetBooking.businessId, name: targetBooking.businessName || "Chat", ownerId: targetBooking.participants?.[1] || "" }} isBusinessOwner={businesses.find((b:any)=>b.id===targetBooking.businessId)?.ownerId === user?.uid} onClose={() => setModal(null)} />}
      {modal==="rate" && targetBooking && <RatingModal c={targetBooking} onClose={()=>setModal(null)} onConfirm={async (score: number, desc: string) => {
        try {
          await updateDoc(doc(db, "bookings", targetBooking.id), { status: "evaluated", score, review: desc, updatedAt: serverTimestamp() });
          setBks(p => p.map(b => b.id === targetBooking.id ? { ...b, status: "evaluated" } : b));

          // Atualiza nota da empresa
          const bizRef = doc(db, "businesses", targetBooking.businessId);
          const bizSnap = await getDoc(bizRef);
          if (bizSnap.exists()) {
             const bData = bizSnap.data();
             const newSum = (bData.rating || 5.0) * (bData.revCount || 0) + score;
             const revCount = (bData.revCount || 0) + 1;
             const rating = newSum / revCount;
             await updateDoc(bizRef, { rating: Number(rating.toFixed(1)), revCount });
          }

          toast("Avaliação enviada!");
          setModal(null);
        } catch(e) {
          handleFirestoreError(e, OperationType.UPDATE, "bookings");
          toast("Erro ao enviar", "err");
        }
      }} />}
      {modal==="loc" && <div style={{ position: "absolute", zIndex: 300, top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "flex-end" }}>
        <div style={{ width: "100%", background: T.bg, padding: "24px 20px 40px", borderRadius: "24px 24px 0 0" }}>
           <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
             <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 700 }}>Alterar Localização</h3>
             <button onClick={()=>setModal(null)} style={{ background: "none", border: "none", color: T.muted, fontSize: 20 }}>×</button>
           </div>
           <input autoFocus placeholder="Digite sua cidade ou estado" value={locationName === "Brasil" ? "" : locationName} onChange={e => setLocationName(e.target.value)} style={{ width: "100%", padding: 16, borderRadius: 16, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16, marginBottom: 16 }} />
           
           <button onClick={() => { requestLocation(); setModal(null); }} style={{ width: "100%", padding: 16, borderRadius: 16, background: T.card, border: `1px solid ${T.border}`, color: T.text, fontSize: 16, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
             <span style={{display: "flex", color: T.amber}}><MapPin size={20} /></span> Usar minha localização GPS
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
              cat: form.cat === "outros" ? (form.customCat || "Outros") : form.cat,
              city: form.isOnline ? "Brasil" : form.city,
              isOnline: form.isOnline || form.city.toLowerCase() === "brasil",
              desc: form.desc,
              plan: form.plan,
              photoURL: "",
              bannerURL: "",
              gallery: [],
              tags: [...new Set(`${form.name} ${form.desc} ${form.cat === "outros" ? form.customCat : form.cat}`.split(/\s+/).map(w => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()).filter(w => w.length > 2))],
              rating: 0,
              revCount: 0,
              phone: form.phone,
              hours: form.hours || "",
              website: form.website || "",
              instagram: form.instagram || "",
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
           });
           toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Empresa cadastrada! <Sparkles size={16} /></span>);
           setModal(null);
           setStep(1);
        } catch(e) { handleFirestoreError(e, OperationType.CREATE, "businesses"); toast("Erro ao cadastrar", "err"); }
      }}/>}
      {modal==="plans" && <PlansModal onClose={()=>setModal(null)} onPick={async (p: string) => {
        const myBiz = businesses.find(b => b.ownerId === user?.uid);
        if (myBiz) {
          try {
            await updateDoc(doc(db, "businesses", myBiz.id), { plan: p, updatedAt: serverTimestamp() });
            toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Plano alterado para {p.toUpperCase()} <CheckCircle size={16} /></span>);
          } catch(e) {
            handleFirestoreError(e, OperationType.UPDATE, "businesses");
            toast("Erro ao alterar plano", "err");
          }
        } else {
          setForm({...form, plan: p});
          toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Plano selecionado <CheckCircle size={16} /></span>);
        }
        setModal(null);
      }}/>}
      {modal==="rev" && <RevModal onClose={()=>setModal(null)}/>}

      <div style={{height:"100vh",overflowY:"auto"}}>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            {tab==="home"  && <Home viewMode={viewMode} setViewMode={setViewMode} user={user} locationName={locationName} list={combinedList} q={q} setQ={setQ} isSearchingWeb={isSearchingWeb} cat={cat} setCat={setCat} favs={favs} fav={fav} pick={setComp} onReg={()=>setModal("reg")} onRev={()=>setModal("rev")} onLoc={()=>setModal("loc")} setTab={setTab} userBiz={businesses.find((b:any) => b.ownerId === user?.uid)} unreadChats={unreadChats} onChatClick={(chat: any) => { setTargetBooking(chat); setModal("chatTarget"); }} userMode={userMode} />}
            {tab==="radar" && <Radar user={user} businesses={businesses} setTab={setTab} toast={toast} radarReqs={radarReqs} userMode={userMode} />}
            {tab==="sos"   && <SOS user={user} businesses={businesses} pick={setComp} toast={toast} sosReqs={sosReqs} userMode={userMode} />}
            {tab==="bks"   && <Bookings bks={bks} userChats={userChats} onRate={(b: any) => { setTargetBooking(b); setModal("rate"); }} onCancel={async (bId: string) => {
              if (!window.confirm("Deseja realmente cancelar este pedido?")) return;
              try {
                await updateDoc(doc(db, "bookings", bId), { status: "Cancelado", updatedAt: serverTimestamp() });
                toast("Pedido cancelado!");
              } catch(e: any) {
                handleFirestoreError(e, OperationType.UPDATE, "bookings");
                toast("Erro ao cancelar", "err");
              }
            }} />}
            {tab==="agenda_biz" && <AgendaBiz userBizs={businesses.filter((b:any) => b.ownerId === user?.uid)} bks={bks} toast={toast} />}
            {tab==="biz"   && <Business onReg={()=>setModal("reg")} onPlans={()=>setModal("plans")} onRev={()=>setModal("rev")} userBizs={businesses.filter((b:any) => b.ownerId === user?.uid)} user={user}/>}
            {tab==="prof"  && <Profile user={user} isDark={isDark} toggleDark={() => setIsDark(!isDark)} onLogout={logout} setTab={setTab} favs={favs} fav={fav} pick={setComp} businesses={businesses} userMode={userMode} setUserMode={(m: any) => { setUserMode(m); setTab("home"); }} onLoc={()=>setModal("loc")} onReg={()=>setModal("reg")} />}
            {tab==="admin" && <AdminPanel user={user} businesses={businesses} setTab={setTab} />}
          </motion.div>
        </AnimatePresence>
        <div style={{height:90}}/>
      </div>
      <Nav tab={tab} setTab={setTab} badge={{ bks: bks.filter(b=>b.status==="Aguardando confirmação").length, msgs: 0, radar: userMode === "biz" ? radarReqs.filter(r => r.userId !== user?.uid).length : 0, sos: userMode === "biz" ? sosReqs.filter(r => r.userId !== user?.uid).length : 0 }} user={user} userMode={userMode} businesses={businesses} />
    </div>
    </motion.div>
    )}
    </AnimatePresence>
  );
}

// ─── SPLASH ──────────────────────────────────────────────────
function Splash({ isDark }: any){
  return(
    <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:FB,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",width:400,height:400,borderRadius:"50%",background:`radial-gradient(circle, ${T.amberSoft}, transparent 70%)`,top:"5%",left:"50%",transform:"translateX(-50%)",pointerEvents:"none"}}/>
      <div style={{animation:"pulse 2s ease-in-out infinite",textAlign:"center",position:"relative"}}>
        <img src="/SERVIX.png" alt="Servix Logo" style={{ width: 400, maxWidth: "90%", marginBottom: 12, filter: `drop-shadow(0 0 16px ${T.amberSoft})` }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
        <div className="fallback-logo" style={{fontSize:80,filter:`drop-shadow(0 0 36px ${T.amberSoft})`,marginBottom:12, display: "none"}}>⚡</div>
        <div className="fallback-logo" style={{fontFamily:FD,fontSize:56,fontWeight:900,color:T.cream,letterSpacing:-2,lineHeight:1, display: "none"}}>Servix</div>
        <div style={{color:T.muted,fontSize:14,marginTop:12,letterSpacing:2}}>SEU SERVIÇO, NA HORA CERTA</div>
        <div style={{ background: "#ccc5", color: T.cream, fontSize: 12, padding: "6px 12px", borderRadius: 20, marginTop: 16, display: "inline-block", fontWeight: 600, border: `1px solid ${T.border}` }}>🇧🇷 Do Oiapoque ao Chuí</div>
      </div>
      <div style={{position:"absolute",bottom:60,display:"flex",gap:6}}>
        {[0,1,2].map(i=><div key={i} style={{width:i===0?28:7,height:7,borderRadius:4,background:i===0?T.amber:T.dim,transition:"all .3s"}}/>)}
      </div>
    </div>
  );
}

// ─── LANDING PAGE ────────────────────────────────────────────
function Landing({ isDark, onLogin, onReg }: any) {
  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data?.type === 'NAV_LOGIN') {
        onLogin();
      }
      if (e.data?.type === 'NAV_REG') {
        onReg();
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [onLogin, onReg]);

  return (
    <iframe src="/landing.html" style={{ width: "100%", border: "none", height: "100vh" }} title="Landing Page" />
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
        <img src="/SERVIX.png" alt="Servix Logo" style={{ width: 360, maxWidth: "90%", marginBottom: 16 }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
        <div className="fallback-logo" style={{fontSize:70,filter:`drop-shadow(0 0 28px ${T.amberSoft})`,marginBottom:10, display: "none"}}>⚡</div>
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
              <button onClick={loginGoogle} style={{background:T.cream,border:"none",borderRadius:16,padding:"15px 20px",fontSize:15,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:12,color:"#111",fontFamily:FB,boxShadow:`0 6px 28px ${T.amberSoft}`}}>
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                Continuar com Google
              </button>
              <button onClick={() => setShowEmailDialog(true)} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:16,padding:"14px 20px",fontSize:14,fontWeight:600,cursor:"pointer",color:T.text,fontFamily:FB}}>📧  Entrar com E-mail</button>
            </>
          )}
        </div>
        <div onClick={onRev} style={{marginTop:36,padding:"14px 20px",background:T.amberSoft,borderRadius:14,border:`1px solid ${T.amberSoft}`,maxWidth:360,width:"100%",cursor:"pointer"}}>
          <p style={{color:T.amber,fontSize:13,margin:0,textAlign:"center",fontWeight:600,lineHeight:1.6, display: "flex", flexDirection: "column", alignItems: "center", gap: 4}}><span style={{display: "flex", alignItems: "center", gap: 4}}><Building size={16} /> Tem uma empresa? Cadastre-se agora</span><span style={{color:T.muted,fontWeight:400,fontSize:12, display: "flex", alignItems: "center", gap: 4}}><Lightbulb size={12} /> Veja como ganhar dinheiro com o Servix →</span></p>
        </div>
      </div>
      <p style={{color:T.dim,fontSize:11,textAlign:"center",padding:"0 28px 32px",lineHeight:1.7}}>Ao continuar você concorda com os <span style={{color:T.amber}}>Termos de Uso</span> e <span style={{color:T.amber}}>Política de Privacidade</span></p>
    </div>
  );
}

// ─── HOME ────────────────────────────────────────────────────
function Home({user,locationName,list,q,setQ,isSearchingWeb,cat,setCat,favs,fav,pick,onReg,onRev,onLoc,setTab,userBiz,unreadChats,onChatClick,userMode,viewMode,setViewMode}: any){
  const feat = list.filter((c: any) => c.plan === "premium" && c.bannerURL && !c.isWeb);
  const mockupFeat = list.filter((c: any) => c.feat && !c.isWeb);
  const [fi,setFi]=useState(0);
  useEffect(()=>{
    if(feat.length===0 && mockupFeat.length === 0) return;
    const len = feat.length > 0 ? feat.length : mockupFeat.length;
    const t=setInterval(()=>setFi(i=>(i+1)%len),3600);
    return()=>clearInterval(t);
  },[feat.length, mockupFeat.length]);
  
  const currentFeat = feat.length > 0 ? feat[fi] : mockupFeat[fi];
  return(
    <div style={{background:T.bg}}>
      {/* HEADER */}
      <div style={{background:T.bg,padding:"32px 20px 20px",position:"relative", display: "flex", flexDirection: "column", gap: 16}}>
        <div style={{display: "flex", justifyContent: "space-between", alignItems: "flex-start"}}>
          <div style={{display: "flex", flexDirection: "column", gap: 6}}>
            <div style={{display: "flex", alignItems: "center", gap: 8}}>
               <img src="/SERVIX.png" alt="Servix" style={{ height: 80, objectFit: "contain" }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelector('.fallback-logo')?.removeAttribute('style') }} />
               <h2 className="fallback-logo" style={{fontFamily:FD,color:T.cream,fontSize:48,fontWeight:900,letterSpacing:-1, margin:0, display: "none"}}>Servix</h2>
            </div>
            <div style={{color:T.cream,fontSize:18,fontWeight:700}}>
              Olá, {userMode === "biz" && userBiz?.name ? userBiz.name : (user?.name ? user.name.split(" ")[0] : (user?.email?.split('@')[0] || "Usuário"))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
            {userBiz && (
              <button onClick={() => setTab("biz")} style={{ background: T.card, border: `1px solid ${T.amberSoft}`, color: T.amber, fontSize: 12, fontWeight: 700, padding: "6px 12px", borderRadius: 100, cursor: "pointer", transition: "all .2s" }}>
                Painel Empresa
              </button>
            )}
            <div style={{ position: "relative", cursor: "pointer" }} onClick={() => setTab("prof")}>
              {user?.photoURL ? (
                <img src={user.photoURL} alt="User" style={{width:40,height:40,borderRadius:"50%",objectFit:"cover",boxShadow:`0 4px 16px ${T.amberSoft}`}} />
              ) : (
                <div style={{width:40,height:40,borderRadius:"50%",background:`linear-gradient(135deg,${T.amber},${T.coral})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:T.bg,fontFamily:FD,boxShadow:`0 4px 16px ${T.amberSoft}`}}>{user?.name?.[0]}</div>
              )}
            </div>
          </div>
        </div>
        {/* City Input */}
        <div onClick={onLoc} style={{position:"relative", cursor:"pointer"}}>
          <input readOnly value={locationName === "Brasil" ? "" : locationName} placeholder="Cidade" style={{width:"100%",background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:"14px 16px",color:T.cream,fontSize:15,outline:"none",fontFamily:FB,cursor:"pointer", display: "flex"}}/>
        </div>
        
        {/* Search Input */}
        <div style={{position:"relative"}}>
          <span style={{position:"absolute",left:16,top:"50%",transform:"translateY(-50%)",fontSize:18}}>🔍</span>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar serviços, profissionais..." style={{width:"100%",background:T.card,border:`1px solid ${T.amberSoft}`,borderRadius:14,padding:"14px 40px 14px 46px",color:T.cream,fontSize:15,outline:"none",fontFamily:FB}}/>
          {q&&<button onClick={()=>setQ("")} style={{position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:20}}>×</button>}
        </div>
        
        {/* CATEGORIES CHIPS (from image) */}
        <div className="hide-scrollbar" style={{display:"flex",flexWrap:"nowrap",gap:8, overflowX: "auto", paddingBottom: 8, scrollbarWidth: "none", WebkitOverflowScrolling: "touch", msOverflowStyle: "none" }}>
          {CATS.filter(c => c.id !== "online" && c.id !== "aulas" && c.id !== "seguranca").map((c: any)=>(
             <button key={c.id} onClick={()=>setCat(cat===c.id?null:c.id)} style={{flexShrink: 0, background:cat===c.id?`${c.color}22`:"transparent", border:`1px solid ${cat===c.id?c.color:T.surface}`, color:cat===c.id?c.color:T.muted, padding:"6px 14px", borderRadius:100, fontSize:13, fontWeight:600, cursor:"pointer", transition:"all 0.2s"}}>
               {c.label}
             </button>
          ))}
        </div>
      </div>

      {/* PREMIUM SLIDESHOW */}
      {!q && !cat && currentFeat && (
        <div style={{padding:"0 20px 24px", animation: "fadeIn 0.5s ease"}}>
          <div style={{color:T.cream,fontWeight:700,fontSize:16,fontFamily:FD,marginBottom:12, display: "flex", alignItems: "center", gap: 6}}><Star fill={T.amber} size={16} color={T.amber} /> Destaques {locationName === "Brasil" || locationName === "Buscando local..." ? "Nacionais" : `em ${locationName.split(',')[0]}`}</div>
          <div onClick={() => pick(currentFeat)} style={{ position: "relative", width: "100%", height: 180, borderRadius: 24, overflow: "hidden", cursor: "pointer", border: `1px solid ${T.amberSoft}`, boxShadow: `0 8px 32px ${T.amberSoft}` }}>
             {currentFeat.bannerURL ? (
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `url(${currentFeat.bannerURL})`, backgroundSize: "cover", backgroundPosition: "center", transition: "all 0.5s" }} />
             ) : (
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: `radial-gradient(circle, ${T.amberSoft}, ${T.surface})` }} />
             )}
             <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "30px 20px 16px", background: `linear-gradient(transparent, rgba(0,0,0,0.9))` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                   {currentFeat.photoURL ? (
                      <img src={currentFeat.photoURL} alt="Logo" style={{ width: 48, height: 48, borderRadius: 12, border: `2px solid ${T.amber}`, objectFit: "cover" }} />
                   ) : (
                      <div style={{ width: 48, height: 48, borderRadius: 12, border: `2px solid ${T.amber}`, background: "#ccc8", display: "flex", alignItems: "center", justifyContent: "center", color: T.text }}>{currentFeat.icon || <Briefcase size={24} />}</div>
                   )}
                   <div style={{ flex: 1, paddingBottom: 2 }}>
                     <div style={{ color: "#fff", fontWeight: 800, fontSize: 18, marginBottom: 2 }}>{currentFeat.name}</div>
                     <div style={{ color: T.amber, fontSize: 13, fontWeight: 700 }}>{currentFeat.cat}</div>
                   </div>
                </div>
             </div>
             {(feat.length > 1 || mockupFeat.length > 1) && (
               <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 4 }}>
                 {Array.from({ length: feat.length > 0 ? feat.length : mockupFeat.length }).map((_, i) => (
                   <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i === fi ? T.amber : "rgba(255,255,255,0.3)" }} />
                 ))}
               </div>
             )}
          </div>
        </div>
      )}

      {/* LIST */}
      <div style={{padding:"0 20px", marginTop: 12}}>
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

        <div style={{display:"flex", alignItems:"flex-start", justifyContent: "space-between", marginBottom:16}}>
           <div style={{display:"flex", alignItems:"center", gap:12}}>
             <div style={{width: 3, height: 24, background: "#34D399", borderRadius: 4}} />
             <div>
               <div style={{color:T.cream, fontWeight:700, fontSize:18, fontFamily:FD}}>Na Plataforma</div>
               <div style={{color:T.muted, fontSize:12, marginTop:2}}>Verificados • Prontos</div>
             </div>
           </div>
           <div style={{display:"flex", flexDirection: "column", gap: 6, alignItems: "flex-end"}}>
             <div style={{display:"flex", background:T.card, borderRadius:8, overflow:"hidden", border:`1px solid ${T.surface}`}}>
                <button onClick={() => setViewMode("list")} style={{padding:"6px 10px", background:viewMode==="list"?T.surface:"transparent", color:viewMode==="list"?T.amber:T.muted, border:"none", cursor:"pointer"}}><LayoutGrid size={16} style={{transform: "rotate(90deg)"}}/></button>
                <button onClick={() => setViewMode("grid")} style={{padding:"6px 10px", background:viewMode==="grid"?T.surface:"transparent", color:viewMode==="grid"?T.amber:T.muted, border:"none", cursor:"pointer"}}><LayoutGrid size={16}/></button>
             </div>
             {isSearchingWeb && <span style={{fontSize:12,color:T.amber,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Sparkles size={12}/> Buscando...</span>}
           </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:viewMode==="grid"?"repeat(auto-fill, minmax(150px, 1fr))":"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
          {list.map((c: any)=><Card key={c.id} c={c} fav={favs.includes(c.id)} viewMode={viewMode} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
          {list.length===0&&(
              <div style={{ textAlign: "center", padding: "40px 0" }}>
                 <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                 <div style={{ color: T.cream, fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Sem resultados em {locationName}</div>
                 <div style={{ color: T.muted, fontSize: 14, marginBottom: 20 }}>Tente buscar termos mais genéricos.</div>
                 {locationName !== "Brasil" && (
                   <button onClick={() => onLoc()} style={{ background: T.card, border: `1px solid ${T.border}`, padding: "12px 24px", borderRadius: 100, color: T.text, fontWeight: 600, cursor: "pointer" }}>Buscar em todas as regiões</button>
                 )}
              </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── CARD ────────────────────────────────────────────────────
function Card({c,fav,onFav,onPick,viewMode="list"}: any){
  if (c.isWeb) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ scale: 1.01 }} style={{background:T.card,borderRadius:16,border:`1px solid ${T.border}`, borderLeft:`4px solid ${T.amber}`, position:"relative", padding: 16, display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 4px 14px rgba(0,0,0,0.03)"}}>
         <div style={{display: "flex", gap: 14, alignItems: "center"}}>
           <div style={{width:48,height:48,borderRadius:12,background:`${T.dim}22`,display:"flex",alignItems:"center",justifyContent:"center", zIndex: 1, flexShrink: 0, color: T.amber}}>
             <Globe size={24} />
           </div>
           <div style={{flex: 1, minWidth: 0}}>
             <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 4px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6}}>
               {c.name}
             </h3>
             <p style={{color: T.muted, fontSize: 13, margin: "0 0 4px" }}>
               📞 {c.phone || "Não informado"}
             </p>
             <div style={{ fontSize: 11, color: T.amber, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
               <Sparkles size={11} /> Origem: Google
             </div>
           </div>
         </div>
         {c.snippet && <div style={{color: T.muted, fontSize: 13, lineHeight: 1.4, borderTop: `1px dashed ${T.border}`, paddingTop: 10}}>{c.snippet}</div>}
         <div style={{display: "flex", gap: 10, marginTop: 4}}>
           {c.phone && (
             <motion.button whileTap={{ scale: 0.95 }} onClick={() => {
               const phoneStr = c.phone.replace(/\D/g, "");
               window.open(`https://wa.me/55${phoneStr}?text=Olá! Encontrei você no App e gostaria de um serviço.`);
             }} style={{background:"transparent",color:T.amber,border:`1px solid ${T.amber}`,borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:"pointer",flex: 1}}>WhatsApp</motion.button>
           )}
           {c.website && (
             <motion.button whileTap={{ scale: 0.95 }} onClick={() => {
               window.open(c.website.startsWith('http') ? c.website : `https://${c.website}`);
             }} style={{background:T.surface,color:T.muted,border:`1px solid ${T.border}`,borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:600,cursor:"pointer",flex: 1}}>Abrir Link</motion.button>
           )}
         </div>
      </motion.div>
    );
  }

  const cat=CATS.find(x=>x.id===c.cat);
  const IconOrImage = c.photoURL ? (
    <img src={c.photoURL} alt="Logo" style={{width:"100%",height:"100%",borderRadius:14,objectFit:"cover"}} />
  ) : (
    c.icon || cat?.icon || <Briefcase size={28} />
  );

  const TAG_COLORS = ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#F472B6", "#14B8A6", "#FB923C"];
  const displayTags = [];
  if (c.plan === "premium" && c.phone) {
    displayTags.push({ icon: <MessageCircle size={12} />, text: c.phone, color: "#22c55e" });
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
    <div onClick={onPick} style={{background:T.card,borderRadius:32,cursor:"pointer",border:c.plan==="premium"?`1px solid ${T.amberSoft}`:`1px solid ${T.border}`,position:"relative",animation:"fadeUp .35s ease both", overflow: "hidden"}}>
      <div style={{position: "relative"}}>
        {c.plan==="premium" && c.bannerURL ? (
           <div style={{width: "100%", height: 100, backgroundImage: `url(${c.bannerURL})`, backgroundSize: "cover", backgroundPosition: "center"}} />
        ) : null}
        {c.plan==="premium"&&<div style={{position:"absolute",top:12,right:12,background:T.amber,color:T.bg,fontSize:9,padding:"3px 9px",borderRadius:20,fontWeight:800,letterSpacing:.3}}>DESTAQUE</div>}
      </div>
      <div style={{padding: 16, marginTop: c.plan === "premium" && c.bannerURL ? -20 : 0}}>
        <div style={{display: "flex", gap: 14, alignItems: "flex-start"}}>
          <div style={{width:56,height:56,borderRadius:14,background:`${cat?.color || T.dim}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize: c.photoURL ? 0 : 28, zIndex: 1, border: `2px solid ${T.card}`, flexShrink: 0}}>
            {IconOrImage}
          </div>
          <div style={{flex: 1, paddingBottom: 2, minWidth: 0}}>
            <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: "0 0 2px", fontFamily: FD, display: "flex", alignItems: "center", gap: 6}}>
              {c.name}
              {c.plan==="premium" && <span title="Empresa Classificada Premium" style={{display: "flex", color: T.amber}}><Trophy size={16} /></span>}
            </h3>
            {c.plan !== "free" && c.catchphrase && (
              <div style={{color: c.catchphraseColor || T.amber, fontSize: 13, fontWeight: 700, marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>
                {c.catchphrase}
              </div>
            )}
            <p style={{color: T.muted, fontSize: 12, margin: "0 0 10px", display: "flex", alignItems: "center", gap: 6, opacity: 0.8}}>
              {cat?.label || c.cat}{c.city ? ` • ${c.city}` : ""}
            </p>
            {/* Tags na Home */}
            <div style={{display: "flex", flexWrap: "wrap", gap: 6}}>
               {displayTags.map((tag, i) => (
                 <span key={i} style={{ background: `${tag.color}15`, border: `1px solid ${tag.color}40`, color: tag.color, padding: "4px 8px", borderRadius: 8, fontSize: 11, fontWeight: 600 }}>
                    {tag.text}
                 </span>
               ))}
            </div>
          </div>
        </div>
        <div style={{display: "flex", alignItems: "center", gap: 8, marginTop: 12}}>
          <span style={{color: T.amber, fontSize: 13, fontWeight: 700}}>★ {c.revCount ? (c.rating||5).toFixed(1) : "5.0"}</span>
          <span style={{color: T.dim, fontSize: 11}}>({c.revCount || c.rev || 0} aval.)</span>
        </div>
      </div>
    </div>
  );
}


function Chip({ active, color, onClick, children }: any) {
  return (
    <button onClick={onClick} style={{ background: active ? `${color}33` : T.card, border: `1px solid ${active ? color : T.border}`, color: active ? color : T.muted, padding: "8px 16px", borderRadius: 100, fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
      {children}
    </button>
  );
}

function Search({ favs, fav, pick, businesses, locationName, onLoc }: any) {
  const [q, setQ] = useState("");
  const normalize = (s: string) => s ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : "";
  const filtered = businesses.filter((b: any) => {
    const sq = normalize(q);
    return (normalize(b.name).includes(sq) || normalize(b.cat).includes(sq) || b.customTags?.some((t:string) => normalize(t).includes(sq)) || b.tags?.some((t:string) => normalize(t).includes(sq)))
      && (b.isOnline || !locationName || locationName === "Brasil" || normalize(b.city).includes(normalize(locationName)) || normalize(locationName).includes(normalize(b.city)));
  });
  return (
    <div style={{ padding: 20 }}>
      <h2 style={{color:T.cream, fontSize:22, fontWeight:700, marginBottom:8}}>Busca Avançada</h2>
      <p style={{color:T.muted, fontSize:14, marginBottom:20}}>Pesquise por profissionais ou empresas em {locationName}</p>
      <input placeholder="Buscar por nome, categoria ou tag..." value={q} onChange={e => setQ(e.target.value)} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize:15, outline: "none", marginBottom: 20 }} />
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
             <div key={b.id} style={{background:T.card, borderRadius:16, borderLeft: b.type === "agenda" ? `4px solid ${T.amber}` : `1px solid ${T.border}`, borderTop:`1px solid ${T.border}`, borderRight:`1px solid ${T.border}`, borderBottom:`1px solid ${T.border}`, padding:16}}>
                <div style={{fontWeight:700, color:T.cream, fontSize:16, marginBottom:4, display: "flex", alignItems: "center", gap: 8}}>{b.type === "agenda" ? <Calendar size={18} color={T.amber} /> : <Briefcase size={18} color={T.muted} />} {b.businessName || "Serviço"}</div>
                <div style={{color: b.type === "agenda" ? T.amber : T.blue, fontWeight:600, fontSize:14, marginBottom:8}}>Status: {b.status}</div>
                {b.query && <div style={{color:T.muted, fontSize:13, marginBottom:12}}>Detalhes: {b.query}</div>}
                {b.type === "agenda" && (
                   <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, padding: "8px 12px", color: T.cream, fontSize: 13, marginBottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
                      <Clock size={16} color={T.amber} /> {b.date} às {b.time} (Agendado)
                   </div>
                )}
                <div style={{display:"flex", gap:10}}>
                   {(b.status === "Concluído" || b.status === "Finalizado" || b.status === "Aprovado") && (
                      <button onClick={()=>onRate(b)} style={{background:T.amber, color:"#000", border:"none", padding:"8px 16px", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Avaliar Serviço</button>
                   )}
                   {(b.status === "Aguardando confirmação" || b.status === "Pendente") && (
                      <button onClick={()=>onCancel(b.id)} style={{background:T.surface, border:`1px solid ${T.dim}`, color:T.muted, padding:"8px 16px", borderRadius:8, fontWeight:600, cursor:"pointer"}}>Cancelar</button>
                   )}
                </div>
             </div>
          ))}
       </div>
    </div>
  );
}

function Profile({ user, isDark, toggleDark, onLogout, setTab, favs, fav, pick, businesses, userMode, setUserMode, onLoc, onReg }: any) {
  const [subScreen, setSubScreen] = useState("Configurações");
  const [waNotifs, setWaNotifs] = useState(true);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [newName, setNewName] = useState(user?.displayName || "");
  const [showPrivacy, setShowPrivacy] = useState(false);

  const myFavs = businesses.filter((b:any) => favs.includes(b.id));
  const hasBiz = businesses.some((b:any) => b.ownerId === user?.uid);

  const handleSaveProfile = async () => {
    if (!newName.trim()) return;
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: newName });
        // The App component listens to auth state, we might need to force a refresh or just rely on it.
        alert("Perfil atualizado com sucesso!");
        setShowEditProfile(false);
      }
    } catch(e: any) {
      alert("Erro ao atualizar: " + e.message);
    }
  };

  return (
    <div style={{ padding: 20 }}>
       {/* EDIT PROFILE MODAL */}
       {showEditProfile && (
         <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
           <div style={{ background: T.bg, padding: 24, borderRadius: 20, width: "100%", maxWidth: 400 }}>
             <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, margin: "0 0 16px" }}>Meus Dados</h3>
             <label style={{ display: "block", color: T.muted, fontSize: 13, marginBottom: 8 }}>Seu Nome</label>
             <input type="text" value={newName} onChange={e => setNewName(e.target.value)} style={{ width: "100%", background: T.card, border: `1px solid ${T.border}`, padding: 12, borderRadius: 12, color: T.text, marginBottom: 20, fontSize: 16 }} />
             <label style={{ display: "block", color: T.muted, fontSize: 13, marginBottom: 8 }}>Seu E-mail</label>
             <input type="email" value={user?.email || ""} disabled style={{ width: "100%", background: T.card, border: `1px dashed ${T.border}`, padding: 12, borderRadius: 12, color: T.muted, marginBottom: 24, fontSize: 16, opacity: 0.7 }} />
             <div style={{ display: "flex", gap: 12 }}>
               <button onClick={() => setShowEditProfile(false)} style={{ flex: 1, padding: "12px", background: T.surface, color: T.text, border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Cancelar</button>
               <button onClick={handleSaveProfile} style={{ flex: 1, padding: "12px", background: T.amber, color: "#000", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Salvar</button>
             </div>
           </div>
         </div>
       )}

       {/* PRIVACY MODAL */}
       {showPrivacy && (
         <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
           <div style={{ background: T.bg, padding: 24, borderRadius: 20, width: "100%", maxWidth: 400 }}>
             <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, margin: "0 0 16px", display: "flex", alignItems: "center", gap: 8 }}><ShieldCheck size={24} color={T.amber} /> Privacidade</h3>
             <p style={{ color: T.muted, fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
               Suas informações estão protegidas pelos nossos termos de uso e política de privacidade. Serviços oferecidos aqui são regidos pela legislação de proteção de dados. No momento, para excluir sua conta, entre em contato com nosso suporte técnico.
             </p>
             <button onClick={() => setShowPrivacy(false)} style={{ width: "100%", padding: "12px", background: T.surface, color: T.text, border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Entendi</button>
           </div>
         </div>
       )}

       <div style={{display:"flex", alignItems:"center", gap:16, marginBottom:24}}>
          <img src={user?.photoURL || "https://ui-avatars.com/api/?name=User"} style={{width:64, height:64, borderRadius:"50%"}} />
          <div>
            <div style={{color:T.cream, fontSize:20, fontWeight:800}}>{user?.displayName || "Usuário"}</div>
            <div style={{color:T.muted, fontSize:14}}>{user?.email}</div>
          </div>
       </div>

       {hasBiz && (
         <div style={{background:`linear-gradient(135deg, ${T.amberSoft}, transparent)`, padding:20, borderRadius:16, border:`1px solid ${T.amber}40`, marginBottom:24, display:"flex", alignItems:"center", justifyContent:"space-between"}}>
           <div>
              <div style={{color:T.cream, fontWeight:800, fontSize:16, marginBottom:4}}>Modo Atual: {userMode === "biz" ? "Empresa" : "Cliente"}</div>
              <div style={{color:T.amber, fontSize:13}}>Altere a interface.</div>
           </div>
           <button onClick={() => setUserMode(userMode === "biz" ? "client" : "biz")} style={{background:T.amber, color:"#000", padding:"8px 16px", borderRadius:12, fontWeight:800, border:"none", cursor:"pointer"}}>
             Mudar para {userMode === "biz" ? "Cliente" : "Empresa"}
           </button>
         </div>
       )}

       <div style={{display:"flex", gap:10, marginBottom:24}}>
          <button onClick={() => setSubScreen("Configurações")} style={{padding:"8px 16px", background:subScreen==="Configurações"?T.surface:"transparent", color:subScreen==="Configurações"?T.amber:T.muted, border:"none", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Configurações</button>
          <button onClick={() => setSubScreen("Favoritos")} style={{padding:"8px 16px", background:subScreen==="Favoritos"?T.surface:"transparent", color:subScreen==="Favoritos"?T.amber:T.muted, border:"none", borderRadius:8, fontWeight:700, cursor:"pointer"}}>Favoritos</button>
       </div>
       {subScreen === "Favoritos" && (
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(320px, 1fr))",gap:16}}>
             {myFavs.map((c:any) => <Card key={c.id} c={c} fav={favs.includes(c.id)} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
             {myFavs.length===0 && <div style={{color:T.muted}}>Nenhum favorito ainda.</div>}
          </div>
       )}
       {subScreen === "Configurações" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
             
             {/* General Settings */}
             <div style={{background:T.card, borderRadius:16, border:`1px solid ${T.border}`, overflow:"hidden", borderTop: `4px solid ${T.dim}`}}>
                <div style={{padding: "16px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap: 12}}>
                  <div style={{width: 32, height: 32, borderRadius: "50%", background: `${T.amber}15`, color: T.amber, display: "flex", alignItems: "center", justifyContent: "center"}}>
                     <Settings size={18} />
                  </div>
                  <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: 0}}>Preferências do APP</h3>
                </div>
                
                <div onClick={toggleDark} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}>{isDark ? <Moon size={20}/> : <Sun size={20}/>}</span>
                      Opções de Tema
                   </div>
                   <div style={{background: T.surface, padding: "6px 12px", borderRadius: 100, fontSize: 13, color: T.cream, border: `1px solid ${T.border}`}}>
                      {isDark ? "Modo Escuro" : "Modo Claro"}
                   </div>
                </div>

                <div onClick={() => setWaNotifs(!waNotifs)} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><Volume2 size={20}/></span>
                      Notificações pelo WhatsApp
                   </div>
                   <div style={{width: 44, height: 24, borderRadius: 100, background: waNotifs ? T.green : T.surface, position: "relative", transition: "background 0.2s"}}>
                      <div style={{position: "absolute", top: 2, right: waNotifs ? 2 : 22, width: 20, height: 20, borderRadius: "50%", background: "#fff", boxShadow: "0 2px 4px rgba(0,0,0,0.2)", transition: "right 0.2s"}} />
                   </div>
                </div>

                <div onClick={onLoc} style={{padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><MapPin size={20}/></span>
                      Meu Local <span style={{fontSize: 11, color: T.muted, background: T.surface, padding: "2px 6px", borderRadius: 100}}>Editar</span>
                   </div>
                   <ChevronRight size={20} color={T.muted} />
                </div>
             </div>

             {/* Account Details */}
             <div style={{background:T.card, borderRadius:16, border:`1px solid ${T.border}`, overflow:"hidden", borderTop: `4px solid ${T.dim}`}}>
                <div style={{padding: "16px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap: 12}}>
                  <div style={{width: 32, height: 32, borderRadius: "50%", background: `rgba(59, 130, 246, 0.15)`, color: "#3b82f6", display: "flex", alignItems: "center", justifyContent: "center"}}>
                     <UserIcon size={18} />
                  </div>
                  <h3 style={{color: T.cream, fontSize: 16, fontWeight: 700, margin: 0}}>Minha Conta</h3>
                </div>
                
                <div onClick={() => setShowEditProfile(true)} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><CheckCircle size={20}/></span>
                      Meus Dados Pessoais
                   </div>
                   <ChevronRight size={20} color={T.muted} />
                </div>

                <div onClick={() => { if(hasBiz) { setUserMode("biz"); setTab("biz"); } else { onReg(); } }} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><Building size={20}/></span>
                      Gerenciamento de Empresa B2B
                   </div>
                   <ChevronRight size={20} color={T.muted} />
                </div>
                
                <div onClick={() => setShowPrivacy(true)} style={{padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", transition: "background 0.2s"}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><ShieldCheck size={20}/></span>
                      Privacidade e Segurança
                   </div>
                   <ChevronRight size={20} color={T.muted} />
                </div>
             </div>

             {/* System Logout */}
             <div onClick={onLogout} style={{background:`${T.coral}15`, borderRadius:16, border:`1px solid ${T.coral}40`, padding:"16px 20px", display:"flex", alignItems: "center", justifyContent:"center", gap: 10, cursor:"pointer", color:T.coral, fontWeight:700, transition: "background 0.2s"}}>
                <LogOut size={20} />
                Sair da Plataforma
             </div>

          </div>
       )}
    </div>
  );
}

function AgendaBiz({ userBizs, bks, toast }: any) {
  if (userBizs.length === 0) return <div style={{padding: 20, color: T.cream}}>Nenhuma empresa vinculada.</div>;
  const biz = userBizs[0];
  const myAgenda = bks.filter((b: any) => b.bizId === biz.id && b.type === "agenda");

  return (
    <div style={{ padding: 20, paddingBottom: 100 }}>
       <h2 style={{color:T.cream, fontSize:22, fontWeight:800, margin:"0 0 20px 0", display:"flex", alignItems:"center", gap:8}}><Calendar size={24} color={T.amber} /> Agenda Inteligente</h2>
       <p style={{color:T.muted, fontSize:14, marginBottom:24}}>Gerencie os agendamentos feitos pelos clientes. Eles receberão lembretes automaticamente!</p>
       
       {myAgenda.map((ag: any) => (
         <div key={ag.id} style={{background:T.card, padding:16, borderRadius:12, borderLeft:`4px solid ${T.amber}`, marginBottom:12, position: "relative", overflow:"hidden"}}>
           <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12}}>
              <div style={{color:T.cream, fontSize:15, fontWeight:700}}>{ag.userName}</div>
              <div style={{color:T.amber, fontWeight:800, fontSize:14}}>{ag.date} às {ag.time}</div>
           </div>
           <p style={{color:T.cream, fontSize:14, marginBottom:8}}>Serviço solicitado.</p>
           <div style={{display:"flex", gap:8}}>
             <button onClick={()=>{
               updateDoc(doc(db, "bookings", ag.id), { status: "Aprovado" }).catch(()=>{});
               toast("Agendamento aprovado, enviaremos lembretes ao cliente!");
             }} style={{background:T.amber, color:"#000", fontWeight:700, padding:"8px 12px", borderRadius:8, border:"none", cursor:"pointer", flex:1}}>Aprovar</button>
             <button onClick={()=>{
               updateDoc(doc(db, "bookings", ag.id), { status: "Cancelado" }).catch(()=>{});
               toast("Agendamento cancelado!");
             }} style={{background:T.surface, color:T.muted, fontWeight:700, padding:"8px 12px", borderRadius:8, border:"none", cursor:"pointer", flex:1}}>Cancelar</button>
           </div>
         </div>
       ))}
       {myAgenda.length === 0 && (
         <div style={{color:T.muted, fontSize:13, textAlign:"center", padding:20, background:T.surface, borderRadius:12, border:`1px dashed ${T.border}`}}>Nenhum agendamento futuro.</div>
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
  const chartData = [
    { name: "Seg", views: Math.floor(userBiz.views * 0.1) || 5 },
    { name: "Ter", views: Math.floor(userBiz.views * 0.15) || 8 },
    { name: "Qua", views: Math.floor(userBiz.views * 0.2) || 12 },
    { name: "Qui", views: Math.floor(userBiz.views * 0.25) || 15 },
    { name: "Sex", views: Math.floor(userBiz.views * 0.3) || 20 },
    { name: "Sáb", views: Math.floor(userBiz.views * 0.4) || 25 },
    { name: "Dom", views: Math.floor(userBiz.views * 0.5) || 30 },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 20, paddingBottom: 100 }}>
       <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20}}>
          <h2 style={{color:T.cream, fontSize:22, fontWeight:800, margin:0, display: "flex", alignItems: "center", gap: 8}}><PieChart size={24} color={T.amber} /> Dashboard</h2>
          <button onClick={onPlans} style={{background:T.surface, border:`1px solid ${T.amber}`, color:T.amber, borderRadius:100, padding:"6px 16px", fontSize:13, fontWeight:700, cursor:"pointer", display: "flex", alignItems: "center", gap: 6}}><Trophy size={14} /> Plano {userBiz.plan === 'premium' ? 'Premium' : userBiz.plan === 'basic' ? 'Básico' : 'Gratuito'}</button>
       </div>

       {/* PREMIUM METRICS CARDS */}
       <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
         <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, position: 'relative', overflow: 'hidden' }}>
            <div style={{color:T.muted, fontSize:12, fontWeight:600, display: "flex", alignItems: "center", gap: 6}}><Globe size={14} /> Visualizações</div>
            <div style={{color:T.cream, fontSize:28, fontWeight:800, marginTop: 8}}>{userBiz.views || 0}</div>
            {userBiz.views > 0 && <div style={{ color: "#34D399", fontSize: 11, fontWeight: 700, marginTop: 4 }}>+12% esta semana</div>}
         </div>
         <div style={{ background: T.card, padding: 16, borderRadius: 16, border: `1px solid ${T.border}`, position: 'relative', overflow: 'hidden' }}>
            <div style={{color:T.muted, fontSize:12, fontWeight:600, display: "flex", alignItems: "center", gap: 6}}><MessageCircle size={14} /> Mensagens (Est.)</div>
            <div style={{color:T.cream, fontSize:28, fontWeight:800, marginTop: 8}}>{Math.floor((userBiz.views || 0) * 0.25)}</div>
            <div style={{ color: T.muted, fontSize: 11, marginTop: 4 }}>Taxa de conv. ~25%</div>
         </div>
       </div>

       {/* CHART */}
       <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${T.border}`, marginBottom:24}}>
          <div style={{color:T.cream, fontSize:15, marginBottom:16, fontWeight:700, display: "flex", alignItems: "center", gap: 6}}><Activity size={16} /> Desempenho do Perfil</div>
          <div style={{ width: "100%", height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="name" stroke={T.muted} fontSize={10} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, color: T.cream }} itemStyle={{ color: T.amber }} />
                <Line type="monotone" dataKey="views" name="Vistas" stroke={T.amber} strokeWidth={3} dot={{ r: 4, fill: T.surface, stroke: T.amber, strokeWidth: 2 }} activeDot={{ r: 6, fill: T.amber }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
       </div>

       <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${T.border}`, marginBottom:24}}>
          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>INFORMAÇÕES BÁSICAS</div>
          <input placeholder="Nome" defaultValue={userBiz.name} onBlur={e => e.target.value !== userBiz.name && updateDoc(doc(db, "businesses", userBiz.id), { name: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none", marginBottom:12}} />
          <textarea placeholder="Descrição" defaultValue={userBiz.desc} onBlur={e => e.target.value !== userBiz.desc && updateDoc(doc(db, "businesses", userBiz.id), { desc: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none", marginBottom:12, minHeight:80}} />
          <input placeholder="Telefone / WhatsApp" defaultValue={userBiz.phone} onBlur={e => e.target.value !== userBiz.phone && updateDoc(doc(db, "businesses", userBiz.id), { phone: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none"}} />
       </div>

       <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${T.border}`}}>
          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>PERSONALIZAÇÃO E TAGS</div>
          <div style={{fontSize:13, color:T.muted, marginBottom:16}}>As tags aparecem abaixo do seu nome na tela inicial. (Máximo de 4)</div>
          <input placeholder="Separe as tags por vírgula. Ex: Consultoria, Reformas..." defaultValue={userBiz.customTags?.join(', ') || ""} onBlur={e => { 
             const tagsArr = e.target.value.split(',').map((t:string) => t.trim()).filter(Boolean);
             updateDoc(doc(db, "businesses", userBiz.id), { customTags: tagsArr, updatedAt: serverTimestamp() }) 
          }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.cream, fontSize: 15, outline: "none", marginBottom:20 }} />

          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>FRASE DE DESTAQUE</div>
          {(userBiz.plan === "premium" || userBiz.plan === "basic") ? (
             <>
                <input placeholder="Ex: Especialista em exclusividades..." defaultValue={userBiz.catchphrase || ""} onBlur={e => { if(e.target.value !== userBiz.catchphrase) updateDoc(doc(db, "businesses", userBiz.id), { catchphrase: e.target.value, updatedAt: serverTimestamp() }) }} style={{ width: "100%", padding: 14, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.cream, fontSize: 15, outline: "none", marginBottom: 12 }} />
                <div style={{display: 'flex', gap: 10, alignItems: 'center'}}>
                  <span style={{ fontSize: 13, color: T.muted }}>Cor da frase:</span>
                  {["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#A78BFA", "#22c55e"].map(color => (
                    <div key={color} onClick={() => updateDoc(doc(db, "businesses", userBiz.id), { catchphraseColor: color, updatedAt: serverTimestamp() })} style={{ width: 28, height: 28, borderRadius: '50%', background: color, cursor: 'pointer', border: userBiz.catchphraseColor === color ? '2px solid white' : '2px solid transparent', transition: 'all 0.2s', transform: userBiz.catchphraseColor === color ? 'scale(1.1)' : 'scale(1)' }} />
                  ))}
                </div>
             </>
          ) : (
             <div style={{ background: `${T.surface}`, padding: 16, borderRadius: 12, border: `1px dashed ${T.border}`, color: T.muted, fontSize: 13, textAlign: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}><Star size={14} fill={T.amber} color={T.amber} /> Assine um plano Pro para adicionar uma Frase de Destaque colorida junto ao seu nome.</div>
             </div>
          )}
       </div>

       <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${T.border}`, marginTop: 24}}>
         <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>GERENCIAMENTO DE DADOS</div>
         <button onClick={() => {
            const { id, ...dataToExport } = userBiz;
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataToExport, null, 2));
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", `servix_dados_${userBiz.name.replace(/\s+/g, '_')}.json`);
            document.body.appendChild(downloadAnchorNode);
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
         }} style={{width: "100%", background:"transparent", border:`1px solid ${T.dim}`, color:T.muted, borderRadius:12, padding:"12px", fontSize:14, fontWeight:700, cursor:"pointer", display: "flex", justifyItems: "center", justifyContent: "center", alignItems: "center", gap: 6}}>Exportar Meus Dados (JSON)</button>
       </div>

    </motion.div>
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

  const updatePlan = async (id: string, newPlan: string) => {
    try {
      await updateDoc(doc(db, "businesses", id), { plan: newPlan, updatedAt: serverTimestamp() });
      setItems(items.map(i => i.id === id ? { ...i, plan: newPlan } : i));
      alert("Plano atualizado com sucesso");
    } catch(e: any) {
      alert("Erro ao mudar plano: " + e.message);
    }
  };

  const filtered = items.filter(i => {
    const text = (targetCollection === "users" ? (i.name||"") + (i.email||"") + (i.city||"") : (i.name||"") + (i.cat||"") + (i.city||"")).toLowerCase();
    return text.includes(q.toLowerCase());
  });

  const basicCount = businesses.filter((b: any) => b.plan === "basic").length;
  const premiumCount = businesses.filter((b: any) => b.plan === "premium").length;
  const totalGanhos = (basicCount * 19) + (premiumCount * 39);

  return (
    <div style={{ padding: "54px 20px 20px" }}>
      <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700, margin: "0 0 20px" }}>Admin Panel</h2>
      
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
        <div style={{ background: T.card, padding: 16, borderRadius: 12, border: `1px solid ${T.border}` }}>
          <div style={{ color: T.muted, fontSize: 12, fontWeight: 700 }}>Total Empresas</div>
          <div style={{ color: T.cream, fontSize: 24, fontWeight: 800 }}>{businesses.length}</div>
        </div>
        <div style={{ background: `linear-gradient(135deg, ${T.amberSoft}, ${T.coralSoft})`, padding: 16, borderRadius: 12, border: `1px solid ${T.amberSoft}` }}>
          <div style={{ color: T.amber, fontSize: 12, fontWeight: 700 }}>Ganhos Estimados</div>
          <div style={{ color: T.cream, fontSize: 24, fontWeight: 800 }}>R$ {totalGanhos}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <button onClick={() => setTargetCollection("users")} style={{ flex: 1, padding: 12, borderRadius: 12, background: targetCollection === "users" ? T.amber : T.card, color: targetCollection === "users" ? T.bg : T.text, border: "none", fontWeight: 700 }}>Usuários</button>
        <button onClick={() => setTargetCollection("businesses")} style={{ flex: 1, padding: 12, borderRadius: 12, background: targetCollection === "businesses" ? T.amber : T.card, color: targetCollection === "businesses" ? T.bg : T.text, border: "none", fontWeight: 700 }}>Empresas</button>
      </div>

      <div style={{ background: T.surface, padding: 16, borderRadius: 12, marginBottom: 20, border: `1px solid ${T.border}` }}>
        <div style={{ color: T.cream, fontWeight: 700, marginBottom: 12 }}>{targetCollection === "users" ? "Acessos por Cidade (Usuários)" : "Empresas por Cidade"}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {Object.entries(items.reduce((acc: any, i: any) => {
             const c = i.city || "Não Informado";
             acc[c] = (acc[c] || 0) + 1;
             return acc;
          }, {})).sort((a: any,b: any)=>b[1]-a[1]).map(([city, count]: any) => (
            <div key={city} style={{ background: T.card, padding: "6px 12px", borderRadius: 8, fontSize: 13, border: `1px solid ${T.border}` }}>
               <span style={{ color: T.cream, fontWeight: 600 }}>{city}</span>
               <span style={{ color: T.amber, marginLeft: 6, fontWeight: 800 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      <input type="text" placeholder="Buscar por nome, email ou cidade..." value={q} onChange={e=>setQ(e.target.value)} style={{ width: "100%", padding: "14px", borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, color: T.text, outline: "none", marginBottom: 20 }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {filtered.map(item => (
          <div key={item.id} style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 12, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ flex: 1, marginRight: 10 }}>
                <div style={{ color: T.cream, fontWeight: 700, fontSize: 16 }}>{item.name}</div>
                <div style={{ color: T.muted, fontSize: 13, marginBottom: 4 }}>{targetCollection === "users" ? item.email : item.cat}</div>
                {item.city && <div style={{ color: T.amber, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}><MapPin size={12} /> {item.city}</div>}
              </div>
              <button onClick={() => removeDoc(item.id)} style={{ background: T.coral, color: "#fff", border: "none", padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Excluir</button>
            </div>
            {targetCollection === "businesses" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, borderTop: `1px solid ${T.border}`, paddingTop: 12 }}>
                <span style={{ color: T.muted, fontSize: 13, fontWeight: 600 }}>Plano:</span>
                <select 
                  value={item.plan || "free"} 
                  onChange={e => updatePlan(item.id, e.target.value)}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 8, background: T.surface, color: T.text, border: `1px solid ${T.border}`, outline: "none", fontWeight: 600 }}
                >
                  <option value="free">Gratuito</option>
                  <option value="basic">Básico</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SOS / URGÊNCIA ───────────────────────────────────────────
function SOS({ user, businesses, pick, toast, sosReqs, userMode }: any) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cat, setCat] = useState<string | null>(null);
  const [customCat, setCustomCat] = useState("");

  const SOS_CATEGORIES = [
    { id: "eletricista", name: "Elétrico", icon: <Zap size={24} color={T.amber} />, desc: "Luz, curtos" },
    { id: "encanador", name: "Vazamento", icon: <Droplet size={24} color={"#3B82F6"} />, desc: "Cano estourou" },
    { id: "chaveiro", name: "Chaveiro", icon: <Lock size={24} color={T.green} />, desc: "Trancado fora" },
    { id: "guincho", name: "Guincho", icon: <Truck size={24} color={T.coral} />, desc: "Carro parou" },
    { id: "medico", name: "Enfermeiro", icon: <Activity size={24} color="#EC4899" />, desc: "Emergência" },
    { id: "mecanico", name: "Mecânico", icon: <Briefcase size={24} color="#F59E0B" />, desc: "Motor parou" }
  ];

  const handleSOS = async () => {
    if(!cat && !customCat) return toast("Selecione qual a emergência", "err");
    const chosenCat = cat === "outros" ? customCat : (SOS_CATEGORIES.find(c => c.id === cat)?.name || customCat);
    setLoading(true);
    try {
      await addDoc(collection(db, "sos_requests"), {
        userId: user?.uid,
        userName: user?.displayName || "Usuário",
        cat: chosenCat,
        status: "Aberto",
        createdAt: serverTimestamp()
      });
      setSuccess(true);
      toast(<span style={{display: "flex", alignItems: "center", gap: 6}}>Alerta enviado! <CheckCircle size={16} /></span>);
    } catch(e) {
      toast("Erro ao postar SOS. Tente novamente.", "err");
    }
    setLoading(false);
  };

  if (userMode === "biz") {
    // Show SOS Leads to Biz
    const activeSos = sosReqs.filter((r:any) => r.userId !== user?.uid);
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 20, paddingBottom: 100 }}>
         <h2 style={{color:T.coral, fontSize:22, fontWeight:800, margin:"0 0 20px 0", display:"flex", alignItems:"center", gap:8}}><Zap size={24} /> Radar SOS (Urgências)</h2>
         <p style={{color:T.muted, fontSize:14, marginBottom:24}}>Essas são urgências extremas. Envie proposta rapidamente, o cliente precisa de ajuda agora.</p>
         
         {activeSos.map((r:any) => (
           <div key={r.id} style={{background:T.card, padding:16, borderRadius:12, border:`2px solid ${T.coral}`, marginBottom:12, position: "relative", overflow:"hidden"}}>
             <div style={{position:"absolute", top:0, left:0, bottom:0, width:4, background:T.coral}} />
             <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12}}>
                <div style={{color:T.cream, fontSize:15, fontWeight:700}}>{r.cat}</div>
                <div style={{color:T.muted, fontSize:12}}>Agora mesmo</div>
             </div>
             <p style={{color:T.cream, fontSize:14}}>{r.userName || "Cliente"} precisa urgente na sua região.</p>
             <button onClick={()=>{
               toast("Proposta emergencial enviada!");
               updateDoc(doc(db, "sos_requests", r.id), { status: "Atendido" }).catch(()=>{});
             }} style={{background:T.coral, color:"#fff", fontWeight:700, padding:"12px", borderRadius:8, border:"none", cursor:"pointer", width:"100%", marginTop:12}}>Assumir Urgência</button>
           </div>
         ))}
         {activeSos.length === 0 && (
           <div style={{color:T.muted, fontSize:13, textAlign:"center", padding:20, background:T.surface, borderRadius:12, border:`1px dashed ${T.border}`}}>Nenhuma urgência ativa na região.</div>
         )}
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 20, paddingBottom: 100 }}>
       <h2 style={{color:T.coral, fontSize:24, fontWeight:800, marginBottom:8, display:"flex", alignItems:"center", gap:8}}><Zap size={24} fill={T.coral} /> SOS Urgência</h2>
       <p style={{color:T.muted, fontSize:14, marginBottom:24}}>Escolha sua emergência. Nós notificaremos os profissionais on-demand mais próximos para um atendimento imediato.</p>
       
       <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
         <img src="/mascot.png" alt="Mascote Servix SOS" style={{ width: 140, objectFit: "contain", filter: `drop-shadow(0 4px 16px ${T.coral}40)` }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
       </div>
       
       <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:24}}>
          {SOS_CATEGORIES.map(c => (
            <div key={c.id} onClick={() => { setSuccess(false); setCat(c.id); }} style={{background:T.card, border:`2px solid ${cat===c.id?T.coral:T.border}`, padding:16, borderRadius:16, cursor:"pointer", textAlign:"center"}}>
               <div style={{marginBottom:12, display:"inline-block", padding:12, background:T.surface, borderRadius:"50%"}}>{c.icon}</div>
               <div style={{color:T.cream, fontSize:14, fontWeight:700, marginBottom:4}}>{c.name}</div>
               <div style={{color:T.muted, fontSize:11, lineHeight:1.3}}>{c.desc}</div>
            </div>
          ))}
          <div onClick={() => { setSuccess(false); setCat("outros"); }} style={{background:T.card, border:`2px solid ${cat==="outros"?T.coral:T.border}`, padding:16, borderRadius:16, cursor:"pointer", textAlign:"center"}}>
             <div style={{marginBottom:12, display:"inline-block", padding:12, background:T.surface, borderRadius:"50%"}}><Activity size={24} color={T.muted}/></div>
             <div style={{color:T.cream, fontSize:14, fontWeight:700, marginBottom:4}}>Outro</div>
             <div style={{color:T.muted, fontSize:11, lineHeight:1.3}}>Digite o nicho</div>
          </div>
       </div>

       {cat === "outros" && (
         <input type="text" placeholder="Ex: Borracharia 24h" value={customCat} onChange={e=>setCustomCat(e.target.value)} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:16, borderRadius:12, color:T.cream, outline:"none", marginBottom:24}} />
       )}

       {success ? (
         <div style={{background:T.surface, border:`1px solid ${T.border}`, padding:20, borderRadius:16, textAlign:"center"}}>
            <CheckCircle size={48} color="#34D399" style={{marginBottom:16}} />
            <div style={{color:T.cream, fontSize:18, fontWeight:700, marginBottom:8}}>Alerta Enviado!</div>
            <div style={{color:T.muted, fontSize:14}}>Os profissionais já receberam sua notificação no celular e entrarão em contato.</div>
            <button onClick={()=>{setSuccess(false); setCat(null); setCustomCat("");}} style={{background:"transparent", border:`1px solid ${T.amber}`, color:T.amber, padding:"10px 20px", borderRadius:12, marginTop:24, cursor:"pointer", fontWeight:600}}>Nova Emergência</button>
         </div>
       ) : (
         <button disabled={(!cat && !customCat) || loading} onClick={handleSOS} style={{background:(!cat && !customCat) ? T.dim : T.coral, color:"#fff", width:"100%", padding:"16px", borderRadius:16, border:"none", fontSize:18, fontWeight:800, cursor:(!cat && !customCat) ? "not-allowed" : "pointer", display:"flex", justifyContent:"center", alignItems:"center", gap:8, opacity: loading ? 0.7 : 1}}>
           {loading ? 'Buscando...' : 'ACIONAR AGORA'} <Compass size={20} className={loading ? "spin" : ""} />
         </button>
       )}
    </motion.div>
  );
}

// ─── RADAR ────────────────────────────────────────────────────
function Radar({ user, businesses, setTab, toast, radarReqs }: any) {
  const [view, setView] = useState("client");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Outros");
  const [success, setSuccess] = useState(false);

  const isPro = businesses.some((b:any) => b.ownerId === user?.uid);

  const handlePost = async () => {
     if(!desc) return;
     try {
       await addDoc(collection(db, "radar_requests"), {
         userId: user?.uid,
         userName: user?.displayName || "Usuário",
         desc,
         cat: category,
         status: "Aberto",
         proposals: 0,
         createdAt: serverTimestamp()
       });
       setSuccess(true);
       setDesc("");
       setTimeout(() => setSuccess(false), 4000);
     } catch(e) {
       toast("Erro ao postar. Tente novamente.", "err");
     }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: 20, paddingBottom: 100 }}>
       <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20}}>
         <h2 style={{color:T.amber, fontSize:22, fontWeight:800, margin:0, display:"flex", alignItems:"center", gap:8}}><Activity size={24} /> Radar</h2>
         {isPro && (
           <div style={{display:"flex", background:T.surface, borderRadius:8, overflow:"hidden"}}>
              <div onClick={()=>setView("client")} style={{padding:"6px 12px", background:view==="client"?T.dim:"transparent", color:view==="client"?T.cream:T.muted, fontSize:13, fontWeight:600, cursor:"pointer"}}>Pedir</div>
              <div onClick={()=>setView("pro")} style={{padding:"6px 12px", background:view==="pro"?T.dim:"transparent", color:view==="pro"?T.cream:T.muted, fontSize:13, fontWeight:600, cursor:"pointer"}}>Disputar</div>
           </div>
         )}
       </div>

       {view === "client" ? (
         <>
           <p style={{color:T.muted, fontSize:14, marginBottom:24}}>Não quer procurar? Diga o que precisa e deixe os profissionais premium da região virem até você com propostas.</p>
           
           <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${T.border}`, marginBottom:24}}>
              <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Ex: Preciso pintar 2 quartos até sexta..." style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:16, borderRadius:12, color:T.cream, outline:"none", minHeight:90, resize:"none", marginBottom:12}} />
              <select value={category} onChange={e=>setCategory(e.target.value)} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:12, borderRadius:12, color:T.cream, outline:"none", marginBottom:16}}>
                 <option>Pintor</option>
                 <option>Eletricista</option>
                 <option>Montador de Móveis</option>
                 <option>Diarista</option>
                 <option>Encanador</option>
                 <option>Outros</option>
              </select>
              <button disabled={!desc} onClick={handlePost} style={{width:"100%", background:desc?T.amber:T.dim, color:desc?"#000":"#666", padding:"14px", borderRadius:12, border:"none", fontWeight:800, fontSize:15, cursor:desc?"pointer":"not-allowed", display:"flex", justifyContent:"center", gap:6, alignItems:"center"}}><Volume2 size={18}/> Transmitir no Radar</button>
              {success && <div style={{color:"#34D399", fontSize:13, fontWeight:600, textAlign:"center", marginTop:12, display:"flex", justifyContent:"center", gap:6, alignItems:"center"}}><CheckCircle size={14}/> Pedido transmitido! Notificando pros...</div>}
           </div>

           <h3 style={{color:T.cream, fontSize:16, fontWeight:700, marginBottom:16}}>Seus Pedidos Ativos</h3>
           {radarReqs.filter((r:any) => r.userId === user?.uid).map((r:any) => (
             <div key={r.id} style={{background:T.surface, padding:16, borderRadius:12, border:`1px solid ${T.border}`, marginBottom:12}}>
               <div style={{color:T.amber, fontSize:12, fontWeight:700, marginBottom:6}}>{r.cat}</div>
               <div style={{color:T.cream, fontSize:14, marginBottom:12}}>{r.desc}</div>
               <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                 <div style={{color:T.muted, fontSize:12}}>Agora mesmo</div>
                 <div style={{color:"#34D399", fontSize:12, fontWeight:700}}>{r.proposals || 0} Propostas</div>
               </div>
             </div>
           ))}
           {radarReqs.filter((r:any) => r.userId === user?.uid).length === 0 && (
             <div style={{color:T.muted, fontSize:13, textAlign:"center", padding:20, background:T.surface, borderRadius:12, border:`1px dashed ${T.border}`}}>Você não tem pedidos ativos no Radar.</div>
           )}
         </>
       ) : (
         <>
           <div style={{background:T.amberSoft, padding:16, borderRadius:12, border:`1px solid ${T.amber}`, marginBottom:24}}>
              <h3 style={{color:T.cream, fontSize:15, fontWeight:700, margin:"0 0 8px 0"}}>Leads em Tempo Real</h3>
              <p style={{color:T.muted, fontSize:13, margin:0}}>Dispute esses clientes agora! Envie sua proposta com um clique e vença a concorrência na sua região.</p>
           </div>

           {radarReqs.filter((r:any) => r.userId !== user?.uid).map((r:any) => (
             <div key={r.id} style={{background:T.card, padding:16, borderRadius:12, border:`1px solid ${T.border}`, marginBottom:12}}>
               <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12}}>
                  <div style={{display:"flex", alignItems:"center", gap:8}}>
                     <div style={{width:32, height:32, background:T.surface, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", color:T.amber, fontWeight:700, fontSize:14}}>{r.userName?.[0] || "U"}</div>
                     <div>
                       <div style={{color:T.cream, fontSize:14, fontWeight:700}}>{r.userName || "Usuário"}</div>
                       <div style={{color:T.muted, fontSize:12}}>Agora mesmo • Região Próxima</div>
                     </div>
                  </div>
                  <div style={{background:T.surface, padding:"4px 8px", borderRadius:8, color:T.amber, fontSize:11, fontWeight:700}}>{r.cat}</div>
               </div>
               <div style={{color:T.cream, fontSize:15, marginBottom:16}}>{r.desc}</div>
               <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", background:T.surface, padding: "10px 12px", borderRadius: 8}}>
                 <div style={{color:T.muted, fontSize:12, fontWeight: 600}}>{r.proposals || 0} propostas na disputa</div>
                 <button onClick={(e) => {
                   toast("Proposta enviada!");
                   updateDoc(doc(db, "radar_requests", r.id), { proposals: increment(1) }).catch(()=>{});
                 }} style={{background:T.amber, color:"#000", fontWeight:700, padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontSize:13}}>Cobrir Pedido</button>
               </div>
             </div>
           ))}
         </>
       )}
    </motion.div>
  );
}

// ─── NAV ─────────────────────────────────────────────────────
function Nav({ tab, setTab, badge, user, userMode, businesses }: any) {
  const isAdmin = user?.email === "dgwillian22@gmail.com";
  const hasBiz = businesses?.some((b:any) => b.ownerId === user?.uid);
  
  let items = [];
  if (userMode === "biz") {
     items = [
       { id: "home", icon: <Briefcase size={24} />, label: "Painel" },
       { id: "radar", icon: <Activity size={24} />, label: "Radar" },
       { id: "agenda_biz", icon: <Calendar size={24} />, label: "Agenda" },
       { id: "sos", icon: <Zap size={24} />, label: "SOS" },
       { id: "biz", icon: <Settings size={24} />, label: "Sua Empresa" },
       { id: "prof", icon: <UserIcon size={24} />, label: "Perfil" }
     ];
  } else {
     items = [
       { id: "home", icon: <HomeIcon size={24} />, label: "Início" },
       { id: "radar", icon: <Activity size={24} />, label: "Radar" },
       { id: "sos", icon: <Zap size={24} />, label: "SOS" },
       { id: "bks",  icon: <Calendar size={24} />, label: "Pedidos", badge: badge?.bks },
       { id: "prof", icon: <UserIcon size={24} />, label: "Perfil" },
     ];
  }

  if (isAdmin) items.push({ id: "admin", icon: <Settings size={24} />, label: "Admin" });
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: userMode === "biz" ? "#ff5200" : T.surface, borderTop: userMode === "biz" ? `2px solid ${T.amber}` : `1px solid ${T.border}`, display: "flex", padding: "4px 10px calc(4px + env(safe-area-inset-bottom, 4px))", justifyContent: "space-evenly", alignItems: "center", zIndex: 50, boxShadow: userMode === "biz" ? `0 -10px 30px ${T.amber}20` : "0 -4px 20px rgba(0,0,0,0.05)", height: 60 }}>
      {items.map(i => {
        const isActive = tab === i.id;
        const idleColor = userMode === "biz" ? "rgba(255,255,255,0.6)" : T.muted;
        const iconColor = isActive ? (userMode === "biz" ? "#FFFFFF" : T.amber) : idleColor;
        return (
          <div key={i.id} onClick={() => setTab(i.id)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, cursor: "pointer", color: iconColor, position: "relative", minWidth: 48, height: 47, justifyContent: "center" }}>
            
            {isActive && (
              <motion.div layoutId="nav-pill" style={{ position: "absolute", top: -2, width: 40, height: 40, background: userMode === "biz" ? "rgba(255,255,255,0.2)" : T.amberSoft, borderRadius: "50%", zIndex: 0 }} />
            )}
            
            <motion.span whileTap={{ scale: 0.9 }} style={{ fontSize: 20, display: "flex", zIndex: 1, position:"relative" }}>
               {i.icon}
               {i.id === "radar" && badge?.radar > 0 && <span style={{position:"absolute", top:-6, right:-6, width:14, height:14, background:T.amber, borderRadius:"50%", border:`2px solid ${T.surface}`, animation:"pulse 2s infinite"}} />}
               {i.id === "sos" && badge?.sos > 0 && <span style={{position:"absolute", top:-6, right:-6, width:14, height:14, background:T.coral, borderRadius:"50%", border:`2px solid ${T.surface}`, animation:"pulse 1s infinite"}} />}
            </motion.span>
            <span style={{ fontSize: 10, color: iconColor, fontWeight: isActive ? 600 : 400, whiteSpace: "nowrap", zIndex: 1, marginTop: 4 }}>{i.label}</span>
            {i.badge > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ position: "absolute", top: -4, right: -4, background: T.coral, color: "#fff", fontSize: 10, borderRadius: 10, padding: "2px 6px", fontWeight: 800, zIndex: 2 }}>{i.badge}</motion.span>}
          </div>
        )
      })}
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

// ─── CROPPER MODAL ───────────────────────────────────────────
function CropperModal({ imageSrc, onClose, onCrop }: { imageSrc: string, onClose: () => void, onCrop: (croppedDataUrl: string) => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const showCroppedImage = async () => {
    try {
      if (!croppedAreaPixels) return;
      const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels);
      onCrop(croppedImage);
    } catch (e) {
      console.error(e);
      alert("Erro ao cortar a imagem.");
    }
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.9)", zIndex: 9999, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${T.border}` }}>
        <h3 style={{ color: "#fff", margin: 0, fontFamily: FD }}>Ajustar Banner</h3>
        <button onClick={onClose} style={{ background: "transparent", color: T.muted, border: "none", fontSize: 24, cursor: "pointer" }}>×</button>
      </div>
      <div style={{ position: "relative", flex: 1 }}>
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={16 / 9}
          onCropChange={setCrop}
          onCropComplete={onCropComplete}
          onZoomChange={setZoom}
        />
      </div>
      <div style={{ padding: "20px", display: "flex", gap: 12, justifyContent: "center", background: "#000" }}>
        <button onClick={onClose} style={{ flex: 1, padding: "14px", background: "transparent", border: `1px solid ${T.border}`, borderRadius: 12, color: "#fff", fontWeight: 700, cursor: "pointer" }}>Cancelar</button>
        <button onClick={showCroppedImage} style={{ flex: 1, padding: "14px", background: T.amber, border: "none", borderRadius: 12, color: T.bg, fontWeight: 700, cursor: "pointer" }}>Salvar Corte</button>
      </div>
    </div>
  );
}

function ScheduleModal({ biz, user, onClose, toast }: any) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");

  const handleSchedule = async () => {
    if (!date || !time) return toast("Preencha data e hora", "err");
    try {
      await addDoc(collection(db, "bookings"), {
        bizId: biz.id,
        bizName: biz.name,
        userId: user?.uid,
        userName: user?.displayName || "Cliente",
        type: "agenda",
        date: date,
        time: time,
        status: "Aguardando confirmação",
        createdAt: serverTimestamp()
      });
      toast(<div style={{display:"flex", alignItems:"center", gap:6}}><Calendar size={16}/> Agendado com sucesso!</div>);
      onClose();
    } catch(e) {
      toast("Erro ao agendar", "err");
    }
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: T.bg, padding: 24, borderRadius: 20, width: "100%", maxWidth: 400, borderTop:`4px solid ${T.amber}` }}>
        <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, margin: "0 0 16px", display: "flex", alignItems:"center", gap:8 }}><Calendar color={T.amber} size={24}/> Agendar com {biz.name.split(" ")[0]}</h3>
        <p style={{ color: T.muted, fontSize: 13, marginBottom: 20 }}>O profissional receberá o pedido e te confirmará em breve. Você também receberá lembretes inteligentes.</p>
        
        <label style={{ display: "block", color: T.muted, fontSize: 13, marginBottom: 8 }}>Data</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ width: "100%", background: T.card, border: `1px solid ${T.border}`, padding: 12, borderRadius: 12, color: T.cream, marginBottom: 20, fontSize: 16 }} />
        
        <label style={{ display: "block", color: T.muted, fontSize: 13, marginBottom: 8 }}>Horário</label>
        <input type="time" value={time} onChange={e => setTime(e.target.value)} style={{ width: "100%", background: T.card, border: `1px solid ${T.border}`, padding: 12, borderRadius: 12, color: T.cream, marginBottom: 24, fontSize: 16 }} />
        
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "12px", background: T.surface, color: T.text, border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Cancelar</button>
          <button onClick={handleSchedule} style={{ flex: 1, padding: "12px", background: T.amber, color: "#000", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Confirmar</button>
        </div>
      </div>
    </div>
  );
}

// ─── DETAIL ──────────────────────────────────────────────────
function Detail({ c, fav, onFav, onBook, onSchedule, onClose }: any) {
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
                    <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {})} href={`https://wa.me/55${c.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{ width: 44, height: 44, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", textDecoration: "none", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.1)" }}>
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
           <div style={{ height: isPremium ? (isDesktop ? 340 : 280) : (isDesktop ? 240 : 180), width: "100%", background: (c.bannerURL && isBasic) ? `url(${c.bannerURL}) center/cover` : `linear-gradient(135deg, ${T.surface}, ${T.card})`, position: "relative" }}>
             {/* Gradient overlay for blending */}
             <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "50%", background: `linear-gradient(to top, ${T.bg}, transparent)` }} />
           </div>
           
           <div style={{ position: "absolute", bottom: -24, left: 24, width: isPremium ? 100 : 80, height: isPremium ? 100 : 80, borderRadius: 24, background: T.surface, border: `4px solid ${T.bg}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 8px 24px rgba(0,0,0,0.2)`, zIndex: 10 }}>
              {IconOrImage}
           </div>
        </div>

        {/* Content Container */}
        <div style={{ padding: "40px 24px 120px", flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
            <div>
              <h2 style={{ fontFamily: FD, color: T.cream, fontSize: isPremium ? 32 : 26, margin: "0 0 8px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {c.name}
                {isPremium && <span title="Empresa Classificada Premium" style={{display: "flex", color: T.amber, background: `${T.amber}15`, padding: "4px 8px", borderRadius: 100, fontSize: 12, alignItems: "center", gap: 4}}><Trophy size={14} fill={T.amber} /> PREMIUM</span>}
                {c.verified && <span title="Conta Verificada" style={{display: "flex", color: "#3b82f6", background: "#3b82f615", padding: "4px 8px", borderRadius: 100, fontSize: 12, alignItems: "center", gap: 4}}><BadgeCheck size={14} fill="#3b82f6" style={{color:"#fff"}} /> Verificado</span>}
              </h2>
              <p style={{ color: T.muted, fontSize: 16, lineHeight: 1.6, margin: "0 0 16px", maxWidth: 640 }}>{c.desc}</p>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
               {isBasic && c.address && (
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`} target="_blank" rel="noreferrer" style={{ color: T.muted, fontSize: 14, textDecoration: "none", display: "flex", alignItems: "center", gap: 6, background: T.surface, padding: "8px 12px", borderRadius: 8 }}>
                     <span style={{color: T.amber, display: "flex"}}><MapPin size={16} /></span>
                     <span style={{ color: T.cream }}>{c.address.split(',')[0]}</span>
                  </a>
               )}
               {isBasic && c.website && (
                  <a href={c.website.startsWith('http') ? c.website : `https://${c.website}`} target="_blank" rel="noreferrer" style={{ color: "#60A5FA", fontSize: 14, textDecoration: "none", display: "flex", alignItems: "center", gap: 6, background: T.surface, padding: "8px 12px", borderRadius: 8 }}>
                     <Globe size={16} /> Website Oficial
                  </a>
               )}
            </div>
          </div>
          
          {isPremium && c.catchphrase && (
             <div style={{ color: c.catchphraseColor || T.amber, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 10, padding: "20px", background: `linear-gradient(90deg, ${(c.catchphraseColor || T.amber)}15, transparent)`, borderRadius: 16, borderLeft: `4px solid ${c.catchphraseColor || T.amber}`, margin: "16px 0 32px" }}>
                <span style={{display: "flex", alignItems: "center", alignSelf: "flex-start", marginTop: 2}}><Sparkles size={20} /></span> 
                <span style={{ fontStyle: "italic", lineHeight: 1.4 }}>"{c.catchphrase}"</span>
             </div>
          )}

          {/* Dynamic Stats Grid */}
          <div style={{ display: "grid", gridTemplateColumns: isPremium ? "repeat(4, 1fr)" : "repeat(2, 1fr)", gap: 12, marginBottom: 32, marginTop: 24 }}>
             <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Star size={20} fill={T.amber} color={T.amber} /> {c.revCount ? (c.rating||5).toFixed(1) : "5.0"}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Avaliação Média</div>
             </div>
             <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Briefcase size={20} color="#34D399" /> {c.revCount || c.rev || 0}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Projetos Concluídos</div>
             </div>
             <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Heart size={20} color="#F472B6" /> {Math.round(((c.revCount ? (c.rating||5) : 5) / 5) * 100)}%
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>Clientes Satisfeitos</div>
             </div>
             <div style={{ background: T.card, border: `1px solid ${T.border}`, padding: 16, borderRadius: 16, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ color: T.cream, fontSize: 24, fontWeight: 800, fontFamily: FD, display: "flex", alignItems: "center", gap: 4 }}>
                   <Clock size={20} color="#A78BFA" /> {c.years || 1} {c.years > 1 ? "Anos" : "Ano"}
                </div>
                <div style={{ color: T.muted, fontSize: 12 }}>No Mercado</div>
             </div>
          </div>

          <div style={{ height: 1, background: T.border, marginBottom: 32 }} />

          {/* Segmented Control */}
          <div style={{ display: "flex", background: T.card, borderRadius: 16, padding: 6, marginBottom: 32, border: `1px solid ${T.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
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
                            <span key={t} style={{ background: `${tagColor}15`, border: `1px solid ${tagColor}40`, color: tagColor, padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 600 }}>{t}</span>
                          )
                        })
                      ) : (
                        <span style={{ color: T.muted, fontSize: 14 }}>Nenhuma tag definida.</span>
                      )}
                      
                      {isBasic && c.hours && (
                         <span style={{ background: `${T.amber}15`, border: `1px solid ${T.amber}40`, color: T.amber, padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                           <Clock size={16} /> {c.hours}
                         </span>
                      )}
                      
                      {isPremium && c.phone && (
                        <a onClick={(e) => { e.stopPropagation(); updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(() => {}); }} href={`https://wa.me/55${c.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{ textDecoration: "none", background: `#22c55e15`, border: `1px solid #22c55e40`, color: "#22c55e", padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <MessageCircle size={16} /> Falar WhatsApp
                        </a>
                      )}
                      
                      {isPremium && (
                        <button onClick={() => onSchedule(c)} style={{ background: `${T.coral}15`, border: `1px solid ${T.coral}40`, color: T.coral, padding: "8px 16px", borderRadius: 100, fontSize: 14, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                          <Calendar size={16} /> Agendar
                        </button>
                      )}
                   </div>

                   <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Categorias de Atuação</h3>
                   <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
                      <div style={{ background: T.card, borderRadius: 20, border: `1px solid ${T.border}`, padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                         <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                            <div style={{ fontSize: 24, padding: 12, borderRadius: 12, background: `${T.amber}15`, color: T.amber, display: "flex" }}><Sparkles size={24} /></div>
                            <div>
                               <div style={{ color: T.cream, fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Especialidade Principal</div>
                               <div style={{ color: T.muted, fontSize: 14 }}>{cat?.label || c.cat || "Prestação de serviço"}</div>
                            </div>
                         </div>
                         <div style={{ color: "#A78BFA", fontWeight: 800, fontSize: 18, background: "#A78BFA15", padding: "8px 16px", borderRadius: 100 }}>{c.price || "Consulte"}</div>
                      </div>
                      
                      {isPremium && (
                        <div style={{ background: T.card, borderRadius: 20, border: `1px solid ${T.border}`, padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                           <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                              <div style={{ fontSize: 24, padding: 12, borderRadius: 12, background: `${T.surface}`, color: T.text, display: "flex" }}><MessageCircle size={24} /></div>
                              <div>
                                 <div style={{ color: T.cream, fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Consultoria Express</div>
                                 <div style={{ color: T.muted, fontSize: 14 }}>Análise, orçamento detalhado ou visita</div>
                              </div>
                           </div>
                           <div style={{ color: T.muted, fontWeight: 800, fontSize: 16, border: `1px solid ${T.border}`, padding: "8px 16px", borderRadius: 100 }}>A Combinar</div>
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
                           <div key={i} onClick={() => setViewImage(img)} style={{ width: "100%", aspectRatio: "1/1", borderRadius: 20, overflow: "hidden", cursor: "pointer", border: `1px solid ${T.border}`, position: "relative" }}>
                             <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.3s" }} />
                           </div>
                         ))}
                      </div>
                   ) : (
                      <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: `1px dashed ${T.border}` }}>
                         <div style={{ fontSize: 40, marginBottom: 12 }}>📷</div>
                         <div style={{ color: T.muted, fontSize: 16 }}>Esta empresa ainda não adicionou fotos do portfólio.</div>
                      </div>
                   )}
                </div>
             )}

             {activeTab === "portfolio" && !isPremium && (
                <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: `1px dashed ${T.border}` }}>
                   <div style={{ color: T.amber, display: "flex", justifyContent: "center", marginBottom: 16 }}><Trophy size={48} /></div>
                   <div style={{ color: T.cream, fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Galeria Premium</div>
                   <div style={{ color: T.muted, fontSize: 15, maxWidth: 400, margin: "0 auto" }}>Este recurso é exclusivo para empresas com o Plano Premium.</div>
                </div>
             )}

             {activeTab === "avaliacoes" && (
                <div>
                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
                      <h3 style={{ color: T.cream, fontSize: 20, fontWeight: 800, margin: 0 }}>O que os clientes dizem</h3>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, background: T.card, padding: "8px 16px", borderRadius: 100, border: `1px solid ${T.border}` }}>
                         <span style={{ color: T.cream, fontSize: 18, fontWeight: 800 }}>{c.revCount ? (c.rating||5).toFixed(1) : "5.0"}</span>
                         <Star size={16} fill={T.amber} color={T.amber} />
                      </div>
                   </div>
                   
                   {reviews.length === 0 ? (
                      <div style={{ padding: 40, background: T.card, textAlign: "center", borderRadius: 20, border: `1px dashed ${T.border}` }}>
                         <div style={{ fontSize: 40, marginBottom: 12 }}>⭐</div>
                         <div style={{ color: T.muted, fontSize: 16 }}>Nenhuma avaliação ainda. Seja o primeiro a contratar e avaliar!</div>
                      </div>
                   ) : (
                      <div style={{ display: "grid", gridTemplateColumns: isDesktop ? "1fr 1fr" : "1fr", gap: 16 }}>
                         {reviews.map(r => (
                           <div key={r.id} style={{ background: T.card, padding: 20, borderRadius: 20, border: `1px solid ${T.border}` }}>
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
            <span key={i} onClick={() => setRating(i)} style={{ fontSize: 40, cursor: "pointer", color: rating >= i ? T.amber : T.surface }}>
              <Star size={40} fill={rating >= i ? T.amber : T.surface} />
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
                <button key={t} onClick={() => setBookingData({ ...bookingData, time: t })} style={{ flex: 1, padding: 12, background: bookingData.time === t ? T.amberSoft : T.surface, color: bookingData.time === t ? T.amber : T.text, border: `1px solid ${bookingData.time === t ? T.amber : T.border}`, borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>{t}</button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Detalhes (opcional)</label>
            <textarea placeholder="Ex: Ar condicionado parou de gelar após queda de luz..." value={bookingData.desc} onChange={e => setBookingData({ ...bookingData, desc: e.target.value })} rows={3} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
          </div>

          <div>
            <label style={{ color: T.cream, fontSize: 13, fontWeight: 600, display: "block", marginBottom: 8 }}>Seu Telefone / WhatsApp</label>
            <input placeholder="(11) 99999-9999" value={bookingData.phone} onChange={e => setBookingData({ ...bookingData, phone: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
          </div>

          <button onClick={onConfirm} disabled={!bookingData.date || !bookingData.phone} style={{ background: (bookingData.date && bookingData.phone) ? T.amber : T.dim, color: (bookingData.date && bookingData.phone) ? T.bg : T.muted, padding: 18, borderRadius: 16, border: "none", fontSize: 16, fontWeight: 800, marginTop: 10, cursor: (bookingData.date && bookingData.phone) ? "pointer" : "default" }}>Confirmar Pedido</button>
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
              <option value="outros">Outros</option>
            </select>
            {form.cat === "outros" && (
              <input placeholder="Qual o nicho da empresa?" value={form.customCat} onChange={e => setForm({ ...form, customCat: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} />
            )}
            <input placeholder="Cidade / Estado" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} style={{ width: "100%", padding: 16, borderRadius: 12, background: T.surface, border: `1px solid ${T.border}`, color: T.text, fontSize: 16 }} disabled={form.isOnline} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, color: T.cream, fontSize: 14, cursor: "pointer" }}>
              <input type="checkbox" checked={form.isOnline} onChange={e => setForm({ ...form, isOnline: e.target.checked, city: e.target.checked ? "Brasil" : "" })} style={{ width: 18, height: 18 }} />
              Atendo de forma remota/online (Todo o país)
            </label>
            <button onClick={() => setStep(2)} disabled={!form.name || !form.cat || (form.cat === "outros" && !form.customCat)} style={{ background: (form.name && form.cat && (form.cat !== "outros" || form.customCat)) ? T.amber : T.dim, color: (form.name && form.cat && (form.cat !== "outros" || form.customCat)) ? T.bg : T.muted, padding: 16, borderRadius: 12, border: "none", fontSize: 16, fontWeight: 700, marginTop: 10 }}>Próximo</button>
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
                <li key={f} style={{ color: T.text, fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}><CheckCircle size={14} color={T.amber} /> {f}</li>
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
