import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { User } from '../types';
import { PLANS } from '../types';
import { LogOut, Edit2, Camera, Share2, Sun, Moon, Star, MapPin, Phone, Check, X, ChevronRight, Zap, Copy } from 'lucide-react';

export default function ProfilePage() {
  const { currentUser, setCurrentUser, toggleTheme, theme } = useStore();
  const nav = useNavigate();
  const [editing, setEditing] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: currentUser?.name || '',
    bio: currentUser?.bio || '',
    role: currentUser?.role || '',
    whatsapp: currentUser?.whatsapp || '',
    location_name: currentUser?.location_name || '',
    tags: currentUser?.tags?.join(', ') || '',
  });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const u = currentUser;
  const plan = PLANS[u?.plan || 'free'];

  async function handleLogout() {
    if (isConfigured) await supabase.auth.signOut();
    setCurrentUser(null);
    nav('/');
  }

  async function saveProfile() {
    if (!u) return;
    setSaving(true);
    const upd: Partial<User> = {
      name: form.name, bio: form.bio, role: form.role,
      whatsapp: form.whatsapp, location_name: form.location_name,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    };
    if (isConfigured) {
      const { data } = await supabase.from('users').update(upd).eq('id', u.id).select().single();
      if (data) setCurrentUser(data as User);
    } else {
      setCurrentUser({ ...u, ...upd });
    }
    setSaving(false);
    setEditing(false);
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !u) return;
    const compressed = await compressImg(file);
    if (isConfigured) {
      await supabase.from('users').update({ avatar: compressed, photos: [compressed, ...(u.photos || []).slice(0, 5)] }).eq('id', u.id);
    }
    setCurrentUser({ ...u, avatar: compressed });
  }

  async function toggleAvailableNow() {
    if (!u) return;
    const val = !u.available_now;
    const upd: Partial<User> = { available_now: val, available_until: val ? new Date(Date.now() + 7200000).toISOString() : undefined };
    if (isConfigured) await supabase.from('users').update(upd).eq('id', u.id);
    setCurrentUser({ ...u, ...upd });
  }

  function shareProfile() {
    const url = `${window.location.origin}/pro/${u?.id}`;
    navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  if (!u) return null;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: 0 }}>Perfil</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="icon-btn" onClick={toggleTheme} title="Tema">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="icon-btn" onClick={shareProfile} title="Compartilhar">
            {copied ? <Check size={18} style={{ color: 'var(--success)' }} /> : <Share2 size={18} />}
          </button>
          <button className="icon-btn" onClick={handleLogout} title="Sair"
            style={{ color: 'var(--danger)' }}>
            <LogOut size={18} />
          </button>
        </div>
      </div>

      <div className="scroll-content" style={{ padding: '20px' }}>
        {/* Avatar + info */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, marginBottom: 24 }}>
          <div style={{ position: 'relative' }}>
            {u.avatar
              ? <img src={u.avatar} className="avatar" style={{ width: 100, height: 100, border: '3px solid var(--red)' }} alt="" />
              : <div className="avatar-placeholder" style={{ width: 100, height: 100, fontSize: 40 }}>{u.name[0]?.toUpperCase()}</div>
            }
            <button onClick={() => fileRef.current?.click()}
              style={{
                position: 'absolute', bottom: 0, right: 0,
                width: 32, height: 32, borderRadius: '50%',
                background: 'var(--grad)', border: '2px solid var(--bg2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: '#fff',
              }}>
              <Camera size={14} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
          </div>

          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 4px' }}>{u.name}</h2>
            <p style={{ color: 'var(--t2)', fontSize: 15, margin: '0 0 8px' }}>{u.role || 'Sem função definida'}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <PlanBadge plan={u.plan} />
              {u.is_online && <span className="badge badge-green">🟢 Online</span>}
              {u.rating > 0 && <span className="badge badge-gold">★ {u.rating.toFixed(1)}</span>}
            </div>
          </div>

          {/* Rep score */}
          <div style={{ width: '100%', background: 'var(--bg3)', borderRadius: 14, padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--t2)' }}>Score de reputação</span>
              <span style={{ fontWeight: 700, color: 'var(--red)' }}>{u.rep_score ?? 0}/100</span>
            </div>
            <div style={{ height: 6, background: 'var(--bg4)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${u.rep_score ?? 0}%`, height: '100%', background: 'var(--grad)', borderRadius: 3, transition: 'width .5s' }} />
            </div>
          </div>

          {/* Available now toggle (pros only) */}
          {(u.user_type === 'pro' || u.user_type === 'company') && (
            <button
              onClick={toggleAvailableNow}
              style={{
                width: '100%', padding: '13px', borderRadius: 14,
                border: `1.5px solid ${u.available_now ? 'var(--red)' : 'var(--border)'}`,
                background: u.available_now ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                color: u.available_now ? 'var(--red)' : 'var(--t2)',
                fontWeight: 700, fontSize: 14, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all .2s',
              }}>
              <Zap size={16} />
              {u.available_now ? '⚡ Disponível agora — ATIVO' : 'Ativar modo "Disponível agora"'}
            </button>
          )}
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20 }}>
          {[
            { label: 'Serviços', value: u.completed_matches ?? 0 },
            { label: 'Avaliações', value: u.reviews_count ?? 0 },
            { label: 'Resp. médio', value: u.response_time ? `${u.response_time}min` : '—' },
          ].map((s, i) => (
            <div key={i} className="card" style={{ padding: '12px 8px', textAlign: 'center' }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>{s.value}</div>
              <div style={{ color: 'var(--t3)', fontSize: 12, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Info section */}
        {!editing ? (
          <div className="card" style={{ padding: '16px', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Informações</span>
              <button className="btn-ghost" onClick={() => setEditing(true)} style={{ color: 'var(--red)', padding: '4px 10px' }}>
                <Edit2 size={14} /> Editar
              </button>
            </div>

            {u.bio && <p style={{ color: 'var(--t2)', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px' }}>{u.bio}</p>}

            {u.location_name && (
              <div style={{ display: 'flex', gap: 8, color: 'var(--t2)', fontSize: 14, marginBottom: 8, alignItems: 'center' }}>
                <MapPin size={15} style={{ color: 'var(--red)' }} /> {u.location_name}
              </div>
            )}
            {u.whatsapp && (
              <div style={{ display: 'flex', gap: 8, color: 'var(--t2)', fontSize: 14, alignItems: 'center' }}>
                <Phone size={15} style={{ color: 'var(--success)' }} /> +55 {u.whatsapp}
              </div>
            )}

            {u.tags?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {u.tags.map((t, i) => <span key={i} className="tag">{t}</span>)}
              </div>
            )}
          </div>
        ) : (
          <div className="card" style={{ padding: '16px', marginBottom: 16 }}>
            <h4 style={{ margin: '0 0 16px', fontFamily: "'Syne',sans-serif" }}>Editar perfil</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Nome" />
              <input className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="Profissão / Serviço" />
              <textarea className="input" value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="Bio..." style={{ resize: 'none', height: 80 }} />
              <input className="input" value={form.location_name} onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))} placeholder="Cidade — Bairro" />
              <input className="input" value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="WhatsApp (com DDD)" />
              <input className="input" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="Tags: Elétrica, NR-10, Urgência" />
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-outline" onClick={() => setEditing(false)} style={{ flex: 1, padding: '12px' }}>Cancelar</button>
                <button className="btn-grad" onClick={saveProfile} disabled={saving} style={{ flex: 1, padding: '12px' }}>
                  {saving ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <><Check size={15} /> Salvar</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Photos */}
        {u.photos?.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <p className="section-label">Galeria</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
              {u.photos.map((p, i) => (
                <div key={i} style={{ aspectRatio: '1', borderRadius: 12, overflow: 'hidden' }}>
                  <img src={p} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Plan */}
        <div className="card" style={{ padding: '16px', marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Plano atual</span>
            <button className="btn-ghost" onClick={() => setShowPlans(true)} style={{ color: 'var(--red)', padding: '4px 10px' }}>
              Mudar <ChevronRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <PlanBadge plan={u.plan} large />
            <div>
              <div style={{ fontWeight: 700 }}>{plan.label}</div>
              <div style={{ color: 'var(--t2)', fontSize: 13 }}>
                {plan.msgs === Infinity ? 'Mensagens ilimitadas' : `${plan.msgs} msgs/mês`}
                {plan.superLike ? ' • Super Like ✓' : ''}
              </div>
            </div>
          </div>
        </div>

        <div style={{ height: 80 }} />
      </div>

      {/* Plans modal */}
      <AnimatePresence>
        {showPlans && <PlansModal current={u.plan} onClose={() => setShowPlans(false)} />}
      </AnimatePresence>
    </div>
  );
}

function PlanBadge({ plan, large }: { plan: string; large?: boolean }) {
  const colors: Record<string, string> = { free: 'var(--t3)', pro: '#3b82f6', empresarial: '#f59e0b', vip: '#8b5cf6' };
  const labels: Record<string, string> = { free: 'Gratuito', pro: '⚡ Pro', empresarial: '🏢 Empresarial', vip: '💎 VIP' };
  return (
    <span style={{
      padding: large ? '6px 14px' : '3px 10px',
      borderRadius: 99, fontSize: large ? 14 : 12, fontWeight: 700,
      background: `${colors[plan] || 'var(--t3)'}20`,
      color: colors[plan] || 'var(--t3)',
      border: `1.5px solid ${colors[plan] || 'var(--t3)'}40`,
    }}>{labels[plan] || plan}</span>
  );
}

function PlansModal({ current, onClose }: { current: string; onClose: () => void }) {
  const [selected, setSelected] = React.useState(current === 'free' ? 'pro' : current);
  const [annual, setAnnual] = React.useState(false);

  const plans = [
    {
      id: 'pro', emoji: '⚡', label: 'Pro', popular: true,
      monthly: 29, annual: 19,
      color: '#3b82f6',
      target: 'Para profissionais',
      features: ['100 mensagens/mês', 'Super Like ilimitado', 'Badge ✓ Pro verificado', 'Destaque no feed de busca', 'Analytics do perfil', 'Suporte prioritário'],
    },
    {
      id: 'vip', emoji: '💎', label: 'VIP', popular: false,
      monthly: 19, annual: 12,
      color: '#8b5cf6',
      target: 'Para clientes',
      features: ['30 mensagens/mês', 'Super Like', 'Filtros avançados', 'Ver quem curtiu você', 'Prioridade no match'],
    },
    {
      id: 'empresarial', emoji: '🏢', label: 'Empresarial', popular: false,
      monthly: 79, annual: 59,
      color: '#f59e0b',
      target: 'Para empresas',
      features: ['Mensagens ilimitadas', 'Até 5 perfis', 'Publicar vagas de emprego', 'Dashboard de equipe', 'API de integração', 'Gerente de conta'],
    },
  ];

  const sel = plans.find(p => p.id === selected)!;
  const price = annual ? sel.annual : sel.monthly;
  const originalPrice = sel.monthly;

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg2)', borderRadius: '28px 28px 0 0', width: '100%', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* Header gradient */}
        <div style={{
          padding: '28px 20px 20px',
          background: 'linear-gradient(160deg, rgba(242,18,121,0.15) 0%, rgba(59,130,246,0.1) 100%)',
          borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}>
          <button onClick={onClose} style={{ position: 'absolute', top: 18, right: 18, background: 'var(--bg3)', border: 'none', borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--t2)' }}>
            <X size={16} />
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 6 }}>🔥</div>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 6px' }}>
              Turbine seu SERVIX
            </h3>
            <p style={{ color: 'var(--t2)', fontSize: 14, margin: '0 0 14px' }}>
              +2.400 profissionais já usam o plano pago
            </p>
            {/* Annual toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'var(--bg3)', borderRadius: 99, padding: '6px 14px', border: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, color: !annual ? 'var(--text)' : 'var(--t3)', fontWeight: !annual ? 700 : 400 }}>Mensal</span>
              <div onClick={() => setAnnual(a => !a)} style={{ width: 40, height: 22, borderRadius: 11, background: annual ? 'var(--red)' : 'var(--bg4)', position: 'relative', cursor: 'pointer', transition: 'background .2s' }}>
                <div style={{ position: 'absolute', top: 2, left: annual ? 19 : 2, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left .2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
              </div>
              <span style={{ fontSize: 13, color: annual ? 'var(--text)' : 'var(--t3)', fontWeight: annual ? 700 : 400 }}>
                Anual <span style={{ fontSize: 11, background: 'rgba(34,197,94,0.15)', color: 'var(--success)', borderRadius: 4, padding: '1px 5px', fontWeight: 700 }}>-35%</span>
              </span>
            </div>
          </div>
        </div>

        <div className="scroll-content" style={{ padding: '16px 20px' }}>
          {/* Plan tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {plans.map(p => (
              <button key={p.id} onClick={() => setSelected(p.id)}
                style={{
                  flex: 1, padding: '10px 4px', borderRadius: 12, cursor: 'pointer',
                  border: `2px solid ${selected === p.id ? p.color : 'var(--border)'}`,
                  background: selected === p.id ? `${p.color}18` : 'var(--bg3)',
                  position: 'relative', transition: 'all .2s',
                }}>
                {p.popular && (
                  <div style={{
                    position: 'absolute', top: -10, left: '50%', transform: 'translateX(-50%)',
                    background: 'var(--grad)', color: '#fff',
                    fontSize: 9, fontWeight: 800, padding: '2px 8px', borderRadius: 99, whiteSpace: 'nowrap',
                  }}>POPULAR</div>
                )}
                <div style={{ fontSize: 18 }}>{p.emoji}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: selected === p.id ? p.color : 'var(--t2)', marginTop: 2 }}>{p.label}</div>
              </button>
            ))}
          </div>

          {/* Selected plan detail */}
          {sel && (
            <motion.div key={sel.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              style={{ background: 'var(--bg3)', borderRadius: 20, padding: '20px', border: `2px solid ${sel.color}40`, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 13, color: sel.color, fontWeight: 600, marginBottom: 4 }}>{sel.target}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 32, fontWeight: 800 }}>R$ {price}</span>
                    <span style={{ color: 'var(--t3)', fontSize: 14 }}>/mês</span>
                    {annual && <span style={{ fontSize: 13, color: 'var(--t3)', textDecoration: 'line-through' }}>R$ {originalPrice}</span>}
                  </div>
                  {annual && <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>Economia de R$ {(originalPrice - price) * 12}/ano</div>}
                </div>
                <span style={{ fontSize: 32 }}>{sel.emoji}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sel.features.map((f, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', background: `${sel.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Check size={12} style={{ color: sel.color }} />
                    </div>
                    <span style={{ fontSize: 14, color: 'var(--t2)' }}>{f}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {current === selected ? (
            <div style={{ width: '100%', padding: '16px', borderRadius: 14, background: 'rgba(34,197,94,0.1)', border: '1.5px solid rgba(34,197,94,0.3)', textAlign: 'center', color: 'var(--success)', fontWeight: 700 }}>
              ✓ Plano atual
            </div>
          ) : (
            <button className="btn-grad" style={{ width: '100%', padding: '17px', fontSize: 16, fontWeight: 800 }}>
              {sel?.emoji} Assinar {sel?.label} — R$ {price}/mês
            </button>
          )}

          <p style={{ color: 'var(--t3)', fontSize: 11, textAlign: 'center', marginTop: 12 }}>
            Pagamento via MercadoPago • Cancele quando quiser • Sem fidelidade
          </p>
          <div style={{ height: 16 }} />
        </div>
      </motion.div>
    </motion.div>
  );
}

function compressImg(file: File, maxW = 400): Promise<string> {
  return new Promise(resolve => {
    const r = new FileReader();
    r.onload = ev => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxW) { h = (maxW / w) * h; w = maxW; }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d')?.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.7));
      };
      img.src = ev.target?.result as string;
    };
    r.readAsDataURL(file);
  });
}
