import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import type { User } from '../types';
import { useStore } from '../store';
import confetti from 'canvas-confetti';

interface Props { user: User; onClose: () => void; }

export default function MatchModal({ user, onClose }: Props) {
  const { currentUser } = useStore();
  const nav = useNavigate();

  useEffect(() => {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.5 },
      colors: ['#f21279', '#ff6b35', '#ffffff', '#ffdd00'],
    });
  }, []);

  function handleChat() {
    onClose();
    nav('/app/matches');
  }

  const myAvatar = currentUser?.avatar || '';
  const theirAvatar = user.avatar || '';

  return (
    <motion.div
      className="modal-overlay center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.7, opacity: 0 }}
        transition={{ type: 'spring', damping: 14 }}
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg2)',
          borderRadius: 28,
          padding: '40px 28px 32px',
          maxWidth: 320, width: '90%',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          gap: 20, textAlign: 'center',
          border: '1px solid var(--border)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background gradient */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(242,18,121,0.15) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ fontSize: 32 }}>🎊</div>

        <div>
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, margin: '0 0 6px', color: 'var(--text)' }}>
            É um Match!
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: 14, margin: 0 }}>
            Vocês se conectaram! Agora é só conversar.
          </p>
        </div>

        {/* Avatars */}
        <div style={{ display: 'flex', alignItems: 'center', gap: -12 }}>
          <Avatar src={myAvatar} name={currentUser?.name || 'Você'} size={80} />
          <div style={{
            zIndex: 1, width: 36, height: 36, borderRadius: '50%',
            background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, border: '3px solid var(--bg2)', margin: '0 -8px',
          }}>🔥</div>
          <Avatar src={theirAvatar} name={user.name} size={80} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <button className="btn-grad" onClick={handleChat} style={{ width: '100%', padding: '14px' }}>
            Iniciar conversa 💬
          </button>
          <button className="btn-ghost" onClick={onClose} style={{ width: '100%' }}>
            Continuar vendo profissionais
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Avatar({ src, name, size }: { src: string; name: string; size: number }) {
  if (src) return (
    <img src={src} alt={name}
      style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover',
        border: '3px solid var(--bg2)', boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }}
    />
  );
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontWeight: 800, fontSize: size * 0.4,
      fontFamily: "'Syne',sans-serif",
      border: '3px solid var(--bg2)', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
    }}>{name[0]?.toUpperCase()}</div>
  );
}
