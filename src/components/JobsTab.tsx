import React, { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Briefcase, Building, ChevronRight, X, User } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function JobsTab({ currentUser, userType }: { currentUser: any, userType: string }) {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobLocation, setJobLocation] = useState("Remoto ou Presencial");
  const [creating, setCreating] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setJobs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleCreateJob = async () => {
    if (!jobTitle.trim() || !jobDesc.trim()) return;
    setCreating(true);
    try {
      const newJobRef = doc(collection(db, "jobs"));
      await setDoc(newJobRef, {
        id: newJobRef.id,
        companyId: currentUser.uid,
        companyName: currentUser.name || "Empresa",
        companyImg: currentUser.photoURL || currentUser.img || "",
        title: jobTitle,
        description: jobDesc,
        location: jobLocation,
        createdAt: serverTimestamp(),
        applicants: []
      });
      setShowCreateModal(false);
      setJobTitle("");
      setJobDesc("");
    } catch (e: any) {
      console.error(e);
      alert("Erro ao publicar vaga: " + e.message);
    } finally {
      setCreating(false);
    }
  };

  const handleApply = async (jobId: string) => {
    try {
      if (!currentUser.uid) return;
      await updateDoc(doc(db, "jobs", jobId), {
        applicants: arrayUnion({
          id: currentUser.uid,
          name: currentUser.name,
          img: currentUser.photoURL || currentUser.img,
          role: currentUser.role || "Candidato",
          appliedAt: Date.now()
        })
      });
      alert("Inscrição enviada com sucesso! 🚀");
    } catch (e) {
      console.error(e);
      alert("Erro ao se inscrever.");
    }
  };

  const getCategoryColor = (title: string) => {
     const t = title.toLowerCase();
     if(t.includes("eletri")) return "#EAB308";
     if(t.includes("encan") || t.includes("hidrau")) return "#3B82F6";
     if(t.includes("limp") || t.includes("faxin")) return "#10B981";
     if(t.includes("pint")) return "#F97316";
     return "var(--tinder-red)";
  };

  const isApplied = (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return false;
    return job.applicants?.some((a: any) => a.id === currentUser.uid);
  };

  return (
    <div style={{ padding: "0 16px 80px", overflowY: "auto", height: "100%", background: "var(--bg)" }} className="hide-scrollbar">
      <div style={{ padding: "24px 0 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontSize: 28, fontWeight: 900, fontFamily: "Outfit", margin: 0 }}>Jobs</h2>
          <p style={{ fontSize: 13, color: "var(--t2)" }}>Oportunidades exclusivas para você</p>
        </div>
        {userType === "pro" && (
          <button onClick={() => setShowCreateModal(true)} style={{ padding: "10px 20px", borderRadius: 14, background: "var(--grad)", color: "#fff", fontWeight: 800, fontSize: 13, border: "none", boxShadow: "0 10px 20px rgba(254,60,114,0.3)" }}>
            + Nova Vaga
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--t2)" }}>
           <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} style={{ fontSize: 32, marginBottom: 12 }}>⚙️</motion.div>
           Carregando vagas...
        </div>
      ) : jobs.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--t2)", background: "var(--bg2)", borderRadius: 24, border: "1px dashed var(--border)" }}>
          <Briefcase size={48} style={{ margin: "0 auto 16px", opacity: 0.3 }} />
          <h3 style={{ fontSize: 18, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>Tudo calmo por aqui</h3>
          <p style={{ fontSize: 14 }}>Nenhuma vaga disponível no momento.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {jobs.map(job => (
            <motion.div 
              key={job.id} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setSelectedJob(job)} 
              style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 24, padding: 24, cursor: "pointer", position: "relative", overflow: "hidden" }}
            >
              <div style={{ position: "absolute", top: 0, left: 0, width: 4, height: "100%", background: getCategoryColor(job.title) }} />
              
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 16 }}>
                <div style={{ position: "relative" }}>
                   <img src={job.companyImg || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format"} alt="" style={{ width: 52, height: 52, borderRadius: 16, objectFit: "cover" }} />
                   <div style={{ position: "absolute", bottom: -4, right: -4, background: "var(--green)", width: 12, height: 12, borderRadius: "50%", border: "2px solid var(--bg2)" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: getCategoryColor(job.title), textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>Destaque Servix</div>
                  <h3 style={{ fontSize: 18, fontWeight: 900, fontFamily: "Outfit", margin: "0 0 6px", color: "var(--text)" }}>{job.title}</h3>
                  <div style={{ fontSize: 13, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}><Building size={14} /> {job.companyName}</div>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                 <div style={{ fontSize: 12, color: "var(--t2)", background: "var(--bg3)", padding: "6px 12px", borderRadius: 10, display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}><Building size={14} /> {job.location}</div>
                 <div style={{ fontSize: 12, color: "var(--t2)", background: "var(--bg3)", padding: "6px 12px", borderRadius: 10, display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}>💰 Sob Consulta</div>
              </div>

              <p style={{ fontSize: 14, color: "var(--t2)", lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", marginBottom: 20 }}>
                {job.description}
              </p>
              
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: -8 }}>
                   {job.applicants?.slice(0, 3).map((a: any, i: number) => (
                     <img key={i} src={a.img} style={{ width: 28, height: 28, borderRadius: "50%", border: "2px solid var(--bg2)", marginLeft: i > 0 ? -10 : 0 }} />
                   ))}
                   <div style={{ fontSize: 12, color: "var(--t3)", fontWeight: 700, marginLeft: 8 }}>
                     {job.applicants?.length || 0} candidatos
                   </div>
                </div>
                {userType === "client" || userType === "pro" ? (
                  isApplied(job.id) ? (
                    <div style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", borderRadius: 14, fontSize: 12, fontWeight: 800, color: "var(--green)", display: "flex", alignItems: "center", gap: 6 }}>✓ Inscrito</div>
                  ) : (
                    <button onClick={(e) => { e.stopPropagation(); handleApply(job.id); }} style={{ padding: "10px 20px", background: "var(--text)", borderRadius: 14, fontSize: 13, fontWeight: 900, color: "var(--bg)", border: "none", boxShadow: "0 4px 15px rgba(255,255,255,0.1)" }}>Disputar</button>
                  )
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--tinder-red)", fontSize: 12, fontWeight: 800 }}>Ver Detalhes <ChevronRight size={14} /></div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "absolute", inset: 0, zIndex: 1000, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(5px)", display: "flex", flexDirection: "column", padding: 24 }}>
            <div style={{ background: "var(--bg)", width: "100%", maxWidth: 500, margin: "auto", borderRadius: 24, padding: 24, position: "relative" }}>
              <button onClick={() => setShowCreateModal(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", color: "#fff" }}><X size={24} /></button>
              <h2 style={{ fontSize: 24, fontWeight: 900, fontFamily: "Outfit", marginBottom: 20 }}>Anunciar Vaga</h2>
              
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Título da Vaga</label>
                <input value={jobTitle} onChange={e => setJobTitle(e.target.value)} placeholder="Ex: Eletricista Instalador" style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }} />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Local ou Modelo</label>
                <input value={jobLocation} onChange={e => setJobLocation(e.target.value)} placeholder="Ex: Remoto ou São Paulo, SP" style={{ width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none" }} />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{ fontSize: 13, color: "var(--t2)", fontWeight: 700, marginBottom: 8, display: "block" }}>Descrição</label>
                <textarea value={jobDesc} onChange={e => setJobDesc(e.target.value)} placeholder="Descreva os requisitos e atividades da vaga..." style={{ width: "100%", minHeight: 120, background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, color: "#FFF", fontSize: 15, outline: "none", resize: "none" }} />
              </div>

              <button onClick={handleCreateJob} disabled={creating || !jobTitle.trim() || !jobDesc.trim()} style={{ width: "100%", padding: 16, borderRadius: 16, background: "var(--grad)", color: "#fff", fontWeight: 800, border: "none", opacity: (creating || !jobTitle.trim() || !jobDesc.trim()) ? 0.5 : 1 }}>
                {creating ? "Publicando..." : "Publicar Vaga"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details / Applicants Modal */}
      <AnimatePresence>
        {selectedJob && (
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} style={{ position: "absolute", inset: 0, zIndex: 1000, background: "var(--bg)", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <button onClick={() => setSelectedJob(null)} style={{ background: "transparent", color: "#fff", border: "none", display: "flex", alignItems: "center", gap: 8, fontWeight: 700 }}><X size={20} /> Voltar</button>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: 24 }} className="hide-scrollbar">
              <h1 style={{ fontSize: 28, fontWeight: 900, fontFamily: "Outfit", margin: "0 0 16px" }}>{selectedJob.title}</h1>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
                 <img src={selectedJob.companyImg || "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=400&h=600&fit=crop&q=60&auto=format"} alt="" style={{ width: 40, height: 40, borderRadius: "50%" }} />
                 <div>
                   <div style={{ fontWeight: 800 }}>{selectedJob.companyName}</div>
                   <div style={{ fontSize: 13, color: "var(--t2)" }}>{selectedJob.location}</div>
                 </div>
              </div>

              <div style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>Sobre a Vaga</h3>
                <p style={{ color: "var(--t2)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedJob.description}</p>
              </div>

              {userType === "pro" && selectedJob.companyId === currentUser.uid ? (
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}><User size={18} /> Candidatos ({selectedJob.applicants?.length || 0})</h3>
                  {selectedJob.applicants?.length > 0 ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {selectedJob.applicants.map((a: any) => (
                        <div key={a.id} style={{ background: "rgba(255,255,255,0.05)", borderRadius: 16, padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
                          <img src={a.img || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 800 }}>{a.name}</div>
                            <div style={{ fontSize: 12, color: "var(--t2)" }}>{a.role}</div>
                          </div>
                          <button onClick={() => alert("Para entrar em contato com " + a.name + " verifique as mensagens ou profile!")} style={{ padding: "8px 12px", borderRadius: 12, background: "rgba(255,255,255,0.1)", color: "#fff", border: "none", fontSize: 13, fontWeight: 700 }}>Ver Perfil</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ color: "var(--t2)", fontSize: 14 }}>Nenhum candidato até o momento.</div>
                  )}
                </div>
              ) : (
                <div style={{ marginTop: 24 }}>
                  {isApplied(selectedJob.id) ? (
                    <div style={{ width: "100%", padding: 18, borderRadius: 16, background: "rgba(255,255,255,0.1)", color: "#fff", textAlign: "center", fontWeight: 800 }}>Você se inscreveu!</div>
                  ) : (
                    <button onClick={() => { handleApply(selectedJob.id); setSelectedJob({...selectedJob, applicants: [...(selectedJob.applicants||[]), {id: currentUser.uid}] }); }} style={{ width: "100%", padding: 18, borderRadius: 16, background: "var(--grad)", color: "#fff", fontWeight: 800, border: "none" }}>Disputar Vaga</button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
