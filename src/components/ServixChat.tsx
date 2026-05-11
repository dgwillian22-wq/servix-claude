import React, { useState, useEffect, useRef } from "react";
import { collection, query, orderBy, onSnapshot, doc, setDoc, addDoc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, ArrowLeft, FileText, Check, DollarSign, Star, MoreVertical, ShieldAlert, Trash2 } from "lucide-react";

export default function ServixChat({ activeChat, user, userType, onClose }: any) {
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteDesc, setQuoteDesc] = useState("");
  const chatScrollRef = useRef<HTMLDivElement>(null);
  
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewMsgId, setReviewMsgId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  const chatId = user.uid < activeChat.id ? `${user.uid}_${activeChat.id}` : `${activeChat.id}_${user.uid}`;

  useEffect(() => {
    if (!activeChat || !user) return;
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs: any[] = [];
      snapshot.forEach(doc => msgs.push({ id: doc.id, ...doc.data() }));
      setChatMessages(msgs);
    });
    return unsub;
  }, [activeChat, user, chatId]);

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages]);

  const sendChatMessage = async (customMsg?: any) => {
    const txt = chatInput.trim();
    if (!customMsg && (!activeChat || !user || !txt)) return;

    // Check message limits
    const limit = user.plan === "premium" ? 50 : user.plan === "pro" ? 20 : 10;
    const today = new Date().toISOString().split('T')[0];
    const msgsSent = user.lastMsgDate === today ? (user.msgsSentToday || 0) : 0;

    if (msgsSent >= limit) {
      alert(`Você atingiu o limite diário de ${limit} mensagens. Faça upgrade do plano para conversar mais!`);
      return;
    }

    if (!customMsg) setChatInput("");
    
    try {
      // update msg limit
      updateDoc(doc(db, "users", user.uid), {
        lastMsgDate: today,
        msgsSentToday: msgsSent + 1
      }).catch(()=>{});

      const chatRef = doc(db, "chats", chatId);
      const chatSnap = await getDoc(chatRef);
      if (!chatSnap.exists()) {
         await setDoc(chatRef, {
            participants: [user.uid, activeChat.id],
            createdAt: serverTimestamp()
         });
      }

      const msgData = customMsg || { text: txt, type: "text", senderId: user.uid, createdAt: serverTimestamp() };
      await addDoc(collection(db, "chats", chatId, "messages"), msgData);

      if (activeChat.isAI && !customMsg) {
        setTimeout(async () => {
          try {
            const historyMsgs = [...chatMessages, { text: txt, senderId: user.uid }];
            const res = await fetch("/api/ai-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: historyMsgs, professional: activeChat }) });
            const data = await res.json();
            if (data.text) {
               await addDoc(collection(db, "chats", chatId, "messages"), { text: data.text, type: "text", senderId: activeChat.id, createdAt: serverTimestamp() });
            }
          } catch(e: any) { console.error("AI Error:", e); }
        }, 500);
      }
    } catch(e: any) {
      alert("Erro ao enviar: " + e.message);
    }
  };

  const handleBlockUser = async () => {
    if (!window.confirm(`Tem certeza que deseja bloquear ${activeChat.name}? Esta ação não pode ser desfeita.`)) return;
    try {
      if (activeChat.matchId) {
        await updateDoc(doc(db, "likes", activeChat.matchId), { status: "blocked" });
      }
      onClose();
    } catch(e: any) {
      alert("Erro ao bloquear contato. Tente novamente.");
    }
  };

  const handleDeleteChat = async () => {
    if (!window.confirm("Tem certeza que deseja excluir esta conversa? O histórico será perdido.")) return;
    try {
      if (activeChat.matchId) {
        await updateDoc(doc(db, "likes", activeChat.matchId), { status: "deleted" });
      }
      onClose();
    } catch(e: any) {
      alert("Erro ao excluir conversa. Tente novamente.");
    }
  };

  const sendQuote = () => {
    const parsedPrice = parseFloat(quotePrice.replace(",", "."));
    if (!quoteDesc || isNaN(parsedPrice) || parsedPrice <= 0) return;
    sendChatMessage({
      type: "proposal",
      price: parsedPrice,
      text: quoteDesc,
      status: "pending",
      senderId: user.uid,
      createdAt: serverTimestamp()
    });
    setShowQuoteModal(false);
    setQuotePrice("");
    setQuoteDesc("");
  };

  const acceptQuote = async (msg: any) => {
    try {
      await updateDoc(doc(db, "chats", chatId, "messages", msg.id), { status: "accepted" });
      await addDoc(collection(db, "chats", chatId, "messages"), {
         type: "system",
         text: `Orçamento de R$ ${msg.price.toFixed(2)} aceito! O pagamento deve ser combinado diretamente entre vocês fora do aplicativo.`,
         createdAt: serverTimestamp()
      });
    } catch (e: any) {
      alert("Erro ao aceitar orçamento. Tente novamente.");
    }
  };

  const completeJob = async (msg: any) => {
    try {
      await updateDoc(doc(db, "chats", chatId, "messages", msg.id), { status: "completed" });
      await addDoc(collection(db, "chats", chatId, "messages"), {
         type: "system",
         text: `Serviço marcado como concluído. Obrigado por usar o Servix!`,
         createdAt: serverTimestamp()
      });
    } catch (e: any) {
      alert("Erro ao finalizar serviço. Tente novamente.");
    }
  };

  const submitReview = async () => {
    if (!reviewMsgId) return;
    try {
      await updateDoc(doc(db, "chats", chatId, "messages", reviewMsgId), { status: "reviewed" });
      const snap = await getDoc(doc(db, "users", activeChat.id));
      if (snap.exists()) {
         const ud = snap.data();
         const existingReviews: any[] = Array.isArray(ud.reviews) ? [...ud.reviews] : [];
         const newReview = {
           rating,
           text: reviewText,
           fromId: user.uid,
           fromName: user.name,
           createdAt: Date.now()
         };
         const newReviews = [...existingReviews, newReview];

         const totalStars = newReviews.reduce((acc: number, r: any) => acc + r.rating, 0);
         const avgRating = (totalStars / newReviews.length).toFixed(1);

         await updateDoc(doc(db, "users", activeChat.id), {
           reviews: newReviews,
           rating: avgRating,
           reviewCount: newReviews.length
         });
      }
      setShowReviewModal(false);
      setReviewText("");
      setRating(5);
    } catch (e: any) {
      alert("Erro ao enviar avaliação. Tente novamente.");
    }
  }

  return (
    <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} style={{ position: "absolute", inset: 0, background: "var(--bg)", zIndex: 300, display: "flex", flexDirection: "column" }}>
      <div className="glass-panel" style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 16, position: "relative" }}>
        <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#FFF", display: "flex", alignItems: "center" }}><ArrowLeft size={24} /></button>
        <img src={activeChat.img || activeChat.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" loading="lazy" decoding="async" style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--tinder-red)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "Outfit" }}>{activeChat.name}</div>
          {activeChat.isAI && <div style={{ fontSize: 12, color: "var(--t2)" }}>Assistente</div>}
        </div>

        {userType === "client" && (
          <button 
            onClick={() => setShowReviewModal(true)} 
            style={{ background: "rgba(255,183,0,0.15)", border: "1px solid rgba(255,183,0,0.3)", borderRadius: 12, padding: "8px 12px", color: "#FFB700", fontSize: 12, fontWeight: 800, display: "flex", alignItems: "center", gap: 6, marginRight: 8 }}
          >
            <Star size={14} fill="#FFB700" /> Avaliar
          </button>
        )}

        {userType === "pro" && (
          <button onClick={() => setShowQuoteModal(true)} style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 12, padding: "8px 12px", color: "#FFF", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
            <DollarSign size={14} /> Orçamento
          </button>
        )}
        <button onClick={() => setShowOptionsMenu(!showOptionsMenu)} style={{ background: "transparent", border: "none", color: "var(--t2)", display: "flex", alignItems: "center" }}><MoreVertical size={24} /></button>
        
        {showOptionsMenu && (
          <div style={{ position: "absolute", top: 60, right: 20, background: "var(--bg3)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 8, zIndex: 400, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", width: 220 }}>
            <button onClick={handleDeleteChat} style={{ width: "100%", padding: 12, background: "transparent", border: "none", color: "#FFF", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, textAlign: "left", borderRadius: 8 }} onMouseOver={e=>e.currentTarget.style.background="rgba(255,255,255,0.05)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
              <Trash2 size={16} /> Excluir Conversa
            </button>
            <button onClick={handleBlockUser} style={{ width: "100%", padding: 12, background: "transparent", border: "none", color: "var(--tinder-red)", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, textAlign: "left", borderRadius: 8 }} onMouseOver={e=>e.currentTarget.style.background="rgba(254,60,114,0.1)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
              <ShieldAlert size={16} /> Bloquear Contato
            </button>
          </div>
        )}
      </div>

      <div ref={chatScrollRef} className="hide-scrollbar" style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ textAlign: "center", fontSize: 12, color: "var(--t2)", marginBottom: 16 }}>
          As mensagens são criptografadas e seguras.
        </div>
        {chatMessages.map(m => {
          const isMe = m.senderId === user?.uid;
          if (m.type === "system") {
            return (
               <div key={m.id} style={{ alignSelf: "center", background: "rgba(255, 255, 255, 0.05)", padding: "8px 16px", borderRadius: 16, fontSize: 12, color: "var(--t2)", textAlign: "center", maxWidth: "80%" }}>
                 <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginBottom: 4 }}><Check size={12} color="var(--green)" /> Servix Automação</div>
                 {m.text}
               </div>
            )
          }

          if (m.type === "proposal") {
             return (
               <div key={m.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", background: "var(--bg3)", border: "1px solid var(--border)", padding: 16, borderRadius: 20, maxWidth: "80%", boxShadow: "0 10px 30px rgba(0,0,0,0.2)" }}>
                 <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "var(--tinder-red)", fontWeight: 800, fontSize: 14 }}><FileText size={16} /> ORÇAMENTO</div>
                 <div style={{ fontSize: 32, fontWeight: 900, fontFamily: "Outfit", background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent", marginBottom: 16 }}>
                   R$ {m.price?.toFixed(2)}
                 </div>
                 <div style={{ fontSize: 14, color: "var(--t2)", marginBottom: 16, lineHeight: 1.5 }}>
                   {m.text}
                 </div>
                 
                 {userType === "client" && m.status === "pending" && (
                   <button onClick={() => acceptQuote(m)} style={{ width: "100%", padding: 12, borderRadius: 12, background: "var(--grad)", color: "#FFF", fontWeight: 800, border: "none", boxShadow: "0 4px 12px rgba(254,60,114,0.3)" }}>
                     Aceitar Orçamento
                   </button>
                 )}
                 {m.status === "accepted" && (
                   <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,255,255,0.05)", textAlign: "center" }}>
                     <div style={{ color: "var(--green)", fontWeight: 800, fontSize: 14, marginBottom: 4 }}>Orçamento Aprovado</div>
                     {userType === "client" ? (
                       <button onClick={() => completeJob(m)} style={{ marginTop: 8, width: "100%", padding: 12, borderRadius: 12, background: "var(--blue)", color: "#FFF", fontWeight: 800, border: "none" }}>Marcar como Concluído</button>
                     ) : (
                       <div style={{ fontSize: 12, color: "var(--t2)", marginTop: 4 }}>Aguardando cliente finalizar</div>
                     )}
                   </div>
                 )}
                 {(m.status === "completed" || m.status === "reviewed") && (
                   <div style={{ padding: 12, borderRadius: 12, background: "rgba(255,255,255,0.05)", textAlign: "center" }}>
                     <div style={{ color: "var(--t2)", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>✅ Serviço concluído</div>
                     {userType === "client" && m.status === "completed" && (
                       <button onClick={() => { setReviewMsgId(m.id); setShowReviewModal(true); }} style={{ width: "100%", padding: 8, borderRadius: 8, background: "rgba(255,215,0,0.1)", color: "#FFD700", border: "1px solid rgba(255,215,0,0.3)", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Star size={14} /> Avaliar Profissional</button>
                     )}
                     {m.status === "reviewed" && <div style={{ fontSize: 12, color: "var(--t3)" }}>Avaliação enviada</div>}
                   </div>
                 )}
               </div>
             )
          }

          return (
             <div key={m.id} className={`bw ${isMe ? "me" : "them"}`} style={{ display: "flex", gap: 8, alignItems: "flex-end", flexDirection: isMe ? "row-reverse" : "row" }}>
               {!isMe && (
                  <img src={activeChat.img || activeChat.photoURL || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: "1px solid var(--tinder-red)", marginBottom: 4 }} />
               )}
               <div className={`bubble ${isMe ? "me" : "them"}`}>{m.text}</div>
             </div>
          )
        })}
      </div>

      <div className="glass-panel" style={{ padding: "16px", borderTop: "1px solid rgba(255,255,255,0.05)", display: "flex", gap: 12 }}>
        <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Escreva algo..." onKeyDown={(e) => { if (e.key === 'Enter') { sendChatMessage(); } }} style={{ flex: 1, background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: "12px 20px", color: "#FFF", outline: "none", fontSize: 16 }} />
        <button onClick={() => sendChatMessage()} style={{ width: 46, height: 46, borderRadius: "50%", background: "var(--grad)", border: "none", color: "#FFF", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(254,60,114,0.3)", opacity: chatInput.trim() ? 1 : 0.6, transform: chatInput.trim() ? "scale(1)" : "scale(0.9)", transition: "all 0.2s" }}><ChevronRight strokeWidth={3} /></button>
      </div>

      {/* Quote Modal */}
      <AnimatePresence>
        {showQuoteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 900, backdropFilter: "blur(4px)" }} onClick={() => setShowQuoteModal(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} onClick={e => e.stopPropagation()} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--bg2)", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, boxShadow: "0 -10px 40px rgba(0,0,0,0.5)" }}>
              <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20, fontFamily: "Outfit" }}>Criar Orçamento</h3>
              
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--t2)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px" }}>Valor Total (R$)</label>
                <input type="number" value={quotePrice} onChange={e => setQuotePrice(e.target.value)} placeholder="Ex: 500" style={{ width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)", padding: 16, borderRadius: 16, color: "#fff", fontSize: 16, outline: "none" }} />
              </div>
              
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--t2)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px" }}>Descrição do Serviço</label>
                <textarea value={quoteDesc} onChange={e => setQuoteDesc(e.target.value)} placeholder="O que está incluso neste valor?" style={{ width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)", padding: 16, borderRadius: 16, color: "#fff", fontSize: 16, outline: "none", minHeight: 100, resize: "none" }} />
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={() => setShowQuoteModal(false)} style={{ flex: 1, padding: 16, borderRadius: 16, background: "transparent", color: "var(--t2)", border: "1px solid var(--border)", fontWeight: 800 }}>Cancelar</button>
                <button onClick={sendQuote} style={{ flex: 2, padding: 16, borderRadius: 16, background: "var(--grad)", color: "#FFF", border: "none", fontWeight: 800, opacity: (quotePrice && quoteDesc) ? 1 : 0.5 }}>Enviar Proposta</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showReviewModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 900, backdropFilter: "blur(4px)" }} onClick={() => setShowReviewModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", background: "var(--bg2)", borderRadius: 24, padding: 24, boxShadow: "0 20px 60px rgba(0,0,0,0.5)", width: "calc(100% - 48px)", maxWidth: 400 }}>
              <h3 style={{ fontSize: 20, fontWeight: 900, marginBottom: 16, fontFamily: "Outfit", textAlign: "center" }}>Avaliar Profissional</h3>
              
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 24 }}>
                {[1, 2, 3, 4, 5].map(v => (
                   <button key={v} onClick={() => setRating(v)} style={{ background: "transparent", border: "none", padding: 0 }}>
                     <Star size={32} color={v <= rating ? "#FFD700" : "var(--t3)"} fill={v <= rating ? "#FFD700" : "transparent"} />
                   </button>
                ))}
              </div>
              
              <div style={{ marginBottom: 24 }}>
                <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Deixe um comentário sobre o serviço (opcional)..." style={{ width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.1)", padding: 16, borderRadius: 16, color: "#fff", fontSize: 14, outline: "none", minHeight: 100, resize: "none" }} />
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={submitReview} style={{ width: "100%", padding: 16, borderRadius: 16, background: "#FFD700", color: "#000", border: "none", fontWeight: 900, fontSize: 15 }}>Enviar Avaliação</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
