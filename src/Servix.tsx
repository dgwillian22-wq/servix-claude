import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import SearchBox from "./components/SearchBox";
import ServixChat from "./components/ServixChat";
import WalletPanel from "./components/WalletPanel";
import SOSPanel from "./components/SOSPanel";
import JobsTab from "./components/JobsTab";
import ProfileMap from "./components/ProfileMap";

const AdminPanel = lazy(() => import("./components/AdminPanel"));
const WebTab = lazy(() => import("./components/WebTab"));
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import { Flame, Check, Wrench, Star, MessageCircle, User, Camera, Sparkles, MapPin, Search, ChevronRight, X, Image as ImageIcon, Settings, Trash, LogOut, AlertCircle, Award, Heart, ThumbsUp, Briefcase, Sliders, DollarSign, Users } from "lucide-react";
import { auth, db, storage } from "./lib/firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, getDocs, addDoc, serverTimestamp, where, deleteDoc, limit, orderBy } from "firebase/firestore";
import confetti from "canvas-confetti";

const STATIC_AI_PROS = [
  { id: "ai_carlos", userType: "pro", name: "Carlos Silva", role: "Encanador", bio: "Resolvo vazamentos 24h. Especialista em tubulações e caixas d'água.", img: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "2.1km", coords: { lat: -23.5505, lng: -46.6333 }, proData: { experience: "12 anos" }, compat: 96, tags: ["Hidráulica", "24h"], online: true, photos: ["https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1581092926214-fde00ab992d1?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400&h=600&fit=crop"] },
  { id: "ai_ana", userType: "pro", name: "Ana Beatriz", role: "Arquiteta", bio: "Projetos de interiores modernos e minimalistas. Foco no seu conforto.", img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "5.0", distance: "5km", coords: { lat: -23.5614, lng: -46.6559 }, proData: { experience: "8 anos" }, compat: 93, tags: ["Interiores", "Moderno"], online: true, photos: ["https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1600607688969-a5bfcd64bd15?w=400&h=600&fit=crop"] },
  { id: "ai_joao", userType: "pro", name: "João Motorista", role: "Frete e Mudanças", bio: "Caminhão baú para toda região. Cuidado e segurança com seus móveis.", img: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "12km", coords: { lat: -23.5912, lng: -46.6392 }, proData: { experience: "15 anos" }, compat: 88, tags: ["Caminhão Baú", "Embalagem"], online: false, photos: ["https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=400&h=600&fit=crop"] },
  { id: "ai_mariana", userType: "pro", name: "Mariana Estética", role: "Manicure & Pedicure", bio: "Atendimento em domicílio. Unhas de gel, fibra e decoração.", img: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.7", distance: "3km", coords: { lat: -23.5433, lng: -46.6433 }, proData: { experience: "4 anos" }, compat: 90, tags: ["Unhas de Gel", "Domicílio"], online: true, photos: ["https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1519014816548-bf5fe059e98b?w=400&h=600&fit=crop"] },
  { id: "ai_roberto", userType: "pro", name: "Roberto Eixo", role: "Eletricista", bio: "Instalação de tomadas, chuveiros e padrão de energia. Segurança em 1º lugar.", img: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "6km", coords: { lat: -23.5489, lng: -46.6366 }, proData: { experience: "12 anos" }, compat: 95, tags: ["Alta Tensão", "Residencial"], online: false, photos: ["https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1544724569-5f546fd6f2b6?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1616423641400-0e7db8289439?w=400&h=600&fit=crop"] },
  { id: "ai_lucas", userType: "pro", name: "Lucas P.", role: "Pintor", bio: "Pintura residencial e comercial. Fino acabamento e massa corrida.", img: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "4km", coords: { lat: -23.5678, lng: -46.6456 }, proData: { experience: "10 anos" }, compat: 92, tags: ["Pintura", "Reformas"], online: true, photos: ["https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1502672260266-1c1c678a1bc1?w=400&h=600&fit=crop"] },
  { id: "ai_claudia", userType: "pro", name: "Cláudia Diarista", role: "Limpeza", bio: "Limpeza pesada ou manutenção. Produtos próprios e muita agilidade.", img: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "1.5km", coords: { lat: -23.5555, lng: -46.6666 }, proData: { experience: "6 anos" }, compat: 98, tags: ["Limpeza", "Diarista"], online: true, photos: ["https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=600&fit=crop", "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400&h=600&fit=crop"] },
  { id: "ai_marcos", userType: "pro", name: "Marcos Tech", role: "Montador de Móveis", bio: "Montagem e desmontagem rápida e cuidadosa. Levo ferramentas próprias.", img: "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.7", distance: "8km", coords: { lat: -23.5222, lng: -46.6555 }, proData: { experience: "7 anos" }, compat: 89, tags: ["Montagem"], online: false, photos: ["https://images.unsplash.com/photo-1616423640778-28d1b53229bd?w=400&h=600&fit=crop"] },
  { id: "ai_fernanda", userType: "pro", name: "Fernanda Coach", role: "Personal Trainer", bio: "Treinos focados em perder peso com saúde. Pode ser presencial ou online.", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "5.0", distance: "3.5km", coords: { lat: -23.5888, lng: -46.6777 }, proData: { experience: "5 anos" }, compat: 94, tags: ["Saúde", "Fitness"], online: true, photos: ["https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=600&fit=crop"] },
  { id: "ai_thiago", userType: "pro", name: "Thiago Dev", role: "Assitência Técnica", bio: "Conserto seu celular ou computador na hora. Peças originais.", img: "https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "7km", coords: { lat: -23.5333, lng: -46.6222 }, proData: { experience: "9 anos" }, compat: 91, tags: ["Tecnologia"], online: false, photos: ["https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=400&h=600&fit=crop"] }
];

const QUESTIONS = {
  pro: [
    { q: "Qual o nome da sua empresa (ou seu nome profissional)?", key: "name" }, 
    { q: "Qual o seu telefone/WhatsApp de contato?", key: "phone" },
    { q: "Qual sua principal profissão/serviço?", key: "role" }, 
    { q: "Quantos anos de experiência?", key: "exp" }, 
    { q: "Fale um pouco sobre seus diferenciais:", key: "bio" }
  ],
  client: [
    { q: "Como podemos te chamar?", key: "name" }, 
    { q: "Qual o seu telefone/WhatsApp de contato?", key: "phone" },
    { q: "Que tipo de serviço você costuma procurar?", key: "needs" }
  ]
};

export default function Servix() {
  const [screen, setScreen] = useState("splash"); // splash, landing, boarding, app
  const [user, setUser] = useState<any>(null);
  const [userType, setUserType] = useState<"client" | "pro" | null>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('srvx_utype') : null;
    return saved as any || null;
  });
  const [tab, setTab] = useState("discover");

  useEffect(() => {
    if (userType) sessionStorage.setItem('srvx_utype', userType);
  }, [userType]);
  
  // Boarding states
  enum OperationType {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete',
    LIST = 'list',
    GET = 'get',
    WRITE = 'write',
  }

  interface FirestoreErrorInfo {
    error: string;
    operationType: OperationType;
    path: string | null;
    authInfo: {
      userId?: string | null;
      email?: string | null;
      emailVerified?: boolean | null;
      isAnonymous?: boolean | null;
    }
  }

  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  };

  const [boardStep, setBoardStep] = useState<number>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('srvx_bstep') : null;
    return saved ? parseInt(saved) : 0;
  });
  const [interviewMsgs, setInterviewMsgs] = useState<any[]>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('srvx_imsgs') : null;
    return saved ? JSON.parse(saved) : [];
  });
  const [interviewInput, setInterviewInput] = useState("");
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [tempProfile, setTempProfile] = useState<any>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('srvx_tprof') : null;
    return saved ? JSON.parse(saved) : {};
  });
  const [userPhotos, setUserPhotos] = useState<string[]>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('srvx_uphoto') : null;
    return saved ? JSON.parse(saved) : ["", "", "", "", "", ""];
  });

  useEffect(() => {
    sessionStorage.setItem('srvx_bstep', boardStep.toString());
    sessionStorage.setItem('srvx_imsgs', JSON.stringify(interviewMsgs));
    sessionStorage.setItem('srvx_tprof', JSON.stringify(tempProfile));
    sessionStorage.setItem('srvx_uphoto', JSON.stringify(userPhotos));
  }, [boardStep, interviewMsgs, tempProfile, userPhotos]);
  
  const { data: qPros, isLoading: isProsLoading } = useQuery({ queryKey: ['professionals'], queryFn: async () => { const snap = await getDocs(query(collection(db, "users"), where("userType", "==", "pro"), limit(50))); return snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter((x: any) => !x.isAI); }, staleTime: 60 * 1000 * 5 });
  const professionals = useMemo(() => [...STATIC_AI_PROS, ...(qPros || [])], [qPros]);
  const [swipedIds, setSwipedIds] = useState<Set<string>>(new Set());
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [myMatches, setMyMatches] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [maxDistance, setMaxDistance] = useState(25);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({ swipes: 0, matchCount: 0 });
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showWalletPanel, setShowWalletPanel] = useState(false);
  const [showSosPanel, setShowSosPanel] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showBoostModal, setShowBoostModal] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState<any>(null);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showProDetailsModal, setShowProDetailsModal] = useState<any>(null);
  const [activeModalPhotoIndex, setActiveModalPhotoIndex] = useState(0);
  const [activeChat, setActiveChat] = useState<any>(null);
        const interviewScrollRef = useRef<HTMLDivElement>(null);

  const [locationName, setLocationName] = useState("São Paulo, SP");
  const [userCoords, setUserCoords] = useState<{lat: number, lng: number} | null>(null);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Theme effect removed to respect global CSS variables and simplify the styling logic.

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        try {
          // simple reverse geocoding fallback
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await res.json();
          if(data && data.address) {
            const city = data.address.city || data.address.town || data.address.village;
            const state = data.address.state;
            if(city && state) {
              const loc = `${city}, ${state}`;
              setLocationName(loc);
              if (auth.currentUser) {
                updateDoc(doc(db, "users", auth.currentUser.uid), { 
                  locationName: loc, 
                  locationCaptured: true,
                  coords: { lat: latitude, lng: longitude }
                }).catch(()=>{});
              }
            }
          }
        } catch(e) {}
      });
    }
  }, []);

  const [sosRequests, setSosRequests] = useState<any[]>([]);
  const [filterSos, setFilterSos] = useState(false);

  useEffect(() => {
    if (!user || !userType) return;
    if (userType === 'client') {
      const q = query(collection(db, "likes"), where("fromId", "==", user.uid), where("status", "==", "accepted"));
      const unsub = onSnapshot(q, snap => {
        const ms = [];
        snap.forEach(d => ms.push({ ...d.data(), id: d.data().toId, matchId: d.id, name: d.data().toName, img: d.data().toImg }));
        setMyMatches(ms);
      });
      return unsub;
    } else {
      const qPending = query(collection(db, "likes"), where("toId", "==", user.uid), where("status", "==", "pending"));
      const unsubPending = onSnapshot(qPending, snap => {
        const ps = [];
        snap.forEach(d => ps.push({ id: d.id, ...d.data() }));
        setPendingRequests(ps);
      });
      
      const qMatches = query(collection(db, "likes"), where("toId", "==", user.uid), where("status", "==", "accepted"));
      const unsubMatches = onSnapshot(qMatches, snap => {
        const ms = [];
        snap.forEach(d => ms.push({ ...d.data(), id: d.data().fromId, matchId: d.id, name: d.data().fromName, img: d.data().fromImg }));
        setMyMatches(ms);
      });

      const qSos = query(collection(db, "sos_requests"), where("status", "==", "active"), limit(10));
      const unsubSos = onSnapshot(qSos, snap => {
        const reqs = [];
        snap.forEach(d => reqs.push({ id: d.id, ...d.data() }));
        setSosRequests(reqs.sort((a: any, b: any) => b.createdAt - a.createdAt));
      });
      
      return () => { unsubPending(); unsubMatches(); unsubSos(); };
    }
  }, [user, userType]);



  useEffect(() => {
    let unsubUser: any;
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        unsubUser = onSnapshot(doc(db, "users", u.uid), (snap) => {
          if (snap.exists()) {
            const ud = snap.data();
            // Automatically capture location if not set yet (just a rough estimate by ip)
            if (!ud.locationCaptured) {
              fetch("https://ipapi.co/json/").then(res => res.json()).then(data => {
                if (data && data.city) {
                  setLocationName(data.city);
                  updateDoc(doc(db, "users", u.uid), { locationCaptured: true, locationName: data.city });
                }
              }).catch(() => {});
            } else if (ud.locationName) {
              setLocationName(ud.locationName);
            }

            setUser((prev: any) => ({ ...prev, ...u, ...ud }));
            if (!ud.userType) {
              setScreen("boarding");
            } else {
              setUserType(ud.userType);
              setUserPhotos(ud.proData?.photos || (ud.photoURL ? [ud.photoURL] : []));
              setScreen(s => s === "splash" || s === "landing" || s === "boarding" ? "app" : s);
            }
          } else {
            setDoc(doc(db, "users", u.uid), { uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL, createdAt: serverTimestamp(), plan: 'gratuito' }).then(() => {
              setUser({ uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL, plan: 'gratuito' });
              setScreen("boarding");
              
              // try geo
              fetch("https://ipapi.co/json/").then(res => res.json()).then(data => {
                if (data && data.city) {
                  setLocationName(data.city);
                  updateDoc(doc(db, "users", u.uid), { locationCaptured: true, locationName: data.city });
                }
              }).catch(() => {});
            });
          }
        });
      } else {
        if (unsubUser) unsubUser();
        setUser(null);
        setTimeout(() => setScreen("landing"), 2000);
      }
    });
    return () => { unsubAuth(); if (unsubUser) unsubUser(); };
  }, []);

  useEffect(() => {
    let t1: any, t2: any, t3: any;
    if (boardStep === 2 && interviewMsgs.length === 0) {
      // Start interview
      setIsBotTyping(true);
      t1 = setTimeout(() => {
        setIsBotTyping(false);
        setInterviewMsgs([{ text: "Olá! 👋 Vou te ajudar a criar seu perfil.", isBot: true }]);
        t2 = setTimeout(() => {
          setIsBotTyping(true);
          t3 = setTimeout(() => {
            setIsBotTyping(false);
            setInterviewMsgs(prev => [...prev, { text: QUESTIONS[userType!][0].q, isBot: true }]);
          }, 800);
        }, 500);
      }, 500);
    }
    
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [boardStep, userType, tab, interviewMsgs.length]);

  
  useEffect(() => {
    if (interviewScrollRef.current) interviewScrollRef.current.scrollTop = interviewScrollRef.current.scrollHeight;
  }, [interviewMsgs, isBotTyping]);

  
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        let { width, height } = img;
        if (width > 600) { height *= 600 / width; width = 600; }
        if (height > 600) { width *= 600 / height; height = 600; }
        canvas.width = width; canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.5));
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    if (e.target.files && e.target.files[0]) {
      const b64 = await compressImage(e.target.files[0]);
      setUserPhotos(prev => {
        const n = [...prev];
        n[index] = b64;
        if (user && screen !== "boarding") {
          updateDoc(doc(db, "users", user.id || user.uid), userType === "pro" ? { "proData.photos": n, img: n[0]||"" } : { photoURL: n[0]||"" }).catch(()=>{});
        }
        return n;
      });
    }
  };

  const loginGoogle = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); } 
    catch (e: any) { console.error("Login Error:", e); alert("Erro ao fazer login: " + e?.message); }
  };

  const sendInterview = () => {
    if (!interviewInput.trim()) return;
    const txt = interviewInput.trim();
    setInterviewInput("");
    setInterviewMsgs(prev => [...prev, { text: txt, isBot: false }]);
    
    const key = QUESTIONS[userType!][currentQ].key;
    setTempProfile(prev => ({ ...prev, [key]: txt }));

    const nextQ = currentQ + 1;
    setCurrentQ(nextQ);

    setIsBotTyping(true);
    setTimeout(() => {
      setIsBotTyping(false);
      if (nextQ < QUESTIONS[userType!].length) {
        setInterviewMsgs(prev => [...prev, { text: QUESTIONS[userType!][nextQ].q, isBot: true }]);
      } else {
        setInterviewMsgs(prev => [...prev, { text: "Excelente! 🎉 Agora só falta a foto do seu perfil.", isBot: true }]);
        setTimeout(() => setBoardStep(3), 1500);
      }
    }, 1000);
  };

  const completeBoarding = async () => {
    const uid = user?.uid || user?.id;
    if (!uid) {
      alert("Erro: Usuário não autenticado corretamente. Tente recarregar a página.");
      return;
    }

    if (userType === "pro" && (!tempProfile.name || !tempProfile.phone || !tempProfile.role)) {
       alert("Por favor, preencha o Nome da Empresa, Telefone e Profissão no chat anterior. Recarregue a página se necessário.");
       return;
    }

    const pData: any = { 
       uid,
       email: user?.email || "",
       createdAt: user?.createdAt || serverTimestamp(),
       userType,
       coords: user?.coords || { lat: 0, lng: 0 },
       reviews: user?.reviews || [],
       reviewCount: user?.reviewCount || 0
    };

    const cleanPhotos = userPhotos.filter(p => !!p);

    if (tempProfile.name) pData.name = tempProfile.name;
    if (tempProfile.phone) pData.phone = tempProfile.phone;

    if (userType === "pro") {
      pData.proData = { 
        experience: tempProfile.exp || "", 
        photos: cleanPhotos 
      };
      pData.role = tempProfile.role || "Profissional";
      pData.bio = tempProfile.bio || "";
      pData.rating = user?.rating || "5.0";
      pData.compat = user?.compat || 99;
      pData.distance = user?.distance || "1km";
      if(cleanPhotos.length > 0) pData.img = cleanPhotos[0];
    } else {
      if(cleanPhotos.length > 0) pData.photoURL = cleanPhotos[0];
    }
    
    try {
      await setDoc(doc(db, "users", uid), pData, { merge: true });
      setUser((prev: any) => ({ ...prev, ...pData }));
      
      // Cleanup session storage after success
      sessionStorage.removeItem('srvx_bstep');
      sessionStorage.removeItem('srvx_imsgs');
      sessionStorage.removeItem('srvx_tprof');
      sessionStorage.removeItem('srvx_uphoto');
      sessionStorage.removeItem('srvx_utype');

      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
      setTimeout(() => { setScreen("app"); }, 2000);
    } catch(e: any) { 
      console.error(e); 
      handleFirestoreError(e, OperationType.WRITE, `users/${uid}`);
    }
  };

  const feedList = useMemo(() => {
    const baseFiltered = professionals.filter(p => {
      if (p.id === user?.uid) return false;
      if (swipedIds.has(p.id)) return false;
      if (filterCategory && !p.tags?.includes(filterCategory)) return false;

      let distance = 10; // Fallback distance if location is not available
      if (userCoords && p.coords) {
         distance = calculateDistance(userCoords.lat, userCoords.lng, p.coords.lat, p.coords.lng);
      } else if (p.distance) {
         distance = parseFloat(p.distance.replace("km", ""));
      }
      
      if (!isNaN(distance) && distance > maxDistance) return false;

      if (searchQuery) {
        const qs = searchQuery.toLowerCase();
        const inTags = p.tags?.some((t: string) => t.toLowerCase().includes(qs));
        if (!p.name?.toLowerCase().includes(qs) && !p.role?.toLowerCase().includes(qs) && !inTags) return false;
      }
      return true;
    });

    const notSkipped = baseFiltered.filter(p => !skippedIds.includes(p.id));
    const skipped = skippedIds.map(id => baseFiltered.find(p => p.id === id)).filter(Boolean);
    
    return [...notSkipped, ...skipped];
  }, [professionals, user?.uid, swipedIds, skippedIds, filterCategory, maxDistance, searchQuery, userCoords]);

  const handleSwipe = useCallback(async (dir: "left"|"right", targetUser: any, isSuperLike: boolean = false) => {
    if (dir === "left") {
      setSkippedIds(prev => {
         const newList = prev.filter(id => id !== targetUser.id);
         return [...newList, targetUser.id];
      });
      setStats(prev => ({ ...prev, swipes: (prev.swipes || 0) + 1 }));
      return;
    }
    
    setSwipedIds(prev => new Set(prev).add(targetUser.id));
    setStats(prev => ({ ...prev, swipes: (prev.swipes || 0) + 1 }));

    if (dir === "right") {
      if (isSuperLike) {
         alert("⭐ Super Contato enviado para " + targetUser.name + "!");
      }
      const likeId = userType === 'client' ? `${user.uid}_${targetUser.id}` : `${targetUser.id}_${user.uid}`;
      try {
        await setDoc(doc(db, "likes", likeId), {
          fromId: userType === 'client' ? user.uid : targetUser.id,
          fromName: userType === 'client' ? (user.name || "Cliente") : (targetUser.name || "Cliente"),
          fromImg: userType === 'client' ? (userPhotos[0] || user.photoURL || "") : (targetUser.photos?.[0] || targetUser.photoURL || ""),
          toId: userType === 'client' ? targetUser.id : user.uid,
          toName: userType === 'client' ? (targetUser.name || "Profissional") : (user.name || "Profissional"),
          toImg: userType === 'client' ? (targetUser.photos?.[0] || targetUser.img || targetUser.photoURL || "") : (userPhotos[0] || user.photoURL || ""),
          isAI: targetUser.isAI || false,
          role: targetUser.role || user.role || "",
          bio: targetUser.bio || "",
          status: "accepted", // Immediately match so they can chat!
          isSuperLike: isSuperLike,
          createdAt: serverTimestamp()
        });
      } catch(e) { console.error(e) }

      // Show match modal instantly
      setShowMatchModal(targetUser);
    }
  }, [userType, user, userPhotos]);

  const acceptRequest = async (req: any) => {
    try {
      await updateDoc(doc(db, "likes", req.id), { status: "accepted" });
      setShowMatchModal({ id: req.fromId, name: req.fromName, img: req.fromImg });
    } catch(e: any) { console.error(e); alert("Erro ao aceitar: " + e?.message); }
  };

  const rejectRequest = async (req: any) => {
    try {
      await deleteDoc(doc(db, "likes", req.id));
    } catch(e: any) { console.error(e); alert("Erro ao deletar: " + e?.message); }
  };

  

  return (
    <div style={{ maxWidth: 430, margin: "0 auto", height: "100vh", position: "relative", background: "linear-gradient(180deg, #ffffff 0%, #e9ecef 100%)", display: "flex", flexDirection: "column" }}>
      <AnimatePresence mode="wait">
        {screen === "splash" && (
          <motion.div key="splash" exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg)", zIndex: 100 }}>
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}>
              <div style={{ fontSize: 80, filter: "drop-shadow(0 0 20px rgba(254,60,114,0.4))" }}>🔥</div>
            </motion.div>
            <h1 style={{ fontSize: 48, fontWeight: 900, fontFamily: "Outfit", letterSpacing: "-1.5px", background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginTop: 20 }}>Servix</h1>
          </motion.div>
        )}

        {screen === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, filter: "blur(10px)" }} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: 32, justifyContent: "center", background: "var(--bg)" }}>
             <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
               <motion.div animate={{ y: [-5, 5, -5] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }} style={{ fontSize: 80, marginBottom: 24, filter: "drop-shadow(0 0 20px rgba(254,60,114,0.3))" }}>🔥</motion.div>
               <div style={{ fontSize: 56, fontWeight: 900, fontFamily: "Outfit", letterSpacing: "-2px", background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginBottom: 16 }}>Servix</div>
               <div style={{ fontSize: 16, color: "var(--t2)", lineHeight: 1.6, marginBottom: 48, maxWidth: 280 }}>Conecte-se com os melhores profissionais na sua região.</div>
             </div>
             <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, paddingBottom: 24 }}>
               <button onClick={loginGoogle} className="mbtn" style={{ width: "100%", background: "#FFF", color: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, boxShadow: "0 10px 30px rgba(255,255,255,0.15)", margin: 0 }}>
                 <svg width="22" height="22" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                 Entrar com Google
               </button>
               <div style={{ fontSize: 13, color: "var(--t3)", textAlign: "center" }}>Ao continuar, você concorda com nossos Termos de Serviço.</div>
             </div>
          </motion.div>
        )}

        {screen === "boarding" && (
          <motion.div key="boarding" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ position: "absolute", inset: 0, background: "var(--bg)", display: "flex", flexDirection: "column" }}>
            {boardStep === 0 && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "24px 32px" }}>
                <div style={{ fontSize: 36, fontWeight: 900, fontFamily: "Outfit", letterSpacing: "-1px", marginBottom: 8, textAlign: "center" }}>Você é...</div>
                <div style={{ fontSize: 16, color: "var(--t2)", marginBottom: 40, textAlign: "center" }}>Escolha como quer usar o app</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="type-card" onClick={() => { setUserType("client"); setBoardStep(2); }} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: 24, cursor: "pointer", transition: "all 0.2s", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
                    <div style={{ fontSize: 48, marginBottom: 12, textAlign: "center" }}>👤</div>
                    <div style={{ fontSize: 24, fontWeight: 800, fontFamily: "Outfit", marginBottom: 6, textAlign: "center" }}>Cliente</div>
                    <div style={{ fontSize: 14, color: "var(--t2)", textAlign: "center" }}>Quero contratar profissionais</div>
                  </div>
                  <div className="type-card" onClick={() => { setUserType("pro"); setBoardStep(2); }} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: 24, cursor: "pointer", transition: "all 0.2s", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
                    <div style={{ fontSize: 48, marginBottom: 12, textAlign: "center" }}>⚡</div>
                    <div style={{ fontSize: 24, fontWeight: 800, fontFamily: "Outfit", marginBottom: 6, textAlign: "center" }}>Profissional</div>
                    <div style={{ fontSize: 14, color: "var(--t2)", textAlign: "center" }}>Quero oferecer meus serviços</div>
                  </div>
                </div>
              </div>
            )}

            {boardStep === 2 && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ padding: 20, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--grad)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🤖</div>
                  <div><div style={{ fontSize: 15, fontWeight: 800 }}>Assistente IA</div><div style={{ fontSize: 11, color: "var(--green)" }}>● Online</div></div>
                </div>
                <div ref={interviewScrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                  {interviewMsgs.map((m, i) => (
                    <div key={i} className={`bw ${m.isBot ? "them" : "me"}`}>
                      <div className={`bubble ${m.isBot ? "them" : "me"}`}>{m.text}</div>
                    </div>
                  ))}
                  {isBotTyping && (
                    <div className="bw them">
                      <div className="bubble them" style={{ padding: "8px 16px" }}>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--t3)", margin: "0 2px", animation: "typing 1.4s infinite" }}></span>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--t3)", margin: "0 2px", animation: "typing 1.4s 0.2s infinite" }}></span>
                        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--t3)", margin: "0 2px", animation: "typing 1.4s 0.4s infinite" }}></span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="glass-panel" style={{ padding: "16px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ display: "flex", gap: 12 }}>
                    <input 
                      autoFocus
                      value={interviewInput} 
                      onChange={e => setInterviewInput(e.target.value)} 
                      onKeyDown={e => e.key === "Enter" && sendInterview()} 
                      placeholder="Digite sua resposta..." 
                      style={{ flex: 1, background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: "12px 20px", color: "#fff", fontSize: 15, outline: "none" }} 
                    />
                    <button onClick={sendInterview} style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--grad)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", boxShadow: "0 4px 12px rgba(254,60,114,0.3)", opacity: interviewInput.trim() ? 1 : 0.6, transform: interviewInput.trim() ? "scale(1)" : "scale(0.9)", transition: "all 0.2s" }}><ChevronRight strokeWidth={3} /></button>
                  </div>
                </div>
              </div>
            )}

            {boardStep === 3 && (
               <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "40px 24px" }}>
                 <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, textAlign: "center" }}>Adicione fotos</div>
                 <div style={{ fontSize: 14, color: "var(--t2)", marginBottom: 24, textAlign: "center" }}>{userType === "pro" ? "Fotos aumentam as conexões em 5x" : "Sua foto de perfil"}</div>
                 
                 <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 24 }}>
                   {[0, 1, 2, 3, 4, 5].slice(0, userType === "pro" ? 5 : 1).map((i) => {
                     const isAllowed = i < (userType === 'pro' ? (user?.plan === 'pro' ? 5 : (user?.plan === 'essencial' ? 3 : 1)) : 1);
                     return (
                      <label key={i} className={`photo-slot ${userPhotos[i] ? "filled" : ""}`}>
                        {userPhotos[i] ? (
                          <>
                          <img src={userPhotos[i]} alt="" loading="lazy" decoding="async" />
                           <div onClick={(e) => { e.preventDefault(); const n=[...userPhotos]; n[i]=""; setUserPhotos(n); }} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", borderRadius: "50%", color: "#FFF", padding: 4, cursor: "pointer" }}><X size={14} /></div>
                          </>
                        ) : (
                          <>
                            {isAllowed ? (
                               <span>📷</span>
                            ) : (
                               <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🔒<span style={{ fontSize: 10, marginTop: 4 }}>Premium</span></div>
                            )}
                            <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleImageUpload(e, i)} disabled={!isAllowed} />
                          </>
                        )}
                      </label>
                   )})}
                 </div>
                 <button onClick={() => setBoardStep(4)} style={{ width: "100%", padding: 15, borderRadius: 14, background: "var(--grad)", color: "#fff", fontSize: 15, fontWeight: 800, marginTop: "auto" }}>Continuar</button>
               </div>
            )}

            {boardStep === 4 && (
               <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
                 <div style={{ fontSize: 80, marginBottom: 20 }}>🎉</div>
                 <div style={{ fontSize: 32, fontWeight: 900, marginBottom: 12 }}>Pronto!</div>
                 <div style={{ background: "var(--bg3)", borderRadius: 16, padding: 20, margin: "20px 0 32px", width: "100%", maxWidth: 320 }}>
                   <div style={{ fontSize: 48, marginBottom: 10 }}>{userType === "pro" ? "⚡" : "👤"}</div>
                   <div style={{ fontSize: 18, fontWeight: 800 }}>{tempProfile.name || user?.name}</div>
                   {userType === "pro" && <div style={{ fontSize: 13, color: "var(--t2)" }}>{tempProfile.role || "Profissional"}</div>}
                 </div>
                 <button onClick={completeBoarding} style={{ width: "100%", maxWidth: 300, padding: 16, borderRadius: 50, background: "var(--grad)", color: "#fff", fontSize: 16, fontWeight: 800 }}>Começar! 🚀</button>
               </div>
            )}
          </motion.div>
        )}

        {screen === "app" && (
          <motion.div key="app" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
            
            <div style={{ padding: "16px 20px 8px", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 24, fontWeight: 900, fontFamily: "Outfit" }}>
                 <Wrench size={24} color="var(--tinder-orange)" style={{ filter: "drop-shadow(2px 2px 0 rgba(242,18,121,0.2))" }} />
                 <span style={{ background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>Servix</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, fontFamily: "Outfit", color: "var(--text)", cursor: "pointer" }} onClick={() => setShowLocationModal(true)}>
                <MapPin size={16} color="var(--tinder-orange)" />
                <span>{locationName.split(',')[0]}</span><span style={{color:"var(--tinder-orange)"}}>▾</span>
              </div>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {tab === 'discover' && (
                  <button onClick={() => setShowFilterPanel(true)} style={{ background: "none", border: "none", color: "var(--tinder-orange)", cursor: "pointer" }}>
                    <Settings size={22} />
                  </button>
                )}
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--bg3)", overflow: "hidden", border: "2px solid #FFF", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                   <img src={user?.photoURL || user?.img || `https://ui-avatars.com/api/?name=${user?.name || "U"}&background=random`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              </div>
            </div>

            {showAdminPanel && <Suspense fallback={<div/>}><AdminPanel onClose={() => setShowAdminPanel(false)} /></Suspense>}
            <AnimatePresence>
               {showWalletPanel && <WalletPanel user={user} userType={userType} onClose={() => setShowWalletPanel(false)} />}
               {showSosPanel && <SOSPanel user={user} onClose={() => setShowSosPanel(false)} />}
            </AnimatePresence>

            {showEditProfileModal && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 900, backdropFilter: "blur(8px)" }} onClick={() => setShowEditProfileModal(false)}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
                  <div style={{ background: "var(--bg2)", width: "100%", borderRadius: 28, padding: 32, textAlign: "left", border: "1px solid rgba(255,255,255,0.05)", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }} onClick={e => e.stopPropagation()}>
                    <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 16, fontFamily: "Outfit" }}>Editar Perfil</h3>
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Nome de Exibição</label>
                      <input 
                        type="text" 
                        defaultValue={user?.name || ""} 
                        id="editNameInput"
                        style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                      />
                    </div>
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Telefone/WhatsApp</label>
                      <input 
                        type="text" 
                        defaultValue={user?.phone || ""} 
                        id="editPhoneInput"
                        style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                      />
                    </div>
                    {userType === "pro" && (
                      <>
                        <div style={{ marginBottom: 16 }}>
                          <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Profissão</label>
                          <input 
                            type="text" 
                            defaultValue={user?.role || ""} 
                            id="editRoleInput"
                            style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                          />
                        </div>
                        <div style={{ marginBottom: 16 }}>
                          <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Biografia Curta</label>
                          <textarea 
                            defaultValue={user?.bio || user?.proData?.bio || ""} 
                            id="editBioInput"
                            style={{ width: "100%", minHeight: 100, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none", resize: "none" }} 
                          />
                        </div>
                        <div style={{ marginBottom: 16 }}>
                          <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Endereço de Atendimento</label>
                          <input 
                            type="text" 
                            defaultValue={user?.locationName || ""} 
                            id="editLocationNameInput"
                            placeholder="Ex: São Paulo, SP"
                            style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                          />
                        </div>
                        <div style={{ marginBottom: 24 }}>
                          <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Horário de Funcionamento</label>
                          <input 
                            type="text" 
                            defaultValue={user?.businessHours || ""} 
                            id="editBusinessHoursInput"
                            placeholder="Ex: Seg a Sex, 08:00 - 18:00"
                            style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                          />
                        </div>
                        <div style={{ marginBottom: 24 }}>
                          <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Tags (separadas por vírgula)</label>
                          <input 
                            type="text" 
                            defaultValue={user?.tags ? user.tags.join(", ") : ""} 
                            id="editTagsInput"
                            placeholder="Ex: Urgência, 24h, Elétrica"
                            style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 12, padding: 16, color: "var(--text)", outline: "none" }} 
                          />
                        </div>
                      </>
                    )}
                    <div style={{ display: "flex", gap: 12 }}>
                      <button onClick={() => setShowEditProfileModal(false)} style={{ flex: 1, padding: "16px", borderRadius: 14, background: "var(--bg3)", color: "var(--text)", border: "1px solid var(--border)", fontWeight: 700 }}>Cancelar</button>
                      <button onClick={async () => {
                        const newName = (document.getElementById("editNameInput") as HTMLInputElement)?.value;
                        const newPhone = (document.getElementById("editPhoneInput") as HTMLInputElement)?.value;
                        const updates: any = {};
                        
                        if (userType === 'pro') {
                          const newRole = (document.getElementById("editRoleInput") as HTMLInputElement)?.value;
                          if (!newName || !newPhone || !newRole) {
                            alert("O Nome da Empresa, Telefone e Profissão são essenciais para o Perfil Profissional.");
                            return;
                          }
                        }

                        if (newName) updates.name = newName;
                        if (newPhone) updates.phone = newPhone;
                        
                        if (userType === 'pro') {
                          const newRole = (document.getElementById("editRoleInput") as HTMLInputElement)?.value;
                          const newBio = (document.getElementById("editBioInput") as HTMLTextAreaElement)?.value;
                          const newLocation = (document.getElementById("editLocationNameInput") as HTMLInputElement)?.value;
                          const newHours = (document.getElementById("editBusinessHoursInput") as HTMLInputElement)?.value;
                          const newTags = (document.getElementById("editTagsInput") as HTMLInputElement)?.value;
                          if (newRole) updates.role = newRole;
                          if (newBio) updates.bio = newBio;
                          if (newLocation !== undefined) updates.locationName = newLocation;
                          if (newHours !== undefined) updates.businessHours = newHours;
                          if (newTags !== undefined) updates.tags = newTags.split(",").map((t: string) => t.trim()).filter(Boolean);
                        }
                        try {
                          await updateDoc(doc(db, "users", user.uid), updates);
                          setShowEditProfileModal(false);
                        } catch (e: any) { alert("Erro ao salvar: " + e.message); }
                      }} style={{ flex: 1, padding: "16px", borderRadius: 14, background: "var(--tinder-red)", color: "#FFF", fontWeight: 800, border: "none" }}>Salvar</button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {showLocationModal && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 900, backdropFilter: "blur(4px)" }} onClick={() => setShowLocationModal(false)}>
                <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--bg2)", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: "24px 24px 40px", zIndex: 1000, boxShadow: "0 -10px 40px rgba(0,0,0,0.5)" }} onClick={e => e.stopPropagation()}>
                  <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20, fontFamily: "Outfit" }}>Localização</h3>
                  <input value={locationName} onChange={e => setLocationName(e.target.value)} style={{ width: "100%", border: "1px solid var(--border)", background: "var(--bg3)", color: "var(--text)", borderRadius: 16, padding: "16px", marginBottom: 24, outline: "none", fontSize: 16, transition: "border-color 0.2s" }} onFocus={e => e.target.style.borderColor="var(--tinder-red)"} onBlur={e => e.target.style.borderColor="var(--border)"} />
                  <div style={{ display: "flex", gap: 12 }}>
                    <button onClick={() => setShowLocationModal(false)} style={{ flex: 1, padding: 16, borderRadius: 100, background: "var(--bg3)", color: "var(--text)", border: "1px solid var(--border)", fontWeight: 600 }}>Cancelar</button>
                    <button onClick={() => { if(user) { updateDoc(doc(db, 'users', user.uid), { locationName }).catch(()=>{})}; setShowLocationModal(false); }} className="mbtn" style={{ flex: 1, margin: 0, width: "auto" }}>Salvar</button>
                  </div>
                </motion.div>
              </motion.div>
            )}
            {showBoostModal && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 900, backdropFilter: "blur(8px)" }} onClick={() => setShowBoostModal(false)}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
                  <div style={{ background: "var(--bg2)", width: "100%", borderRadius: 28, padding: 32, textAlign: "center", border: "1px solid rgba(255,255,255,0.05)", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }} onClick={e => e.stopPropagation()}>
                  <div style={{ fontSize: 56, marginBottom: 16 }}>⚡️</div>
                  <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12, fontFamily: "Outfit", background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>Boost Ativado!</h3>
                  <p style={{ color: "var(--t2)", fontSize: 15, marginBottom: 28, lineHeight: 1.5 }}>Seu perfil será mostrado <strong style={{color:"#FFF"}}>em primeiro lugar</strong> na sua região pelos próximos 30 minutos.</p>
                  <button className="mbtn" onClick={() => setShowBoostModal(false)} style={{ width: "100%", margin: 0 }}>Entendido!</button>
                  </div>
                </div>
              </motion.div>
            )}
            <div style={{ flex: 1, position: "relative", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              {tab === "discover" && (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "0 10px 10px" }}>
                  <div className="cstack">
                    <AnimatePresence>
                      {feedList.length === 0 && (
                         <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="cstack" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20 }}>
                           <div style={{ fontSize: 60, marginBottom: 16 }}>🌍</div>
                           <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Você viu todos!</h3>
                           <p style={{ color: "var(--t2)", fontSize: 14 }}>Ajuste seus filtros para ver mais profissionais na sua região.</p>
                         </motion.div>
                      )}
                      {feedList.slice(0, 3).reverse().map((pro, index, arr) => {
                         const isTop = index === arr.length - 1;
                         return <Card key={pro.id} pro={pro} isTop={isTop} index={index} arrLength={arr.length} onSwipe={handleSwipe} onShowDetails={(p: any) => { setShowProDetailsModal(p); setActiveModalPhotoIndex(0); }} />
                      })}
                    </AnimatePresence>
                  </div>
                  <div style={{ textAlign: "center", padding: "16px 0 8px" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--tinder-orange)", marginBottom: 16 }}>Deslize para escolher</div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 32 }}>
                      <button className="abtn" style={{ width: 64, height: 64, background: "linear-gradient(135deg, #ff8a4c, #ff7131)", border: "none", boxShadow: "0 10px 24px rgba(255,113,49,0.4)" }} onClick={() => feedList.length > 0 && handleSwipe("left", feedList[0])}>
                         <X size={32} color="#FFF" strokeWidth={3} />
                      </button>
                      <button className="abtn" style={{ width: 64, height: 64, background: "linear-gradient(135deg, #ff2a5f, #f21279)", border: "none", boxShadow: "0 10px 24px rgba(242,18,121,0.4)" }} onClick={() => feedList.length > 0 && handleSwipe("right", feedList[0])}>
                         <Flame size={32} color="#FFF" strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tab === "matches" && (
                <div className="hide-scrollbar" style={{ flex: 1, overflowY: "auto" }}>
                  {sosRequests.length > 0 && userType === 'pro' && (
                    <div style={{ padding: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--tinder-red)", fontFamily: "Outfit", letterSpacing: "1px", display: "flex", alignItems: "center", gap: 6, margin: 0 }}><AlertCircle size={16} /> Radar SOS Urgência</h4>
                        {user?.role && (
                          <button onClick={() => setFilterSos(!filterSos)} style={{ padding: "4px 12px", borderRadius: 12, background: filterSos ? "var(--tinder-red)" : "rgba(255,255,255,0.1)", color: "#fff", fontSize: 11, fontWeight: 800, border: "none" }}>
                            {filterSos ? "Todas Categorias" : "Minha Categoria"}
                          </button>
                        )}
                      </div>
                      {sosRequests.filter(req => !filterSos || !user?.role || req.category?.toLowerCase() === user.role.toLowerCase()).map(req => (
                          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16, background: "var(--bg2)", padding: 24, borderRadius: 28, border: "1px solid var(--border)", boxShadow: "0 10px 30px rgba(0,0,0,0.2)", position: "relative", overflow: "hidden" }}>
                          <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 3, background: "var(--grad)" }} />
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                            <img src={req.userImg || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" loading="lazy" decoding="async" style={{ width: 56, height: 56, borderRadius: 16, objectFit: "cover", border: "2px solid var(--bg3)" }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                <div>
                                  <div style={{ fontSize: 18, fontWeight: 900, fontFamily: "Outfit" }}>{req.userName}</div>
                                  <div style={{ fontSize: 12, color: "var(--t2)", display: "flex", alignItems: "center", gap: 4, marginTop: 2, fontWeight: 700 }}><MapPin size={12} /> {req.location || "Localização não informada"}</div>
                                </div>
                                <span style={{ fontSize: 10, background: "rgba(254,60,114,0.1)", color: "var(--tinder-red)", padding: "4px 10px", borderRadius: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: "1px" }}>{req.category}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div style={{ fontSize: 15, color: "var(--text)", marginTop: 4, lineHeight: 1.6, background: "var(--bg3)", padding: "12px 16px", borderRadius: 16, border: "1px solid var(--border)" }}>
                            "{req.description}"
                          </div>
                          
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                             <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                               {req.budget && (
                                 <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--green)", fontWeight: 800, padding: "4px 12px", background: "rgba(16,185,129,0.1)", borderRadius: 10 }}>
                                   <DollarSign size={14} /> {req.budget}
                                 </div>
                               )}
                             </div>
                             <div style={{ fontSize: 11, color: "var(--t3)", fontWeight: 700 }}>Solicitado agora</div>
                          </div>
                          
                          <button onClick={() => { setActiveChat({ id: req.userId, name: req.userName, img: req.userImg, lastMsg: "Olá! Vi seu pedido de SOS." }); }} style={{ background: "var(--text)", border: "none", borderRadius: 16, padding: "16px", color: "var(--bg)", fontWeight: 900, fontSize: 15, width: "100%", cursor: "pointer", marginTop: 8, display: "flex", justifyContent: "center", alignItems: "center", gap: 10, boxShadow: "0 10px 20px rgba(0,0,0,0.2)" }}>
                            <MessageCircle size={20} /> Enviar Proposta Rápida
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {pendingRequests.length > 0 && userType === 'pro' && (
                    <div style={{ padding: 16 }}>
                      <h4 style={{ fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t2)", marginBottom: 16, fontFamily: "Outfit", letterSpacing: "1px" }}>Solicitações Pendentes</h4>
                      {pendingRequests.map(req => {
                        const userPro = professionals.find(p => p.id === req.fromId);
                        const displayImg = userPro?.photos?.[0] || userPro?.photoURL || req.fromImg || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png";
                        return (
                        <div key={req.id} style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16, background: "rgba(255,255,255,0.03)", padding: 16, borderRadius: 20, border: "1px solid rgba(255,255,255,0.05)", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
                          <img src={displayImg} alt="" loading="lazy" decoding="async" style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "Outfit" }}>{req.fromName}</div>
                            <div style={{ fontSize: 13, color: "var(--t2)", marginTop: 2 }}>Quer contratar você</div>
                          </div>
                          <div style={{ display: "flex", gap: 10 }}>
                            <button onClick={() => rejectRequest(req)} style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.1)", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }} onMouseOver={e=>e.currentTarget.style.background="rgba(255,255,255,0.2)"} onMouseOut={e=>e.currentTarget.style.background="rgba(255,255,255,0.1)"}><X size={20} strokeWidth={3} /></button>
                            <button onClick={() => acceptRequest(req)} style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--grad)", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(254,60,114,0.3)", transition: "all 0.2s" }} onMouseOver={e=>e.currentTarget.style.transform="scale(1.05)"} onMouseOut={e=>e.currentTarget.style.transform="scale(1)"}><Check size={20} strokeWidth={3} /></button>
                          </div>
                        </div>
                      )})}
                    </div>
                  )}

                  {myMatches.length === 0 ? (
                    <div style={{ padding: 40, textAlign: "center", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ fontSize: 64, marginBottom: 20, filter: "drop-shadow(0 0 20px rgba(255,255,255,0.1))" }}>💬</div>
                      <h3 style={{ fontSize: 24, fontWeight: 900, fontFamily: "Outfit", marginBottom: 8 }}>Nenhum contato ainda</h3>
                      <p style={{ color: "var(--t2)", fontSize: 15, lineHeight: 1.6, maxWidth: 260 }}>{userType === 'client' ? "Continue curtindo para encontrar profissionais!" : "Aguarde novas solicitações."}</p>
                    </div>
                  ) : (
                    <div>
                      {myMatches.length > 0 && <h4 style={{ padding: "20px 20px 8px", fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t3)", letterSpacing: "1px" }}>Suas Conexões</h4>}
                      {myMatches.map(m => {
                        const userPro = professionals.find(p => p.id === m.id);
                        const displayImg = userPro?.photos?.[0] || userPro?.img || userPro?.photoURL || m.img || m.photoURL || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format";
                        return (
                        <div key={m.matchId} onClick={() => setActiveChat({ ...m, img: displayImg })} style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 16, cursor: "pointer", transition: "background 0.2s" }} onMouseOver={e=>e.currentTarget.style.background="rgba(255,255,255,0.03)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                          <div style={{ width: 64, height: 64, borderRadius: "50%", overflow: "hidden", border: m.isSuperLike ? "2px solid var(--gold)" : "2px solid var(--tinder-red)", padding: 2 }}>
                            <img src={displayImg} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                          </div>
                          <div style={{ flex: 1, borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 16 }}>
                            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "Outfit", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>{m.name} {m.isSuperLike && <Star size={16} fill="var(--gold)" color="var(--gold)" />}</div>
                            <div style={{ fontSize: 14, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 8, height: 8, background: m.isSuperLike ? "var(--gold)" : "var(--tinder-red)", borderRadius: "50%" }}></div> Nova conexão! Envie uma mensagem.</div>
                          </div>
                        </div>
                      )})}
                    </div>
                  )}
                </div>
              )}

              {tab === "jobs" && (
                <JobsTab currentUser={user} userType={userType!} />
              )}

              {tab === "web" && (
                <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Carregando...</div>}>
                   <WebTab locationName={locationName} />
                </Suspense>
              )}

              {tab === "profile" && (
                <div className="hide-scrollbar" style={{ flex: 1, overflowY: "auto", padding: 24, textAlign: "center" }}>
                  <div style={{ width: 120, height: 120, borderRadius: "50%", margin: "0 auto 20px", background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, border: "4px solid var(--tinder-red)", overflow: "hidden", boxShadow: "0 10px 30px rgba(254,60,114,0.2)" }}>
                    {userPhotos[0] || user?.photoURL ? <img src={userPhotos[0] || user.photoURL} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : "👤"}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 900, marginBottom: 6, fontFamily: "Outfit", letterSpacing: "-0.5px" }}>{user?.name}</div>
                  <div style={{ fontSize: 15, color: "var(--t2)", marginBottom: 24, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.05)", padding: "6px 16px", borderRadius: 20 }}>{user?.role || (userType === 'pro' ? 'Profissional' : 'Cliente')} • {locationName} • <strong style={{ color: userType === 'pro' ? '#FFD700' : 'var(--blue)' }}>Plano {user?.plan ? user.plan.charAt(0).toUpperCase() + user.plan.slice(1) : 'Gratuito'}</strong></div>

                  {userType === 'client' ? (
                    <>
                      <div style={{ display: "flex", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "16px 0", marginBottom: 24 }}>
                        <div style={{ flex: 1, borderRight: "1px solid var(--border)" }}>
                          <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>{stats.swipes}</div>
                          <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Swipes</div>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>{stats.matchCount}</div>
                          <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Contatos</div>
                        </div>
                      </div>

                      <button onClick={() => setShowWalletPanel(true)} style={{ width: "100%", padding: 16, borderRadius: 14, background: "linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0) 100%)", border: "1px solid rgba(59,130,246,0.3)", color: "#FFF", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 16 }}>
                        <Sparkles size={18} color="var(--blue)" /> Assinar Servix Prime
                      </button>
                    </>
                  ) : (
                    <>
                      <div style={{ background: "var(--bg3)", borderRadius: 16, padding: "16px", marginBottom: 24, textAlign: "left" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <div style={{ fontSize: 14, fontWeight: 800 }}>Minha Biografia</div>
                          <button onClick={() => setShowEditProfileModal(true)} style={{ background: "transparent", border: "none", color: "var(--tinder-red)", fontSize: 13, fontWeight: 700 }}>Editar</button>
                        </div>
                        <div style={{ fontSize: 13, color: "var(--t2)", lineHeight: 1.6 }}>{user?.bio || user?.proData?.bio || "Fale sobre sua experiência profissional para atrair mais clientes."}</div>
                      </div>

                      <div style={{ background: "var(--bg3)", borderRadius: 16, padding: "16px", marginBottom: 24, textAlign: "left" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                          <div style={{ fontSize: 14, fontWeight: 800 }}>Meu Portfólio ({userPhotos.filter(p=>p).length}/{userType === 'pro' ? (user?.plan === 'pro' ? 5 : (user?.plan === 'essencial' ? 3 : 1)) : 1} fotos)</div>
                          {((userType === 'pro' && user?.plan !== 'pro') || userType !== 'pro') && (
                            <button onClick={() => setShowWalletPanel(true)} style={{ background: "transparent", border: "none", color: "var(--tinder-red)", fontSize: 12, fontWeight: 700 }}>Ampliar Limite</button>
                          )}
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                          {[0, 1, 2, 3, 4].slice(0, userType === "pro" ? 5 : 1).map((i) => {
                            const isAllowed = i < (userType === 'pro' ? (user?.plan === 'pro' ? 5 : (user?.plan === 'essencial' ? 3 : 1)) : 1);
                            return (
                              <label key={i} className={`photo-slot ${userPhotos[i] ? "filled" : ""}`} style={{ position: "relative", height: 100, borderRadius: 12, overflow: "hidden", background: "rgba(255,255,255,0.05)", border: "1px dashed rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", cursor: isAllowed ? "pointer" : "not-allowed" }}>
                                {userPhotos[i] ? (
                                  <>
                                    <img src={userPhotos[i]} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    <div onClick={(e) => { 
                                      e.preventDefault(); 
                                      const n=[...userPhotos]; 
                                      n[i]=""; 
                                      setUserPhotos(n); 
                                      updateDoc(doc(db, "users", user.uid), userType === "pro" ? { "proData.photos": n, img: n[0]||"" } : { photoURL: n[0]||"" });
                                    }} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", borderRadius: "50%", color: "#FFF", padding: 4, cursor: "pointer" }}><X size={14} /></div>
                                  </>
                                ) : (
                                  <>
                                    {isAllowed ? (
                                      <ImageIcon size={24} color="var(--t3)" />
                                    ) : (
                                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "var(--t3)" }}>
                                        <div style={{ fontSize: 16, marginBottom: 4 }}>🔒</div>
                                        <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", textAlign: "center" }}>Plano</div>
                                      </div>
                                    )}
                                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => {
                                      handleImageUpload(e, i).then(() => {
                                        // Upload triggers state change, but let's sync to DB via a separate effect or directly if handleImageUpload returns
                                      });
                                    }} disabled={!isAllowed} />
                                  </>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      <div style={{ display: "flex", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "16px 0", marginBottom: 24 }}>
                        <div style={{ flex: 1, borderRight: "1px solid var(--border)" }}>
                          <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>{stats.matchCount}</div>
                          <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Clientes</div>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>⭐ 5.0</div>
                          <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Avaliações</div>
                        </div>
                      </div>

                      <div style={{ marginBottom: 24, textAlign: "left" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, display: "flex", alignItems: "center", gap: 6, color: "var(--t2)", textTransform: "uppercase", letterSpacing: "1px" }}>Localização do Perfil</div>
                        <ProfileMap locationName={locationName || user?.locationName || "São Paulo, SP"} />
                      </div>

                      <button onClick={() => setShowWalletPanel(true)} style={{ width: "100%", padding: 16, borderRadius: 14, background: "linear-gradient(135deg, rgba(255,215,0,0.1) 0%, rgba(255,215,0,0) 100%)", border: "1px solid rgba(255,215,0,0.3)", color: "var(--text)", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 16 }}>
                        <Award size={18} color="#FFD700" /> Planos para Profissionais
                      </button>
                    </>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24, textAlign: "left" }}>
                    {userType === 'pro' && (
                      <button onClick={() => { setShowProDetailsModal(user); setActiveModalPhotoIndex(0); }} style={{ padding: 16, background: "var(--bg3)", borderRadius: 16, border: "1px solid var(--border)", color: "var(--text)", fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 8 }}><User size={18} /> Visualizar Meu Perfil</span>
                        <ChevronRight size={18} color="var(--t2)" />
                      </button>
                    )}
                    
                    <button onClick={async () => {
                      const newType = userType === 'client' ? 'pro' : 'client';
                      if (newType === 'pro' && (!user.name || !user.role || !user.phone)) {
                        alert("Para mudar para o perfil Profissional, preencha o Nome da Empresa, Telefone e Profissão/Serviço obrigatórios.");
                        setShowEditProfileModal(true);
                      } else {
                        await updateDoc(doc(db, "users", user.uid), { userType: newType });
                      }
                    }} style={{ padding: 16, background: "var(--bg3)", borderRadius: 16, border: "1px solid var(--border)", color: "var(--text)", fontSize: 15, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Award size={18} /> Mudar para {userType === 'client' ? 'Profissão/Empresa' : 'Cliente/Usuário'}</span>
                      <ChevronRight size={18} color="var(--t2)" />
                    </button>
                    
                    <div style={{ background: "var(--bg3)", borderRadius: 16, padding: "16px", textAlign: "left" }}>
                      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}><Settings size={18} /> Tema do App</div>
                      <div style={{ display: "flex", gap: 12 }}>
                         <button onClick={() => updateDoc(doc(db, "users", user.uid), { theme: "tinder" })} style={{ flex: 1, padding: 10, background: "linear-gradient(135deg, #FE3C72, #FF7854)", color: "#fff", borderRadius: 12, fontWeight: 800, border: user?.theme === 'tinder' ? "2px solid #fff" : "none" }}>Vibrante</button>
                         <button onClick={() => updateDoc(doc(db, "users", user.uid), { theme: "light" })} style={{ flex: 1, padding: 10, background: "#f4f4f5", color: "#09090b", borderRadius: 12, fontWeight: 800, border: user?.theme === 'light' ? "2px solid #FE3C72" : "none" }}>Claro</button>
                         <button onClick={() => updateDoc(doc(db, "users", user.uid), { theme: "dark" })} style={{ flex: 1, padding: 10, background: "#111", color: "#fff", borderRadius: 12, fontWeight: 800, border: user?.theme === 'dark' || !user?.theme ? "2px solid #FE3C72" : "none" }}>Escuro</button>
                      </div>
                    </div>
                  </div>

                  <button onClick={() => setShowAdminPanel(true)} style={{ width: "100%", padding: 16, borderRadius: 14, background: "var(--bg3)", color: "var(--text)", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 16 }}>
                    <Settings size={18} /> Painel Admin
                  </button>
                  <button onClick={() => { signOut(auth); setScreen("landing"); }} style={{ width: "100%", padding: 16, borderRadius: 14, background: "transparent", border: "1.5px solid rgba(254,60,114,.3)", color: "var(--tinder-red)", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <LogOut size={18} /> Sair da conta
                  </button>
                </div>
              )}
            </div>

        {/* Filter Panel overlay */}
            <AnimatePresence>
              {showFilterPanel && (
                <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--bg2)", zIndex: 1000, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: "32px", display: "flex", flexDirection: "column", boxShadow: "0 -20px 40px rgba(0,0,0,0.4)" }}>
                  <div style={{ width: 40, height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2, margin: "0 auto 20px" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <div>
                      <h3 style={{ fontSize: 22, fontWeight: 900, fontFamily: "Outfit" }}>Preferências</h3>
                      <p style={{ fontSize: 13, color: "var(--t2)" }}>Personalize os profissionais que aparecem</p>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                       {(filterCategory || searchQuery || maxDistance < 100) && (
                         <button onClick={() => { setFilterCategory(""); setSearchQuery(""); setMaxDistance(100); }} style={{ fontSize: 12, fontWeight: 800, color: "var(--tinder-red)", background: "rgba(254,60,114,0.1)", border: "none", padding: "8px 12px", borderRadius: 12 }}>Limpar</button>
                       )}
                       <button onClick={() => setShowFilterPanel(false)} style={{ background: "rgba(255,255,255,0.05)", padding: 8, borderRadius: "50%", color: "var(--t2)" }}><X size={20} /></button>
                    </div>
                  </div>
                  
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}><Search size={16} color="var(--tinder-red)" /> Buscar por nome ou nicho</div>
                    <SearchBox onSearch={setSearchQuery} />
                  </div>

                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}><Briefcase size={16} color="var(--tinder-red)" /> Especialidade (Nicho)</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {["Hidráulica", "Elétrica", "Limpeza", "Frete", "Reformas", "Beleza", "Tecnologia", "Pintura", "Jardinagem", "Segurança", "Ensino", "Montagem"].map(cat => (
                        <div key={cat} onClick={() => setFilterCategory(filterCategory === cat ? "" : cat)} style={{ padding: "10px 16px", borderRadius: 14, border: `1px solid ${filterCategory === cat ? 'var(--tinder-red)' : 'var(--border)'}`, background: filterCategory === cat ? 'rgba(254,60,114,0.1)' : 'var(--bg3)', color: filterCategory === cat ? 'var(--tinder-red)' : 'var(--text)', fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "all 0.2s" }}>
                          {cat}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 32 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, display: "flex", alignItems: "center", gap: 6 }}><MapPin size={16} color="var(--tinder-red)" /> Raio de Distância</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: "var(--tinder-red)", background: "rgba(254,60,114,0.1)", padding: "4px 12px", borderRadius: 12 }}>{maxDistance} km</div>
                    </div>
                    <input 
                       type="range" 
                       min="1" max="100" step="5" 
                       value={maxDistance} 
                       onChange={(e) => setMaxDistance(parseInt(e.target.value))} 
                       style={{ width: "100%", accentColor: "var(--tinder-red)", cursor: "pointer" }} 
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--t3)", marginTop: 8, fontWeight: 700 }}>
                      <span>1 km</span>
                      <span>50 km</span>
                      <span>100 km</span>
                    </div>
                  </div>

                  <button onClick={() => setShowFilterPanel(false)} style={{ width: "100%", padding: 18, borderRadius: 18, background: "var(--grad)", color: "#fff", fontSize: 16, fontWeight: 900, marginTop: "auto", boxShadow: "0 10px 30px rgba(254,60,114,0.3)" }}>Aplicar Preferências</button>
                </motion.div>
              )}
            </AnimatePresence>
            
            <nav style={{ display: "flex", alignItems: "center", padding: "12px 0 16px", background: "rgba(255, 255, 255, 0.8)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(0, 0, 0, 0.05)" }}>
              <div className={`ni ${tab === 'discover' ? 'active' : ''}`} onClick={() => setTab("discover")}><Flame size={24} color={tab === "discover" ? "var(--tinder-orange)" : "var(--t2)"} /><span style={{ fontSize: 10, fontWeight: 700, marginTop: 4, color: tab === "discover" ? "var(--tinder-orange)" : "var(--t2)" }}>Descobrir</span></div>
              <div className={`ni ${tab === 'web' ? 'active' : ''}`} onClick={() => setTab("web")}><Search size={24} color={tab === "web" ? "var(--tinder-orange)" : "var(--t2)"} /><span style={{ fontSize: 10, fontWeight: 700, marginTop: 4, color: tab === "web" ? "var(--tinder-orange)" : "var(--t2)" }}>Busca</span></div>
              <div className={`ni ${tab === 'matches' ? 'active' : ''}`} onClick={() => setTab("matches")} style={{ position: "relative" }}><MessageCircle size={24} color={tab === "matches" ? "var(--tinder-orange)" : "var(--t2)"} />{myMatches.length > 0 && <span className="nbdg">{myMatches.length}</span>}<span style={{ fontSize: 10, fontWeight: 700, marginTop: 4, color: tab === "matches" ? "var(--tinder-orange)" : "var(--t2)" }}>Chat {myMatches.length > 0 ? `(${myMatches.length})` : ''}</span></div>
              <div className={`ni ${tab === 'jobs' ? 'active' : ''}`} onClick={() => setTab("jobs")}><Briefcase size={24} color={tab === "jobs" ? "var(--tinder-orange)" : "var(--t2)"} /><span style={{ fontSize: 10, fontWeight: 700, marginTop: 4, color: tab === "jobs" ? "var(--tinder-orange)" : "var(--t2)" }}>Vagas</span></div>
              <div className={`ni ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab("profile")}><User size={24} color={tab === "profile" ? "var(--tinder-orange)" : "var(--t2)"} /><span style={{ fontSize: 10, fontWeight: 700, marginTop: 4, color: tab === "profile" ? "var(--tinder-orange)" : "var(--t2)" }}>Eu</span></div>
            </nav>

            {/* Match Modal */}
            <AnimatePresence>
              {showProDetailsModal && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 300, backdropFilter: "blur(10px)", display: "flex", flexDirection: "column" }} onClick={() => setShowProDetailsModal(null)}>
                  <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ background: "var(--bg)", borderTopLeftRadius: 24, borderTopRightRadius: 24, position: "absolute", bottom: 0, left: 0, right: 0, top: 40, display: "flex", flexDirection: "column", overflow: "hidden" }} onClick={e => e.stopPropagation()}>
                    
                    <div style={{ position: "absolute", top: 16, right: 16, zIndex: 9999, pointerEvents: "auto" }}>
                      <button onClick={() => setShowProDetailsModal(null)} style={{ background: "rgba(0,0,0,0.5)", border: "none", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", cursor: "pointer" }}>
                        <X size={20} />
                      </button>
                    </div>

                    <div className="hide-scrollbar" style={{ flex: 1, overflowY: "auto" }}>
                      <div style={{ position: "relative", height: 300 }}>
                        {(() => {
                          const modalPhotos = showProDetailsModal.photos?.length > 0 ? showProDetailsModal.photos : [showProDetailsModal.img || showProDetailsModal.photoURL || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format"];
                          return (
                            <>
                              <img src={modalPhotos[activeModalPhotoIndex] || modalPhotos[0]} alt="" style={{ position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%", objectFit: "cover", filter: "blur(16px) brightness(0.5)", zIndex: 0 }} />
                              <img src={modalPhotos[activeModalPhotoIndex] || modalPhotos[0]} alt="" style={{ objectFit: "contain", position: "absolute", inset: 0, zIndex: 1, width: "100%", height: "100%" }} />
                              
                              {modalPhotos.length > 1 && (
                                <div style={{ position: "absolute", top: 12, left: 16, right: 16, display: "flex", gap: 4, zIndex: 10 }}>
                                  {modalPhotos.map((_: any, i: number) => (
                                    <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i === activeModalPhotoIndex ? "#fff" : "rgba(255,255,255,0.3)" }} />
                                  ))}
                                </div>
                              )}
                              
                              {modalPhotos.length > 1 && (
                                <>
                                  <div onClick={(e) => { e.stopPropagation(); setActiveModalPhotoIndex(prev => Math.max(0, prev - 1)) }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "30%", zIndex: 15 }} />
                                  <div onClick={(e) => { e.stopPropagation(); setActiveModalPhotoIndex(prev => Math.min(modalPhotos.length - 1, prev + 1)) }} style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "30%", zIndex: 15 }} />
                                </>
                              )}
                            </>
                          );
                        })()}
                        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "30%", background: "linear-gradient(to top, var(--bg) 0%, transparent 100%)", pointerEvents: "none", zIndex: 2 }} />
                      </div>

                      <div style={{ padding: "0 24px 24px" }}>
                        <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 4, fontFamily: "Outfit", letterSpacing: "-1px" }}>{showProDetailsModal.name}</h2>
                        <div style={{ fontSize: 16, color: "var(--tinder-red)", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}><Wrench size={16} /> {showProDetailsModal.role || "Profissional"}</div>
                        {showProDetailsModal.phone && (
                           <div style={{ fontSize: 16, color: "var(--green)", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, marginBottom: 16 }}>📞 {showProDetailsModal.phone}</div>
                        )}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.05)", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 600 }}><Star size={14} color="var(--gold)" /> {showProDetailsModal.rating || "5.0"}</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.05)", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 600 }}><MapPin size={14} /> {showProDetailsModal.distance || "5km"}</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.05)", padding: "6px 12px", borderRadius: 20, fontSize: 13, fontWeight: 600 }}><Wrench size={14} /> {showProDetailsModal.proData?.experience || "5 anos"}</span>
                        </div>

                        <div style={{ marginBottom: 24 }}>
                          <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 8, fontFamily: "Outfit" }}>Sobre mim</h3>
                          <p style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.6 }}>{showProDetailsModal.bio || "Ofereço serviços de qualidade com garantia de satisfação. Entre em contato!"}</p>
                        </div>

                        {showProDetailsModal.businessHours && (
                          <div style={{ marginBottom: 24 }}>
                            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 8, fontFamily: "Outfit" }}>Horário de Funcionamento</h3>
                            <p style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.6 }}>{showProDetailsModal.businessHours}</p>
                          </div>
                        )}

                        {showProDetailsModal.photos && showProDetailsModal.photos.length > 0 && (
                          <div style={{ marginBottom: 24 }}>
                            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 6, fontFamily: "Outfit" }}><Award size={16} /> Portfólio</h3>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                               {showProDetailsModal.photos.map((p: any, i: number) => p ? (
                                  <div key={i} style={{ height: 100, borderRadius: 12, overflow: "hidden" }}>
                                    <img src={p} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                  </div>
                               ) : null)}
                            </div>
                          </div>
                        )}

                        <div style={{ marginBottom: 24 }}>
                          <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 6, fontFamily: "Outfit" }}><MapPin size={16} /> Localização de Atendimento</h3>
                          <ProfileMap locationName={showProDetailsModal.locationName || showProDetailsModal.location || "São Paulo, SP"} />
                        </div>

        <div style={{ marginBottom: 24 }}>
                           <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 6, fontFamily: "Outfit" }}><MessageCircle size={16} /> Avaliações</h3>
                           
                           {showProDetailsModal.reviews && showProDetailsModal.reviews.length > 0 ? (
                             <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                               {showProDetailsModal.reviews.slice(0, 5).map((rev: any, i: number) => (
                                 <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "16px", border: "1px solid rgba(255,255,255,0.05)" }}>
                                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                      <div style={{ fontSize: 14, fontWeight: 700 }}>{rev.fromName || "Cliente"}</div>
                                      <div style={{ display: "flex", gap: 2 }}>
                                        {[1,2,3,4,5].map(s => <Star key={s} size={12} fill={s <= rev.rating ? "#FFD700" : "transparent"} color={s <= rev.rating ? "#FFD700" : "var(--t3)"} />)}
                                      </div>
                                   </div>
                                   <div style={{ fontSize: 13, color: "var(--t2)", fontStyle: "italic", lineHeight: 1.5 }}>"{rev.text}"</div>
                                 </div>
                               ))}
                             </div>
                           ) : (
                             <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "16px", border: "1px solid rgba(255,255,255,0.05)", textAlign: "center", color: "var(--t2)", fontSize: 13 }}>
                               Nenhuma avaliação ainda.
                             </div>
                           )}
                        </div>

                      </div>
                    </div>
                    
                    <div style={{ padding: "16px 24px 24px", background: "var(--bg)", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                       <button onClick={() => { setShowProDetailsModal(null); handleSwipe("right", showProDetailsModal); }} style={{ width: "100%", padding: 18, borderRadius: 16, background: "var(--grad)", color: "#fff", fontSize: 16, fontWeight: 800, border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 10px 30px rgba(254,60,114,0.3)" }}><ThumbsUp size={20} /> Gostei do Profissional</button>
                    </div>

                  </motion.div>
                </motion.div>
              )}

              {showMatchModal && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center", backdropFilter: "blur(12px)" }}>
                   <div style={{ fontSize: 64, marginBottom: 12 }}>🎉</div>
                   <div style={{ fontSize: 40, fontWeight: 900, fontFamily: "Outfit", letterSpacing: "-1px", background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginBottom: 8 }}>Conexão Estabelecida!</div>
                   <div style={{ fontSize: 16, color: "rgba(255,255,255,0.8)", marginBottom: 40 }}>O canal de contato com {showMatchModal.name} foi aberto.</div>
                   <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 48 }}>
                     <div className="mav" style={{ width: 100, height: 100, borderColor: "var(--blue)", boxShadow: "0 10px 30px rgba(59,130,246,0.3)" }}><img src={userPhotos[0] || user?.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} loading="lazy" decoding="async" alt="" /></div>
                     <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }} style={{ fontSize: 32, filter: "drop-shadow(0 0 10px rgba(255,215,0,0.5))" }}>🤝</motion.div>
                     <div className="mav" style={{ width: 100, height: 100, borderColor: "var(--tinder-red)", boxShadow: "0 10px 30px rgba(254,60,114,0.3)" }}><img src={showMatchModal.img || showMatchModal.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} loading="lazy" decoding="async" alt="" /></div>
                   </div>
                   <button className="mbtn" onClick={() => { setActiveChat(showMatchModal); setTab("matches"); setShowMatchModal(null); }}>💬 Enviar mensagem</button>
                   <button onClick={() => setShowMatchModal(null)} style={{ background: "transparent", color: "var(--t2)", padding: 16, border: "none", fontSize: 16, fontWeight: 600 }}>Procurar mais profissionais</button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Chat Modal */}
            <AnimatePresence>
              {activeChat && (
                <ServixChat activeChat={activeChat} user={user} userType={userType} onClose={() => setActiveChat(null)} />
              )}
            </AnimatePresence>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const Card = React.memo(function Card({ pro, isTop, index, arrLength, onSwipe, onShowDetails }: any) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, -20], [1, 0]);

  const scale = isTop ? 1 : 0.94 - (arrLength - 1 - index) * 0.03;
  const yOffset = isTop ? 0 : (arrLength - 1 - index) * 12;

  const photos = pro.photos?.length > 0 ? pro.photos : [pro.img || pro.photoURL || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format"];

  const handleNextPhoto = (e: any) => {
    e.stopPropagation();
    if (photoIndex < photos.length - 1) setPhotoIndex(p => p + 1);
  };

  const handlePrevPhoto = (e: any) => {
    e.stopPropagation();
    if (photoIndex > 0) setPhotoIndex(p => p - 1);
  };

  return (
    <motion.div
      className="scard"
      style={{ zIndex: index, x: isTop ? x : 0, rotate: isTop ? rotate : 0, scale, y: yOffset }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(e, info) => {
        if (info.offset.x > 80) onSwipe("right", pro);
        else if (info.offset.x < -80) onSwipe("left", pro);
      }}
      whileDrag={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      onClick={() => onShowDetails(pro)}
    >
      <div className="cphoto">
        <img src={photos[photoIndex]} alt="" style={{ position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%", objectFit: "cover", filter: "blur(16px) brightness(0.5)", zIndex: 0 }} />
        <img src={photos[photoIndex]} alt="" loading={isTop ? "eager" : "lazy"} fetchPriority={isTop ? "high" : "auto"} decoding="async" style={{ objectFit: "cover", objectPosition: "center", position: "absolute", inset: 0, zIndex: 1, height: "100%", width: "100%" }} />
        <div className="cgrad" style={{ zIndex: 2 }}></div>
        {photos.length > 1 && (
          <div style={{ position: "absolute", top: 12, left: 16, right: 16, display: "flex", gap: 4, zIndex: 20 }}>
            {photos.map((_: any, i: number) => (
              <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i === photoIndex ? "#fff" : "rgba(255,255,255,0.3)" }} />
            ))}
          </div>
        )}
        {photos.length > 1 && (
          <>
            <div onPointerDown={handlePrevPhoto} style={{ position: "absolute", top: 0, bottom: 120, left: 0, width: "30%", zIndex: 15 }} />
            <div onPointerDown={handleNextPhoto} style={{ position: "absolute", top: 0, bottom: 120, right: 0, width: "30%", zIndex: 15 }} />
          </>
        )}
        {pro.online && <div className="clive">Apenas {pro.distance || "2km"}</div>}
        <div className="ccompat">{pro.role || "Especialista"}</div>
        
        {isTop && <motion.div className="stamp sl" style={{ opacity: likeOpacity }}>CONTATO</motion.div>}
        {isTop && <motion.div className="stamp sn" style={{ opacity: nopeOpacity }}>PULAR</motion.div>}
      </div>

      <div className="cinfo">
        <div className="cname">{pro.name} • 34</div>
        <div className="csub">{pro.bio?.substring(0, 45) || "Especialista em instalações e consertos"}</div>
        <div style={{ fontSize: 13, color: "#FFD700", fontWeight: 800, marginBottom: 12, display: "flex", alignItems: "center", gap: 4 }}>
          {pro.rating || "4.98"} <Star size={14} fill="#FFD700" /> <span style={{ color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>(312 avaliações)</span>
        </div>
        <div className="cbio-container">
           {(pro.tags?.length > 0 ? pro.tags : ["Rápido", "Garantia", "Atende hoje"]).slice(0, 3).map((t: string) => (
             <span key={t} className="ctag">{t}</span>
           ))}
        </div>
        
        <div style={{ background: "rgba(0,0,0,0.4)", borderRadius: 12, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.1)", marginTop: 8, backdropFilter: "blur(4px)" }}>
           {pro.reviews?.length > 0 ? (
             <>
               <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}><MessageCircle size={12} color="var(--tinder-orange)" /> Última Avaliação</div>
               <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", fontStyle: "italic", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>"{pro.reviews[pro.reviews.length - 1].text}"</div>
             </>
           ) : (
             <>
               <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.9)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}><Award size={12} color="var(--tinder-orange)" /> Profissional Verificado</div>
               <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)" }}>Seja o primeiro a avaliar este serviço!</div>
             </>
           )}
        </div>
      </div>
    </motion.div>
  );
});


