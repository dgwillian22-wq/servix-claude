import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { Message, User } from '../types';
import { ArrowLeft, Send, Star, Check, X, DollarSign, ChevronUp } from 'lucide-react';
import { DEMO_PROS } from '../lib/demo';

const MSG_COLS = 'id, chat_id, sender_id, text, type, quote_price, quote_desc, quote_status, is_read, created_at';
const USER_COLS = 'id, name, avatar, role, is_online';

export default function ChatRoom() {
  const { chatId } = useParams<{ chatId: string }>();
  const { currentUser } = useStore();
  const nav = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [quotePrice, setQuotePrice] = useState('');
  const [quoteDesc, setQuoteDesc] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastTsRef = useRef<string>('');
  const isPro = currentUser?.user_type === 'pro' || currentUser?.user_type === 'company';

  useEffect(() => { loadChat(); }, [chatId]);

  // Track latest message timestamp for incremental polling
  useEffect(() => {
    if (messages.length > 0) {
      lastTsRef.current = messages[messages.length - 1].created_at;
    }
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll for new messages every 5s — much cheaper than Realtime subscription
  useEffect(() => {
    if (!isConfigured || !chatId) return;
    const interval = setInterval(async () => {
      if (!lastTsRef.current) return;
      const { data } = await supabase.from('messages')
        .select(MSG_COLS)
        .eq('chat_id', chatId)
        .gt('created_at', lastTsRef.current)
        .order('created_at');
      if (!data?.length) return;
      setMessages(m => [...m, ...data as Message[]]);
      const toRead = data.filter(m => m.sender_id !== currentUser?.id).map(m => m.id);
      if (toRead.length) {
        supabase.from('messages').update({ is_read: true }).in('id', toRead);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [chatId, currentUser?.id]);

  async function loadChat() {
    setLoading(true);
    if (!isConfigured || !currentUser) {
      const demoIdx = parseInt(chatId?.replace('demo-chat-', '') || '0');
      setOtherUser(DEMO_PROS[demoIdx] || DEMO_PROS[0]);
      setMessages([
        { id: 'm1', chat_id: chatId!, sender_id: DEMO_PROS[0].id, text: 'Oi! Vi que você precisa de um serviço. Como posso ajudar?', type: 'text', is_read: true, created_at: new Date(Date.now() - 7200000).toISOString() },
        { id: 'm2', chat_id: chatId!, sender_id: 'demo-user', text: 'Olá! Sim, preciso de ajuda com instalação elétrica.', type: 'text', is_read: true, created_at: new Date(Date.now() - 7100000).toISOString() },
        { id: 'm3', chat_id: chatId!, sender_id: DEMO_PROS[0].id, text: 'Perfeito! Tenho disponibilidade essa semana. Qual o endereço?', type: 'text', is_read: true, created_at: new Date(Date.now() - 3600000).toISOString() },
      ]);
      setLoading(false);
      return;
    }

    // Only fetch needed user columns for chat header
    const { data: chat } = await supabase.from('chats')
      .select(`id, user1_id, user2_id, user1:user1_id(${USER_COLS}), user2:user2_id(${USER_COLS})`)
      .eq('id', chatId).single();

    if (chat) {
      setOtherUser((chat as any).user1_id === currentUser.id ? (chat as any).user2 : (chat as any).user1);
    }

    // Fetch last 50 messages only
    const { data: msgs, count } = await supabase.from('messages')
      .select(MSG_COLS, { count: 'exact' })
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(50);

    const sorted = (msgs || []).reverse() as Message[];
    setMessages(sorted);
    setHasMore((count ?? 0) > 50);

    await supabase.from('messages').update({ is_read: true })
      .eq('chat_id', chatId).neq('sender_id', currentUser.id);

    setLoading(false);
  }

  async function loadMoreMessages() {
    if (!isConfigured || !chatId || !messages.length) return;
    setLoadingMore(true);
    const oldest = messages[0].created_at;
    const { data } = await supabase.from('messages')
      .select(MSG_COLS)
      .eq('chat_id', chatId)
      .lt('created_at', oldest)
      .order('created_at', { ascending: false })
      .limit(50);
    const older = (data || []).reverse() as Message[];
    setMessages(m => [...older, ...m]);
    setHasMore(older.length === 50);
    setLoadingMore(false);
  }

  async function sendMessage(text: string, type: Message['type'] = 'text', extra?: Partial<Message>) {
    if (!currentUser) return;
    const msg: Partial<Message> = {
      chat_id: chatId!, sender_id: currentUser.id,
      text, type, is_read: false, ...extra,
    };
    if (!isConfigured) {
      setMessages(m => [...m, { ...msg, id: `local-${Date.now()}`, created_at: new Date().toISOString() } as Message]);
      return;
    }
    const { data: inserted } = await supabase.from('messages').insert(msg).select(MSG_COLS).single();
    if (inserted) setMessages(m => [...m, inserted as Message]);
    supabase.from('chats').update({ last_message: text, last_message_at: new Date().toISOString() }).eq('id', chatId);
  }

  function handleSend() {
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
  }

  async function sendQuote() {
    if (!quotePrice) return;
    await sendMessage(`Orçamento: R$ ${quotePrice} — ${quoteDesc}`, 'quote', {
      quote_price: parseFloat(quotePrice),
      quote_desc: quoteDesc,
      quote_status: 'pending',
    });
    setShowQuote(false); setQuotePrice(''); setQuoteDesc('');
  }

  async function handleQuoteAction(msgId: string, action: 'accepted' | 'rejected') {
    if (!isConfigured) {
      setMessages(m => m.map(msg => msg.id === msgId ? { ...msg, quote_status: action } : msg));
      return;
    }
    await supabase.from('messages').update({ quote_status: action }).eq('id', msgId);
    setMessages(m => m.map(msg => msg.id === msgId ? { ...msg, quote_status: action } : msg));
    if (action === 'accepted') sendMessage('✅ Orçamento aceito! Vamos combinar os detalhes.');
  }

  async function submitReview() {
    if (!currentUser || !otherUser) return;
    if (isConfigured) {
      await supabase.from('reviews').insert({
        reviewer_id: currentUser.id, reviewed_id: otherUser.id,
        chat_id: chatId, rating: reviewRating, comment: reviewText,
      });
    }
    await sendMessage(`⭐ Avaliação: ${reviewRating}/5 — "${reviewText}"`, 'review');
    setShowReview(false); setReviewText(''); setReviewRating(5);
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
        background: 'var(--bg2)', borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <button className="btn-ghost" onClick={() => nav(-1)} style={{ padding: 8 }}>
          <ArrowLeft size={20} />
        </button>
        {otherUser?.avatar
          ? <img src={otherUser.avatar} className="avatar" style={{ width: 40, height: 40 }} alt="" />
          : <div className="avatar-placeholder" style={{ width: 40, height: 40, fontSize: 16 }}>
              {otherUser?.name?.[0] || '?'}
            </div>
        }
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{otherUser?.name || '—'}</div>
          <div style={{ color: otherUser?.is_online ? 'var(--success)' : 'var(--t3)', fontSize: 12 }}>
            {otherUser?.is_online ? '🟢 Online' : (otherUser as any)?.role || ''}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setShowReview(true)} title="Avaliar">
          <Star size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="scroll-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {hasMore && (
          <button onClick={loadMoreMessages} disabled={loadingMore}
            style={{
              alignSelf: 'center', background: 'var(--bg3)', border: '1px solid var(--border)',
              borderRadius: 20, padding: '6px 16px', color: 'var(--t2)', fontSize: 12,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}>
            {loadingMore ? <div className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} /> : <ChevronUp size={14} />}
            Carregar mensagens anteriores
          </button>
        )}
        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>}
        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUser?.id || (msg.sender_id === 'demo-user' && !isConfigured && currentUser?.id === 'demo-user');
          if (msg.type === 'quote') return <QuoteMessage key={msg.id} msg={msg} isMe={isMe} onAction={handleQuoteAction} />;
          return (
            <motion.div key={msg.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
              <div className={isMe ? 'bubble-out' : 'bubble-in'}>
                {msg.text}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3, marginTop: 4 }}>
                  <span style={{ fontSize: 10, opacity: 0.6 }}>{formatTime(msg.created_at)}</span>
                  {isMe && <span style={{ fontSize: 10, opacity: 0.7 }}>{msg.is_read ? '✓✓' : '✓'}</span>}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '10px 16px calc(10px + var(--safe-bottom))',
        borderTop: '1px solid var(--border)', background: 'var(--bg2)',
        display: 'flex', gap: 8, flexShrink: 0,
      }}>
        {isPro && (
          <button className="icon-btn" onClick={() => setShowQuote(true)} title="Enviar orçamento">
            <DollarSign size={18} />
          </button>
        )}
        <input className="input" value={input} onChange={e => setInput(e.target.value)}
          placeholder="Mensagem..." onKeyDown={e => e.key === 'Enter' && handleSend()}
          style={{ flex: 1, padding: '10px 14px' }} />
        <button className="btn-grad" onClick={handleSend} disabled={!input.trim()}
          style={{ padding: '10px 16px', borderRadius: 12 }}>
          <Send size={18} />
        </button>
      </div>

      {/* Quote modal */}
      <AnimatePresence>
        {showQuote && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowQuote(false)}>
            <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', padding: '24px 20px 32px', width: '100%' }}>
              <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: '0 0 20px' }}>💰 Enviar Orçamento</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--t2)', fontSize: 15 }}>R$</span>
                  <input className="input" type="number" placeholder="0,00" value={quotePrice}
                    onChange={e => setQuotePrice(e.target.value)} style={{ paddingLeft: 36 }} />
                </div>
                <textarea className="input" placeholder="Descrição do serviço..." value={quoteDesc}
                  onChange={e => setQuoteDesc(e.target.value)}
                  style={{ resize: 'none', height: 80 }} />
                <button className="btn-grad" onClick={sendQuote} style={{ width: '100%', padding: '14px' }}>
                  Enviar orçamento
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showReview && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowReview(false)}>
            <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', padding: '24px 20px 32px', width: '100%' }}>
              <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: '0 0 20px' }}>⭐ Avaliar {otherUser?.name}</h3>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginBottom: 20 }}>
                {[1,2,3,4,5].map(s => (
                  <button key={s} onClick={() => setReviewRating(s)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 32, color: s <= reviewRating ? '#fbbf24' : 'var(--bg4)' }}>★</button>
                ))}
              </div>
              <textarea className="input" placeholder="Conte sua experiência..." value={reviewText}
                onChange={e => setReviewText(e.target.value)} style={{ resize: 'none', height: 80, marginBottom: 12 }} />
              <button className="btn-grad" onClick={submitReview} style={{ width: '100%', padding: '14px' }}>
                Enviar avaliação
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function QuoteMessage({ msg, isMe, onAction }: { msg: Message; isMe: boolean; onAction: (id: string, a: 'accepted' | 'rejected') => void }) {
  const status = msg.quote_status;
  const color = status === 'accepted' ? 'var(--success)' : status === 'rejected' ? 'var(--danger)' : 'var(--gold)';
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
      <div style={{
        background: 'var(--bg3)', borderRadius: 16, padding: '14px 16px',
        border: `1.5px solid ${color}40`, maxWidth: '80%',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color: 'var(--gold)', fontWeight: 700 }}>
          <DollarSign size={16} /> Orçamento
        </div>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 800, marginBottom: 4 }}>
          R$ {msg.quote_price?.toFixed(2)}
        </div>
        {msg.quote_desc && <p style={{ color: 'var(--t2)', fontSize: 13, margin: '0 0 10px' }}>{msg.quote_desc}</p>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color, fontWeight: 600 }}>
            {status === 'accepted' ? '✓ Aceito' : status === 'rejected' ? '✕ Recusado' : '⏳ Pendente'}
          </span>
          {!isMe && status === 'pending' && (
            <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
              <button onClick={() => onAction(msg.id, 'rejected')}
                style={{ padding: '5px 10px', borderRadius: 8, background: 'rgba(239,68,68,0.15)', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                <X size={13} /> Recusar
              </button>
              <button onClick={() => onAction(msg.id, 'accepted')}
                style={{ padding: '5px 10px', borderRadius: 8, background: 'rgba(34,197,94,0.15)', border: 'none', color: 'var(--success)', cursor: 'pointer', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Check size={13} /> Aceitar
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
