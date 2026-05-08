import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Search, MapPin, Briefcase, Globe } from 'lucide-react';

export default function WebTab({ locationName }: { locationName: string }) {
  const [cidade, setCidade] = useState(locationName.split(',')[0] || "");
  const [categoria, setCategoria] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async () => {
    if (!cidade.trim() || !categoria.trim()) return;
    setIsSearching(true);
    setHasSearched(true);
    setResults([]);
    
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city: cidade, catLabel: categoria })
      });
      const data = await res.json();
      setResults(data.results || []);
    } catch(e) {
      console.error(e);
      setResults([]);
    }
    
    setIsSearching(false);
  };

  return (
    <div style={{ padding: "0 16px 80px", overflowY: "auto", height: "100%", background: "var(--bg)" }} className="hide-scrollbar">
      <div style={{ padding: "24px 0 16px", display: "flex", flexDirection: "column" }}>
        <h2 style={{ fontSize: 28, fontWeight: 900, fontFamily: "Outfit", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <Search size={28} color="var(--tinder-blue)" /> Web Search
        </h2>
        <p style={{ fontSize: 13, color: "var(--t2)", marginTop: 4 }}>Busca de profissionais na sua região</p>
      </div>

      <div style={{ background: "var(--bg2)", borderRadius: 24, padding: 20, border: "1px solid var(--border)", marginBottom: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 800, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <MapPin size={14} /> Cidade
          </label>
          <input 
            type="text" 
            value={cidade}
            onChange={e => setCidade(e.target.value)}
            placeholder="Ex: São Paulo"
            style={{ width: "100%", background: "rgba(0,0,0,0.1)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 14, padding: "12px 16px", color: "var(--text)", fontSize: 14, outline: "none" }}
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, fontWeight: 800, color: "var(--t2)", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <Briefcase size={14} /> Profissão / Serviço
          </label>
          <input 
            type="text" 
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
            placeholder="Ex: Encanador, Pedreiro..."
            style={{ width: "100%", background: "rgba(0,0,0,0.1)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 14, padding: "12px 16px", color: "var(--text)", fontSize: 14, outline: "none" }}
          />
        </div>
        <button 
          onClick={handleSearch}
          disabled={isSearching}
          style={{ width: "100%", padding: 16, borderRadius: 16, background: "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)", color: "#fff", fontSize: 15, fontWeight: 900, border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 10px 20px rgba(59,130,246,0.3)", opacity: isSearching ? 0.7 : 1, cursor: isSearching ? "not-allowed" : "pointer" }}
        >
          {isSearching ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}><Search size={18} /></motion.div> : <Search size={18} />}
          {isSearching ? 'Buscando...' : 'Buscar na Web'}
        </button>
      </div>

      <div>
        {isSearching && (
          <div style={{ textAlign: "center", padding: 40, color: "var(--t2)" }}>
            <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5 }} style={{ fontSize: 40, marginBottom: 16 }}>🌐</motion.div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text)" }}>Analisando resultados da Web...</div>
            <div style={{ fontSize: 13 }}>Pode levar alguns segundos</div>
          </div>
        )}

        {!isSearching && hasSearched && results.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, background: "var(--bg2)", borderRadius: 24, border: "1px dashed var(--border)" }}>
             <Search size={40} style={{ opacity: 0.3, margin: "0 auto 16px" }} />
             <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text)", marginBottom: 8 }}>Nenhum profissional encontrado</div>
             <div style={{ fontSize: 13, color: "var(--t2)" }}>Tente usar termos mais comuns ou buscar em outra cidade.</div>
          </div>
        )}

        {!isSearching && results.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 4, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              Resultados ({results.length})
              <span style={{ fontSize: 10, background: "rgba(59,130,246,0.1)", color: "#3B82F6", padding: "4px 8px", borderRadius: 8, textTransform: "uppercase" }}>Web Scraper</span>
            </div>
            {results.map((p, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                style={{ background: "var(--bg2)", borderRadius: 20, padding: 20, border: "1px solid var(--border)", position: "relative", overflow: "hidden" }}
              >
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: "#3B82F6" }} />
                <div style={{ fontSize: 16, fontWeight: 900, fontFamily: "Outfit", color: "var(--text)", marginBottom: 4 }}>{p.name}</div>
                
                <div style={{ fontSize: 13, color: "var(--t2)", display: "flex", alignItems: "center", gap: 4, marginBottom: 16, fontWeight: 600 }}>{p.snippet}</div>
                
                {p.website && (
                <a 
                  href={p.website} 
                  target="_blank" 
                  rel="noreferrer"
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(59,130,246,0.1)", padding: "12px 16px", borderRadius: 14, textDecoration: "none", color: "var(--text)", border: "1px solid rgba(59,130,246,0.2)" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, color: "#3B82F6" }}>
                    <div style={{ background: "rgba(59,130,246,0.2)", width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                       <Globe size={14} color="#3B82F6" />
                    </div>
                    Visitar Site do Resultado
                  </div>
                  <span style={{ fontSize: 12, color: "#3B82F6", fontWeight: 800 }}>Abrir</span>
                </a>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
