import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import { Flame, Check, Wrench, Star, MessageCircle, User, Camera, Sparkles, MapPin, Search, ChevronRight, X, Image as ImageIcon, Settings, Trash, LogOut } from "lucide-react";
import { auth, db, storage } from "./lib/firebase";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, getDocs, addDoc, serverTimestamp, where, deleteDoc, limit } from "firebase/firestore";
import confetti from "canvas-confetti";

const STATIC_AI_PROS = [
  { id: "ai_carlos", userType: "pro", name: "Carlos Silva", role: "Encanador", bio: "Resolvo vazamentos 24h. Especialista em tubulações e caixas d'água.", img: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "2.1km", proData: { experience: "12 anos" }, compat: 96, tags: ["Hidráulica", "24h"], online: true },
  { id: "ai_ana", userType: "pro", name: "Ana Beatriz", role: "Arquiteta", bio: "Projetos de interiores modernos e minimalistas. Foco no seu conforto.", img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "5.0", distance: "5km", proData: { experience: "8 anos" }, compat: 93, tags: ["Interiores", "Moderno"], online: true },
  { id: "ai_joao", userType: "pro", name: "João Motorista", role: "Frete e Mudanças", bio: "Caminhão baú para toda região. Cuidado e segurança com seus móveis.", img: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "12km", proData: { experience: "15 anos" }, compat: 88, tags: ["Caminhão Baú", "Embalagem"], online: false },
  { id: "ai_mariana", userType: "pro", name: "Mariana Estética", role: "Manicure & Pedicure", bio: "Atendimento em domicílio. Unhas de gel, fibra e decoração.", img: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.7", distance: "3km", proData: { experience: "4 anos" }, compat: 90, tags: ["Unhas de Gel", "Domicílio"], online: true },
  { id: "ai_roberto", userType: "pro", name: "Roberto Eixo", role: "Eletricista", bio: "Instalação de tomadas, chuveiros e padrão de energia. Segurança em 1º lugar.", img: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "6km", proData: { experience: "12 anos" }, compat: 95, tags: ["Alta Tensão", "Residencial"], online: false },
  { id: "ai_lucas", userType: "pro", name: "Lucas P.", role: "Pintor", bio: "Pintura residencial e comercial. Fino acabamento e massa corrida.", img: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "4km", proData: { experience: "10 anos" }, compat: 92, tags: ["Pintura", "Reformas"], online: true },
  { id: "ai_claudia", userType: "pro", name: "Cláudia Diarista", role: "Limpeza", bio: "Limpeza pesada ou manutenção. Produtos próprios e muita agilidade.", img: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.9", distance: "1.5km", proData: { experience: "6 anos" }, compat: 98, tags: ["Limpeza", "Diarista"], online: true },
  { id: "ai_marcos", userType: "pro", name: "Marcos Tech", role: "Montador de Móveis", bio: "Montagem e desmontagem rápida e cuidadosa. Levo ferramentas próprias.", img: "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.7", distance: "8km", proData: { experience: "7 anos" }, compat: 89, tags: ["Montagem"], online: false },
  { id: "ai_fernanda", userType: "pro", name: "Fernanda Coach", role: "Personal Trainer", bio: "Treinos focados em perder peso com saúde. Pode ser presencial ou online.", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "5.0", distance: "3.5km", proData: { experience: "5 anos" }, compat: 94, tags: ["Saúde", "Fitness"], online: true },
  { id: "ai_thiago", userType: "pro", name: "Thiago Dev", role: "Assitência Técnica", bio: "Conserto seu celular ou computador na hora. Peças originais.", img: "https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=400&h=600&fit=crop&q=60&auto=format", isAI: true, rating: "4.8", distance: "7km", proData: { experience: "9 anos" }, compat: 91, tags: ["Tecnologia"], online: false }
];

const QUESTIONS = {
  pro: [{ q: "Qual seu nome ou da sua empresa?", key: "name" }, { q: "Qual sua principal profissão/serviço?", key: "role" }, { q: "Quantos anos de experiência?", key: "exp" }, { q: "Fale um pouco sobre seus diferenciais:", key: "bio" }],
  client: [{ q: "Como podemos te chamar?", key: "name" }, { q: "Que tipo de serviço você costuma procurar?", key: "needs" }]
};

export default function Servix() {
  const [screen, setScreen] = useState("splash"); // splash, landing, boarding, app
  const [user, setUser] = useState<any>(null);
  const [userType, setUserType] = useState<"client" | "pro" | null>(null);
  const [tab, setTab] = useState("discover");
  
  // Boarding states
  const [boardStep, setBoardStep] = useState(0);
  const [interviewMsgs, setInterviewMsgs] = useState<any[]>([]);
  const [interviewInput, setInterviewInput] = useState("");
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [tempProfile, setTempProfile] = useState<any>({});
  const [userPhotos, setUserPhotos] = useState<string[]>([]);
  
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [swipedIds, setSwipedIds] = useState<Set<string>>(new Set());
  const [myMatches, setMyMatches] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({ swipes: 0, matchCount: 0 });
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showBoostModal, setShowBoostModal] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState<any>(null);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const interviewScrollRef = useRef<HTMLDivElement>(null);

  const [locationName, setLocationName] = useState("São Paulo, SP");

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          // simple reverse geocoding fallback
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json`);
          const data = await res.json();
          if(data && data.address) {
            const city = data.address.city || data.address.town || data.address.village;
            const state = data.address.state;
            if(city && state) setLocationName(`${city}, ${state}`);
          }
        } catch(e) {}
      });
    }
  }, []);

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
      
      return () => { unsubPending(); unsubMatches(); };
    }
  }, [user, userType]);

  useEffect(() => {
    const q = query(collection(db, "users"), where("userType", "==", "pro"), limit(50));
    const unsub = onSnapshot(q, (snapshot) => {
      const pros: any[] = [];
      snapshot.forEach(doc => { 
        if (!doc.data().isAI) pros.push({ id: doc.id, ...doc.data() });
      });
      setProfessionals([...STATIC_AI_PROS, ...pros]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) {
          const ud = snap.data();
          setUser({ ...u, ...ud });
          if (!ud.userType) {
            setScreen("boarding"); setBoardStep(0);
          } else {
            setUserType(ud.userType);
            setUserPhotos(ud.proData?.photos || [ud.photoURL] || []);
            setScreen("app");
          }
        } else {
          await setDoc(doc(db, "users", u.uid), { uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL, createdAt: serverTimestamp() });
          setUser({ uid: u.uid, name: u.displayName, email: u.email, photoURL: u.photoURL });
          setScreen("boarding"); setBoardStep(0);
        }
      } else {
        setUser(null);
        setTimeout(() => setScreen("landing"), 2000);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (boardStep === 2 && interviewMsgs.length === 0) {
      // Start interview
      setIsBotTyping(true);
      setTimeout(() => {
        setIsBotTyping(false);
        setInterviewMsgs([{ text: "Olá! 👋 Vou te ajudar a criar seu perfil.", isBot: true }]);
        setTimeout(() => {
          setIsBotTyping(true);
          setTimeout(() => {
            setIsBotTyping(false);
            setInterviewMsgs(prev => [...prev, { text: QUESTIONS[userType!][0].q, isBot: true }]);
          }, 800);
        }, 500);
      }, 500);
    }
  }, [boardStep]);

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages]);

  useEffect(() => {
    if (interviewScrollRef.current) interviewScrollRef.current.scrollTop = interviewScrollRef.current.scrollHeight;
  }, [interviewMsgs, isBotTyping]);

  useEffect(() => {
    if (!activeChat || !user) return;
    const chatId = user.uid < activeChat.id ? `${user.uid}_${activeChat.id}` : `${activeChat.id}_${user.uid}`;
    const q = query(collection(db, "chats", chatId, "messages"));
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs: any[] = [];
      snapshot.forEach(doc => msgs.push({ id: doc.id, ...doc.data() }));
      msgs.sort((a, b) => a.createdAt - b.createdAt);
      setChatMessages(msgs);
    });
    return unsub;
  }, [activeChat, user]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        let { width, height } = img;
        if (width > 1200) { height *= 1200 / width; width = 1200; }
        canvas.width = width; canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    if (e.target.files && e.target.files[0]) {
      const b64 = await compressImage(e.target.files[0]);
      setUserPhotos(prev => {
        const n = [...prev];
        n[index] = b64;
        return n;
      });
    }
  };

  const loginGoogle = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); } 
    catch (e) {}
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
    const pData: any = { userType };
    if (tempProfile.name) pData.name = tempProfile.name;
    if (userType === "pro") {
      pData.proData = { experience: tempProfile.exp || "", photos: userPhotos };
      pData.role = tempProfile.role || "Profissional";
      pData.bio = tempProfile.bio || "";
      pData.rating = "5.0";
      pData.compat = 99;
      pData.distance = "1km";
      if(userPhotos.length > 0) pData.img = userPhotos[0];
    } else {
      if(userPhotos.length > 0) pData.photoURL = userPhotos[0];
    }
    
    try {
      await updateDoc(doc(db, "users", user.uid), pData);
      setUser({ ...user, ...pData });
    } catch(e) {}
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    setTimeout(() => { setScreen("app"); }, 2000);
  };

  const feedList = useMemo(() => professionals.filter(p => {
    if (p.id === user?.uid) return false;
    if (swipedIds.has(p.id)) return false;
    if (filterCategory && !p.tags?.includes(filterCategory)) return false;
    if (searchQuery && !p.name?.toLowerCase().includes(searchQuery.toLowerCase()) && !p.role?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }), [professionals, user?.uid, swipedIds, filterCategory, searchQuery]);

  const handleSwipe = async (dir: "left"|"right", targetUser: any) => {
    setSwipedIds(prev => new Set(prev).add(targetUser.id));
    setStats(prev => ({ ...prev, swipes: (prev.swipes || 0) + 1 }));
    if (dir === "right") {
      const likeId = userType === 'client' ? `${user.uid}_${targetUser.id}` : `${targetUser.id}_${user.uid}`;
      try {
        await setDoc(doc(db, "likes", likeId), {
          fromId: userType === 'client' ? user.uid : targetUser.id,
          fromName: userType === 'client' ? (user.name || "Cliente") : (targetUser.name || "Cliente"),
          fromImg: userType === 'client' ? (userPhotos[0] || user.photoURL || "") : (targetUser.photoURL || ""),
          toId: userType === 'client' ? targetUser.id : user.uid,
          toName: userType === 'client' ? (targetUser.name || "Profissional") : (user.name || "Profissional"),
          toImg: userType === 'client' ? (targetUser.photoURL || targetUser.img || "") : (userPhotos[0] || user.photoURL || ""),
          isAI: targetUser.isAI || false,
          role: targetUser.role || user.role || "",
          bio: targetUser.bio || "",
          status: "accepted", // Immediately match so they can chat!
          createdAt: serverTimestamp()
        });
      } catch(e) { console.error(e) }

      // Show match modal instantly
      setShowMatchModal(targetUser);
    }
  };

  const acceptRequest = async (req: any) => {
    try {
      await updateDoc(doc(db, "likes", req.id), { status: "accepted" });
      setShowMatchModal({ id: req.fromId, name: req.fromName, img: req.fromImg });
    } catch(e) {}
  };

  const rejectRequest = async (req: any) => {
    try {
      await deleteDoc(doc(db, "likes", req.id));
    } catch(e) {}
  };

  const sendChatMessage = async () => {
    const txt = chatInput.trim();
    if (!activeChat || !user || !txt) return;
    setChatInput("");
    try {
      const chatId = user.uid < activeChat.id ? `${user.uid}_${activeChat.id}` : `${activeChat.id}_${user.uid}`;
      await addDoc(collection(db, "chats", chatId, "messages"), { text: txt, senderId: user.uid, createdAt: Date.now() });

      if (activeChat.isAI) {
        setTimeout(async () => {
          try {
            const historyMsgs = [...chatMessages, { text: txt, senderId: user.uid }];
            const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: historyMsgs, professional: activeChat }) });
            const data = await res.json();
            if (data.text) {
               await addDoc(collection(db, "chats", chatId, "messages"), { text: data.text, senderId: activeChat.id, createdAt: Date.now() });
            }
          } catch(e) {}
        }, 500);
      }
    } catch(e: any) {
      alert("Erro ao enviar: " + e.message);
    }
  };

  return (
    <div style={{ maxWidth: 430, margin: "0 auto", height: "100vh", position: "relative", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <AnimatePresence mode="wait">
        {screen === "splash" && (
          <motion.div key="splash" exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
              <div style={{ fontSize: 72 }}>🔥</div>
            </motion.div>
            <h1 style={{ fontSize: 42, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginTop: 16 }}>Servix</h1>
          </motion.div>
        )}

        {screen === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: 24, justifyContent: "center" }}>
             <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
               <div style={{ fontSize: 72, marginBottom: 20, animation: "bounce 2s infinite" }}>🔥</div>
               <div style={{ fontSize: 42, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginBottom: 12, letterSpacing: -1 }}>Servix</div>
               <div style={{ fontSize: 15, color: "var(--t2)", lineHeight: 1.7, marginBottom: 40 }}>Conecte-se com os melhores profissionais ou ofereça seus serviços</div>
               <button onClick={loginGoogle} style={{ width: "100%", maxWidth: 300, padding: 16, borderRadius: 50, background: "#FFF", color: "var(--bg)", fontSize: 16, fontWeight: 800, border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
                 🏠 Entrar com Google
               </button>
             </div>
          </motion.div>
        )}

        {screen === "boarding" && (
          <motion.div key="boarding" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ position: "absolute", inset: 0, background: "var(--bg)", display: "flex", flexDirection: "column" }}>
            {boardStep === 0 && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: 24 }}>
                <div style={{ fontSize: 28, fontWeight: 900, marginBottom: 8, textAlign: "center" }}>Você é...</div>
                <div style={{ fontSize: 14, color: "var(--t2)", marginBottom: 32, textAlign: "center" }}>Escolha seu perfil inicial</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div className="type-card" onClick={() => { setUserType("client"); setBoardStep(2); }} style={{ background: "var(--bg3)", border: "2px solid var(--border)", borderRadius: 20, padding: 24, cursor: "pointer", transition: "all .2s" }}>
                    <div style={{ fontSize: 48, marginBottom: 12, textAlign: "center" }}>👤</div>
                    <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 6, textAlign: "center" }}>Cliente</div>
                    <div style={{ fontSize: 13, color: "var(--t2)", textAlign: "center" }}>Quero contratar profissionais</div>
                  </div>
                  <div className="type-card" onClick={() => { setUserType("pro"); setBoardStep(2); }} style={{ background: "var(--bg3)", border: "2px solid var(--border)", borderRadius: 20, padding: 24, cursor: "pointer", transition: "all .2s" }}>
                    <div style={{ fontSize: 48, marginBottom: 12, textAlign: "center" }}>⚡</div>
                    <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 6, textAlign: "center" }}>Profissional</div>
                    <div style={{ fontSize: 13, color: "var(--t2)", textAlign: "center" }}>Quero oferecer meus serviços</div>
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
                <div style={{ padding: 12, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input 
                      value={interviewInput} 
                      onChange={e => setInterviewInput(e.target.value)} 
                      onKeyDown={e => e.key === "Enter" && sendInterview()} 
                      placeholder="Digite sua resposta..." 
                      style={{ flex: 1, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 22, padding: "10px 16px", color: "#fff", fontSize: 14, outline: "none" }} 
                    />
                    <button onClick={sendInterview} style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--grad)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}><ChevronRight /></button>
                  </div>
                </div>
              </div>
            )}

            {boardStep === 3 && (
               <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "40px 24px" }}>
                 <div style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, textAlign: "center" }}>Adicione fotos</div>
                 <div style={{ fontSize: 14, color: "var(--t2)", marginBottom: 24, textAlign: "center" }}>{userType === "pro" ? "Fotos aumentam matches em 5x" : "Sua foto de perfil"}</div>
                 
                 <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 24 }}>
                   {[0, 1, 2, 3, 4, 5].slice(0, userType === "pro" ? 6 : 1).map((i) => (
                      <label key={i} className={`photo-slot ${userPhotos[i] ? "filled" : ""}`}>
                        {userPhotos[i] ? (
                          <>
                          <img src={userPhotos[i]} alt="" loading="lazy" decoding="async" />
                           <div onClick={(e) => { e.preventDefault(); const n=[...userPhotos]; n[i]=""; setUserPhotos(n); }} style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.7)", borderRadius: "50%", color: "#FFF", padding: 4, cursor: "pointer" }}><X size={14} /></div>
                          </>
                        ) : (
                          <>
                            {i >= (userType === 'pro' ? 2 : 1) ? (
                               <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🔒<span style={{ fontSize: 10, marginTop: 4 }}>Premium</span></div>
                            ) : (
                               <span>📷</span>
                            )}
                            <input type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleImageUpload(e, i)} disabled={i >= (userType === 'pro' ? 2 : 1)} />
                          </>
                        )}
                      </label>
                   ))}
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
            
            <div className="topbar">
              <div className="tic" onClick={() => setShowLocationModal(true)}><MapPin size={18} /></div>
              <div className="logo">{locationName}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <div className="tic" onClick={() => setShowFilterPanel(true)}><Search size={18} /></div>
              </div>
            </div>

            {showAdminPanel && <AdminPanel onClose={() => setShowAdminPanel(false)} />}
            {showLocationModal && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
                <div style={{ background: "var(--bg)", width: "100%", borderRadius: 24, padding: 24 }}>
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 16 }}>Atualizar Localização</h3>
                  <input value={locationName} onChange={e => setLocationName(e.target.value)} style={{ width: "100%", border: "1px solid var(--border)", background: "var(--bg3)", color: "#FFF", borderRadius: 12, padding: "12px 16px", marginBottom: 16, outline: "none" }} />
                  <div style={{ display: "flex", gap: 12 }}>
                    <button onClick={() => setShowLocationModal(false)} style={{ flex: 1, padding: 12, borderRadius: 12, background: "var(--bg3)", color: "#FFF", border: "none" }}>Cancelar</button>
                    <button onClick={() => setShowLocationModal(false)} style={{ flex: 1, padding: 12, borderRadius: 12, background: "var(--grad)", color: "#FFF", border: "none", fontWeight: 800 }}>Salvar</button>
                  </div>
                </div>
              </div>
            )}
            {showBoostModal && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={() => setShowBoostModal(false)}>
                <div style={{ background: "var(--bg)", width: "100%", borderRadius: 24, padding: 32, textAlign: "center" }} onClick={e => e.stopPropagation()}>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>⚡</div>
                  <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>Boost Ativado!</h3>
                  <p style={{ color: "var(--t2)", marginBottom: 24 }}>Seu perfil será visto em primeiro lugar pelos próximos 30 minutos na sua região.</p>
                  <button onClick={() => setShowBoostModal(false)} style={{ width: "100%", padding: 16, borderRadius: 16, background: "var(--grad)", color: "#FFF", border: "none", fontWeight: 900, fontSize: 16 }}>Entendido!</button>
                </div>
              </div>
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
                         return <Card key={pro.id} pro={pro} isTop={isTop} index={index} arrLength={arr.length} onSwipe={handleSwipe} />
                      })}
                    </AnimatePresence>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, padding: "16px 0 10px" }}>
                    <button className="abtn sm" style={{ color: "#FFD700" }} onClick={() => feedList.length > 0 && handleSwipe("right", feedList[0])}><Star size={20} /></button>
                    <button className="abtn lg abn" onClick={() => feedList.length > 0 && handleSwipe("left", feedList[0])}><X size={32} color="#FFF" /></button>
                    <button className="abtn lg abl" onClick={() => feedList.length > 0 && handleSwipe("right", feedList[0])}><Flame size={32} color="#FFF" /></button>
                    <button className="abtn sm" style={{ color: "#00BCD4" }} onClick={() => setShowBoostModal(true)}><Sparkles size={20} /></button>
                  </div>
                </div>
              )}

              {tab === "matches" && (
                <div style={{ flex: 1, overflowY: "auto" }}>
                  {pendingRequests.length > 0 && userType === 'pro' && (
                    <div style={{ padding: 16 }}>
                      <h4 style={{ fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t2)", marginBottom: 16 }}>Solicitações Pendentes</h4>
                      {pendingRequests.map(req => (
                        <div key={req.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, background: "var(--bg3)", padding: 12, borderRadius: 16 }}>
                          <img src={req.fromImg || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" loading="lazy" decoding="async" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 16, fontWeight: 800 }}>{req.fromName}</div>
                            <div style={{ fontSize: 12, color: "var(--t2)" }}>Quer contratar você</div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => rejectRequest(req)} style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--bg2)", color: "var(--t2)", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={16} /></button>
                            <button onClick={() => acceptRequest(req)} style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--green)", color: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}><Check size={16} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {myMatches.length === 0 ? (
                    <div style={{ padding: 40, textAlign: "center" }}>
                      <div style={{ fontSize: 60, marginBottom: 16 }}>💬</div>
                      <h3 style={{ fontSize: 20, fontWeight: 800 }}>Nenhum match ainda</h3>
                      <p style={{ color: "var(--t2)", fontSize: 14 }}>{userType === 'client' ? "Continue curtindo para encontrar profissionais!" : "Aguarde novas solicitações."}</p>
                    </div>
                  ) : (
                    <div>
                      {myMatches.length > 0 && <h4 style={{ padding: "16px 16px 0", fontSize: 13, fontWeight: 900, textTransform: "uppercase", color: "var(--t2)" }}>Suas Conexões</h4>}
                      {myMatches.map(m => (
                        <div key={m.matchId} onClick={() => setActiveChat(m)} style={{ padding: 16, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
                          <div style={{ width: 56, height: 56, borderRadius: "50%", overflow: "hidden", border: "2px solid var(--tinder-red)" }}>
                            <img src={m.img || m.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 16, fontWeight: 800 }}>{m.name}</div>
                            <div style={{ fontSize: 13, color: "var(--t2)" }}>Nova conexão! Envie uma mensagem.</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === "profile" && (
                <div style={{ flex: 1, overflowY: "auto", padding: 24, textAlign: "center" }}>
                  <div style={{ width: 100, height: 100, borderRadius: "50%", margin: "0 auto 16px", background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, border: "3px solid var(--tinder-red)", overflow: "hidden" }}>
                    {userPhotos[0] || user?.photoURL ? <img src={userPhotos[0] || user.photoURL} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : "👤"}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 4 }}>{user?.name}</div>
                  <div style={{ fontSize: 14, color: "var(--t2)", marginBottom: 16 }}>{user?.role || (userType === 'pro' ? 'Profissional' : 'Cliente')} • {locationName}</div>

                  {userType === 'pro' && (
                    <div style={{ background: "var(--bg3)", borderRadius: 16, padding: "16px", marginBottom: 24, textAlign: "left" }}>
                      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8 }}>Minha Biografia</div>
                      <div style={{ fontSize: 13, color: "var(--t2)", lineHeight: 1.6 }}>{user?.bio || user?.proData?.bio || "Nenhuma biografia informada."}</div>
                    </div>
                  )}

                  <div style={{ display: "flex", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", padding: "16px 0", marginBottom: 24 }}>
                    <div style={{ flex: 1, borderRight: "1px solid var(--border)" }}>
                      <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>{stats.swipes}</div>
                      <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Swipes</div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 22, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>{stats.matchCount}</div>
                      <div style={{ fontSize: 10, color: "var(--t3)", fontWeight: 700, textTransform: "uppercase" }}>Matches</div>
                    </div>
                  </div>

                  <button onClick={() => setShowAdminPanel(true)} style={{ width: "100%", padding: 16, borderRadius: 14, background: "var(--bg3)", color: "#FFF", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 16 }}>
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
                <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--bg2)", zIndex: 150, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: "24px", display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                    <h3 style={{ fontSize: 20, fontWeight: 900 }}>Radar de Profissionais</h3>
                    <button onClick={() => setShowFilterPanel(false)} style={{ background: "transparent", color: "var(--t2)" }}><X size={24} /></button>
                  </div>
                  
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Buscar por nome ou profissão</div>
                    <div style={{ position: "relative" }}>
                      <Search size={18} style={{ position: "absolute", left: 16, top: 14, color: "var(--t2)" }} />
                      <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Ex: Eletricista, Encanador" style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: "12px 16px 12px 44px", color: "#FFF", fontSize: 15, outline: "none" }} />
                    </div>
                  </div>

                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Filtro Rápido</div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      {["Hidráulica", "Elétrica", "Limpeza", "Frete", "Reformas", "Beleza"].map(cat => (
                        <div key={cat} onClick={() => setFilterCategory(filterCategory === cat ? "" : cat)} style={{ padding: "8px 16px", borderRadius: 20, border: `2px solid ${filterCategory === cat ? 'var(--tinder-red)' : 'var(--border)'}`, background: filterCategory === cat ? 'rgba(254,60,114,0.1)' : 'transparent', color: filterCategory === cat ? 'var(--tinder-red)' : 'var(--t2)', fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                          {cat}
                        </div>
                      ))}
                    </div>
                  </div>

                  <button onClick={() => setShowFilterPanel(false)} style={{ width: "100%", padding: 16, borderRadius: 16, background: "var(--grad)", color: "#fff", fontSize: 16, fontWeight: 900, marginTop: "auto" }}>Aplicar Filtros</button>
                </motion.div>
              )}
            </AnimatePresence>
            
            <nav style={{ display: "flex", background: "var(--bg)", borderTop: "1px solid var(--border)", padding: "8px 0 16px" }}>
              <div className={`ni ${tab === 'discover' ? 'active' : ''}`} onClick={() => setTab("discover")}><Flame size={24} /><span style={{ fontSize: 10, fontWeight: 600 }}>Descobrir</span></div>
              <div className={`ni ${tab === 'matches' ? 'active' : ''}`} onClick={() => setTab("matches")} style={{ position: "relative" }}><MessageCircle size={24} />{myMatches.length > 0 && <span className="nbdg">{myMatches.length}</span>}<span style={{ fontSize: 10, fontWeight: 600 }}>Matches</span></div>
              <div className={`ni ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab("profile")}><User size={24} /><span style={{ fontSize: 10, fontWeight: 600 }}>Perfil</span></div>
            </nav>

            {/* Match Modal */}
            <AnimatePresence>
              {showMatchModal && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.9)", zIndex: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
                   <div style={{ fontSize: 60, marginBottom: 8 }}>🎉</div>
                   <div style={{ fontSize: 44, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginBottom: 8 }}>É um Match!</div>
                   <div style={{ fontSize: 16, color: "rgba(255,255,255,0.8)", marginBottom: 32 }}>Você e {showMatchModal.name} se curtiram.</div>
                   <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 40 }}>
                     <div className="mav" style={{ borderColor: "var(--blue)" }}><img src={userPhotos[0] || user?.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} loading="lazy" decoding="async" alt="" /></div>
                     <div style={{ fontSize: 32 }}>❤️</div>
                     <div className="mav" style={{ borderColor: "var(--tinder-red)" }}><img src={showMatchModal.img || showMatchModal.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} loading="lazy" decoding="async" alt="" /></div>
                   </div>
                   <button className="mbtn" onClick={() => { setActiveChat(showMatchModal); setTab("matches"); setShowMatchModal(null); }}>💬 Enviar mensagem</button>
                   <button onClick={() => setShowMatchModal(null)} style={{ background: "transparent", color: "var(--t2)", padding: 16, border: "none" }}>Continuar deslizando</button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Chat Modal */}
            <AnimatePresence>
              {activeChat && (
                <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} style={{ position: "absolute", inset: 0, background: "var(--bg)", zIndex: 150, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", alignItems: "center", padding: "16px", borderBottom: "1px solid var(--border)", background: "var(--bg3)", gap: 12 }}>
                    <button onClick={() => setActiveChat(null)} style={{ background: "transparent", color: "var(--text)", padding: 4 }}><ChevronRight style={{ transform: "rotate(180deg)" }} /></button>
                    <img src={activeChat.img || activeChat.photoURL} alt="" loading="lazy" decoding="async" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800 }}>{activeChat.name}</div>
                      <div style={{ fontSize: 11, color: "var(--green)" }}>● Online</div>
                    </div>
                  </div>
                  <div ref={chatScrollRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ textAlign: "center", color: "var(--t2)", fontSize: 12, marginBottom: 16 }}>Você deu match com {activeChat.name}!</div>
                    {chatMessages.map(m => (
                       <div key={m.id} className={`bw ${m.senderId === user?.uid ? "me" : "them"}`}>
                         <div className={`bubble ${m.senderId === user?.uid ? "me" : "them"}`}>{m.text}</div>
                       </div>
                    ))}
                  </div>
                  <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", gap: 10, background: "var(--bg)" }}>
                    <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Escreva algo..." onKeyDown={(e) => { if (e.key === 'Enter') { sendChatMessage(); } }} style={{ flex: 1, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 24, padding: "12px 16px", color: "#FFF", outline: "none" }} />
                    <button onClick={sendChatMessage} style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--grad)", border: "none", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronRight /></button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Card({ pro, isTop, index, arrLength, onSwipe }: any) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-15, 15]);
  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, -20], [1, 0]);

  const scale = isTop ? 1 : 0.94 - (arrLength - 1 - index) * 0.03;
  const yOffset = isTop ? 0 : (arrLength - 1 - index) * 12;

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
    >
      <div className="cphoto">
        <img src={pro.img || pro.photoURL || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format"} alt="" loading={isTop ? "eager" : "lazy"} fetchPriority={isTop ? "high" : "auto"} decoding="async" />
        <div className="cgrad"></div>
        {pro.online && <div className="clive">● Online</div>}
        <div className="ccompat">⚡ {pro.compat || 90}%</div>
        
        {isTop && <motion.div className="stamp sl" style={{ opacity: likeOpacity }}>CURTIR</motion.div>}
        {isTop && <motion.div className="stamp sn" style={{ opacity: nopeOpacity }}>NOPE</motion.div>}
        
        <div style={{ position: "absolute", bottom: 16, left: 16, right: 16, zIndex: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
             {(pro.tags || []).slice(0, 3).map((t: string) => <span key={t} style={{ background: "rgba(255,255,255,0.25)", backdropFilter: "blur(4px)", padding: "2px 8px", borderRadius: 12, fontSize: 10, fontWeight: 700 }}>{t}</span>)}
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 900, marginBottom: 0 }}>{pro.name}</h2>
          <div style={{ fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", gap: 4 }}><Wrench size={14} /> {pro.role || "Profissional"}</div>
        </div>
      </div>
      <div className="cinfo hide-scrollbar">
        <div style={{ display: "flex", gap: 12, color: "var(--t2)", fontSize: 13, marginBottom: 16, fontWeight: 600 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Star size={14} color="#FFD700" /> {pro.rating || "5.0"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={14} /> {pro.distance || "5km"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Wrench size={14} /> {pro.proData?.experience || "5 anos"}</span>
        </div>
        <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 6 }}>Sobre mim</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.6, marginBottom: 16 }}>{pro.bio || "Ofereço serviços de qualidade com garantia de satisfação. Entre em contato!"}</div>
        
        <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: "12px", border: "1px solid var(--border)" }}>
           <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}><MessageCircle size={14} color="var(--tinder-pink)" /> Última Avaliação</div>
           <div style={{ display: "flex", gap: 2, marginBottom: 4 }}><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /><Star size={12} fill="#FFD700" color="#FFD700" /></div>
           <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontStyle: "italic" }}>"Excelente atendimento! Muito profissional e rápido. Recomendo muito!"</div>
           <div style={{ fontSize: 10, color: "var(--t3)", marginTop: 6 }}>— Carlos (Cliente)</div>
        </div>
      </div>
    </motion.div>
  );
}

function AdminPanel({ onClose }: { onClose: () => void }) {
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allLikes, setAllLikes] = useState<any[]>([]);
  
  useEffect(() => {
    getDocs(query(collection(db, "users"), limit(200))).then(snap => {
      setAllUsers(snap.docs.map(d => ({id: d.id, ...d.data()})));
    }).catch(e => console.error(e));
    getDocs(query(collection(db, "likes"), limit(500))).then(snap => {
      setAllLikes(snap.docs.map(d => ({id: d.id, ...d.data()})));
    }).catch(e => console.error(e));
  }, []);

  const deleteU = async (id: string) => {
    try {
      await deleteDoc(doc(db, "users", id));
      setAllUsers(prev => prev.filter(u => u.id !== id));
    } catch(e) { }
  }

  return (
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} style={{ position: "absolute", inset: 0, background: "var(--bg)", zIndex: 300, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: 16, display: "flex", alignItems: "center", borderBottom: "1px solid var(--border)", background: "var(--bg3)" }}>
        <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#FFF", fontSize: 24, padding: "0 16px 0 0" }}>←</button>
        <h2 style={{ fontSize: 18, fontWeight: 800 }}>Painel Admin</h2>
      </div>
      <div style={{ flex: 1, padding: 16, overflowY: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
          <div style={{ background: "var(--bg3)", padding: 16, borderRadius: 16 }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{allUsers.length}</div>
            <div style={{ fontSize: 12, color: "var(--t2)" }}>Usuários Totais</div>
          </div>
          <div style={{ background: "var(--bg3)", padding: 16, borderRadius: 16 }}>
            <div style={{ fontSize: 24, fontWeight: 900 }}>{allLikes.length}</div>
            <div style={{ fontSize: 12, color: "var(--t2)" }}>Curtidas / Matches</div>
          </div>
        </div>
        <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>Últimos Usuários</h3>
        {allUsers.map((u, i) => (
          <div key={i} style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12 }}>
            <img src={u.photoURL || u.img || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} loading="lazy" decoding="async" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
            <div style={{ flex: 1, overflow: "hidden" }}>
              <div style={{ fontSize: 14, fontWeight: 800, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{u.name}</div>
              <div style={{ fontSize: 12, color: "var(--t2)" }}>{u.email} • {u.userType}</div>
            </div>
            <button onClick={() => deleteU(u.id)} style={{ background: "var(--bg2)", color: "var(--tinder-red)", border: "none", borderRadius: 8, padding: 8, marginLeft: "auto" }}><Trash size={16} /></button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
