import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import type { User } from '../types';
import { CATEGORIES } from '../types';
import { DEMO_PROS } from '../lib/demo';
import { supabase, isConfigured } from '../lib/supabase';
import { Search as SearchIcon, Bot, Send, MapPin, Star, Sparkles } from 'lucide-react';

interface AIMessage { role: 'user' | 'ai'; text: string; }

const SUGGESTED = [
  'Quanto custa pintar uma casa de 100m²?',
  'Qual a diferença entre eletricista e técnico elétrico?',
  'Como escolher um bom encanador?',
  'Eletricista mais próximo agora',
];

export default function Search() {
  const { currentUser } = useStore();
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [webResults, setWebResults] = useState<any[]>([]);
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [tab, setTab] = useState<'pros' | 'web' | 'ai'>('pros');
  const bottomRef = useRef<HTMLDivElement>(null);

  async function searchPros() {
    if (!query.trim()) return;
    setSearching(true);
    if (!isConfigured) {
      const filtered = DEMO_PROS.filter(p =>
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.role?.toLowerCase().includes(query.toLowerCase()) ||
        p.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
      );
      setResults(filtered);
      setSearching(false);
      return;
    }
    const { data } = await supabase.from('users')
      .select('*')
      .in('user_type', ['pro', 'company'])
      .or(`name.ilike.%${query}%,role.ilike.%${query}%`)
      .limit(20);
    setResults(data as User[] || []);
    setSearching(false);
  }

  async function searchWeb() {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: currentUser?.location_name || 'São Paulo', catLabel: query }),
      });
      const data = await res.json();
      setWebResults(data.results || []);
    } catch {
      setWebResults([{ name: 'Erro de busca', snippet: 'Tente novamente mais tarde.', website: '' }]);
    }
    setSearching(false);
  }

  async function askAI() {
    if (!aiInput.trim()) return;
    const userMsg = aiInput.trim();
    setAiMessages(m => [...m, { role: 'user', text: userMsg }]);
    setAiInput('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMsg }),
      });
      const data = await res.json();
      setAiMessages(m => [...m, { role: 'ai', text: data.answer || 'Não consegui encontrar uma resposta.' }]);
    } catch {
      setAiMessages(m => [...m, { role: 'ai', text: 'Serviço de IA temporariamente indisponível. Tente novamente.' }]);
    }
    setAiLoading(false);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (tab === 'pros') searchPros();
    else if (tab === 'web') searchWeb();
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 0', flexShrink: 0 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 14px' }}>
          🔍 Buscar
        </h2>

        {/* Tabs */}
        <div style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 12, padding: 4, gap: 4, marginBottom: 14 }}>
          {[
            { id: 'pros', label: '👥 Profissionais' },
            { id: 'web', label: '🌐 Web' },
            { id: 'ai', label: '🤖 IA' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              style={{
                flex: 1, padding: '8px', borderRadius: 9, border: 'none', cursor: 'pointer',
                background: tab === t.id ? 'var(--bg2)' : 'transparent',
                color: tab === t.id ? 'var(--text)' : 'var(--t2)',
                fontWeight: tab === t.id ? 700 : 500, fontSize: 13,
                boxShadow: tab === t.id ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                transition: 'all .2s',
              }}>{t.label}</button>
          ))}
        </div>

        {tab !== 'ai' && (
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <SearchIcon size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--t3)' }} />
              <input className="input" value={query} onChange={e => setQuery(e.target.value)}
                placeholder={tab === 'pros' ? 'Nome ou serviço...' : 'O que busca na web?'}
                style={{ paddingLeft: 38 }} />
            </div>
            <button className="btn-grad" type="submit" disabled={searching}
              style={{ padding: '10px 16px', borderRadius: 12 }}>
              {searching ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <SearchIcon size={18} />}
            </button>
          </form>
        )}
      </div>

      {/* Content */}
      <div className="scroll-content" style={{ padding: '0 20px' }}>
        {/* Pros results */}
        {tab === 'pros' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {results.length === 0 && !searching && (
              <div style={{ paddingTop: 8 }}>
                <p className="section-label">Categorias populares</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {CATEGORIES.slice(0, 10).map(c => (
                    <button key={c.id}
                      onClick={() => { setQuery(c.label); setTimeout(searchPros, 50); }}
                      style={{
                        padding: '8px 16px', borderRadius: 99, border: '1px solid var(--border)',
                        background: 'var(--bg3)', color: 'var(--t2)', fontSize: 13, cursor: 'pointer',
                        transition: 'all .2s',
                      }}>{c.emoji} {c.label}</button>
                  ))}
                </div>
              </div>
            )}
            {results.map((pro, i) => (
              <ProResultCard key={pro.id} pro={pro} index={i} />
            ))}
          </div>
        )}

        {/* Web results */}
        {tab === 'web' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {webResults.length === 0 && !searching && (
              <div style={{ padding: '20px 0' }}>
                <p className="section-label">Sugestões de busca</p>
                {SUGGESTED.map((s, i) => (
                  <button key={i} onClick={() => { setQuery(s); }}
                    style={{
                      display: 'block', width: '100%', textAlign: 'left',
                      padding: '12px 0', border: 'none', borderBottom: '1px solid var(--border)',
                      background: 'transparent', color: 'var(--text)', fontSize: 14, cursor: 'pointer',
                    }}>{s}</button>
                ))}
              </div>
            )}
            {webResults.map((r, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="card" style={{ padding: '14px' }}>
                <h4 style={{ fontFamily: "'Syne',sans-serif", fontSize: 15, fontWeight: 700, margin: '0 0 6px', color: 'var(--info)' }}>
                  {r.name}
                </h4>
                <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px', lineHeight: 1.5 }}>{r.snippet}</p>
                {r.website && (
                  <a href={r.website} target="_blank" rel="noopener noreferrer"
                    style={{ color: 'var(--red)', fontSize: 12, textDecoration: 'none' }}>
                    {r.website.slice(0, 50)}...
                  </a>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* AI Chat */}
        {tab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: 80 }}>
            {aiMessages.length === 0 && (
              <div style={{ padding: '12px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🤖</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>Servix AI</div>
                    <div style={{ color: 'var(--success)', fontSize: 12 }}>Powered by Gemini</div>
                  </div>
                </div>
                <p style={{ color: 'var(--t2)', fontSize: 14, marginBottom: 16 }}>
                  Tire suas dúvidas sobre serviços, preços, dicas e mais. Pergunte à IA!
                </p>
                <p className="section-label">Sugestões</p>
                {SUGGESTED.map((s, i) => (
                  <button key={i}
                    onClick={() => { setAiInput(s); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      width: '100%', textAlign: 'left', padding: '12px',
                      border: '1px solid var(--border)', borderRadius: 12, marginBottom: 8,
                      background: 'var(--bg3)', color: 'var(--text)', fontSize: 14, cursor: 'pointer',
                    }}>
                    <Sparkles size={14} style={{ color: 'var(--red)', flexShrink: 0 }} />
                    {s}
                  </button>
                ))}
              </div>
            )}

            {aiMessages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 12, gap: 8 }}>
                {m.role === 'ai' && (
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0, alignSelf: 'flex-end' }}>🤖</div>
                )}
                <div className={m.role === 'user' ? 'bubble-out' : 'bubble-in'}
                  style={{ whiteSpace: 'pre-wrap' }}>
                  {m.text}
                </div>
              </motion.div>
            ))}

            {aiLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 12 }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🤖</div>
                <div className="bubble-in" style={{ display: 'flex', gap: 4, padding: '12px 16px' }}>
                  {[0,1,2].map(i => (
                    <motion.div key={i} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                      style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--t3)' }} />
                  ))}
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </div>
        )}

        <div style={{ height: 80 }} />
      </div>

      {/* AI input fixed */}
      {tab === 'ai' && (
        <div style={{
          position: 'sticky', bottom: 0,
          padding: '10px 20px calc(10px + var(--safe-bottom))',
          background: 'var(--bg2)', borderTop: '1px solid var(--border)',
          display: 'flex', gap: 8,
        }}>
          <input className="input" value={aiInput} onChange={e => setAiInput(e.target.value)}
            placeholder="Pergunte algo..." onKeyDown={e => e.key === 'Enter' && askAI()}
            style={{ flex: 1 }} />
          <button className="btn-grad" onClick={askAI} disabled={!aiInput.trim() || aiLoading}
            style={{ padding: '10px 16px', borderRadius: 12 }}>
            <Send size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

function ProResultCard({ pro, index }: { pro: User; index: number }) {
  const nav = useNavigate();
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
      onClick={() => nav(`/pro/${pro.id}`)}
      className="card"
      style={{ padding: '14px', display: 'flex', gap: 12, cursor: 'pointer', transition: 'background .2s' }}>
      {pro.avatar
        ? <img src={pro.avatar} className="avatar" style={{ width: 52, height: 52 }} alt="" />
        : <div className="avatar-placeholder" style={{ width: 52, height: 52, fontSize: 20 }}>
            {pro.name[0]?.toUpperCase()}
          </div>
      }
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{pro.name}</div>
            <div style={{ color: 'var(--t2)', fontSize: 13 }}>{pro.role}</div>
          </div>
          <span style={{ color: '#fbbf24', fontSize: 13 }}>★ {(pro.rating ?? 5).toFixed(1)}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
          {pro.location_name && (
            <span style={{ color: 'var(--t3)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 3 }}>
              <MapPin size={11} />{pro.location_name}
            </span>
          )}
          {pro.is_online && <span className="badge badge-green" style={{ fontSize: 11 }}>Online</span>}
          {pro.plan !== 'free' && <span className="badge badge-blue" style={{ fontSize: 11 }}>{pro.plan.toUpperCase()}</span>}
        </div>
      </div>
    </motion.div>
  );
}
