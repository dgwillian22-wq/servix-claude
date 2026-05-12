import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import { Send, Check, Upload, ChevronRight } from 'lucide-react';
import type { User } from '../types';
import { CATEGORIES } from '../types';

interface ChatMessage { role: 'bot' | 'user'; text: string; }

const BOT_PRO_QUESTIONS = [
  { key: 'role', q: 'Oi! 👋 Sou a Servix AI. Qual é o seu serviço principal? Ex: Eletricista, Pintor, Personal Trainer...' },
  { key: 'pro_company', q: 'Você trabalha por conta própria ou tem empresa? Se tiver empresa, qual o nome?' },
  { key: 'pro_years', q: 'Há quantos anos você trabalha nessa área?' },
  { key: 'location_name', q: 'Qual cidade e bairro você atende? Ex: São Paulo — Pinheiros' },
  { key: 'whatsapp', q: 'Qual seu WhatsApp? (Com DDD, ex: 11999999999)' },
  { key: 'bio', q: 'Se apresente em 2 linhas — o que te diferencia dos outros profissionais?' },
  { key: 'tags', q: 'Quais são suas 3 especialidades? Ex: Instalação elétrica, Curto-circuito, Gerador' },
  { key: 'business_hours', q: 'Qual seu horário de atendimento? Ex: Segunda a sexta, 8h–18h' },
];

const BOT_CLIENT_QUESTIONS = [
  { key: 'service_need', q: 'Oi! 👋 Que tipo de serviço você está buscando? Ex: Eletricista, Faxina, Personal Trainer...' },
  { key: 'location_name', q: 'Em qual cidade e bairro você precisa do serviço?' },
  { key: 'whatsapp', q: 'Qual seu WhatsApp para contato? (Com DDD)' },
  { key: 'urgency', q: 'É urgente ou pode agendar? Quando você precisaria do serviço?' },
];

export default function Onboarding() {
  const { currentUser, setCurrentUser } = useStore();
  const nav = useNavigate();
  const userType = currentUser?.user_type || 'client';
  const questions = userType === 'client' ? BOT_CLIENT_QUESTIONS : BOT_PRO_QUESTIONS;

  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'bot', text: questions[0].q }
  ]);
  const [input, setInput] = useState('');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<'chat' | 'photos' | 'done'>('chat');
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  function addBotMessage(text: string) {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages(m => [...m, { role: 'bot', text }]);
    }, 900);
  }

  function handleSend() {
    if (!input.trim()) return;
    const ans = input.trim();
    setMessages(m => [...m, { role: 'user', text: ans }]);
    setAnswers(a => ({ ...a, [questions[step].key]: ans }));
    setInput('');
    const nextStep = step + 1;
    if (nextStep < questions.length) {
      setStep(nextStep);
      addBotMessage(questions[nextStep].q);
    } else {
      addBotMessage('Perfeito! 🎉 Agora adicione até 6 fotos para seu perfil. Isso aumenta muito suas chances de match!');
      setTimeout(() => setPhase('photos'), 1400);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const compressed = await Promise.all(files.slice(0, 6 - photos.length).map((f: File) => compressImage(f)));
    setPhotos(p => [...p, ...compressed].slice(0, 6));
  }

  async function handleFinish() {
    setSaving(true);
    const profileData: Partial<User> = {
      bio: answers.bio || '',
      role: answers.role || answers.service_need || '',
      location_name: answers.location_name || '',
      whatsapp: answers.whatsapp || '',
      tags: answers.tags ? answers.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      photos: photos.length ? photos : [],
      avatar: photos[0] || '',
      pro_data: {
        company: answers.pro_company || '',
        years: parseInt(answers.pro_years) || 0,
        businessHours: answers.business_hours || '',
      },
    };

    if (isConfigured && currentUser) {
      const { data } = await supabase
        .from('users')
        .update(profileData)
        .eq('id', currentUser.id)
        .select()
        .single();
      if (data) setCurrentUser(data as User);
    } else {
      // Demo mode
      setCurrentUser({ ...currentUser!, ...profileData } as User);
    }

    setSaving(false);
    nav('/app/discover');
  }

  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      background: 'var(--bg)', position: 'relative',
    }}>
      {/* Header */}
      <div style={{
        padding: '20px 20px 12px',
        background: 'var(--bg2)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{ fontSize: 36 }}>🤖</div>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16 }}>Servix AI</div>
          <div style={{ color: 'var(--success)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
            <div className="status-dot status-dot-online" style={{ width: 6, height: 6 }} />
            Online agora
          </div>
        </div>
        <div style={{ marginLeft: 'auto', color: 'var(--t3)', fontSize: 13 }}>
          {step + 1}/{questions.length}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'chat' && (
          <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Progress bar */}
            <div style={{ height: 3, background: 'var(--bg3)' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${((step) / questions.length) * 100}%` }}
                style={{ height: '100%', background: 'var(--grad)', transition: 'width .4s' }}
              />
            </div>

            {/* Messages */}
            <div className="scroll-content" style={{ padding: '16px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {messages.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 8 }}>
                  {m.role === 'bot' && (
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%', fontSize: 18,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'var(--bg3)', flexShrink: 0, alignSelf: 'flex-end',
                    }}>🤖</div>
                  )}
                  <div className={m.role === 'user' ? 'bubble-out' : 'bubble-in'}>
                    {m.text}
                  </div>
                </motion.div>
              ))}
              {typing && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg3)' }}>🤖</div>
                  <div className="bubble-in" style={{ display: 'flex', gap: 4, padding: '12px 16px' }}>
                    {[0, 1, 2].map(i => (
                      <motion.div key={i}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                        style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--t3)' }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
              <div ref={bottomRef} style={{ height: 80 }} />
            </div>

            {/* Input */}
            {!typing && (
              <div style={{
                padding: '12px 16px calc(12px + var(--safe-bottom))',
                background: 'var(--bg2)', borderTop: '1px solid var(--border)',
                display: 'flex', gap: 10,
              }}>
                <input className="input" value={input} onChange={e => setInput(e.target.value)}
                  placeholder="Digite sua resposta..."
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  style={{ flex: 1 }}
                />
                <button className="btn-grad" onClick={handleSend} style={{ padding: '12px 16px', borderRadius: 12 }}>
                  <Send size={18} />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {phase === 'photos' && (
          <motion.div key="photos" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}
            style={{ flex: 1, padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, margin: '0 0 8px' }}>
                Adicione suas fotos 📸
              </h2>
              <p style={{ color: 'var(--t2)', fontSize: 14, margin: 0 }}>
                Perfis com fotos recebem <strong style={{ color: 'var(--red)' }}>10x mais</strong> matches
              </p>
            </div>

            {/* Photo grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}
                  onClick={() => i >= photos.length && fileRef.current?.click()}
                  style={{
                    aspectRatio: '1', borderRadius: 16,
                    background: photos[i] ? 'transparent' : 'var(--bg3)',
                    border: `2px dashed ${photos[i] ? 'transparent' : 'var(--border2)'}`,
                    overflow: 'hidden', cursor: i >= photos.length ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    position: 'relative', transition: 'border-color .2s',
                  }}>
                  {photos[i]
                    ? <img src={photos[i]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : i === photos.length
                      ? <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'var(--t3)' }}>
                          <Upload size={22} />
                          <span style={{ fontSize: 11 }}>Adicionar</span>
                        </div>
                      : <span style={{ color: 'var(--bg4)', fontSize: 24 }}>{i + 1}</span>
                  }
                  {photos[i] && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setPhotos(p => p.filter((_, idx) => idx !== i)); }}
                      style={{
                        position: 'absolute', top: 4, right: 4,
                        background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%',
                        width: 24, height: 24, cursor: 'pointer', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
                      }}>✕</button>
                  )}
                </div>
              ))}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handlePhotoUpload} />

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn-grad" onClick={handleFinish} disabled={saving}
                style={{ width: '100%', padding: '16px' }}>
                {saving
                  ? <><span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> Salvando...</>
                  : <><Check size={18} /> Concluir e entrar no app</>}
              </button>
              {photos.length === 0 && (
                <button className="btn-ghost" style={{ width: '100%', color: 'var(--t3)' }}
                  onClick={handleFinish}>
                  Pular por enquanto
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function compressImage(file: File, maxW = 800): Promise<string> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxW) { h = (maxW / w) * h; w = maxW; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}
