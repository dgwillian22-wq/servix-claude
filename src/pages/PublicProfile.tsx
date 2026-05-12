import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import type { User } from '../types';
import { DEMO_PROS } from '../lib/demo';
import { Share2, Star, MapPin, Phone, MessageCircle, ArrowLeft, Check, Clock, Award } from 'lucide-react';

export default function PublicProfile() {
  const { slug } = useParams<{ slug: string }>();
  const nav = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => { loadUser(); }, [slug]);

  async function loadUser() {
    if (!isConfigured) {
      const demo = DEMO_PROS.find(p => p.id === slug);
      setUser(demo || DEMO_PROS[0]);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from('users').select('*').eq('id', slug).single();
    setUser(data as User);
    setLoading(false);
  }

  function share() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div className="spinner" />
    </div>
  );

  if (!user) return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, background: 'var(--bg)' }}>
      <div style={{ fontSize: 48 }}>🤷</div>
      <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>Profissional não encontrado</h2>
      <button className="btn-grad" onClick={() => nav('/')}>Ir para o início</button>
    </div>
  );

  const photos = user.photos?.length ? user.photos : user.avatar ? [user.avatar] : [];
  const photo = photos[photoIdx] || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=600&background=f21279&color=fff`;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', overflowY: 'auto' }}>
      {/* Hero photo */}
      <div style={{ position: 'relative', height: 340 }}>
        <img src={photo} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, transparent 40%, rgba(0,0,0,0.9) 100%)',
        }} />

        {/* Nav */}
        <div style={{ position: 'absolute', top: 16, left: 16, right: 16, display: 'flex', justifyContent: 'space-between' }}>
          <button onClick={() => nav(-1)} style={{
            background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%',
            width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#fff', backdropFilter: 'blur(4px)',
          }}><ArrowLeft size={20} /></button>
          <button onClick={share} style={{
            background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%',
            width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#fff', backdropFilter: 'blur(4px)',
          }}>{copied ? <Check size={18} style={{ color: '#22c55e' }} /> : <Share2 size={18} />}</button>
        </div>

        {/* Photo dots */}
        {photos.length > 1 && (
          <div style={{ position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 4 }}>
            {photos.map((_, i) => (
              <div key={i} onClick={() => setPhotoIdx(i)} style={{
                width: i === photoIdx ? 20 : 6, height: 6, borderRadius: 3,
                background: i === photoIdx ? '#fff' : 'rgba(255,255,255,0.5)',
                cursor: 'pointer', transition: 'width .2s',
              }} />
            ))}
          </div>
        )}

        {/* Name */}
        <div style={{ position: 'absolute', bottom: 20, left: 20, right: 20 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
            {user.is_online && <span className="badge badge-green">🟢 Online agora</span>}
            {user.plan !== 'free' && (
              <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: 'rgba(59,130,246,0.3)', color: '#93c5fd' }}>
                ✓ {user.plan.toUpperCase()}
              </span>
            )}
          </div>
          <h1 style={{ color: '#fff', fontFamily: "'Syne',sans-serif", fontSize: 28, fontWeight: 800, margin: '0 0 4px' }}>
            {user.name}
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, margin: 0 }}>{user.role}</p>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '20px', maxWidth: 600, margin: '0 auto' }}>
        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20 }}>
          {[
            { icon: <Star size={16} />, value: (user.rating ?? 5).toFixed(1), label: 'Avaliação' },
            { icon: <Award size={16} />, value: user.completed_matches ?? 0, label: 'Serviços' },
            { icon: <Clock size={16} />, value: user.response_time ? `${user.response_time}min` : 'Rápido', label: 'Resposta' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className="card" style={{ padding: '12px', textAlign: 'center' }}>
              <div style={{ color: 'var(--red)', display: 'flex', justifyContent: 'center', marginBottom: 4 }}>{s.icon}</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>{s.value}</div>
              <div style={{ color: 'var(--t3)', fontSize: 11 }}>{s.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Bio */}
        {user.bio && (
          <div className="card" style={{ padding: '16px', marginBottom: 14 }}>
            <p className="section-label">Sobre</p>
            <p style={{ color: 'var(--t2)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{user.bio}</p>
          </div>
        )}

        {/* Tags */}
        {user.tags?.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <p className="section-label">Especialidades</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {user.tags.map((t, i) => <span key={i} className="tag">{t}</span>)}
            </div>
          </div>
        )}

        {/* Info */}
        <div className="card" style={{ padding: '16px', marginBottom: 14 }}>
          <p className="section-label">Informações</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {user.location_name && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--t2)', fontSize: 14 }}>
                <MapPin size={16} style={{ color: 'var(--red)' }} /> {user.location_name}
              </div>
            )}
            {user.pro_data?.businessHours && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--t2)', fontSize: 14 }}>
                <Clock size={16} style={{ color: 'var(--info)' }} /> {user.pro_data.businessHours}
              </div>
            )}
            {user.pro_data?.years && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--t2)', fontSize: 14 }}>
                <Award size={16} style={{ color: 'var(--gold)' }} /> {user.pro_data.years} anos de experiência
              </div>
            )}
          </div>
        </div>

        {/* Photo gallery */}
        {photos.length > 1 && (
          <div style={{ marginBottom: 20 }}>
            <p className="section-label">Galeria</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
              {photos.map((p, i) => (
                <div key={i} onClick={() => setPhotoIdx(i)}
                  style={{ aspectRatio: '1', borderRadius: 12, overflow: 'hidden', cursor: 'pointer',
                    border: i === photoIdx ? '2px solid var(--red)' : '2px solid transparent' }}>
                  <img src={p} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {user.whatsapp && (
            <a href={`https://wa.me/55${user.whatsapp}`} target="_blank" rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                padding: '16px', borderRadius: 14, textDecoration: 'none',
                background: '#25D366', color: '#fff',
                fontWeight: 700, fontSize: 16, fontFamily: "'DM Sans',sans-serif",
              }}>
              <Phone size={18} /> Contato via WhatsApp
            </a>
          )}
          <button className="btn-grad" onClick={() => nav('/')}
            style={{ padding: '16px' }}>
            <MessageCircle size={18} /> Contratar no SERVIX
          </button>
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: 28, color: 'var(--t3)', fontSize: 12 }}>
          <span style={{ background: 'var(--grad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: 700 }}>
            🔥 SERVIX
          </span>
          {' '}— Tinder para serviços
        </div>

        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}
