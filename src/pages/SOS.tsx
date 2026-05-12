import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { SosRequest } from '../types';
import { CATEGORIES } from '../types';
import { Zap, Plus, X, MapPin, Clock, CheckCircle, ChevronRight } from 'lucide-react';

const DEMO_SOS: SosRequest[] = [
  { id: 's1', user_id: 'u1', category: 'Eletricista', description: 'Disjuntor caiu e não consigo religar. Casa sem energia!', location: 'Pinheiros, SP', coords: {}, budget: 150, status: 'active', created_at: new Date(Date.now() - 1800000).toISOString(), updated_at: '', user: { name: 'Lucas M.', avatar: '' } as any },
  { id: 's2', user_id: 'u2', category: 'Encanador', description: 'Vazamento na cozinha. Água escorrendo pelo armário.', location: 'Vila Madalena, SP', coords: {}, budget: 200, status: 'active', created_at: new Date(Date.now() - 3600000).toISOString(), updated_at: '', user: { name: 'Camila P.', avatar: '' } as any },
  { id: 's3', user_id: 'u3', category: 'Faxina', description: 'Preciso de limpeza urgente para visita amanhã cedo.', location: 'Moema, SP', coords: {}, budget: 100, status: 'in_progress', created_at: new Date(Date.now() - 7200000).toISOString(), updated_at: '', user: { name: 'Sofia L.', avatar: '' } as any },
];

export default function SOS() {
  const { currentUser } = useStore();
  const [requests, setRequests] = useState<SosRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [tab, setTab] = useState<'feed' | 'mine'>('feed');
  const isPro = currentUser?.user_type === 'pro' || currentUser?.user_type === 'company';

  useEffect(() => { loadRequests(); }, [tab]);

  async function loadRequests() {
    setLoading(true);
    if (!isConfigured || !currentUser) {
      setRequests(DEMO_SOS);
      setLoading(false);
      return;
    }
    let q = supabase.from('sos_requests').select('*, user:user_id(name,avatar)')
      .order('created_at', { ascending: false });
    if (tab === 'mine') q = q.eq('user_id', currentUser.id);
    else q = q.eq('status', 'active');
    const { data } = await q;
    setRequests(data as SosRequest[] || []);
    setLoading(false);
  }

  async function handleAccept(sos: SosRequest) {
    if (!currentUser) return;
    if (isConfigured) {
      await supabase.from('sos_responses').upsert({
        sos_id: sos.id, pro_id: currentUser.id, client_id: sos.user_id, status: 'accepted',
      });
      await supabase.from('sos_requests').update({ status: 'in_progress' }).eq('id', sos.id);
      await supabase.from('chats').upsert({
        user1_id: currentUser.id < sos.user_id ? currentUser.id : sos.user_id,
        user2_id: currentUser.id < sos.user_id ? sos.user_id : currentUser.id,
        last_message: `🚨 SOS aceito: ${sos.category}`,
        last_message_at: new Date().toISOString(),
      });
    }
    setRequests(r => r.filter(s => s.id !== sos.id));
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: 0 }}>
            🚨 SOS
          </h2>
          {!isPro && (
            <button className="btn-grad sos-pulse" onClick={() => setShowCreate(true)}
              style={{ padding: '8px 16px', borderRadius: 12, fontSize: 14 }}>
              <Plus size={16} /> Abrir SOS
            </button>
          )}
        </div>

        {isPro && (
          <div style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 12, padding: 4, gap: 4 }}>
            {[{ id: 'feed', label: 'Feed de SOS' }, { id: 'mine', label: 'Meus aceites' }].map(t => (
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
        )}
      </div>

      <div className="scroll-content" style={{ padding: '0 20px' }}>
        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>}

        {!loading && requests.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, marginBottom: 8 }}>Tudo tranquilo!</h3>
            <p style={{ color: 'var(--t2)', fontSize: 14 }}>Nenhum SOS ativo no momento.</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 100 }}>
          {requests.map((sos, i) => (
            <SOSCard key={sos.id} sos={sos} index={i} isPro={isPro} onAccept={handleAccept} />
          ))}
        </div>
      </div>

      {/* Create SOS modal */}
      <AnimatePresence>
        {showCreate && (
          <CreateSOSModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); loadRequests(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}

function SOSCard({ sos, index, isPro, onAccept }: { sos: SosRequest; index: number; isPro: boolean; onAccept: (s: SosRequest) => void }) {
  const statusColor = sos.status === 'active' ? 'var(--danger)' : sos.status === 'in_progress' ? 'var(--warning)' : 'var(--success)';
  const statusLabel = sos.status === 'active' ? '🔴 Urgente' : sos.status === 'in_progress' ? '🟡 Em andamento' : '🟢 Resolvido';

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="card" style={{ padding: '16px', overflow: 'hidden', position: 'relative' }}>
      {/* Urgency bar */}
      {sos.status === 'active' && (
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: 'var(--danger)' }} />
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div>
          <span style={{ fontSize: 12, fontWeight: 600, color: statusColor }}>{statusLabel}</span>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700, margin: '4px 0 0' }}>
            {CATEGORIES.find(c => c.label === sos.category)?.emoji || '🔧'} {sos.category}
          </h3>
        </div>
        {sos.budget && (
          <span style={{
            background: 'rgba(34,197,94,0.1)', color: 'var(--success)',
            padding: '4px 10px', borderRadius: 99, fontSize: 13, fontWeight: 700,
          }}>R$ {sos.budget}</span>
        )}
      </div>

      <p style={{ color: 'var(--t2)', fontSize: 14, margin: '0 0 12px', lineHeight: 1.5 }}>{sos.description}</p>

      <div style={{ display: 'flex', gap: 16, color: 'var(--t3)', fontSize: 12 }}>
        {sos.location && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} /> {sos.location}
          </span>
        )}
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={12} /> {formatRelTime(sos.created_at)}
        </span>
        {sos.user && (
          <span style={{ marginLeft: 'auto', color: 'var(--t2)' }}>por {sos.user.name}</span>
        )}
      </div>

      {isPro && sos.status === 'active' && (
        <button className="btn-grad" onClick={() => onAccept(sos)}
          style={{ width: '100%', marginTop: 14, padding: '12px' }}>
          <Zap size={16} /> Aceitar e entrar em contato
        </button>
      )}
    </motion.div>
  );
}

function CreateSOSModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { currentUser } = useStore();
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(currentUser?.location_name || '');
  const [budget, setBudget] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!category || !description) return;
    setLoading(true);
    if (isConfigured && currentUser) {
      await supabase.from('sos_requests').insert({
        user_id: currentUser.id, category, description,
        location, budget: budget ? parseFloat(budget) : null, status: 'active',
      });
    }
    setLoading(false);
    onCreated();
  }

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg2)', borderRadius: '28px 28px 0 0', padding: '24px 20px 32px', width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: 0 }}>🚨 Abrir SOS</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px' }}>Categoria *</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {CATEGORIES.slice(0, 12).map(c => (
                <button key={c.id} type="button" onClick={() => setCategory(c.label)}
                  style={{
                    padding: '6px 14px', borderRadius: 99, fontSize: 13, cursor: 'pointer',
                    border: `1.5px solid ${category === c.label ? 'var(--red)' : 'var(--border)'}`,
                    background: category === c.label ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                    color: category === c.label ? 'var(--red)' : 'var(--t2)', fontWeight: 600,
                  }}>{c.emoji} {c.label}</button>
              ))}
            </div>
          </div>

          <div>
            <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px' }}>Descreva o problema *</p>
            <textarea className="input" value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Ex: Disjuntor caiu e não liga. Preciso urgente!" required
              style={{ resize: 'none', height: 90 }} />
          </div>

          <div>
            <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px' }}>Localização</p>
            <input className="input" value={location} onChange={e => setLocation(e.target.value)}
              placeholder="Bairro, Cidade" />
          </div>

          <div>
            <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 8px' }}>Orçamento estimado (R$)</p>
            <input className="input" type="number" value={budget} onChange={e => setBudget(e.target.value)}
              placeholder="Quanto está disposto a pagar?" />
          </div>

          <button className="btn-grad sos-pulse" type="submit" disabled={loading || !category || !description}
            style={{ padding: '16px' }}>
            {loading ? <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> : <><Zap size={16} /> Publicar SOS</>}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

function formatRelTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'agora mesmo';
  if (diff < 3600000) return `há ${Math.floor(diff / 60000)} min`;
  if (diff < 86400000) return `há ${Math.floor(diff / 3600000)}h`;
  return `há ${Math.floor(diff / 86400000)}d`;
}
