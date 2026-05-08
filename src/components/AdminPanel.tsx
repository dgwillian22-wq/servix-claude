import React, { useState, useEffect } from "react";
import { collection, query, limit, getDocs, updateDoc, doc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Check, ShieldAlert, Zap, Users, RefreshCw } from "lucide-react";

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allLikes, setAllLikes] = useState<any[]>([]);
  const [allSos, setAllSos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const snapUsers = await getDocs(query(collection(db, "users"), limit(500)));
      setAllUsers(snapUsers.docs.map(d => ({id: d.id, ...d.data()})));
      
      const snapLikes = await getDocs(query(collection(db, "likes"), limit(1000)));
      setAllLikes(snapLikes.docs.map(d => ({id: d.id, ...d.data()})));

      const snapSos = await getDocs(query(collection(db, "sos_requests"), limit(500)));
      setAllSos(snapSos.docs.map(d => ({id: d.id, ...d.data()})));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChangePlan = async (userId: string, newPlan: string) => {
    setUpdatingId(userId);
    try {
      await updateDoc(doc(db, "users", userId), { plan: newPlan });
      setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, plan: newPlan } : u));
    } catch (e: any) {
      alert("Erro ao alterar plano: " + e.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const clientUsers = allUsers.filter(u => u.userType === "client");
  const proUsers = allUsers.filter(u => u.userType === "pro");
  const totalMatches = allLikes.filter(l => l.status === "accepted").length;

  return (
    <div style={{ position: "fixed", inset: 0, background: "var(--bg)", zIndex: 9999, overflowY: "auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
        <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900, background: "var(--grad)", WebkitBackgroundClip: "text", color: "transparent" }}>Admin Dashboard</h2>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={loadData} style={{ background: "var(--bg3)", color: "var(--t2)", border: "1px solid var(--border)", borderRadius: "50%", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <RefreshCw size={20} className={loading ? "spin" : ""} />
          </button>
          <button onClick={onClose} style={{ background: "transparent", color: "var(--t2)", border: "none", fontSize: 28, cursor: "pointer", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>
      </div>

      <div style={{ background: "var(--bg3)", padding: 24, borderRadius: 24, marginBottom: 24, border: "1px solid var(--border)" }}>
        <h3 style={{ marginTop: 0, marginBottom: 16 }}>Métricas Gerais</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
          <div style={{ background: "rgba(255,255,255,0.05)", padding: 16, borderRadius: 16, display: "flex", flexDirection: "column", gap: 4 }}>
             <div style={{ fontSize: 13, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6 }}><Users size={16} /> Usuários (Total)</div>
             <div style={{ fontSize: 32, fontWeight: 900 }}>{allUsers.length}</div>
             <div style={{ fontSize: 12, color: "var(--t3)" }}>{clientUsers.length} Clientes • {proUsers.length} Pros</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.05)", padding: 16, borderRadius: 16, display: "flex", flexDirection: "column", gap: 4 }}>
             <div style={{ fontSize: 13, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6 }}><Zap size={16} /> Interações</div>
             <div style={{ fontSize: 32, fontWeight: 900 }}>{allLikes.length}</div>
             <div style={{ fontSize: 12, color: "var(--t3)" }}>{totalMatches} Matches Aceitos</div>
          </div>
        </div>
        <div style={{ background: "rgba(254,60,114,0.1)", padding: 16, borderRadius: 16, display: "flex", flexDirection: "column", gap: 4, border: "1px solid rgba(254,60,114,0.3)" }}>
          <div style={{ fontSize: 13, color: "var(--tinder-red)", display: "flex", alignItems: "center", gap: 6, fontWeight: 800 }}><ShieldAlert size={16} /> SOS Urgências (Alertas)</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: "var(--tinder-red)" }}>{allSos.length}</div>
          <div style={{ fontSize: 12, color: "var(--tinder-red)", opacity: 0.8 }}>{allSos.filter(s => s.status === 'active').length} Ativos no momento</div>
        </div>
      </div>

      <div style={{ background: "var(--bg3)", padding: 24, borderRadius: 24, marginBottom: 24, border: "1px solid var(--border)" }}>
        <h3 style={{ marginTop: 0, marginBottom: 16 }}>Gerenciamento de Usuários e Planos</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {allUsers.map(u => (
            <div key={u.id} style={{ background: "rgba(255,255,255,0.05)", padding: 16, borderRadius: 16, display: "flex", alignItems: "center", gap: 16 }}>
              <img src={u.photoURL || u.img || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "Outfit" }}>{u.name || "Sem Nome"}</div>
                <div style={{ fontSize: 13, color: "var(--t2)" }}>{u.email} • <strong style={{ color: u.userType === "pro" ? "#FFD700" : "var(--blue)" }}>{u.userType === 'pro' ? 'Profissional' : 'Cliente'}</strong></div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 12, color: "var(--t2)", fontWeight: 700 }}>Plano:</div>
                <select 
                  value={u.plan || "gratuito"} 
                  onChange={(e) => handleChangePlan(u.id, e.target.value)}
                  disabled={updatingId === u.id}
                  style={{ background: "var(--bg2)", color: "#FFF", border: "1px solid var(--border)", padding: "10px 12px", borderRadius: 12, outline: "none", fontWeight: 700, cursor: "pointer", opacity: updatingId === u.id ? 0.5 : 1 }}
                >
                  <option value="gratuito">Gratuito</option>
                  {u.userType === "pro" ? (
                    <>
                      <option value="essencial">Essencial</option>
                      <option value="pro">Pro</option>
                    </>
                  ) : (
                    <option value="prime">Prime</option>
                  )}
                </select>
                {updatingId === u.id && <RefreshCw size={16} className="spin" color="var(--t2)" />}
              </div>
            </div>
          ))}
          {allUsers.length === 0 && !loading && <div style={{ color: "var(--t3)", textAlign: "center", padding: 24 }}>Nenhum usuário encontrado.</div>}
        </div>
      </div>
      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
