import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertCircle, X, Check, MapPin, Zap, ChevronDown } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

export default function SOSPanel({ user, onClose }: { user: any, onClose: () => void }) {
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const finalCategory = category === "Outros" ? customCategory.trim() : category;
    if (!desc.trim() || !finalCategory || !location.trim()) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "sos_requests"), {
        userId: user.uid,
        userName: user.name,
        userImg: user.photoURL || user.img || "",
        category: finalCategory,
        description: desc,
        location: location.trim(),
        budget: budget.trim(),
        status: "active",
        createdAt: serverTimestamp()
      });
      setSent(true);
    } catch (e: any) {
      alert("Erro ao enviar SOS: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 900, backdropFilter: "blur(8px)" }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
        <div style={{ background: "var(--bg2)", width: "100%", borderRadius: 28, padding: 32, textAlign: "center", border: "1px solid rgba(254,60,114,0.3)", boxShadow: "0 20px 60px rgba(254,60,114,0.2)" }} onClick={e => e.stopPropagation()}>
          {!sent ? (
            <>
              <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                <div style={{ background: "rgba(254,60,114,0.1)", width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
                  <AlertCircle size={40} color="var(--tinder-red)" />
                </div>
              </motion.div>
              <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12, fontFamily: "Outfit", color: "var(--tinder-red)" }}>SOS Urgência</h3>
              <p style={{ color: "var(--t2)", fontSize: 14, marginBottom: 24, lineHeight: 1.5 }}>
                Precisa de ajuda imediata? Profissionais prioritários da categoria selecionada receberão um alerta da sua solicitação para fazer orçamento.
              </p>
              
              <div style={{ textAlign: "left", marginBottom: 16 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Categoria do Problema</label>
                <div style={{ position: "relative" }}>
                   <select 
                     value={category} 
                     onChange={e => setCategory(e.target.value)} 
                     style={{ width: "100%", appearance: "none", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }}
                   >
                     <option value="" disabled>Selecione a categoria...</option>
                     <option value="Elétrica">Elétrica</option>
                     <option value="Hidráulica">Hidráulica</option>
                     <option value="Chaveiro">Chaveiro</option>
                     <option value="Desentupidora">Desentupidora</option>
                     <option value="Informática">Informática / TI</option>
                     <option value="Outros">Outros Profissionais</option>
                   </select>
                   <ChevronDown size={20} color="var(--t2)" style={{ position: "absolute", right: 16, top: 16, pointerEvents: "none" }} />
                </div>
              </div>

              {category === "Outros" && (
                <div style={{ textAlign: "left", marginBottom: 16 }}>
                  <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Qual Categoria?</label>
                  <input
                    value={customCategory}
                    onChange={e => setCustomCategory(e.target.value)}
                    placeholder="Digite a categoria do serviço"
                    style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }}
                  />
                </div>
              )}

              <div style={{ textAlign: "left", marginBottom: 16 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Localização (Bairro/Cidade) *</label>
                <input
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="Ex: Centro, Porto Alegre"
                  style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }}
                />
              </div>

              <div style={{ textAlign: "left", marginBottom: 16 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Orçamento Estimado (Opcional)</label>
                <input
                  value={budget}
                  onChange={e => setBudget(e.target.value)}
                  placeholder="Ex: R$ 150 - R$ 300"
                  style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }}
                />
              </div>

              <div style={{ textAlign: "left", marginBottom: 24 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Detalhes da Urgência</label>
                <textarea
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="Ex: Cano estourou na cozinha, preciso que venham arrumar..."
                  maxLength={500}
                  style={{ width: "100%", minHeight: 100, background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: 16, color: "#FFF", fontSize: 15, resize: "none", outline: "none" }}
                  onFocus={e => e.target.style.borderColor="var(--tinder-red)"}
                  onBlur={e => e.target.style.borderColor="rgba(255,255,255,0.1)"}
                />
                <div style={{ textAlign: "right", fontSize: 11, color: "var(--t3)", marginTop: 4 }}>{desc.length}/500</div>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={onClose} style={{ flex: 1, padding: 16, borderRadius: 100, background: "rgba(255,255,255,0.05)", color: "#FFF", border: "1px solid rgba(255,255,255,0.1)", fontWeight: 600 }}>Cancelar</button>
                <button onClick={handleSend} disabled={!desc.trim() || (category === 'Outros' ? !customCategory.trim() : !category) || loading} style={{ flex: 1, padding: 16, borderRadius: 100, background: "var(--tinder-red)", color: "#FFF", fontWeight: 800, border: "none", opacity: (!desc.trim() || (category === 'Outros' ? !customCategory.trim() : !category) || loading) ? 0.5 : 1 }}>
                  {loading ? "Enviando..." : "Emitir Alerta"}
                </button>
              </div>
            </>
          ) : (
            <>
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <div style={{ background: "var(--green)", width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px", boxShadow: "0 10px 30px rgba(0,255,0,0.3)" }}>
                  <Check size={40} color="#FFF" strokeWidth={3} />
                </div>
              </motion.div>
              <h3 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12, fontFamily: "Outfit", color: "#FFF" }}>SOS Enviado!</h3>
              <p style={{ color: "var(--t2)", fontSize: 14, marginBottom: 24, lineHeight: 1.5 }}>
                Os profissionais da categoria de {category === "Outros" ? customCategory : category} foram notificados para realizar orçamentos. Aguarde contato.
              </p>
              <button onClick={onClose} style={{ width: "100%", padding: 16, borderRadius: 100, background: "rgba(255,255,255,0.1)", color: "#FFF", border: "none", fontWeight: 800 }}>
                Fechar
              </button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
