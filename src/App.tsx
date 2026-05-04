import { useState, useEffect, useCallback, useRef } from "react";
import { auth, db, handleFirestoreError, OperationType } from "./lib/firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot, collection, query, getDocs, updateDoc, serverTimestamp, where, addDoc, orderBy, deleteDoc, increment, arrayUnion } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./lib/firebase";
import Cropper from "react-easy-crop";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import ChatModal from "./components/ChatModal";
import { motion, AnimatePresence } from "motion/react";
import { 
  Brush, Zap, Droplet, Paintbrush, Leaf, Truck, Snowflake, Laptop, Globe, BookOpen, Lock, Activity,
  Briefcase, Heart, MessageCircle, Settings, Home as HomeIcon, Search as SearchIcon, Calendar, User as UserIcon, LogOut, Sun, Moon,
  Star, BadgeCheck, ChevronRight, X, Phone, CheckCircle, ShieldCheck, MapPin, Compass, Info, Bell, Check, ShieldAlert, Camera, Infinity as LucideInfinity,
  DollarSign, PieChart, Volume2, Lightbulb, Rocket, Sparkles, Trophy,
  Building, LayoutGrid, CheckSquare, Plus, ArrowRight, Clock, ImageIcon, Menu as MenuIcon, SlidersHorizontal, Map as MapIcon, CreditCard, HelpCircle, AlertTriangle
} from "lucide-react";

const T = {
  bg:       "var(--surface2)",
  surface:  "var(--surface)",
  card:     "var(--surface)",
  border:   "var(--border)",
  amber:    "var(--brand)",
  amberSoft:"var(--brand-bg)",
  coral:    "var(--dark)",
  coralSoft:"var(--surface3)",
  cream:    "var(--dark)",
  muted:    "var(--text2)",
  dim:      "var(--surface3)",
  green:    "var(--success)",
  surfaceAlpha: "var(--surface)",
  text:     "var(--text)",
  warning:  "var(--warning)",
  danger:   "var(--danger)",
  info:     "var(--info)",
  gold:     "var(--gold)",
  dark:     "var(--dark)",
  dark2:    "var(--dark2)",
  dark3:    "var(--dark3)",
  dark4:    "var(--dark4)",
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

const FD = "'Syne', sans-serif";
const FB = "'DM Sans', sans-serif";

const GF = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap');
@keyframes blink { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.8; transform: scale(1.02); } 100% { opacity: 1; transform: scale(1); } }
@keyframes pageIn { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes slideIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.03); } 100% { transform: scale(1); } }
@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
@keyframes marquee-rev { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
@keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

:root {
  --brand: #E8470A; --brand-dark: #C23A07; --brand-light: #FF6B35; --brand-bg: #FFF4EF; --brand-mid: #FFDDD0;
  --dark: #0D0D0B; --dark2: #161614; --dark3: #222220; --dark4: #2E2E2B;
  --text: #111110; --text2: #5F5E5A; --text3: #999890;
  --surface: #FFFFFF; --surface2: #F8F7F5; --surface3: #F0EEE7; --surface4: #E8E6DE;
  --border: #E5E3DC; --border2: #D0CEC5;
  --success: #16A97A; --success-bg: #E3F7F0;
  --warning: #C97B15; --warning-bg: #FEF3DC;
  --info: #1A6BC4; --info-bg: #E5EFFC;
  --danger: #D92525; --danger-bg: #FDEDED;
  --gold: #F5A524; --gold-bg: #FEF8EC;
  --radius: 12px; --radius-sm: 8px; --radius-lg: 16px; --radius-xl: 24px; --radius-2xl: 32px;
}

.dark, @media (prefers-color-scheme: dark) {
  :root {
    --brand: #FF6B35; --brand-dark: #E8470A; --brand-light: #FF8A5C; --brand-bg: rgba(255, 107, 53, 0.1); --brand-mid: rgba(255, 107, 53, 0.2);
    --dark: #FFFFFF; --dark2: #F8F7F5; --dark3: #F0EEE7; --dark4: #E8E6DE;
    --text: #F8F7F5; --text2: #999890; --text3: #5F5E5A;
    --surface: #0D0D0B; --surface2: #161614; --surface3: #222220; --surface4: #2E2E2B;
    --border: #2E2E2B; --border2: #3A3A3A;
    --success-bg: rgba(22, 169, 122, 0.15);
    --warning-bg: rgba(201, 123, 21, 0.15);
    --info-bg: rgba(26, 107, 196, 0.15);
    --danger-bg: rgba(217, 37, 37, 0.15);
    --gold-bg: rgba(245, 165, 36, 0.15);
  }
}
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
  {id:"vidraceiro", icon: <ShieldCheck size={24} />, label:"Vidraceiro", color:"#38BDF8"},
  {id:"cozinheira", icon: <Briefcase size={24} />, label:"Cozinheira", color:"#FB923C"},
  {id:"confeiteira",icon: <Heart size={24} />, label:"Confeitaria", color:"#F472B6"},
  {id:"esteticista",icon: <Sparkles size={24} />, label:"Estética", color:"#E879F9"},
  {id:"manicure",   icon: <Brush size={24} />, label:"Manicure", color:"#F43F5E"},
  {id:"cabeleireiro",icon: <Briefcase size={24} />, label:"Cabelo", color:"#818CF8"},
  {id:"barbeiro",   icon: <Briefcase size={24} />, label:"Barbeiro", color:"#4B5563"},
  {id:"fotografo",  icon: <ImageIcon size={24} />, label:"Fotografia", color:"#2DD4BF"},
  {id:"advogado",   icon: <Lock size={24} />, label:"Advogado", color:"#1E3A8A"},
  {id:"contador",   icon: <PieChart size={24} />, label:"Contador", color:"#065F46"},
  {id:"dentista",   icon: <Briefcase size={24} />, label:"Dentista", color:"#FFFFFF"},
  {id:"psicologo",  icon: <Heart size={24} />, label:"Psicólogo", color:"#A78BFA"},
  {id:"veterinario",icon: <Activity size={24} />, label:"Veterinário", color:"#10B981"},
  {id:"petshop",    icon: <Briefcase size={24} />, label:"Pet Shop", color:"#F59E0B"},
  {id:"dogwalker",  icon: <Leaf size={24} />, label:"Dog Walker", color:"#84CC16"},
  {id:"personal",   icon: <Activity size={24} />, label:"Personal", color:"#EF4444"},
  {id:"professor",  icon: <BookOpen size={24} />, label:"Professor", color:"#FACC15"},
  {id:"ingles",     icon: <Globe size={24} />, label:"Inglês", color:"#3B82F6"},
  {id:"musica",     icon: <Volume2 size={24} />, label:"Música", color:"#8B5CF6"},
  {id:"informatica",icon: <Laptop size={24} />, label:"TI / Setup", color:"#475569"},
  {id:"programador",icon: <Laptop size={24} />, label:"Dev Software", color:"#0F172A"},
  {id:"design",     icon: <Paintbrush size={24} />, label:"Design", color:"#EC4899"},
  {id:"socialmedia",icon: <MessageCircle size={24} />, label:"Social Media", color:"#6366F1"},
  {id:"marketing",  icon: <Rocket size={24} />, label:"Marketing", color:"#F97316"},
  {id:"arcond",     icon: <Snowflake size={24} />, label:"Ar Condic.", color:"#0EA5E9"},
  {id:"geladeira",  icon: <Snowflake size={24} />, label:"Geladeira", color:"#7DD3FC"},
  {id:"mudanca",    icon: <Truck size={24} />, label:"Mudança", color:"#B45309"},
  {id:"frete",      icon: <Truck size={24} />, label:"Frete/Carreto", color:"#92400E"},
  {id:"motorista",  icon: <Truck size={24} />, label:"Motorista", color:"#111827"},
  {id:"guia",       icon: <Compass size={24} />, label:"Guia Turístico", color:"#10B981"},
  {id:"piscina",    icon: <Droplet size={24} />, label:"Piscineiro", color:"#06B6D4"},
  {id:"telhado",    icon: <HomeIcon size={24} />, label:"Telhadista", color:"#78350F"},
  {id:"gesso",      icon: <Paintbrush size={24} />, label:"Gesseiro", color:"#E5E7EB"},
  {id:"desentupidora",icon: <Droplet size={24} />, label:"Desentupidor", color:"#1E40AF"},
  {id:"dedetizadora",icon: <Leaf size={24} />, label:"Dedetizador", color:"#166534"},
  {id:"seguranca",  icon: <Lock size={24} />, label:"Segurança", color:"#DC2626"},
  {id:"porteiro",   icon: <UserIcon size={24} />, label:"Portaria", color:"#1F2937"},
  {id:"babysitter", icon: <Heart size={24} />, label:"Babá", color:"#FBCFE8"},
  {id:"massagista", icon: <Heart size={24} />, label:"Massagem", color:"#D946EF"},
  {id:"fisioterapeuta",icon: <Activity size={24} />, label:"Fisio", color:"#22C55E"},
  {id:"nutricionista",icon: <Leaf size={24} />, label:"Nutri", color:"#65A30D"},
  {id:"limpeza_pos_obra",icon: <Brush size={24} />, label:"Pós Obra", color:"#94A3B8"},
  {id:"lavanderia", icon: <Droplet size={24} />, label:"Lavanderia", color:"#DBEAFE"},
  {id:"costureira",  icon: <Briefcase size={24} />, label:"Costureira", color:"#A21CAF"},
  {id:"sapatid"   ,  icon: <Briefcase size={24} />, label:"Sapateiro", color:"#7C2D12"},
  {id:"relojeiro",   icon: <Clock size={24} />, label:"Relojoeiro", color:"#0F172A"},
  {id:"joalheiro",   icon: <Sparkles size={24} />, label:"Joalheiro", color:"#FDE047"},
  {id:"eventos",     icon: <Volume2 size={24} />, label:"Eventos", color:"#8B5CF6"},
  {id:"online",    icon: <Globe size={24} />,label:"Online",color:"#10B981"},
  {id:"aulas",     icon: <BookOpen size={24} />,label:"Aulas / Tutoria",color:"#F43F5E"},
];

const COS: any[] = [];

const PLANS = [
  {id:"free",   name:"Gratuito",price:"R$ 0",     period:"/mês",color:T.muted,  features:["Perfil e descrições", "Horários e WhatsApp", "Acesso à Localização Google Maps", "Sem Site ou Redes Sociais no Perfil", "Sem galeria de fotos"],cta:"Começar Grátis"},
  {id:"basic",  name:"Básico",  price:"R$ 29,90", period:"/mês",color:"#60A5FA",features:["Link para Site e Instagram", "Até 2 fotos na galeria", "Avaliações visíveis", "Badge de Verificado"],cta:"Assinar Básico"},
  {id:"premium",name:"Premium", price:"R$ 49,90",period:"/mês",color:T.amber,  features:["Destaque no Topo das Buscas", "Banner de capa profissional", "Até 5 fotos na galeria","Chat Direto com Clientes","Selo Super Pro"],cta:"Assinar Premium",popular:true},
];

const REV = [
  {icon: <DollarSign size={20} />,title:"Assinaturas Mensais",   desc:"Planos Básico (R$29,90) e Premium (R$49,90)",         tag:"Recorrente"},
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
export default function ServiX() {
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
  const [step, setStep]     = useState(1);
  const [form, setForm]     = useState({name:"",phone:"",city:"",desc:"",cat:"", customCat:"", plan:"free", isOnline: false, hours: "", website: "", instagram: ""});
  const [bookingData, setBookingData] = useState({ date: "", time: "Manhã", desc: "", phone: "" });
  const [showMenu, setShowMenu] = useState(false);
  const [theme, setTheme]   = useState("light");
  const isDark = theme !== "light";
  const [locationName, setLocationName] = useState("Rua Esmeralda, 137");

  useEffect(() => {
    // Remove all theme classes first
    document.body.className = "";
    if (theme === "light") {
       // base light (inherited from :root override if we set it up that way)
    } else {
       document.body.classList.add(theme);
    }
  }, [theme]);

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
             if (d.data().status === "Aberto" || d.data().userId === user?.uid) reqs.push({ ...d.data(), id: d.id });
         });
         setRadarReqs(reqs.sort((a,b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.() || 0));
      }, (error) => {
         handleFirestoreError(error, OperationType.GET, 'radar_requests');
      });
      return () => { unsubR(); };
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
    const locMatch = !uLoc || uLoc === 'brasil' || c.isOnline || cLoc.includes(uLoc) || uLoc.includes(cLoc);
    const catMatch = c.cat ? normalize(c.cat).includes(qs) : false;
    const descMatch = c.desc ? normalize(c.desc).includes(qs) : false;
    return locMatch && (!q || normalize(c.name).includes(qs) || descMatch || catMatch || (c.tags || []).some((t: string) => normalize(t).includes(qs)) || (c.customTags || []).some((t: string) => normalize(t).includes(qs))) && (!cat || c.cat === cat);
  }).sort((a,b)=>{
    const planP = (b.plan==="premium"?1:0) - (a.plan==="premium"?1:0);
    if(planP !== 0) return planP;
    return (b.rating || 0) - (a.rating || 0);
  });

  const combinedList = [...filtered, ...webBusinesses];

  useEffect(() => {
    setComp(null);
  }, [tab]);

  return(
    <AnimatePresence mode="wait">
      {screen==="splash" && (
         <motion.div key="splash" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, scale: 0.98}} transition={{duration: 0.8}} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Splash isDark={isDark}/>
         </motion.div>
      )}
      {screen==="landing" && (
         <motion.div key="landing" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0, y: -20}} transition={{duration: 0.8}} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Landing isDark={isDark} onLogin={() => setScreen("login")} onReg={() => { setScreen("login"); setTimeout(() => setModal("rev"), 500); }} />
         </motion.div>
      )}
      {screen==="login" && (
         <motion.div key="login" initial={{opacity: 0, scale: 0.98}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}} transition={{duration: 0.8}} style={{position: "fixed", inset: 0, zIndex: 1000}}>
           <Login isDark={isDark} loginGoogle={loginGoogle} loginEmail={loginEmail} onRev={()=>setModal("rev")} onBack={() => setScreen("landing")}/>
         </motion.div>
      )}
      {screen==="app" && (
         <motion.div key="app" initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: 1.0}} className={theme}>
            <div style={{width:"100%",margin:"0 auto",height:"100vh",background:T.bg,fontFamily:FB,position:"relative",overflow:"hidden", transition:"background 0.6s ease"}}>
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
        <div style={{ position: "absolute", top: (bizNotifications.length > 0 && tab !== "biz") ? 100 : 20, right: 20, background: "#1F2937", color: "#fff", padding: "16px 20px", borderRadius: 16, zIndex: 9999, animation: "fadeIn 0.6s ease", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }} onClick={() => {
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
      {modal==="plans" && <PlansModal user={user} onClose={()=>setModal(null)} onPick={async (p: string) => {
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
            {tab==="home"  && <Home setShowMenu={setShowMenu} viewMode={viewMode} setViewMode={setViewMode} toast={toast} user={user} locationName={locationName} list={combinedList} q={q} setQ={setQ} isSearchingWeb={isSearchingWeb} cat={cat} setCat={setCat} favs={favs} fav={fav} pick={setComp} onReg={()=>setModal("reg")} onRev={()=>setModal("rev")} onLoc={()=>setModal("loc")} setTab={setTab} userBiz={businesses.find((b:any) => b.ownerId === user?.uid)} unreadChats={unreadChats} onChatClick={(chat: any) => { setTargetBooking(chat); setModal("chatTarget"); }} userMode={userMode} />}
            {tab==="radar" && <Radar user={user} businesses={businesses} setTab={setTab} toast={toast} radarReqs={radarReqs} userMode={userMode} />}
            {tab==="bks"   && <Bookings bks={bks} user={user} userChats={userChats} onChatClick={(chat: any) => { setTargetBooking(chat); setModal("chatTarget"); }} onRate={(b: any) => { setTargetBooking(b); setModal("rate"); }} onDelete={async (id: string) => {
              if (!window.confirm("Deseja excluir este pedido do histórico?")) return;
              try {
                await deleteDoc(doc(db, "bookings", id));
                toast("Pedido removido");
              } catch(e) { toast("Erro ao remover", "err"); }
            }} onDeleteChat={async (id: string) => {
              if (!window.confirm("Deseja excluir esta conversa?")) return;
              try {
                await deleteDoc(doc(db, "chats", id));
                toast("Conversa removida");
              } catch(e) { toast("Erro ao remover", "err"); }
            }} onCancel={async (bId: string) => {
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
            {tab==="prof"  && <Profile user={user} theme={theme} setTheme={setTheme} onLogout={logout} setTab={setTab} favs={favs} fav={fav} pick={setComp} businesses={businesses} userMode={userMode} setUserMode={(m: any) => { setUserMode(m); setTab("home"); }} onLoc={()=>setModal("loc")} onReg={()=>setModal("reg")} />}
            {tab==="admin" && <AdminPanel user={user} businesses={businesses} setTab={setTab} />}
          </motion.div>
        </AnimatePresence>
        <div style={{height:90}}/>
        <SideDrawer show={showMenu} onClose={() => setShowMenu(false)} user={user} onRev={() => setModal("rev")} numOrders={bks.length} setTab={setTab} onLoc={() => setModal("loc")} toast={toast} />
      </div>
      <Nav tab={tab} setTab={setTab} badge={{ bks: bks.filter(b=>b.status==="Aguardando confirmação").length, msgs: 0, radar: userMode === "biz" ? radarReqs.filter(r => r.userId !== user?.uid).length : 0 }} user={user} userMode={userMode} businesses={businesses} />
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
        <img src="/logo.jpg" alt="ServiX Logo" style={{ width: 800, maxWidth: "90%", marginBottom: 12, borderRadius: 24, filter: `drop-shadow(0 0 16px ${T.amberSoft})` }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelectorAll('.fallback-logo').forEach(el=>el.removeAttribute('style')) }} />
        <div className="fallback-logo" style={{fontSize:160,filter:`drop-shadow(0 0 36px ${T.amberSoft})`,marginBottom:12, display: "none"}}>⚡</div>
        <div className="fallback-logo" style={{fontFamily:FD,fontSize:112,fontWeight:900,color:T.cream,letterSpacing:-2,lineHeight:1, display: "none"}}>ServiX</div>
        <div style={{color:T.muted,fontSize:14,marginTop:12,letterSpacing:2}}>SEU SERVIÇO, NA HORA CERTA</div>
        <div style={{ background: "#ccc5", color: T.cream, fontSize: 12, padding: "6px 12px", borderRadius: 20, marginTop: 16, display: "inline-block", fontWeight: 600, border: `1px solid ${T.border}` }}>🇧🇷 Do Oiapoque ao Chuí</div>
      </div>
      <div style={{position:"absolute",bottom:60,display:"flex",gap:6}}>
        {[0,1,2].map(i=><div key={i} style={{width:i===0?28:7,height:7,borderRadius:4,background:i===0?T.amber:T.dim,transition:"all .6s"}}/>)}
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
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:"100%",padding:"0 28px",position:"relative"}}>
        <img src="/logo.jpg" alt="ServiX Logo" style={{ width: 720, maxWidth: "90%", marginBottom: 16, borderRadius: 24 }} onError={(e) => { e.currentTarget.style.display='none'; e.currentTarget.parentElement?.querySelectorAll('.fallback-logo').forEach(el=>el.removeAttribute('style')) }} />
        <div className="fallback-logo" style={{fontSize:140,filter:`drop-shadow(0 0 28px ${T.amberSoft})`,marginBottom:10, display: "none"}}>⚡</div>
        <h1 className="fallback-logo" style={{fontFamily:FD,fontSize:108,fontWeight:900,color:T.cream,margin:"0 0 6px",letterSpacing:-2, display: "none"}}>ServiX</h1>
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
          <p style={{color:T.amber,fontSize:13,margin:0,textAlign:"center",fontWeight:600,lineHeight:1.6, display: "flex", flexDirection: "column", alignItems: "center", gap: 4}}><span style={{display: "flex", alignItems: "center", gap: 4}}><Building size={16} /> Tem uma empresa? Cadastre-se agora</span><span style={{color:T.muted,fontWeight:400,fontSize:12, display: "flex", alignItems: "center", gap: 4}}><Lightbulb size={12} /> Veja como ganhar dinheiro com o ServiX →</span></p>
        </div>
      </div>
      <p style={{color:T.dim,fontSize:11,textAlign:"center",padding:"0 28px 32px",lineHeight:1.7}}>Ao continuar você concorda com os <span style={{color:T.amber}}>Termos de Uso</span> e <span style={{color:T.amber}}>Política de Privacidade</span></p>
    </div>
  );
}

// ─── SIDEDRAWER ────────────────────────────────────────────────
function SideDrawer({ show, onClose, user, onRev, numOrders, setTab, onLoc, toast }: any) {
  if (!show) return null;
  return (
    <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", zIndex: 9999 }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)" }} />
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ type: "tween", duration: 0.3 }}
        style={{ position: "absolute", top: 0, left: 0, width: "80%", maxWidth: 320, height: "100%", background: T.surface, display: "flex", flexDirection: "column" }}
      >
        <div style={{ padding: "30px 20px 20px", background: T.bg, display: "flex", alignItems: "center", gap: 16 }}>
           <div style={{ width: 50, height: 50, borderRadius: "50%", background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", border: `1px solid ${T.border}`}}>
              {user ? <img src={user.photoURL} alt="User" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <UserIcon size={24} color={T.muted}/>}
           </div>
           <div>
              <div style={{ color: T.coral, fontSize: 18, fontWeight: 800 }}>oi {user ? user.name.split(' ')[0] : 'Visitante'}</div>
              <div style={{ color: T.muted, fontSize: 13, fontWeight: 500 }}>{numOrders || 0} serviços solicitados</div>
           </div>
        </div>

        <div style={{ padding: 20, flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 24 }}>
           <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div onClick={() => { setTab("prof"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.text, fontSize: 15, fontWeight: 600, cursor: "pointer" }}><UserIcon size={20} color={T.coral} strokeWidth={1.5}/> meu perfil</div>
              <div onClick={() => { toast("Gerenciamento de cartões ficará em testes"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.text, fontSize: 15, fontWeight: 600, cursor: "pointer" }}><CreditCard size={20} color={T.coral} strokeWidth={1.5}/> meus cartões</div>
              <div onClick={() => { onLoc(); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.text, fontSize: 15, fontWeight: 600, cursor: "pointer" }}><MapIcon size={20} color={T.coral} strokeWidth={1.5}/> endereços</div>
              <div onClick={() => { window.open("https://wa.me/5511999999999", "_blank"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.text, fontSize: 15, fontWeight: 600, cursor: "pointer" }}><MessageCircle size={20} color={T.coral} strokeWidth={1.5}/> fale com a gente</div>
           </div>

           <div onClick={() => { toast("Código PLUS copiado!"); navigator.clipboard.writeText("PLUS2026"); onClose(); }} style={{ border: `1px solid ${T.amber}`, borderRadius: 12, padding: 16, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
              <div style={{ background: T.coral, color: T.surface, padding: "4px 6px", borderRadius: 4, fontSize: 10, fontWeight: 900 }}>PLUS<br/>CODE</div>
              <div>
                 <div style={{ color: T.coral, fontSize: 15, fontWeight: 800 }}>indique o ServiX</div>
                 <div style={{ color: T.text, fontSize: 12, fontWeight: 500 }}>tem cupom pra você e<br/>pra quem você indicar</div>
              </div>
              <ChevronRight size={16} color={T.coral} style={{ marginLeft: "auto" }} />
           </div>

           <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 10 }}>
              <div onClick={() => { onRev(); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.muted, fontSize: 14, fontWeight: 500, cursor: "pointer" }}><Building size={18}/> sugerir uma loja / serviço</div>
              <div onClick={() => { toast("Termos de Condições em construção"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.muted, fontSize: 14, fontWeight: 500, cursor: "pointer" }}><BookOpen size={18}/> termos e condições</div>
              <div onClick={() => { toast("Política de Privacidade em construção"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.muted, fontSize: 14, fontWeight: 500, cursor: "pointer" }}><ShieldCheck size={18}/> política de privacidade</div>
              <div onClick={() => { toast("O ServiX é a revolução em prestação de serviço!"); onClose(); }} style={{ display: "flex", alignItems: "center", gap: 12, color: T.muted, fontSize: 14, fontWeight: 500, cursor: "pointer" }}><Info size={18}/> sobre o ServiX</div>
           </div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── HOME ────────────────────────────────────────────────────
function Home({toast,setShowMenu,user,locationName,list,q,setQ,isSearchingWeb,cat,setCat,favs,fav,pick,onReg,onRev,onLoc,setTab,userBiz,unreadChats,onChatClick,userMode,viewMode,setViewMode}: any){
  const userCity = locationName.split(',')[0].toLowerCase();
  const [sortBy, setSortBy] = useState("default");
  const [showSortModal, setShowSortModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  
  let processedList = [...list];
  if (onlyVerified) {
    processedList = processedList.filter((b: any) => b.verified);
  }
  if (sortBy === "rating") {
    processedList.sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
  } else if (sortBy === "views") {
    processedList.sort((a: any, b: any) => (b.views || 0) - (a.views || 0));
  }
  const hasResults = processedList.length > 0;
  
  return(
    <div style={{background:T.bg, minHeight: "100vh", position: "relative", paddingBottom: 80}}>
        {/* SERVI X HEADER */}
      <div style={{background:T.amber,padding:"env(safe-area-inset-top, 20px) 16px 32px",position:"relative", overflow:"hidden"}}>
        <div style={{position:"absolute",bottom:-1,left:0,right:0,height:24,background:T.bg,borderRadius:"24px 24px 0 0"}} />
        <div style={{display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12}}>
          <div>
            <div style={{fontSize:13,color:"rgba(255,255,255,0.8)",marginBottom:2}}>Bom dia{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''} 👋</div>
            <div style={{fontFamily:FD,fontSize:22,fontWeight:700,color:"#fff"}}>O que você precisa?</div>
          </div>
          <div style={{display: "flex", gap: 12}}>
            <button onClick={() => setShowMenu(true)} style={{ background: 'rgba(255,255,255,0.2)', borderRadius: "50%", width: 36, height: 36, border: 'none', color: '#fff', cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <MenuIcon size={20} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      <div style={{margin:"0 16px",marginTop:-20,marginBottom:16,position:"relative",zIndex:10}}>
        <div style={{background:T.surface,border:`1.5px solid ${T.border}`,borderRadius:12,padding:"12px 16px",display:"flex",alignItems:"center",gap:10,boxShadow:"0 2px 12px rgba(0,0,0,0.08)",cursor:"text"}} onClick={() => document.getElementById("searchInput")?.focus()}>
          <SearchIcon size={18} color={T.muted} />
          <input id="searchInput" placeholder="Buscar serviços (Ex: logo, site...)" value={q} onChange={e=>setQ(e.target.value)} style={{border:"none",background:"transparent",fontSize:14,fontFamily:FB,outline:"none",flex:1,color:T.cream}} />
          {q && <button onClick={()=>setQ("")} style={{background:"none",border:"none",color:T.muted,cursor:"pointer",fontSize:20}}>×</button>}
          {cat && <button onClick={()=>setCat(null)} style={{background:"none",border:"none",color:T.amber,cursor:"pointer",fontSize:20}}>×</button>}
        </div>
      </div>

      <div style={{display: "flex", gap: 16, overflowX: "auto", padding: "0 16px 16px", marginTop: 4 }} className="hide-scroll">
          {CATS.map((c: any, idx)=>(
             <button 
               key={idx} 
               onClick={() => setCat(cat === c.id ? null : c.id)}
               style={{ 
                 display: "flex", 
                 flexDirection: "column",
                 alignItems: "center", 
                 background: "transparent",
                 border:"none", 
                 color:cat===c.id ? T.coral : T.cream, 
                 cursor:"pointer", 
                 transition: "all 0.3s ease",
                 flexShrink: 0,
                 gap: 8,
                 minWidth: 64,
                 padding: 0
               }}
             >
               <div style={{
                 width: 64, height: 64, borderRadius: "50%", background: T.surface, 
                 border: `2px solid ${cat === c.id ? T.coral : "transparent"}`,
                 display: "flex", alignItems: "center", justifyContent: "center",
                 color: cat===c.id ? T.coral : T.muted,
                 boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
               }}>
                 {c.icon && <c.icon.type {...c.icon.props} size={32} strokeWidth={1} color={cat===c.id ? T.coral : T.coral} />}
               </div>
               <span style={{fontSize: 12, fontWeight: 500, textAlign: "center", whiteSpace:"nowrap", color: T.cream}}>{c.label}</span>
             </button>
          ))}
        </div>

      {/* LIST */}
      <div style={{padding:"0 0px", marginTop: 12}}>
        <div style={{display:"flex", alignItems:"center", justifyContent: "space-between", marginBottom:16, padding: "0 20px"}}>
           <div style={{display:"flex", alignItems:"center", gap:12}}>
             <div onClick={() => setShowSortModal(true)} style={{color:T.text, fontSize:14, display:"flex", alignItems:"center", gap:6, cursor: "pointer"}}>
               <span style={{fontSize: 16}}>↓↑</span> Ordem: <span style={{color: T.cream, fontWeight: 700}}>{sortBy === 'rating' ? 'Melhor Avaliados ▾' : sortBy === 'views' ? 'Mais Populares ▾' : 'Padrão ▾'}</span>
             </div>
           </div>
           <div style={{display:"flex", flexDirection: "column", gap: 6, alignItems: "flex-end"}}>
             {isSearchingWeb && <span style={{fontSize:12,color:T.amber,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><Sparkles size={12}/> Buscando...</span>}
           </div>
        </div>
        
        <div>
          {processedList.map((c: any)=><Card key={c.id} c={c} fav={favs.includes(c.id)} viewMode={"list"} onFav={()=>fav(c.id)} onPick={()=>pick(c)}/>)}
          {processedList.length===0&&(
              <div style={{ textAlign: "center", padding: "40px 0" }}>
                 <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                 <div style={{color: T.muted, fontSize: 14}}>Nenhum resultado encontrado.</div>
              </div>
          )}
        </div>
      </div>
      
      {showSortModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 9999, display: "flex", alignItems: "flex-end" }}>
           <div onClick={()=>setShowSortModal(false)} style={{position: "absolute", inset:0}} />
           <div style={{ background: T.surface, width: "100%", padding: 24, borderRadius: "24px 24px 0 0", zIndex: 1, animation: "slideIn .3s ease" }}>
              <div style={{color: T.cream, fontSize: 18, fontWeight: 800, marginBottom: 20}}>Ordenar por</div>
              {[{id:"default", label:"Padrão"}, {id:"rating", label:"Melhor Avaliados"}, {id:"views", label:"Mais Populares"}].map((opt:any) => (
                <div key={opt.id} onClick={()=>{setSortBy(opt.id); setShowSortModal(false);}} style={{ padding: "16px 0", borderBottom: `1px solid ${T.border}`, color: sortBy === opt.id ? T.amber : T.cream, fontWeight: sortBy === opt.id ? 800 : 500, cursor: "pointer", display: "flex", justifyContent: "space-between" }}>
                  {opt.label}
                  {sortBy === opt.id && <Check size={18} color={T.amber} />}
                </div>
              ))}
           </div>
        </div>
      )}
      {showFilterModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 9999, display: "flex", alignItems: "flex-end" }}>
           <div onClick={()=>setShowFilterModal(false)} style={{position: "absolute", inset:0}} />
           <div style={{ background: T.surface, width: "100%", padding: 24, borderRadius: "24px 24px 0 0", zIndex: 1, animation: "slideIn .3s ease" }}>
              <div style={{color: T.cream, fontSize: 18, fontWeight: 800, marginBottom: 20}}>Filtros</div>
              <label style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0", color: T.cream, fontSize: 16, cursor: "pointer" }}>
                 <input type="checkbox" checked={onlyVerified} onChange={e=>setOnlyVerified(e.target.checked)} style={{width: 20, height: 20}} />
                 Apenas Profissionais Verificados
              </label>
              <button onClick={()=>setShowFilterModal(false)} style={{ width: "100%", padding: 16, background: T.amber, color: "#000", border: "none", borderRadius: 12, fontWeight: 800, fontSize: 16, marginTop: 20 }}>Aplicar</button>
           </div>
        </div>
      )}
    </div>
  );
}

// ─── CARD ────────────────────────────────────────────────────
function Card({c,fav,onFav,onPick,viewMode="list"}: any){
  const cat = CATS.find(x => x.id === c.cat);
  const isWeb = c.isWeb;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      whileHover={{ y: -2, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}
      onClick={() => {
        if (isWeb && c.website) {
          window.open(c.website, "_blank");
        } else {
          onPick();
        }
      }}
      style={{
        background: T.surface,
        borderRadius: 12,
        cursor: "pointer",
        display: "flex",
        padding: "12px",
        gap: 12,
        margin: "0 16px 12px",
        border: `1px solid ${T.border}`,
        transition: "all 0.2s"
      }}
    >
      <div style={{ width: 72, height: 72, borderRadius: 8, background: `linear-gradient(135deg, ${T.amberSoft}, #FFE4D9)`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0, color: T.amber }}>
         {c.photoURL ? (
           <img src={c.photoURL} alt={c.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
         ) : isWeb ? <Globe size={30}/> : (cat?.icon ? <cat.icon.type {...cat.icon.props} size={30} /> : <Briefcase size={30} />)}
      </div>
      
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
         <h3 style={{ color: T.cream, fontSize: 14, fontWeight: 600, margin: "0 0 4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 6 }}>
           {c.name}
           {c.plan === "premium" && <div style={{ background: T.amber, color: "#fff", fontSize: 9, padding: "2px 6px", borderRadius: 4, fontWeight: 800 }}>PRO</div>}
         </h3>
         
         <div style={{ color: T.text, fontSize: 12, margin: "0 0 6px" }}>
            {c.city?.split(',')[0] || "Online"} · {cat?.label || c.cat}
         </div>
         
         <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto" }}>
            <div style={{ fontFamily: FD, fontSize: 16, fontWeight: 700, color: T.amber }}>
               A combinar
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11, color: T.text }}>
               <Star size={12} fill={T.amber} color={T.amber} /> {c.revCount ? Number(c.rating||5).toFixed(1) : "5.0"}
               <span style={{ color: T.muted }}>({c.revCount || "1"})</span>
            </div>
         </div>
      </div>
    </motion.div>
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
    return (normalize(b.name).includes(sq) || normalize(b.cat).includes(sq) || b.customTags?.some((t:string) => normalize(t).includes(sq)) || b.tags?.some((t:string) => normalize(t).includes(sq)));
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

function Bookings({ bks, userChats, onRate, onCancel, onDelete, onDeleteChat, onChatClick, user }: any) {
  const [activeTab, setActiveTab] = useState("pedidos");

  return (
    <div style={{ padding: "54px 20px 20px" }}>
       <h2 style={{color:T.cream, fontSize:22, fontWeight:800, marginBottom:20, display: "flex", alignItems: "center", gap: 10}}><CheckSquare size={24} color={T.amber} /> Atividades</h2>
       
       <div style={{ display: "flex", gap: 8, marginBottom: 20, background: T.card, padding: 4, borderRadius: 12 }}>
          <button onClick={() => setActiveTab("pedidos")} style={{ flex: 1, padding: "10px", borderRadius: 10, background: activeTab === "pedidos" ? T.surface : "transparent", color: activeTab === "pedidos" ? T.amber : T.muted, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Pedidos ({bks.length})</button>
          <button onClick={() => setActiveTab("chats")} style={{ flex: 1, padding: "10px", borderRadius: 10, background: activeTab === "chats" ? T.surface : "transparent", color: activeTab === "chats" ? T.amber : T.muted, border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Chats ({userChats.length})</button>
       </div>

       <div style={{display:"flex", flexDirection:"column", gap:16}}>
          {activeTab === "pedidos" ? (
             <>
               {bks.length===0 && <div style={{textAlign: "center", padding: "40px 0", color:T.muted, fontSize: 14}}>Nenhum pedido encontrado.</div>}
               {bks.map((b: any) => (
                  <div key={b.id} style={{background:T.card, borderRadius:20, border:`1px solid ${T.border}`, padding:16, position: "relative"}}>
                     <div style={{fontWeight:800, color:T.cream, fontSize:15, marginBottom:6, display: "flex", alignItems: "center", gap: 8}}>
                        {b.type === "agenda" ? <Calendar size={16} color={T.amber} /> : <Briefcase size={16} color={T.muted} />} 
                        {b.businessName || "Serviço"}
                     </div>
                     
                     <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10}}>
                        <div style={{color: b.status.includes("Cancelado") ? T.coral : (b.status.includes("Aguardando") ? T.amber : T.green), fontWeight:700, fontSize:12, textTransform: "uppercase", letterSpacing: 0.5}}>
                           {b.status}
                        </div>
                        <div style={{color: T.muted, fontSize: 11, fontWeight: 600}}>
                           {b.createdAt?.toDate ? b.createdAt.toDate().toLocaleDateString("pt-BR") : "Recentemente"}
                        </div>
                     </div>

                     {b.query && <div style={{color:T.muted, fontSize:13, marginBottom:12, background: T.surface, padding: 10, borderRadius: 10, border: `1px solid ${T.border}`}}>{b.query}</div>}
                     
                     {b.type === "agenda" && (
                        <div style={{ background: `${T.amber}10`, border: `1px solid ${T.amber}30`, borderRadius: 12, padding: "10px 14px", color: T.amber, fontSize: 13, marginBottom: 16, display: "flex", gap: 8, alignItems: "center", fontWeight: 600 }}>
                           <Clock size={16} /> {b.date} às {b.time}
                        </div>
                     )}

                     <div style={{display:"flex", gap:10, alignItems: "center", justifyContent: "space-between"}}>
                        <div style={{ display: "flex", gap: 8 }}>
                           {(b.status === "Concluído" || b.status === "Finalizado" || b.status === "Aprovado") && (
                              <button onClick={()=>onRate(b)} style={{background:T.amber, color:"#fff", border:"none", padding:"8px 14px", borderRadius:10, fontWeight:700, cursor:"pointer", fontSize: 12}}>Avaliar</button>
                           )}
                           {(b.status === "Aguardando confirmação" || b.status === "Pendente") && (
                              <button onClick={()=>onCancel(b.id)} style={{background:T.card, border:`1px solid ${T.border}`, color:T.muted, padding:"8px 14px", borderRadius:10, fontWeight:700, cursor:"pointer", fontSize: 12}}>Cancelar</button>
                           )}
                        </div>
                        <button onClick={()=>onDelete(b.id)} style={{background: "transparent", color: T.coral, border: "none", padding: "8px", borderRadius: 8, cursor: "pointer", opacity: 0.6}}>
                           <X size={18} />
                        </button>
                     </div>
                  </div>
               ))}
             </>
          ) : (
             <>
                {userChats.length===0 && <div style={{textAlign: "center", padding: "40px 0", color:T.muted, fontSize: 14}}>Nenhuma conversa encontrada.</div>}
                {userChats.map((c: any) => {
                   const otherId = c.participants.find((p: string) => p !== user?.uid);
                   const isBiz = c.lastSenderId === otherId;
                   return (
                      <div key={c.id} onClick={() => onChatClick(c)} style={{background:T.card, borderRadius:20, border:`1px solid ${T.border}`, padding:16, display: "flex", alignItems: "center", gap: 14, cursor: "pointer", position: "relative"}}>
                         <div style={{width: 52, height: 52, borderRadius: 16, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${T.border}`, overflow: "hidden"}}>
                            {c.bizPhoto ? <img src={c.bizPhoto} style={{width: "100%", height: "100%", objectFit: "cover"}} /> : <MessageCircle size={24} color={T.muted} />}
                         </div>
                         <div style={{flex: 1}}>
                            <div style={{color: T.cream, fontWeight: 800, fontSize: 15, marginBottom: 2}}>{c.bizName || "Chat Suporte"}</div>
                            <div style={{color: T.muted, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 200}}>
                               {c.lastMsg || "Inicie a conversa..."}
                            </div>
                         </div>
                         <div style={{display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8}}>
                            <div style={{color: T.muted, fontSize: 10, fontWeight: 700}}>
                               {c.updatedAt?.toDate ? c.updatedAt.toDate().toLocaleDateString("pt-BR") : "Chat"}
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); onDeleteChat(c.id); }} style={{background: "transparent", color: T.coral, border: "none", padding: 4, opacity: 0.5}}>
                               <X size={16} />
                            </button>
                         </div>
                      </div>
                   );
                })}
             </>
          )}
       </div>
    </div>
  );
}

function Profile({ user, onLogout, setTab, favs, fav, pick, businesses, userMode, setUserMode, onLoc, onReg, theme, setTheme }: any) {
  const [subScreen, setSubScreen] = useState("Configurações");
  const [waNotifs, setWaNotifs] = useState(true);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [newName, setNewName] = useState(user?.displayName || "");
  const [showPrivacy, setShowPrivacy] = useState(false);

  const myFavs = businesses.filter((b:any) => favs.includes(b.id));
  const hasBiz = businesses.some((b:any) => b.ownerId === user?.uid);

  const THEMES = [
    { id: "light", icon: <Sun size={14}/>, label: "Claro" },
    { id: "dark", icon: <Moon size={14}/>, label: "Escuro" },
    { id: "theme-forest", color: "#064E3B", label: "Verde" },
    { id: "theme-midnight", color: "#020617", label: "Noite" },
    { id: "theme-berry", color: "#4C0519", label: "Amora" },
    { id: "theme-sunset", color: "#451a03", label: "Ocre" },
    { id: "theme-ocean", color: "#082f49", label: "Azul" },
    { id: "theme-royal", color: "#1e1b4b", label: "Roxo" },
    { id: "theme-cyber", color: "#09090b", label: "Neon" },
    { id: "theme-gold", color: "#000000", label: "Gold" }
  ];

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

       <div style={{background:T.amber, padding:"32px 16px 24px", position:"relative", textAlign:"center", marginLeft: -20, marginTop: -20, marginRight: -20, marginBottom: 20}}>
          <div style={{position:"absolute", bottom:-1, left:0, right:0, height:24, background:T.bg, borderRadius:"24px 24px 0 0"}} />
          
          <img src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName||'User'}`} style={{width:72, height:72, borderRadius:"50%", border:`3px solid rgba(255,255,255,0.3)`, marginBottom:12, objectFit:"cover"}} />
          <div style={{fontFamily:FD, color:"#fff", fontSize:20, fontWeight:700, marginBottom:4}}>{user?.displayName || "Usuário"}</div>
          <div style={{color:"rgba(255,255,255,0.7)", fontSize:13}}>{user?.email}</div>
       </div>

       {hasBiz && (
         <div style={{background:`linear-gradient(135deg, ${T.amberSoft}, transparent)`, padding:20, borderRadius:16, border:`1px solid ${T.amber}40`, marginBottom:24, display:"flex", alignItems:"center", justifyContent:"space-between"}}>
           <div>
              <div style={{color:T.cream, fontWeight:800, fontSize:16, marginBottom:4}}>Modo Atual: {userMode === "biz" ? "Empresa" : "Cliente"}</div>
              <div style={{color:T.amber, fontSize:13}}>Altere a interface.</div>
           </div>
           <button onClick={() => setUserMode(userMode === "biz" ? "client" : "biz")} style={{background:T.amber, color:"#fff", padding:"8px 16px", borderRadius:12, fontWeight:800, border:"none", cursor:"pointer"}}>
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
                
                <div style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", flexDirection: "column", gap: 12}}>
                   <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                      <span style={{color: T.muted}}><Sun size={20}/></span>
                      Opções de Tema
                   </div>
                   <div style={{display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8}}>
                      {THEMES.map(t => (
                        <div 
                          key={t.id} 
                          onClick={() => setTheme(t.id)}
                          style={{
                            height: 44,
                            borderRadius: 10,
                            background: t.id === "light" ? "#fff" : (t.id === "dark" ? "#09090b" : t.color),
                            border: `2px solid ${theme === t.id ? T.amber : "transparent"}`,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: theme === t.id ? T.amber : "#fff",
                            transition: "all 0.2s"
                          }}
                        >
                          {t.icon}
                        </div>
                      ))}
                   </div>
                </div>

                <div onClick={() => setUserMode(userMode === "client" ? "biz" : "client")} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer", background: userMode === 'biz' ? `${T.amber}10` : 'transparent' }}>
                    <div style={{display: "flex", alignItems: "center", gap: 12, color: userMode === 'biz' ? T.amber : T.text, fontWeight: 700}}>
                       {userMode === 'biz' ? <Building size={20} color={T.amber} /> : <Briefcase size={20} color={T.muted} />}
                       {userMode === "biz" ? "Gestão Empresarial Ativa" : "Mudar para Modo Empresa"}
                    </div>
                    <div style={{ width: 44, height: 24, borderRadius: 100, background: userMode === 'biz' ? T.amber : T.surface, position: "relative", border: `1px solid ${T.border}`}}>
                       <div style={{position: "absolute", top: 2, left: userMode === 'biz' ? 22 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "all 0.2s"}} />
                    </div>
                </div>

                <div onClick={onLoc} style={{padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                       <span style={{color: userMode === 'biz' ? T.amber : T.muted}}>{userMode === 'biz' ? <Globe size={20}/> : <MapPin size={20}/>}</span>
                       {userMode === 'biz' ? "Abrangência de Atendimento" : "Minha Localização"}
                    </div>
                    <ChevronRight size={20} color={T.muted} />
                </div>
             </div>

             {/* Account Details / Specific Biz Settings */}
             <div style={{background:T.card, borderRadius:20, border:`1px solid ${T.border}`, overflow:"hidden", borderTop: `4px solid ${userMode === 'biz' ? T.amber : T.dim}`}}>
                <div style={{padding: "16px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap: 12}}>
                  <div style={{width: 32, height: 32, borderRadius: "50%", background: userMode === 'biz' ? `${T.amber}15` : `rgba(59, 130, 246, 0.15)`, color: userMode === 'biz' ? T.amber : "#3b82f6", display: "flex", alignItems: "center", justifyContent: "center"}}>
                      {userMode === 'biz' ? <Rocket size={18} /> : <UserIcon size={18} />}
                  </div>
                  <h3 style={{color: T.cream, fontSize: 16, fontWeight: 800, margin: 0}}>{userMode === 'biz' ? "Painel do Parceiro" : "Configurações"}</h3>
                </div>
                
                <div onClick={() => setShowEditProfile(true)} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                       <span style={{color: T.muted}}>{userMode === 'biz' ? <Activity size={20}/> : <CheckCircle size={20}/>}</span>
                       {userMode === 'biz' ? "Métricas de Performance" : "Meus Dados Pessoais"}
                    </div>
                    <ChevronRight size={20} color={T.muted} />
                </div>

                <div onClick={() => { if(hasBiz) { setUserMode("biz"); setTab("biz"); } else { onReg(); } }} style={{padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                       <span style={{color: T.muted}}>{userMode === 'biz' ? <Trophy size={20}/> : <Building size={20}/>}</span>
                       {userMode === 'biz' ? "Upgrade de Plano Pro" : "Anunciar meus Serviços"}
                    </div>
                    <ChevronRight size={20} color={T.muted} />
                </div>
                
                <div onClick={() => setShowPrivacy(true)} style={{padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems: "center", cursor:"pointer"}}>
                    <div style={{display: "flex", alignItems: "center", gap: 12, color: T.text, fontWeight: 500}}>
                       <span style={{color: T.muted}}>{userMode === 'biz' ? <ShieldAlert size={20}/> : <ShieldCheck size={20}/>}</span>
                       {userMode === 'biz' ? "Central de Ajuda e Suporte" : "Privacidade e Segurança"}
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
  const [activeSubTab, setActiveSubTab] = useState("agenda"); // "agenda" or "notifications"
  if (userBizs.length === 0) return <div style={{padding: 20, color: T.cream}}>Nenhuma empresa vinculada.</div>;
  const biz = userBizs[0];
  const myAgenda = bks.filter((b: any) => b.bizId === biz.id && (b.type === "agenda" || b.type === "request"));
  const sortedAgenda = [...myAgenda].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div style={{ padding: "24px 20px 120px" }}>
       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h2 style={{color:T.cream, fontSize:26, fontWeight:900, margin:0, fontFamily: FD}}>Smart Manager</h2>
            <div style={{ color: T.amber, fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
               <Zap size={14} fill={T.amber} /> Tecnologia Elite Pro Gold
            </div>
          </div>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: T.card, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: T.amber }}>
             <Bell size={20} />
          </div>
       </div>

       {/* SUB-TABS */}
       <div style={{ display: "flex", background: T.card, padding: 4, borderRadius: 16, marginBottom: 24, border: `1px solid ${T.border}` }}>
          <button onClick={() => setActiveSubTab("agenda")} style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: activeSubTab === "agenda" ? T.dim : "transparent", color: activeSubTab === "agenda" ? T.amber : T.muted, fontWeight: 800, fontSize: 13, cursor: "pointer", transition: "all 0.3s" }}>
             Agenda
          </button>
          <button onClick={() => setActiveSubTab("notifications")} style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: activeSubTab === "notifications" ? T.dim : "transparent", color: activeSubTab === "notifications" ? T.amber : T.muted, fontWeight: 800, fontSize: 13, cursor: "pointer", transition: "all 0.3s" }}>
             Notificações
          </button>
       </div>

       {activeSubTab === "agenda" ? (
         <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {sortedAgenda.map((ag: any) => {
            const isPending = ag.status === "Aguardando confirmação" || !ag.status;
            const isApproved = ag.status === "Aprovado";
            const isCanceled = ag.status === "Cancelado";
            
            return (
              <motion.div 
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                key={ag.id} 
                style={{ 
                  background: T.card, 
                  borderRadius: 24, 
                  border: `1px solid ${T.border}`, 
                  overflow: "hidden",
                  boxShadow: isPending ? `0 8px 20px -8px ${T.amber}30` : "none"
                }}
              >
                <div style={{ padding: 20 }}>
                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                         <div style={{ width: 48, height: 48, borderRadius: 16, background: T.dim, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: T.amber, fontSize: 18 }}>
                            {ag.userName?.[0] || "C"}
                         </div>
                         <div>
                            <div style={{ color: T.cream, fontWeight: 800, fontSize: 16 }}>{ag.userName}</div>
                            <div style={{ color: T.muted, fontSize: 12, fontWeight: 600 }}>Solicitado via App</div>
                         </div>
                      </div>
                      <div style={{ background: isApproved ? `${T.green}15` : isCanceled ? `${T.coral}15` : `${T.amber}15`, color: isApproved ? T.green : isCanceled ? T.coral : T.amber, padding: "6px 12px", borderRadius: 10, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
                         {ag.status || "Pendente"}
                      </div>
                   </div>

                   <div style={{ display: "flex", gap: 12, marginBottom: 20, background: T.surface, padding: "12px 16px", borderRadius: 16 }}>
                      <div style={{ flex: 1 }}>
                         <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, textTransform: "uppercase", marginBottom: 2 }}>Data</div>
                         <div style={{ color: T.cream, fontSize: 14, fontWeight: 700 }}>{ag.date || "Flexível"}</div>
                      </div>
                      <div style={{ width: 1, background: T.border }} />
                      <div style={{ flex: 1 }}>
                         <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, textTransform: "uppercase", marginBottom: 2 }}>Horário</div>
                         <div style={{ color: T.cream, fontSize: 14, fontWeight: 700 }}>{ag.time || "A combinar"}</div>
                      </div>
                   </div>

                   {ag.desc && <p style={{ color: T.text, fontSize: 13, lineHeight: 1.5, margin: "0 0 20px 0", opacity: 0.8 }}>{ag.desc}</p>}

                   {isPending && (
                      <div style={{ display: "flex", gap: 10 }}>
                         <button 
                           onClick={() => {
                              updateDoc(doc(db, "bookings", ag.id), { status: "Aprovado" }).catch(() => {});
                              toast("Agendamento aprovado! O cliente será notificado.");
                           }} 
                           style={{ flex: 1, background: T.amber, color: "#000", border: "none", padding: "14px", borderRadius: 16, fontWeight: 800, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                         >
                            <Check size={18} /> Aprovar
                         </button>
                         <button 
                           onClick={() => {
                              updateDoc(doc(db, "bookings", ag.id), { status: "Cancelado" }).catch(() => {});
                              toast("Agendamento recusado.");
                           }} 
                           style={{ padding: "14px", background: T.surface, color: T.muted, border: `1px solid ${T.border}`, borderRadius: 16, fontWeight: 700, fontSize: 14, cursor: "pointer" }}
                         >
                            Recusar
                         </button>
                      </div>
                   )}
                   
                   {isApproved && (
                      <a href={`https://wa.me/55${ag.phone?.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" style={{ textDecoration: "none", width: "100%", background: "#22c55e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "14px", borderRadius: 16, fontWeight: 800, fontSize: 14 }}>
                         <MessageCircle size={18} /> Entrar em Contato
                      </a>
                   )}
                </div>
              </motion.div>
              );
            })}
            {myAgenda.length === 0 && (
               <div style={{ padding: 60, textAlign: "center", background: T.card, borderRadius: 32, border: `1px dashed ${T.border}` }}>
                  <div style={{ fontSize: 44, marginBottom: 16 }}>🗓️</div>
                  <div style={{ color: T.cream, fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Sua agenda está limpa</div>
                  <div style={{ color: T.muted, fontSize: 14 }}>Novos agendamentos aparecerão aqui automaticamente.</div>
               </div>
            )}
         </div>
       ) : (
         <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ background: T.card, padding: 24, borderRadius: 24, border: `1px solid ${T.border}` }}>
               <h3 style={{ color: T.amber, fontSize: 18, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}><LucideInfinity size={18}/> Automação de Lembrete</h3>
               <p style={{ color: T.muted, fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>Envie lembretes inteligentes para reduzir faltas e manter seus clientes engajados.</p>
               
               <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px", background: T.surface, borderRadius: 16 }}>
                     <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ color: T.amber }}><Bell size={20} /></div>
                        <div style={{ color: T.cream, fontSize: 14, fontWeight: 700 }}>Confirmar 24h Antes</div>
                     </div>
                     <div style={{ width: 44, height: 24, borderRadius: 12, background: T.amber, position: "relative", cursor: "pointer" }}>
                        <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", right: 3, top: 3 }} />
                     </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px", background: T.surface, borderRadius: 16 }}>
                     <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ color: T.amber }}><Zap size={20} /></div>
                        <div style={{ color: T.cream, fontSize: 14, fontWeight: 700 }}>Último Aviso (1h Antes)</div>
                     </div>
                     <div style={{ width: 44, height: 24, borderRadius: 12, background: T.amber, position: "relative", cursor: "pointer" }}>
                        <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", right: 3, top: 3 }} />
                     </div>
                  </div>
               </div>
            </div>

            <div style={{ background: T.card, padding: 24, borderRadius: 24, border: `1px solid ${T.border}` }}>
               <h3 style={{ color: T.cream, fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Canais de Notificação</h3>
               <p style={{ color: T.muted, fontSize: 14, marginBottom: 20 }}>Gerencie como as mensagens são disparadas.</p>
               <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ flex: 1, padding: 20, background: T.dim, borderRadius: 20, textAlign: "center", border: `2px solid ${T.amber}` }}>
                     <div style={{ color: T.amber, fontSize: 11, fontWeight: 900, marginBottom: 4 }}>APP PUSH</div>
                     <div style={{ color: T.muted, fontSize: 10 }}>ILIMITADO</div>
                  </div>
                  <div style={{ flex: 1, padding: 20, background: T.surface, borderRadius: 20, textAlign: "center", border: `2px solid ${T.border}` }}>
                     <div style={{ color: T.cream, fontSize: 11, fontWeight: 900, marginBottom: 4 }}>WHATSAPP</div>
                     <div style={{ color: T.muted, fontSize: 10 }}>CONFIGURAR</div>
                  </div>
               </div>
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
        <button onClick={onReg} style={{background:T.amber, color:"#fff", fontWeight:800, padding:"16px 32px", border:"none", borderRadius:12, fontSize:16, cursor:"pointer"}}>Cadastrar Empresa</button>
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
          <input placeholder="Telefone / WhatsApp" defaultValue={userBiz.phone} onBlur={e => e.target.value !== userBiz.phone && updateDoc(doc(db, "businesses", userBiz.id), { phone: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none", marginBottom:12}} />
          <label style={{ display: "block", marginBottom: 6, fontSize: 13, color: T.muted }}>Logo / Foto (URL ou Selecionar)</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input placeholder="https://..." defaultValue={userBiz.photoURL} onBlur={e => e.target.value !== userBiz.photoURL && updateDoc(doc(db, "businesses", userBiz.id), { photoURL: e.target.value, updatedAt: serverTimestamp() })} style={{flex: 1, padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:13, outline:"none"}} />
            <input type="file" id="logoUpload" style={{ display: "none" }} onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = (re) => updateDoc(doc(db, "businesses", userBiz.id), { photoURL: re.target?.result as string });
                reader.readAsDataURL(e.target.files[0]);
              }
            }} />
            <button onClick={() => document.getElementById("logoUpload")?.click()} style={{ background: T.surface, border: `1px solid ${T.border}`, color: T.text, borderRadius: 12, padding: "0 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Up...</button>
          </div>
          
          {(userBiz.plan === "premium" || userBiz.plan === "basic") ? (
            <>
              <label style={{ display: "block", marginBottom: 6, fontSize: 13, color: T.muted }}>Banner do Perfil (URL ou Selecionar)</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input placeholder="https://..." defaultValue={userBiz.bannerURL} onBlur={e => e.target.value !== userBiz.bannerURL && updateDoc(doc(db, "businesses", userBiz.id), { bannerURL: e.target.value, updatedAt: serverTimestamp() })} style={{flex: 1, padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:13, outline:"none"}} />
                <input type="file" id="bannerUpload" style={{ display: "none" }} onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const reader = new FileReader();
                    reader.onload = (re) => updateDoc(doc(db, "businesses", userBiz.id), { bannerURL: re.target?.result as string });
                    reader.readAsDataURL(e.target.files[0]);
                  }
                }} />
                <button onClick={() => document.getElementById("bannerUpload")?.click()} style={{ background: T.surface, border: `1px solid ${T.border}`, color: T.text, borderRadius: 12, padding: "0 16px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Up...</button>
              </div>
            </>
          ) : (
            <div style={{ background: `${T.surface}`, padding: 12, borderRadius: 12, border: `1px dashed ${T.border}`, color: T.muted, fontSize: 12, textAlign: "center" }}>
               <Star size={14} fill={T.amber} color={T.amber} style={{ marginBottom: -2 }} /> Assine Premium para adicionar um banner no perfil.
            </div>
          )}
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
          <div style={{color:T.muted, fontSize:12, marginBottom:8, fontWeight:600}}>CONFIGURAÇÕES DE PAGAMENTO (MERCADO PAGO / PIX)</div>
          <div style={{fontSize:13, color:T.muted, marginBottom:16}}>Configure para receber pagamentos via PIX ou cartão diretamente.</div>
          <input placeholder="Sua Chave PIX" defaultValue={userBiz.pixKey || ""} onBlur={e => e.target.value !== userBiz.pixKey && updateDoc(doc(db, "businesses", userBiz.id), { pixKey: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none", marginBottom:12}} />
          <input type="password" placeholder="Access Token (Mercado Pago)" defaultValue={userBiz.mpToken || ""} onBlur={e => e.target.value !== userBiz.mpToken && updateDoc(doc(db, "businesses", userBiz.id), { mpToken: e.target.value, updatedAt: serverTimestamp() })} style={{width:"100%", padding:14, borderRadius:12, background:T.surface, border:`1px solid ${T.border}`, color:T.cream, fontSize:15, outline:"none"}} />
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
  const totalGanhos = (basicCount * 29.90) + (premiumCount * 49.90);
  const totalViews = businesses.reduce((acc: number, b: any) => acc + (b.views || 0), 0);
  const totalClicks = businesses.reduce((acc: number, b: any) => acc + (b.clicks || 0), 0);

  return (
    <div style={{ padding: "54px 20px 20px", background: T.bg, minHeight: "100vh" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 28, fontWeight: 900, margin: 0 }}>Painel Admin</h2>
        <div style={{ background: T.amberSoft, color: T.amber, padding: "6px 12px", borderRadius: 100, fontSize: 12, fontWeight: 800, border: `1px solid ${T.amber}30` }}>BETA</div>
      </div>
      
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, marginBottom: 24 }}>
        <div style={{ background: T.surface, padding: 20, borderRadius: 20, border: `1px solid ${T.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ color: T.muted, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Total Empresas</div>
          <div style={{ color: T.cream, fontSize: 28, fontWeight: 900, fontFamily: FD }}>{businesses.length}</div>
        </div>
        <div style={{ background: `linear-gradient(135deg, ${T.amber}, #f59e0b99)`, padding: 20, borderRadius: 20, boxShadow: `0 8px 16px ${T.amber}30` }}>
          <div style={{ color: "rgba(0,0,0,0.5)", fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Receita Est.</div>
          <div style={{ color: "#000", fontSize: 28, fontWeight: 900, fontFamily: FD }}>R$ {totalGanhos.toFixed(0)}</div>
        </div>
        <div style={{ background: T.surface, padding: 20, borderRadius: 20, border: `1px solid ${T.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ color: T.muted, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Visualizações</div>
          <div style={{ color: T.cream, fontSize: 28, fontWeight: 900, fontFamily: FD }}>{totalViews}</div>
        </div>
        <div style={{ background: T.surface, padding: 20, borderRadius: 20, border: `1px solid ${T.border}`, boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <div style={{ color: T.muted, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Cliques WA</div>
          <div style={{ color: T.cream, fontSize: 28, fontWeight: 900, fontFamily: FD }}>{totalClicks}</div>
        </div>
      </div>

      <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 20, padding: 20, marginBottom: 24 }}>
          <div style={{ display:"flex", alignItems:"center", gap: 8, marginBottom: 16 }}>
            <Activity size={18} color={T.amber} />
            <h3 style={{ color: T.cream, fontSize: 16, fontWeight: 900, margin: 0 }}>Atividade Recente</h3>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap: 12 }}>
            {businesses.filter((b:any) => !b.verified).slice(0, 3).map((b:any) => (
               <div key={b.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding: 12, background: T.surface, borderRadius: 12, border: `1px solid ${T.border}` }}>
                  <div>
                    <div style={{ color: T.text, fontSize: 13, fontWeight: 700 }}>Aguardando Verificação</div>
                    <div style={{ color: T.muted, fontSize: 11 }}>{b.name}</div>
                  </div>
                  <button onClick={() => { setTargetCollection("businesses"); setQ(b.name); }} style={{ background: T.dim, color: T.text, border: "none", padding: "6px 12px", borderRadius: 8, fontSize: 11, fontWeight: 700 }}>Ver</button>
               </div>
            ))}
            {businesses.filter((b:any) => b.verified).slice(0, 2).map((b:any) => (
               <div key={b.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding: 12, background: T.surface, borderRadius: 12, border: `1px solid ${T.border}` }}>
                  <div>
                    <div style={{ color: T.green, fontSize: 13, fontWeight: 700 }}>Nova Empresa Verificada</div>
                    <div style={{ color: T.muted, fontSize: 11 }}>{b.name}</div>
                  </div>
                  <div style={{ color: T.muted }}><CheckCircle size={16} /></div>
               </div>
            ))}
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
          <div key={item.id} style={{ background: T.card, border: `1px solid ${item.verified ? T.green : T.border}`, padding: 16, borderRadius: 12, display: "flex", flexDirection: "column", gap: 12, position: "relative" }}>
            {item.verified && <div style={{ position: "absolute", top: -8, right: -8, background: T.green, color: "#fff", padding: "4px 8px", borderRadius: 8, fontSize: 10, fontWeight: 900 }}>VERIFICADO</div>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ flex: 1, marginRight: 10 }}>
                <div style={{ color: T.cream, fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", gap: 4 }}>
                  {item.name} {item.verified && <BadgeCheck size={14} fill={T.green} color="#fff" />}
                </div>
                <div style={{ color: T.muted, fontSize: 13, marginBottom: 4 }}>{targetCollection === "users" ? item.email : item.cat}</div>
                <div style={{ display: "flex", gap: 8 }}>
                   {item.city && <div style={{ color: T.amber, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}><MapPin size={12} /> {item.city}</div>}
                   {targetCollection === "businesses" && <div style={{ color: T.muted, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}><Globe size={12} /> {item.views || 0} acessos</div>}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <button onClick={() => removeDoc(item.id)} style={{ background: T.coral, color: "#fff", border: "none", padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 12 }}>Excluir</button>
                {targetCollection === "businesses" && (
                  <button 
                    onClick={async () => {
                      await updateDoc(doc(db, "businesses", item.id), { verified: !item.verified });
                      setItems(items.map(i => i.id === item.id ? { ...i, verified: !item.verified } : i));
                    }} 
                    style={{ background: item.verified ? T.dim : T.green, color: item.verified ? T.text : "#fff", border: "none", padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 12 }}
                  >
                    {item.verified ? "Desverificar" : "Verificar"}
                  </button>
                )}
              </div>
            </div>
            {targetCollection === "businesses" && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, borderTop: `1px solid ${T.border}`, paddingTop: 12 }}>
                <span style={{ color: T.muted, fontSize: 12, fontWeight: 700 }}>PLANO:</span>
                <select 
                  value={item.plan || "free"} 
                  onChange={e => updatePlan(item.id, e.target.value)}
                  style={{ flex: 1, padding: "8px 12px", borderRadius: 10, background: T.surface, color: T.text, border: `1px solid ${T.border}`, outline: "none", fontWeight: 700, fontSize: 13 }}
                >
                  <option value="free">Gratuito</option>
                  <option value="basic">Básico (R$ 29,90)</option>
                  <option value="premium">Premium (R$ 49,90)</option>
                </select>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── RADAR & SOS ──────────────────────────────────────────────────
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
     if(!window.confirm(`Deseja aceitar o serviço de ${prop.bizName} por ${prop.price}?`)) return;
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
           <div style={{display:"flex", background:T.surface, borderRadius: 8, overflow:"hidden", border:`1px solid ${T.border}`}}>
              <div onClick={()=>setView("client")} style={{padding:"6px 16px", background:view==="client"?T.dim:"transparent", color:view==="client"?T.cream:T.muted, fontSize:13, fontWeight:700, cursor:"pointer"}}>Pedir</div>
              <div onClick={()=>setView("pro")} style={{padding:"6px 16px", background:view==="pro"?T.dim:"transparent", color:view==="pro"?T.amber:T.muted, fontSize:13, fontWeight:700, cursor:"pointer"}}>Disputar</div>
           </div>
         )}
       </div>

       {view === "client" ? (
         <>
           <div style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${isSOS ? T.coral : T.border}`, marginBottom:24, boxShadow: isSOS ? `0 0 30px ${T.coral}15` : "none", transition: "all 0.3s"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 16}}>
                 <div style={{color:T.cream, fontSize:16, fontWeight:700}}>Novo Pedido</div>
                 <button onClick={()=>setIsSOS(!isSOS)} style={{background: isSOS ? T.coral : T.surface, color: isSOS ? "#fff" : T.text, border: isSOS ? "none" : `1px solid ${T.border}`, padding:"6px 12px", borderRadius:20, fontSize:12, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap: 6, animation: isSOS ? "pulsate 1.5s infinite" : "none"}}>
                    <Zap size={14} fill={isSOS ? "#fff" : "transparent"} /> MODO SOS
                 </button>
              </div>

              {isSOS && <div style={{color:T.coral, fontSize:13, marginBottom:16, fontWeight:600}}><AlertTriangle size={14}/> Profissionais Premium da região serão ativados IMEDIATAMENTE.</div>}

              <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder={isSOS ? "Qual a urgência? Ex: Vazamento grave, porta travou..." : "Ex: Preciso de uma diarista até sexta..."} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:16, borderRadius:12, color:T.cream, outline:"none", minHeight:90, resize:"none", marginBottom:12}} />
              <select value={category} onChange={e=>setCategory(e.target.value)} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:12, borderRadius:12, color:T.cream, outline:"none", marginBottom:16}}>
                 <option>Encanador</option>
                 <option>Eletricista</option>
                 <option>Chaveiro</option>
                 <option>Pintor</option>
                 <option>Outros</option>
              </select>

              {isSOS && (
                 <div style={{display:"flex", flexDirection:"column", gap:12, marginBottom:16}}>
                   <input type="text" placeholder="Seu Endereço Completo" value={address} onChange={e=>setAddress(e.target.value)} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:14, borderRadius:12, color:T.cream, outline:"none"}} />
                   <input type="text" placeholder="Seu WhatsApp" value={phone} onChange={e=>setPhone(e.target.value)} style={{width:"100%", background:T.surface, border:`1px solid ${T.border}`, padding:14, borderRadius:12, color:T.cream, outline:"none"}} />
                 </div>
              )}

              <button disabled={!desc} onClick={handlePost} style={{width:"100%", background: isSOS ? T.coral : (desc?T.amber:T.dim), color:desc?"#000":"#666", padding:"16px", borderRadius:12, border:"none", fontWeight:800, fontSize:15, cursor:desc?"pointer":"not-allowed", display:"flex", justifyContent:"center", gap:6, alignItems:"center"}}>{isSOS ? "ACIONAR SOS EMERGÊNCIA" : "Transmitir no Radar"}</button>
           </div>

           <h3 style={{color:T.cream, fontSize:16, fontWeight:700, marginBottom:16}}>Meus Pedidos & Orçamentos</h3>
           {myReqs.map((r:any) => (
             <div key={r.id} style={{background:T.surface, padding:20, borderRadius:16, border:`1px solid ${r.isSOS ? T.coral : T.border}`, marginBottom:16}}>
               <div style={{display:"flex", justifyContent:"space-between", marginBottom:8}}>
                 <div style={{background: r.isSOS ? T.coral : T.amberSoft, color: r.isSOS ? "#fff" : T.amber, padding:"4px 10px", borderRadius:8, fontSize:11, fontWeight:800}}>{r.isSOS ? 'SOS EMERGÊNCIA' : r.cat}</div>
                 <div style={{color:r.status==="Aberto"?"#34D399":T.muted, fontSize:12, fontWeight:700}}>{r.status}</div>
               </div>
               <div style={{color:T.cream, fontSize:15, marginBottom:16}}>{r.desc}</div>
               
               {r.winner && <div style={{background:`${T.green}15`, padding:12, borderRadius:8, color:T.green, fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:6, marginBottom:12}}><CheckCircle size={16}/> Fechado com {r.winner}</div>}

               {r.proposals && r.proposals.length > 0 && r.status === "Aberto" && (
                 <div>
                   <h4 style={{fontSize:13, color:T.muted, marginBottom:8}}>Propostas recebidas ({r.proposals.length})</h4>
                   <div style={{display:"flex", flexDirection:"column", gap:8}}>
                     {r.proposals.map((p:any, i:number) => (
                       <div key={i} style={{background:T.card, border:`1px solid ${T.border}`, padding:12, borderRadius:12}}>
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
             <div style={{background:T.card, padding:16, borderRadius:12, border:`1px solid ${T.border}`, textAlign:"center"}}>
               <div style={{fontSize:24, color:T.cream, fontWeight:900}}>{othersReqs.filter((r:any) => !r.isSOS).length}</div>
               <div style={{fontSize:12, color:T.muted}}>Leads Radar</div>
             </div>
             <div style={{background:T.card, padding:16, borderRadius:12, border:`1px solid ${T.coral}`, textAlign:"center", boxShadow: `0 4px 15px ${T.coral}15`}}>
               <div style={{fontSize:24, color:T.coral, fontWeight:900, animation:othersReqs.filter((r:any) => r.isSOS).length>0?'pulsate 1.5s infinite':'none'}}>{othersReqs.filter((r:any) => r.isSOS).length}</div>
               <div style={{fontSize:12, color:T.coral}}>Sinais SOS</div>
             </div>
           </div>

           {othersReqs.sort((a:any, b:any) => (b.isSOS?1:0) - (a.isSOS?1:0)).map((r:any) => {
             const canViewSOS = !r.isSOS || isPremium;
             const isSOS = r.isSOS;

             return (
               <div key={r.id} style={{background:T.card, padding:20, borderRadius:16, border:`1px solid ${isSOS ? T.coral : T.border}`, marginBottom:16}}>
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
                          <div style={{background:`${T.coral}15`, padding:12, borderRadius:8, marginBottom:16}}>
                             <div style={{color:T.coral, fontSize:13, fontWeight:700, marginBottom:4, display:"flex", alignItems:"center", gap:4}}><MapPin size={14}/> {r.address || "Endereço não informado"}</div>
                             <div style={{color:T.cream, fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:4}}><Phone size={14}/> {r.phone || "Contato não informado"}</div>
                          </div>
                       )}

                       {propState[r.id]?.open ? (
                          <div style={{background:T.surface, padding:16, borderRadius:12}}>
                             <h4 style={{margin:"0 0 12px 0", color:T.cream, fontSize:14}}>Nova Proposta</h4>
                             <input placeholder="Ex: R$ 150,00 ou A Combinar" value={propState[r.id]?.price||""} onChange={e=>setPropState({...propState, [r.id]: {...propState[r.id], price: e.target.value}})} style={{width:"100%", padding:12, borderRadius:8, border:`1px solid ${T.border}`, background:T.bg, color:T.cream, outline:"none", marginBottom:8, fontSize:13}} />
                             <input placeholder="Ex: Chego em 10 min" value={propState[r.id]?.msg||""} onChange={e=>setPropState({...propState, [r.id]: {...propState[r.id], msg: e.target.value}})} style={{width:"100%", padding:12, borderRadius:8, border:`1px solid ${T.border}`, background:T.bg, color:T.cream, outline:"none", marginBottom:12, fontSize:13}} />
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
           {othersReqs.length === 0 && <div style={{textAlign:"center", color:T.muted, padding:40, background:T.surface, borderRadius: 16, border:`1px dashed ${T.border}`}}>Aguardando novos chamados de clientes...</div>}
         </>
       )}
    </motion.div>
  );
}

// ─── NAV ───────────────────────────────────────────────────────
function Nav({ tab, setTab, badge, user, userMode, businesses }: any) {
  const isAdmin = user?.email === "dgwillian22@gmail.com";
  
  let items = [];
  if (userMode === "biz") {
     items = [
       { id: "home", icon: <Briefcase size={22} />, label: "painel" },
       { id: "radar", icon: <Activity size={22} />, label: "radar" },
       { id: "biz", icon: <Building size={22} />, label: "empresa" },
       { id: "prof", icon: <UserIcon size={22} />, label: "perfil" }
     ];
  } else {
     items = [
       { id: "home", icon: <HomeIcon size={22} />, label: "início" },
       { id: "radar", icon: <Activity size={22} />, label: "radar" },
       { id: "bks",  icon: <Clock size={22} />, label: "pedidos" },
       { id: "prof", icon: <UserIcon size={22} />, label: "perfil" },
     ];
  }

  if (isAdmin) items.push({ id: "admin", icon: <Settings size={22} />, label: "admin" });

  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: T.surface, borderTop: `1px solid ${T.border}`, display: "flex", padding: "4px 8px calc(8px + env(safe-area-inset-bottom, 0px))", justifyContent: "space-around", alignItems: "center", zIndex: 100, height: 64 }} className="glass">
      {items.map(i => {
        const isActive = tab === i.id;
        const iconColor = isActive ? T.amber : T.muted;
        return (
          <div key={i.id} onClick={() => setTab(i.id)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", color: iconColor, position: "relative", flex: 1, height: "100%", justifyContent: "center" }}>
             <motion.div whileTap={{scale: 0.8}} style={{display: "flex", position: "relative", zIndex: 2}}>
                {i.icon}
                {(i.id === "bks" && badge?.bks > 0) || (i.id === "sos" && badge?.sos > 0) || (i.id === "radar" && badge?.radar > 0) ? (
                  <div style={{position: "absolute", top: -2, right: -4, width: 8, height: 8, borderRadius: "50%", background: T.amber, border: `1px solid ${T.surface}`}}/>
                ) : null}
             </motion.div>
             <span style={{ fontSize: 10, fontWeight: isActive ? 700 : 500 }}>{i.label}</span>
             {isActive && (
               <motion.div 
                 layoutId="nav-indicator"
                 transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                 style={{ 
                   position: "absolute", 
                   bottom: -4, 
                   width: "100%", 
                   height: 3, 
                   borderRadius: "4px 4px 0 0", 
                   background: T.amber,
                   maxWidth: 40
                 }} 
               />
             )}
          </div>
        );
      })}
    </div>
  );
}

// ─── TOAST ───────────────────────────────────────────────────
function Toast({ m, t }: any) {
  return (
    <div style={{ position: "absolute", top: 40, left: "50%", transform: "translateX(-50%)", background: t === "ok" ? T.green : T.card, color: t === "ok" ? T.bg : T.cream, padding: "12px 24px", borderRadius: 100, fontSize: 14, fontWeight: 600, zIndex: 1000, boxShadow: "0 8px 16px rgba(0,0,0,0.3)", animation: "notif .6s ease both" }}>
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
          <button onClick={handleSchedule} style={{ flex: 1, padding: "12px", background: T.amber, color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, cursor: "pointer" }}>Confirmar</button>
        </div>
      </div>
    </div>
  );
}

// ─── DETAIL ──────────────────────────────────────────────────
function Detail({ c, fav, onFav, onBook, onSchedule, onClose }: any) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [viewImage, setViewImage] = useState<string | null>(null);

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
    <div style={{ display: "flex", color: T.text }}>{c.icon || cat?.icon || <Briefcase size={32} />}</div>
  );

  const isPremium = c.plan === "premium";
  const isBasic = c.plan === "basic" || isPremium;
  const isFree = c.plan === "free" || !c.plan;

  return (
    <div style={{ position: "fixed", inset: 0, background: T.bg, zIndex: 600, overflowY: "auto", animation: "pageIn .8s cubic-bezier(0.4, 0, 0.2, 1) both", display: "flex", justifyContent: "center" }}>
      
      {viewImage && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.95)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setViewImage(null)}>
          <button onClick={() => setViewImage(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", fontSize: 24, width: 44, height: 44, borderRadius: "50%", cursor: "pointer", backdropFilter: "blur(4px)" }}>×</button>
          <img src={viewImage} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 16 }} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

       <div style={{ width: "100%", maxWidth: 800, background: T.bg, minHeight: "100vh", position: "relative", display: "flex", flexDirection: "column" }}>
          
          {/* Top Controls */}
          <div style={{ position: "sticky", top: 0, left: 0, right: 0, padding: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 1000, background: `linear-gradient(to bottom, ${T.bg}, transparent)` }}>
             <button onClick={onClose} style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(12px)" }}>
               <ChevronRight size={24} style={{ transform: "rotate(180deg)" }} />
             </button>
             <button onClick={onFav} style={{ width: 40, height: 40, borderRadius: "50%", background: fav ? "rgba(255,107,74,0.3)" : "rgba(0,0,0,0.6)", border: `1px solid ${fav ? T.coral : "rgba(255,255,255,0.2)"}`, color: fav ? T.coral : "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(12px)" }}>
               <Heart size={20} fill={fav ? T.coral : "none"} />
             </button>
          </div>

          {/* Banner */}
          <div style={{ height: 220, width: "100%", background: c.bannerURL ? `url(${c.bannerURL}) center/cover` : `linear-gradient(135deg, ${T.surface}, ${T.card})`, marginTop: -80 }}>
             <div style={{ height: "100%", background: `linear-gradient(to top, ${T.bg}, transparent)` }} />
          </div>

          <div style={{ padding: "0 24px 140px", marginTop: -60, position: "relative", zIndex: 10 }}>
             
             {/* Header Section */}
             <div style={{ display: "flex", gap: 16, alignItems: "flex-end", marginBottom: 24 }}>
                <div style={{ width: 100, height: 100, borderRadius: 24, background: T.surface, border: `4px solid ${T.bg}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", boxShadow: `0 12px 32px rgba(0,0,0,0.4)` }}>
                   {IconOrImage}
                </div>
                <div style={{ paddingBottom: 8 }}>
                   <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 26, margin: "0 0 4px", fontWeight: 900 }}>{c.name}</h2>
                   <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.amber, fontWeight: 800, fontSize: 14 }}>
                      <Star size={16} fill={T.amber} /> {c.revCount ? Number(c.rating||5).toFixed(1) : "5.0"}
                      {c.verified && <BadgeCheck size={16} fill="#3b82f6" style={{color:"#fff", marginLeft: 4}} />}
                   </div>
                </div>
             </div>

             <div style={{ display: "flex", gap: 8, marginBottom: 32, overflowX: "auto" }} className="hide-scroll">
                {isPremium && <span style={{ background: `${T.amber}15`, color: T.amber, padding: "6px 14px", borderRadius: 100, fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}><Trophy size={14} fill={T.amber} /> PREMIUM</span>}
                <span style={{ background: T.card, color: T.cream, padding: "6px 14px", borderRadius: 100, fontSize: 11, fontWeight: 800, border: `1px solid ${T.border}`, whiteSpace: "nowrap" }}>{cat?.label || "Profissional"}</span>
             </div>

             {/* Single View Sections Consolidated */}
             <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
                
                {/* 1. Bio / Info */}
                <div>
                   <div style={{ fontWeight: 800, color: T.amber, fontSize: 12, marginBottom: 12, letterSpacing: 1 }}>SOBRE O PRESTADOR</div>
                   <p style={{ color: T.text, fontSize: 16, lineHeight: 1.7, margin: "0 0 24px" }}>{c.bio || c.desc || "Profissional dedicado e pronto para entregar o melhor serviço para você."}</p>
                   
                     <div style={{ background: T.card, borderRadius: 24, padding: 20, border: `1px solid ${T.border}` }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                           <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <div style={{ width: 44, height: 44, borderRadius: 12, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", color: T.amber }}><MapPin size={20} /></div>
                              <div>
                                 <div style={{ fontSize: 10, color: T.muted, fontWeight: 800 }}>LOCALIDADE</div>
                                 <div style={{ fontSize: 14, color: T.cream, fontWeight: 700 }}>{c.city || "Bahia, Brasil"}</div>
                              </div>
                           </div>
                           <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <div style={{ width: 44, height: 44, borderRadius: 12, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", color: T.amber }}><Clock size={20} /></div>
                              <div>
                                 <div style={{ fontSize: 10, color: T.muted, fontWeight: 800 }}>HORÁRIO</div>
                                 <div style={{ fontSize: 14, color: T.cream, fontWeight: 700 }}>{c.hours || "08:00 - 18:00"}</div>
                              </div>
                           </div>
                        </div>

                        {c.pixKey && (
                           <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, background: `${T.green}15`, padding: 16, borderRadius: 16, border: `1px solid ${T.green}30` }}>
                              <CreditCard size={24} color={T.green} />
                              <div>
                                 <div style={{ fontSize: 12, color: T.green, fontWeight: 800 }}>ACEITA PIX & MERCADO PAGO</div>
                                 <div style={{ fontSize: 13, color: T.text, marginTop: 2 }}>Pague diretamente pelo app de forma rápida e segura.</div>
                              </div>
                           </div>
                        )}

                        {!isFree && (
                           <a onClick={() => updateDoc(doc(db, "businesses", c.id), { clicks: increment(1) }).catch(()=>{})} href={`https://wa.me/55${(c.phone||"").replace(/\D/g,"")}`} target="_blank" rel="noreferrer" style={{ background: "#22c55e", color: "#000", padding: "16px", borderRadius: 16, fontWeight: 900, textDecoration: "none", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                              <Phone size={20} /> WHATSAPP
                           </a>
                        )}
                     </div>
                </div>

                {/* 2. Portfolio */}
                {(isBasic || isPremium) && (
                   <div>
                      <div style={{ fontWeight: 800, color: T.amber, fontSize: 12, marginBottom: 16, letterSpacing: 1 }}>PORTFÓLIO DE TRABALHOS</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
                         {c.gallery?.length > 0 ? c.gallery.map((img: string, idx: number) => (
                            <img key={idx} src={img} onClick={() => setViewImage(img)} style={{ width: "100%", aspectRatio: "1/1", borderRadius: 20, objectFit: "cover", cursor: "pointer", border: `1px solid ${T.border}` }} />
                         )) : (
                            <div style={{ gridColumn: "span 2", padding: 40, textAlign: "center", color: T.muted, background: T.card, borderRadius: 24, border: `1px dashed ${T.border}`, fontSize: 14 }}>A galeria de fotos será adicionada em breve.</div>
                         )}
                      </div>
                   </div>
                )}

                {/* 3. Reviews */}
                <div>
                   <div style={{ fontWeight: 800, color: T.amber, fontSize: 12, marginBottom: 16, letterSpacing: 1 }}>AVALIAÇÕES ({reviews.length})</div>
                   <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {reviews.length > 0 ? reviews.map((r: any) => (
                         <div key={r.id} style={{ background: T.card, padding: 18, borderRadius: 24, border: `1px solid ${T.border}` }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                               <div style={{ fontWeight: 900, color: T.cream, fontSize: 15 }}>{r.author}</div>
                               <div style={{ display: "flex", gap: 4 }}>{[...Array(r.score)].map((_, i) => <Star key={i} size={14} fill={T.amber} color={T.amber} />)}</div>
                            </div>
                            <div style={{ color: T.text, fontSize: 14, lineHeight: 1.6 }}>{r.desc}</div>
                            <div style={{ fontSize: 10, color: T.muted, marginTop: 12, fontWeight: 700 }}>CLIENTE VERIFICADO • {r.date}</div>
                         </div>
                      )) : (
                         <div style={{ padding: 40, textAlign: "center", color: T.muted, background: T.card, borderRadius: 24, border: `1px dashed ${T.border}`, fontSize: 14 }}>Este profissional ainda não recebeu avaliações.</div>
                      )}
                   </div>
                </div>

             </div>
          </div>

          {/* Footer Actions */}
          <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 800, padding: "20px 20px 34px", background: `linear-gradient(to top, ${T.bg} 80%, transparent)`, zIndex: 100, display: "flex", gap: 12 }}>
             <button onClick={onSchedule} style={{ flex: 1, background: T.amber, color: "#000", border: "none", padding: "18px", borderRadius: 18, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, boxShadow: `0 8px 24px ${T.amber}40` }}>
                <Calendar size={20}/> AGENDAR
             </button>
             <button onClick={onBook} style={{ flex: 1, background: T.surface, color: T.cream, border: `1px solid ${T.border}`, padding: "18px", borderRadius: 18, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16 }}>
                <MessageCircle size={20}/> ORÇAR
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
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "flex-end", animation: "fadeUp .6s ease both" }}>
      <div style={{ width: "100%", background: T.bg, borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", animation: "slideIn .6s ease both" }}>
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
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.85)", zIndex: 3000, display: "flex", alignItems: "flex-end", backdropFilter: "blur(4px)" }}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} style={{ width: "100%", background: T.bg, borderRadius: "32px 32px 0 0", padding: "32px 24px 48px", borderTop: `4px solid ${T.amber}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 28 }}>
          <div>
            <h3 style={{ color: T.cream, fontSize: 22, fontWeight: 800, margin: "0 0 6px", fontFamily: FD }}>Agendar com {c.name.split(" ")[0]}</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: T.amber, fontSize: 14, fontWeight: 700 }}>
               <Sparkles size={16} /> Profissional {c.plan === "premium" ? "Elite" : "Verificado"}
            </div>
          </div>
          <button onClick={onClose} style={{ width: 44, height: 44, borderRadius: "50%", background: T.surface, border: "none", color: T.muted, fontSize: 24, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: T.card, padding: 16, borderRadius: 20, border: `1px solid ${T.border}` }}>
            <label style={{ color: T.muted, fontSize: 12, fontWeight: 800, display: "block", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Data da Solicitação</label>
            <input type="date" value={bookingData.date} onChange={e => setBookingData({ ...bookingData, date: e.target.value })} style={{ width: "100%", padding: "12px 16px", borderRadius: 14, background: T.surface, border: `1px solid ${T.border}`, color: T.cream, fontSize: 16, outline: "none" }} />
          </div>
          
          <div style={{ background: T.card, padding: 16, borderRadius: 20, border: `1px solid ${T.border}` }}>
            <label style={{ color: T.muted, fontSize: 12, fontWeight: 800, display: "block", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Melhor Período</label>
            <div style={{ display: "flex", gap: 10 }}>
              {["Manhã", "Tarde", "Noite"].map(t => (
                <button key={t} onClick={() => setBookingData({ ...bookingData, time: t })} style={{ flex: 1, padding: "14px 10px", background: bookingData.time === t ? T.amber : T.surface, color: bookingData.time === t ? "#000" : T.cream, border: "none", borderRadius: 14, fontSize: 13, fontWeight: 800, cursor: "pointer", transition: "all .2s" }}>{t}</button>
              ))}
            </div>
          </div>

          <div style={{ background: T.card, padding: 16, borderRadius: 20, border: `1px solid ${T.border}` }}>
            <label style={{ color: T.muted, fontSize: 12, fontWeight: 800, display: "block", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Descrição do Serviço</label>
            <textarea placeholder="Explique brevemente o que você precisa..." value={bookingData.desc} onChange={e => setBookingData({ ...bookingData, desc: e.target.value })} rows={3} style={{ width: "100%", padding: "12px 16px", borderRadius: 14, background: T.surface, border: `1px solid ${T.border}`, color: T.cream, fontSize: 15, outline: "none", resize: "none" }} />
          </div>

          <div style={{ background: T.card, padding: 16, borderRadius: 20, border: `1px solid ${T.border}` }}>
            <label style={{ color: T.muted, fontSize: 12, fontWeight: 800, display: "block", marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>Seu WhatsApp</label>
            <input placeholder="(00) 0 0000-0000" value={bookingData.phone} onChange={e => setBookingData({ ...bookingData, phone: e.target.value })} style={{ width: "100%", padding: "12px 16px", borderRadius: 14, background: T.surface, border: `1px solid ${T.border}`, color: T.cream, fontSize: 16, outline: "none" }} />
          </div>

          <button onClick={onConfirm} disabled={!bookingData.date || !bookingData.phone} style={{ background: (bookingData.date && bookingData.phone) ? T.amber : T.dim, color: "#000", padding: "18px", borderRadius: 20, border: "none", fontSize: 16, fontWeight: 900, marginTop: 12, cursor: "pointer", boxShadow: (bookingData.date && bookingData.phone) ? `0 10px 30px ${T.amber}40` : "none" }}>Confirmar e Enviar</button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── REG MODAL ───────────────────────────────────────────────
function RegModal({ step, setStep, form, setForm, onClose, onDone }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", zIndex: 200, display: "flex", alignItems: "flex-end" }}>
      <div style={{ width: "100%", background: T.bg, borderRadius: "24px 24px 0 0", padding: "24px 20px 40px", animation: "slideIn .6s ease both" }}>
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
function PlansModal({ onClose, onPick, user }: any) {
  const [loading, setLoading] = useState<string | null>(null);

  const handlePick = async (p: string) => {
    if (p === "free") {
      onPick(p);
      return;
    }
    setLoading(p);
    try {
      const response = await fetch("/api/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: p,
          userEmail: user?.email,
          bizId: "checkout_" + Date.now(),
          origin: window.location.origin
        })
      });
      const data = await response.json();
      if (data.init_point) {
        window.location.href = data.init_point;
      } else {
        alert("Erro no checkout: " + (data.error || "Tente novamente"));
      }
    } catch(e) {
      alert("Erro ao conectar com servidor de pagamentos");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 1000, padding: 20, overflowY: "auto", animation: "slideIn .6s ease both" }}>
      <div style={{ maxWidth: 500, margin: "0 auto", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, padding: "20px 0" }}>
          <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 900, margin: 0 }}>Planos Profissionais</h2>
          <button onClick={onClose} style={{ background: T.card, border: "none", color: T.muted, width: 44, height: 44, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={24} />
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 100 }}>
          {PLANS.map(p => (
            <div key={p.id} style={{ border: `2px solid ${p.popular ? T.amber : T.border}`, borderRadius: 24, padding: 24, background: T.card, position: "relative", boxShadow: p.popular ? `0 12px 32px ${T.amber}20` : "none" }}>
              {p.popular && <div style={{ position: "absolute", top: 0, right: 0, background: T.amber, color: T.bg, fontSize: 10, fontWeight: 900, padding: "6px 16px", borderRadius: "0 22px 0 20px" }}>MAIS POPULAR</div>}
              <h3 style={{ color: p.color, fontSize: 20, fontWeight: 900, margin: "0 0 4px" }}>{p.name}</h3>
              <div style={{ fontSize: 32, color: T.cream, fontWeight: 900, marginBottom: 20, fontFamily: FD }}>{p.price} <span style={{ fontSize: 16, color: T.muted, fontWeight: 500 }}>{p.period}</span></div>
              <ul style={{ padding: 0, margin: "0 0 24px", listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {p.features.map(f => (
                  <li key={f} style={{ color: T.text, fontSize: 14, display: "flex", alignItems: "center", gap: 10, fontWeight: 500 }}><CheckCircle size={16} color={T.amber} /> {f}</li>
                ))}
              </ul>
              <button 
                onClick={() => handlePick(p.id)} 
                disabled={!!loading}
                style={{ width: "100%", background: p.popular ? T.amber : T.surface, color: p.popular ? T.bg : T.cream, border: "none", padding: "18px", borderRadius: 16, fontWeight: 900, fontSize: 16, cursor: loading ? "wait" : "pointer", transition: "all .2s", boxShadow: p.popular ? `0 8px 24px ${T.amber}40` : "none" }}
              >
                {loading === p.id ? "Aguarde..." : p.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── REV MODAL ───────────────────────────────────────────────
function RevModal({ onClose }: any) {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 200, padding: 20, overflowY: "auto", animation: "fadeUp .6s ease both" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
        <h2 style={{ fontFamily: FD, color: T.cream, fontSize: 24, fontWeight: 700 }}>Modelo de Receita</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", color: T.muted, fontSize: 24 }}>×</button>
      </div>
      <p style={{ color: T.text, fontSize: 15, lineHeight: 1.6, marginBottom: 24 }}>O ServiX é uma plataforma gratuita para usuários. A monetização ocorre exclusivamente através dos prestadores de serviço (B2B).</p>
      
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
