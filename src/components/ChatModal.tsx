import React, { useState, useEffect, useRef } from "react";
import { collection, query, orderBy, onSnapshot, doc, setDoc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";

export default function ChatModal({ business, onClose, user, isBusinessOwner }: any) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const endRef = useRef<any>(null);
  
  const chatId = isBusinessOwner ? `${business.id}_${user.id}` : `${business.id}_${auth.currentUser?.uid}`;

  useEffect(() => {
    const initChat = async () => {
      try {
        if (!isBusinessOwner) {
          const chatRef = doc(db, "chats", chatId);
          const snap = await getDoc(chatRef);
          if (!snap.exists()) {
             await setDoc(chatRef, {
               userId: auth.currentUser?.uid,
               businessId: business.id,
               participants: [auth.currentUser?.uid, business.ownerId],
               updatedAt: serverTimestamp(),
               latest: "Chat iniciado"
             });
          } else {
             if (snap.data().lastSenderId && snap.data().lastSenderId !== auth.currentUser?.uid) {
               await updateDoc(chatRef, { lastSenderId: "", updatedAt: serverTimestamp() });
             }
          }
        } else {
           const chatRef = doc(db, "chats", chatId);
           const snap = await getDoc(chatRef);
           if (snap.exists() && snap.data().lastSenderId && snap.data().lastSenderId !== auth.currentUser?.uid) {
               await updateDoc(chatRef, { lastSenderId: "", updatedAt: serverTimestamp() });
           }
        }
      } catch(e) {}
    };
    initChat();

    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    const unsub = onSnapshot(q, (snap) => {
       const msgs: any[] = [];
       snap.forEach(d => msgs.push({ ...d.data(), id: d.id }));
       setMessages(msgs);
       setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });
    return unsub;
  }, [chatId]);

  const send = async () => {
    if(!text.trim()) return;
    if(messages.length >= 10 && !isBusinessOwner) {
       alert("Limite de 10 mensagens atingido no chat.");
       return;
    }
    const txt = text.trim();
    setText("");
    const msgId = Date.now().toString();
    const senderRole = isBusinessOwner ? "biz" : "user";
    
    try {
      await setDoc(doc(db, "chats", chatId, "messages", msgId), {
         text: txt,
         sender: senderRole,
         senderId: auth.currentUser?.uid,
         createdAt: serverTimestamp()
      });
      await updateDoc(doc(db, "chats", chatId), {
         latest: txt,
         lastSenderId: auth.currentUser?.uid,
         updatedAt: serverTimestamp()
      });
    } catch(err: any) { alert("Erro ao enviar: " + err.message); }
  };

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#1F2937", zIndex: 9999, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #374151" }}>
         <h3 style={{ margin: 0, color: "#fff" }}>{isBusinessOwner ? "Chat com Cliente" : `Chat com ${business.name}`}</h3>
         <button onClick={onClose} style={{ background: "none", border: "none", color: "#9CA3AF", fontSize: 24, cursor: "pointer" }}>×</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
         {messages.map(m => {
           const isMe = m.senderId === auth.currentUser?.uid;
           return (
             <div key={m.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", background: isMe ? "#FB923C" : "#374151", color: isMe ? "#000" : "#fff", padding: "10px 14px", borderRadius: 16, maxWidth: "80%" }}>
               {m.text}
             </div>
           );
         })}
         {messages.length === 0 && <div style={{ textAlign: "center", color: "#9CA3AF" }}>Inicie a conversa! Limite de 10 mensagens.</div>}
         <div ref={endRef} />
      </div>
      <div style={{ padding: 20, borderTop: "1px solid #374151", display: "flex", gap: 8 }}>
         <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key === "Enter") send();}} placeholder={messages.length >= 10 && !isBusinessOwner ? "Limite atingido" : "Digite algo..."} style={{ flex: 1, padding: 16, borderRadius: 12, background: "#374151", border: "none", color: "#fff", outline: "none" }} disabled={messages.length >= 10 && !isBusinessOwner} />
         <button onClick={send} disabled={messages.length >= 10 && !isBusinessOwner} style={{ background: "#FB923C", color: "#000", border: "none", borderRadius: 12, padding: "0 20px", fontWeight: 700, cursor: "pointer", opacity: messages.length >= 10 && !isBusinessOwner ? 0.5 : 1 }}>Enviar</button>
      </div>
    </div>
  );
}
