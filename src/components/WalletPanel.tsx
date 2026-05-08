import React, { useState } from "react";
import { motion } from "motion/react";
import { Sparkles, X, Award, Check } from "lucide-react";
import confetti from "canvas-confetti";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

export default function WalletPanel({ user, userType, onClose }: { user: any, userType: string, onClose: () => void }) {
  const [loading, setLoading] = useState(false);

  const subscribe = async (planName: string) => {
    if (!user) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, "users", user.uid), { plan: planName });
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#FFD700', '#FFA500'] });
      alert(`Você agora é ${planName === 'pro' ? 'Pro' : planName === 'prime' ? 'Prime' : 'Essencial'}!`);
      onClose();
    } catch (e: any) {
      alert("Erro ao assinar: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} style={{ position: "absolute", inset: 0, background: "var(--bg)", zIndex: 300, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "20px 24px", display: "flex", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", background: "var(--bg2)" }}>
        <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#FFF", display: "flex", alignItems: "center", padding: 0 }}><X size={24} /></button>
        <h2 style={{ fontSize: 18, fontWeight: 800, marginLeft: 16, fontFamily: "Outfit" }}>Assinaturas e Benefícios</h2>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {userType === "pro" ? (
           <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 40 }}>
             
             {/* Plano Gratuito */}
             <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: 24, position: "relative" }}>
               <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, color: "var(--t2)", fontFamily: "Outfit" }}>Servix Gratuito</h3>
               <p style={{ fontSize: 14, color: "var(--t3)", marginBottom: 24, lineHeight: 1.5 }}>
                 O básico para você começar no aplicativo.
               </p>
               <div style={{ display: "flex", flexDirection: "column", gap: 12, textAlign: "left", marginBottom: 24 }}>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, color: "var(--t2)" }}><Check size={16} color="var(--t3)" /> 1 foto no portfólio</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, color: "var(--t2)" }}><Check size={16} color="var(--t3)" /> Dados básicos de contato</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, color: "var(--t2)" }}><Check size={16} color="var(--t3)" /> Até 1 avaliação de clientes</div>
               </div>
               <div style={{ fontSize: 28, fontWeight: 900, color: "var(--t2)", fontFamily: "Outfit" }}>R$ 0,00 <span style={{ fontSize: 14, color: "var(--t3)", fontWeight: 700 }}>/mês</span></div>
             </div>

             {/* Plano Básico */}
             <div style={{ background: "var(--bg3)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 24, padding: 24, position: "relative" }}>
               <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, color: "#fff", fontFamily: "Outfit" }}>Servix Essencial</h3>
               <p style={{ fontSize: 14, color: "var(--t2)", marginBottom: 24, lineHeight: 1.5 }}>
                 Para quem está começando e quer um perfil mais atrativo.
               </p>
               <div style={{ display: "flex", flexDirection: "column", gap: 12, textAlign: "left", marginBottom: 24 }}>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13 }}><Check size={16} color="var(--green)" /> Até 3 fotos no portfólio</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13 }}><Check size={16} color="var(--green)" /> Inclua mais detalhes no perfil</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13 }}><Check size={16} color="var(--green)" /> Leve prioridade nas buscas</div>
               </div>
               <div style={{ fontSize: 28, fontWeight: 900, marginBottom: 20, fontFamily: "Outfit" }}>R$ 9,90 <span style={{ fontSize: 14, color: "var(--t2)", fontWeight: 700 }}>/mês</span></div>
               <button onClick={() => subscribe('essencial')} disabled={loading || user?.plan === 'essencial'} style={{ width: "100%", padding: 14, borderRadius: 16, background: "rgba(255,255,255,0.1)", color: "#FFF", fontWeight: 800, fontSize: 16, border: "none", opacity: (loading || user?.plan === 'essencial') ? 0.5 : 1 }}>{user?.plan === 'essencial' ? 'Seu Plano Atual' : 'Assinar Essencial'}</button>
             </div>

             {/* Plano Premium */}
             <div style={{ background: "linear-gradient(180deg, rgba(255,215,0,0.1) 0%, rgba(255,215,0,0) 100%)", border: "1px solid rgba(255,215,0,0.3)", borderRadius: 24, padding: 32, textAlign: "center", position: "relative" }}>
               <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: "#FFD700", color: "#000", padding: "4px 12px", borderRadius: 12, fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "1px" }}>Recomendado</div>
               <div style={{ background: "#FFD700", width: 64, height: 64, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "16px auto 24px", boxShadow: "0 10px 40px rgba(255,215,0,0.4)" }}>
                 <Award size={32} color="#000" />
               </div>
               <h3 style={{ fontSize: 28, fontWeight: 900, marginBottom: 12, color: "#FFD700", fontFamily: "Outfit" }}>Servix Pro</h3>
               <p style={{ fontSize: 15, color: "var(--t2)", marginBottom: 32, lineHeight: 1.6 }}>
                 Acesso a tudo que você precisa para dominar sua região.
               </p>
               <div style={{ display: "flex", flexDirection: "column", gap: 16, textAlign: "left", marginBottom: 32 }}>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="#FFD700" /> Até 5 fotos no portfólio</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="#FFD700" /> 5 Boosts mensais (Apareça muito mais)</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="#FFD700" /> Links para redes sociais (LinkedIn, etc)</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="#FFD700" /> Atendimento prioritário e suporte MVP</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="#FFD700" /> Acesso ao sistema <strong style={{ color: "#FFF" }}>SOS Urgências</strong></div>
               </div>
               <div style={{ fontSize: 36, fontWeight: 900, marginBottom: 24, fontFamily: "Outfit" }}>R$ 29,90 <span style={{ fontSize: 16, color: "var(--t2)", fontWeight: 700 }}>/mês</span></div>
               <button onClick={() => subscribe('pro')} disabled={loading || user?.plan === 'pro'} style={{ width: "100%", padding: 20, borderRadius: 16, background: "#FFD700", color: "#000", fontWeight: 900, fontSize: 18, boxShadow: "0 10px 30px rgba(255,215,0,0.4)", border: "none", opacity: (loading || user?.plan === 'pro') ? 0.5 : 1 }}>{user?.plan === 'pro' ? 'Seu Plano Atual' : 'Assinar Pro'}</button>
             </div>
           </div>
        ) : (
           <div style={{ background: "linear-gradient(180deg, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0) 100%)", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 24, padding: 32, textAlign: "center" }}>
             <div style={{ background: "var(--blue)", width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", boxShadow: "0 10px 40px rgba(59,130,246,0.4)" }}>
               <Sparkles size={40} color="#FFF" />
             </div>
             <h3 style={{ fontSize: 28, fontWeight: 900, marginBottom: 12, color: "var(--blue)", fontFamily: "Outfit" }}>Servix Prime</h3>
             <p style={{ fontSize: 15, color: "var(--t2)", marginBottom: 32, lineHeight: 1.6 }}>
               Tenha a melhor experiência para encontrar profissionais qualificados e suporte dedicado.
             </p>
             <div style={{ display: "flex", flexDirection: "column", gap: 16, textAlign: "left", marginBottom: 32 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="var(--blue)" /> Selo de Cliente Verificado</div>
               <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="var(--blue)" /> Suporte VIP 24h dedicado</div>
               <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 15 }}><Check size={20} color="var(--blue)" /> Acesso antecipado aos melhores profissionais</div>
             </div>
             <div style={{ fontSize: 36, fontWeight: 900, marginBottom: 24, fontFamily: "Outfit" }}>R$ 19,90 <span style={{ fontSize: 16, color: "var(--t2)", fontWeight: 700 }}>/mês</span></div>
             <button onClick={() => subscribe('prime')} disabled={loading || user?.plan === 'prime'} style={{ width: "100%", padding: 20, borderRadius: 16, background: "var(--blue)", color: "#FFF", fontWeight: 900, fontSize: 18, boxShadow: "0 10px 30px rgba(59,130,246,0.4)", border: "none", opacity: (loading || user?.plan === 'prime') ? 0.5 : 1 }}>{user?.plan === 'prime' ? 'Seu Plano Atual' : 'Assinar Prime'}</button>
           </div>
        )}
      </div>
    </motion.div>
  );
}
