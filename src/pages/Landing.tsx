import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import { DEMO_USER } from '../lib/demo';
import { Eye, EyeOff, Zap, Shield, Star } from 'lucide-react';

type Mode = 'home' | 'login' | 'register';

export default function Landing() {
  const [mode, setMode] = useState<Mode>('home');
  const [userType, setUserType] = useState<'client' | 'pro' | 'company'>('client');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const nav = useNavigate();

  const { setCurrentUser } = useStore();
  const noSupabase = !isConfigured;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (noSupabase) { demoLogin(); return; }
    setLoading(true); setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) setError(err.message);
    setLoading(false);
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (noSupabase) { demoLogin(); return; }
    if (!name.trim()) { setError('Informe seu nome'); return; }
    setLoading(true); setError('');
    const { data, error: err } = await supabase.auth.signUp({ email, password });
    if (err) { setError(err.message); setLoading(false); return; }
    if (data.user) {
      await supabase.from('users').insert({
        auth_id: data.user.id,
        email,
        name,
        user_type: userType,
        plan: 'free',
      });
    }
    setLoading(false);
    nav('/onboarding');
  }

  async function handleGoogle() {
    if (noSupabase) { demoLogin(); return; }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/app/discover` },
    });
  }

  function demoLogin() {
    setCurrentUser({ ...DEMO_USER, user_type: userType });
    nav('/app/discover');
  }

  const features = [
    { icon: <Zap size={20} />, text: 'Swipe para contratar' },
    { icon: <Shield size={20} />, text: 'Profissionais verificados' },
    { icon: <Star size={20} />, text: 'Match bidirecional' },
  ];

  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      background: 'var(--bg)', overflow: 'hidden', position: 'relative',
    }}>
      {/* BG gradient blobs */}
      <div style={{
        position: 'absolute', top: -120, right: -80,
        width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(242,18,121,0.18) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: -80, left: -60,
        width: 300, height: 300,
        background: 'radial-gradient(circle, rgba(255,107,53,0.14) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <AnimatePresence mode="wait">
        {mode === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '0 24px' }}
          >
            {/* Hero */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 24 }}>
              <motion.div
                animate={{ rotate: [0, -5, 5, -5, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                style={{ fontSize: 72 }}
              >🔥</motion.div>

              <div>
                <h1 style={{
                  fontFamily: "'Syne',sans-serif",
                  fontSize: 52, fontWeight: 800, margin: 0, lineHeight: 1,
                  background: 'var(--grad)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}>SERVIX</h1>
                <p style={{ color: 'var(--t2)', fontSize: 18, margin: '10px 0 0', fontWeight: 500 }}>
                  Tinder para serviços
                </p>
              </div>

              <p style={{ color: 'var(--t2)', fontSize: 15, maxWidth: 280, lineHeight: 1.6, margin: 0 }}>
                Encontre o profissional perfeito com um swipe. Matching bidirecional para garantia mútua.
              </p>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
                {features.map((f, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '6px 14px', borderRadius: 99,
                    background: 'var(--bg3)', color: 'var(--t2)', fontSize: 13,
                    border: '1px solid var(--border)',
                  }}>
                    <span style={{ color: 'var(--red)' }}>{f.icon}</span>
                    {f.text}
                  </div>
                ))}
              </div>
            </div>

            {/* CTAs */}
            <div style={{ padding: '24px 0 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {noSupabase ? (
                <>
                  <button className="btn-grad" style={{ width: '100%', fontSize: 17, padding: '16px' }}
                    onClick={() => demoLogin()}>
                    🚀 Entrar como Cliente (demo)
                  </button>
                  <button className="btn-outline" style={{ width: '100%', fontSize: 17, padding: '15px' }}
                    onClick={() => { setUserType('pro'); demoLogin(); }}>
                    ⚡ Entrar como Profissional (demo)
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="divider" />
                    <span style={{ color: 'var(--t3)', fontSize: 12, flexShrink: 0 }}>ou com conta real</span>
                    <div className="divider" />
                  </div>
                  <button className="btn-ghost" style={{ width: '100%' }} onClick={() => setMode('login')}>
                    Entrar com email
                  </button>
                  <button className="btn-ghost" style={{ width: '100%' }} onClick={() => setMode('register')}>
                    Criar conta
                  </button>
                </>
              ) : (
                <>
                  <button className="btn-grad" style={{ width: '100%', fontSize: 17, padding: '16px' }}
                    onClick={() => setMode('register')}>
                    Começar agora
                  </button>
                  <button className="btn-outline" style={{ width: '100%', fontSize: 17, padding: '15px' }}
                    onClick={() => setMode('login')}>
                    Já tenho conta
                  </button>
                </>
              )}
              <p style={{ textAlign: 'center', color: 'var(--t3)', fontSize: 12, margin: 0 }}>
                Ao continuar você aceita os Termos de Uso e Política de Privacidade
              </p>
            </div>
          </motion.div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <motion.div
            key={mode}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            style={{
              display: 'flex', flexDirection: 'column', height: '100%',
              padding: '60px 24px 40px',
            }}
          >
            <button className="btn-ghost" style={{ alignSelf: 'flex-start', marginBottom: 24, padding: '8px 0' }}
              onClick={() => { setMode('home'); setError(''); }}>
              ← Voltar
            </button>

            <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 28, fontWeight: 800, margin: '0 0 6px' }}>
              {mode === 'login' ? 'Bem-vindo de volta 👋' : 'Criar conta 🚀'}
            </h2>
            <p style={{ color: 'var(--t2)', fontSize: 15, margin: '0 0 32px' }}>
              {mode === 'login' ? 'Entre na sua conta SERVIX' : 'Junte-se à maior rede de serviços'}
            </p>

            {mode === 'register' && (
              <div style={{ marginBottom: 20 }}>
                <p style={{ color: 'var(--t2)', fontSize: 13, marginBottom: 10 }}>Sou:</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['client', 'pro', 'company'] as const).map(t => (
                    <button key={t}
                      onClick={() => setUserType(t)}
                      style={{
                        flex: 1, padding: '10px 4px', borderRadius: 12,
                        border: `1.5px solid ${userType === t ? 'var(--red)' : 'var(--border)'}`,
                        background: userType === t ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                        color: userType === t ? 'var(--red)' : 'var(--t2)',
                        fontSize: 13, fontWeight: 600, cursor: 'pointer',
                        transition: 'all .2s',
                      }}>
                      {t === 'client' ? '🙋 Cliente' : t === 'pro' ? '⚡ Profissional' : '🏢 Empresa'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={mode === 'login' ? handleLogin : handleRegister}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {mode === 'register' && (
                <input className="input" placeholder="Seu nome completo"
                  value={name} onChange={e => setName(e.target.value)} required />
              )}
              <input className="input" type="email" placeholder="Email"
                value={email} onChange={e => setEmail(e.target.value)} required />
              <div style={{ position: 'relative' }}>
                <input className="input" type={showPw ? 'text' : 'password'}
                  placeholder="Senha" value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingRight: 48 }} required />
                <button type="button"
                  onClick={() => setShowPw(p => !p)}
                  style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)',
                  }}>
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {error && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 10, padding: '10px 14px', color: '#ef4444', fontSize: 13,
                }}>
                  {error}
                </div>
              )}

              <button className="btn-grad" type="submit" disabled={loading}
                style={{ width: '100%', marginTop: 4, padding: '16px' }}>
                {loading ? <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                  : mode === 'login' ? 'Entrar' : 'Criar conta'}
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0' }}>
              <div className="divider" />
              <span style={{ color: 'var(--t3)', fontSize: 13, flexShrink: 0 }}>ou</span>
              <div className="divider" />
            </div>

            <button onClick={handleGoogle}
              style={{
                width: '100%', padding: '14px', borderRadius: 14,
                background: 'var(--bg3)', border: '1.5px solid var(--border)',
                color: 'var(--text)', fontSize: 15, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                transition: 'background .2s',
              }}>
              <img src="https://www.google.com/favicon.ico" width={18} height={18} alt="Google" />
              Continuar com Google
            </button>

            {noSupabase && (
              <p style={{ textAlign: 'center', color: 'var(--t3)', fontSize: 12, marginTop: 16 }}>
                ⚠️ Modo demo — configure VITE_SUPABASE_URL para salvar dados
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
