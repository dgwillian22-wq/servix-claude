import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";

export default function SearchBox({ onSearch }: { onSearch: (val: string) => void }) {
  const [val, setVal] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      onSearch(val);
    }, 400);
    return () => clearTimeout(t);
  }, [val, onSearch]);

  return (
    <div style={{ position: "relative" }}>
      <Search size={18} style={{ left: 16, top: 14, position: "absolute", color: "var(--t2)" }} />
      <input 
        value={val} 
        onChange={e => setVal(e.target.value)} 
        placeholder="Ex: Eletricista, Encanador" 
        style={{ width: "100%", background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 16, padding: "12px 16px 12px 44px", color: "#FFF", fontSize: 15, outline: "none" }} 
      />
    </div>
  );
}
