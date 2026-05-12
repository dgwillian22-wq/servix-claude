import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { Chat, User } from '../types';
import { MessageCircle, Search } from 'lucide-react';
import { DEMO_PROS } from '../lib/demo';

export default function Matches() {
  const { currentUser, clearNotifications } = useStore();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    clearNotifications();
    loadChats();
  }, []);

  useEffect(() => {
    if (!isConfigured || !currentUser) return;
    const ch = supabase.channel('chats-realtime')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'chats',
        filter: `user1_id=eq.${currentUser.id}`,
      }, loadChats)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'chats',
        filter: `user2_id=eq.${currentUser.id}`,
      }, loadChats)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [currentUser]);

  async function loadChats() {
    if (!isConfigured || !currentUser) {
      // Demo chats
      const demoChats: Chat[] = DEMO_PROS.slice(0, 3).map((p, i) => ({
        id: `demo-chat-${i}`, user1_id: 'demo-user', user2_id: p.id,
        last_message: i === 0 ? 'Oi! Vi que você precisa de um eletricista.' : i === 1 ? 'Tenho horário amanhã às 9h!' : 'Obrigada pelo contato! 🎉',
        last_message_at: new Date(Date.now() - i * 3600000).toISOString(),
        created_at: '', other_user: p, unread_count: i === 0 ? 2 : 0,
      }));
      setChats(demoChats);
      setLoading(false);
      return;
    }

    const { data } = await supabase.from('chats')
      .select('*, user1:user1_id(*), user2:user2_id(*)')
      .or(`user1_id.eq.${currentUser.id},user2_id.eq.${currentUser.id}`)
      .order('last_message_at', { ascending: false });

    const mapped = (data || []).map((c: any) => ({
      ...c,
      other_user: c.user1_id === currentUser.id ? c.user2 : c.user1,
    }));
    setChats(mapped);
    setLoading(false);
  }

  const filtered = chats.filter(c =>
    !query || c.other_user?.name?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px' }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 12px' }}>
          💬 Matches
        </h2>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--t3)' }} />
          <input className="input" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Buscar conversa..." style={{ paddingLeft: 38 }} />
        </div>
      </div>

      <div className="scroll-content" style={{ padding: '0 20px' }}>
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <div className="spinner" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 20px', gap: 16 }}>
            <div style={{ fontSize: 48 }}>💫</div>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: 0 }}>
              Nenhum match ainda
            </h3>
            <p style={{ color: 'var(--t2)', fontSize: 14, margin: 0, textAlign: 'center' }}>
              Faça swipe nos profissionais para começar a conversar!
            </p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {filtered.map((chat, i) => (
            <ChatItem key={chat.id} chat={chat} index={i}
              onClick={() => nav(`/app/chat/${chat.id}`)} />
          ))}
        </div>

        <div style={{ height: 80 }} />
      </div>
    </div>
  );
}

function ChatItem({ chat, index, onClick }: { chat: Chat; index: number; onClick: () => void }) {
  const u = chat.other_user;
  const time = formatTime(chat.last_message_at);
  const hasUnread = (chat.unread_count ?? 0) > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      style={{
        display: 'flex', gap: 14, padding: '14px 0',
        borderBottom: '1px solid var(--border)', cursor: 'pointer',
        transition: 'background .15s',
      }}
    >
      {/* Avatar */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        {u?.avatar
          ? <img src={u.avatar} alt={u.name} className="avatar" style={{ width: 52, height: 52 }} />
          : <div className="avatar-placeholder" style={{ width: 52, height: 52, fontSize: 20 }}>
              {u?.name?.[0]?.toUpperCase() || '?'}
            </div>
        }
        {u?.is_online && (
          <div className="status-dot status-dot-online"
            style={{ position: 'absolute', bottom: 2, right: 2, border: '2px solid var(--bg)' }} />
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <span style={{ fontWeight: hasUnread ? 700 : 500, fontSize: 15, color: 'var(--text)' }}>
            {u?.name || '—'}
          </span>
          <span style={{ color: 'var(--t3)', fontSize: 12, flexShrink: 0, marginLeft: 8 }}>{time}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{
            color: hasUnread ? 'var(--text)' : 'var(--t2)', fontSize: 13,
            margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
            fontWeight: hasUnread ? 600 : 400,
          }}>
            {chat.last_message || 'Diga oi! 👋'}
          </p>
          {hasUnread && (
            <div style={{
              width: 20, height: 20, borderRadius: '50%', background: 'var(--red)',
              color: '#fff', fontSize: 11, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginLeft: 8, flexShrink: 0,
            }}>{chat.unread_count}</div>
          )}
        </div>
        {u?.role && (
          <span style={{ color: 'var(--t3)', fontSize: 12 }}>{u.role}</span>
        )}
      </div>
    </motion.div>
  );
}

function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return 'agora';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}min`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
