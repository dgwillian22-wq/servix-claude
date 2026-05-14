import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import { useStore } from '../store';
import type { User } from '../types';
import { CATEGORIES } from '../types';
import { SlidersHorizontal, Star, MapPin, RefreshCw, Heart, X, Zap, Info, Search, ToggleLeft, ToggleRight, Check } from 'lucide-react';
import { DEMO_PROS } from '../lib/demo';

interface Filters {
  search: string;
  category: string;
  location: string;
  distanceKm: number;
  minRating: number;
  onlineOnly: boolean;
  availableNow: boolean;
}

const DEFAULT_FILTERS: Filters = {
  search: '', category: '', location: '',
  distanceKm: 50, minRating: 0,
  onlineOnly: false, availableNow: false,
};

const DISTANCES = [1, 5, 10, 25, 50, 100];

// Haversine formula for real distance calculation
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function Discover() {
  const { currentUser, swipedIds, addSwiped, resetSwiped, setMatchUser, addNotification, monthlySwipes, incrementSwipe } = useStore();
  const [pros, setPros] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [pendingFilters, setPendingFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Request geolocation on mount
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {} // silent fail — user denied
    );
  }, []);

  const activeCount = [
    filters.search, filters.category, filters.location,
    filters.distanceKm < 50, filters.minRating > 0,
    filters.onlineOnly, filters.availableNow,
  ].filter(Boolean).length;

  useEffect(() => { loadPros(); }, [filters, userCoords]);

  async function loadPros() {
    setLoading(true);
    if (!isConfigured) {
      let demo = DEMO_PROS.filter(p => !swipedIds.includes(p.id)).map(p => ({ ...p }));
      if (filters.search) demo = demo.filter(p =>
        p.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        p.role?.toLowerCase().includes(filters.search.toLowerCase()) ||
        p.tags.some(t => t.toLowerCase().includes(filters.search.toLowerCase()))
      );
      if (filters.category) demo = demo.filter(p => p.role?.toLowerCase().includes(filters.category.toLowerCase()));
      if (filters.onlineOnly) demo = demo.filter(p => p.is_online);
      if (filters.availableNow) demo = demo.filter(p => p.available_now);
      if (filters.minRating > 0) demo = demo.filter(p => (p.rating ?? 0) >= filters.minRating);
      // Attach distance if we have GPS
      if (userCoords) {
        demo = demo.map(p => ({
          ...p,
          distance: p.coords?.lat
            ? Math.round(haversineKm(userCoords.lat, userCoords.lng, p.coords.lat!, p.coords.lng!))
            : undefined,
        })).filter(p => !p.distance || p.distance <= filters.distanceKm);
      }
      setPros(demo.map(p => ({ ...p, compat: Math.floor(70 + Math.random() * 30) })));
      setLoading(false);
      return;
    }
    let q = supabase.from('users')
      .select('id,name,avatar,photos,role,rating,bio,tags,location_name,coords,is_online,available_now,rep_score,plan,user_type,completed_matches,response_time,boosted_until')
      .in('user_type', ['pro', 'company'])
      .neq('id', currentUser?.id || '')
      .order('boosted_until', { ascending: false, nullsFirst: false }) // boosted pros first
      .limit(20);
    if (filters.category) q = q.ilike('role', `%${filters.category}%`);
    if (filters.search) q = q.or(`name.ilike.%${filters.search}%,role.ilike.%${filters.search}%`);
    if (filters.onlineOnly) q = q.eq('is_online', true);
    if (filters.availableNow) q = q.eq('available_now', true);
    if (filters.minRating > 0) q = q.gte('rating', filters.minRating);
    const { data } = await q;
    let filtered = (data as User[] || []).filter(u => !swipedIds.includes(u.id));
    if (userCoords) {
      filtered = filtered.map(u => ({
        ...u,
        distance: u.coords?.lat
          ? Math.round(haversineKm(userCoords.lat, userCoords.lng, u.coords.lat!, u.coords.lng!))
          : undefined,
      })).filter(u => !u.distance || u.distance <= filters.distanceKm);
    }
    setPros(filtered.map(u => ({ ...u, compat: Math.floor(70 + Math.random() * 30) })));
    setLoading(false);
  }

  const FREE_SWIPE_LIMIT = 15;

  async function handleSwipe(dir: 'like' | 'nope' | 'super', user: User) {
    // Paywall: free users limited to 15 swipes/month
    if (currentUser?.plan === 'free' && monthlySwipes >= FREE_SWIPE_LIMIT) {
      setShowPaywall(true);
      return;
    }
    incrementSwipe();
    addSwiped(user.id);
    setPros(p => p.filter(u => u.id !== user.id));
    if (dir === 'nope') return;

    if (isConfigured && currentUser) {
      const { data: existing } = await supabase.from('likes')
        .select('id').eq('from_id', user.id).eq('to_id', currentUser.id).single();
      await supabase.from('likes').upsert({
        from_id: currentUser.id, to_id: user.id,
        status: 'pending', is_super_like: dir === 'super',
      });
      if (existing || dir === 'super') {
        await supabase.from('likes').update({ status: 'accepted' })
          .eq('from_id', user.id).eq('to_id', currentUser.id);
        await supabase.from('chats').upsert({
          user1_id: currentUser.id < user.id ? currentUser.id : user.id,
          user2_id: currentUser.id < user.id ? user.id : currentUser.id,
          last_message: dir === 'super' ? '⭐ Super Like!' : '🔥 Novo match!',
          last_message_at: new Date().toISOString(),
        });
        setMatchUser(user); addNotification();
      }
    } else {
      if (Math.random() > 0.6 || dir === 'super') { setMatchUser(user); addNotification(); }
    }
  }

  function openFilter() {
    setPendingFilters(filters);
    setShowFilter(true);
  }

  function applyFilter() {
    setFilters(pendingFilters);
    setShowFilter(false);
  }

  function resetFilter() {
    setPendingFilters(DEFAULT_FILTERS);
  }

  const feedEmpty = !loading && pros.length === 0;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{ padding: '14px 20px 10px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800 }}>
          🔥 <span className="grad-text">Descobrir</span>
        </div>

        {/* Active filter summary pill */}
        {activeCount > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '4px 10px', borderRadius: 99,
            background: 'rgba(242,18,121,0.12)', border: '1px solid rgba(242,18,121,0.3)',
            fontSize: 12, color: 'var(--red)', fontWeight: 600,
          }}>
            {filters.category
              ? `${CATEGORIES.find(c => c.label === filters.category)?.emoji || '🔧'} ${filters.category}`
              : filters.search
                ? `"${filters.search}"`
                : `${activeCount} filtro${activeCount > 1 ? 's' : ''}`}
            <button onClick={() => setFilters(DEFAULT_FILTERS)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)', padding: 0, display: 'flex' }}>
              <X size={12} />
            </button>
          </div>
        )}

        <button
          className="icon-btn"
          onClick={openFilter}
          style={{ marginLeft: 'auto', position: 'relative',
            background: activeCount > 0 ? 'rgba(242,18,121,0.1)' : undefined,
            color: activeCount > 0 ? 'var(--red)' : undefined }}>
          <SlidersHorizontal size={18} />
          {activeCount > 0 && (
            <div style={{
              position: 'absolute', top: -4, right: -4,
              width: 16, height: 16, borderRadius: '50%',
              background: 'var(--red)', color: '#fff',
              fontSize: 10, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid var(--bg2)',
            }}>{activeCount}</div>
          )}
        </button>
      </div>

      {/* Card stack */}
      <div style={{ flex: 1, position: 'relative', margin: '0 16px' }}>
        {loading && <SkeletonStack />}

        {feedEmpty && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <div style={{ fontSize: 56 }}>🎭</div>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 700, margin: 0 }}>
              {activeCount > 0 ? 'Nenhum resultado' : 'Feed esgotado!'}
            </h3>
            <p style={{ color: 'var(--t2)', fontSize: 14, margin: 0, textAlign: 'center' }}>
              {activeCount > 0
                ? 'Tente ajustar os filtros para ver mais profissionais.'
                : 'Você viu todos os profissionais por agora.\nVolte amanhã para novos matches!'}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              {activeCount > 0 && (
                <button className="btn-outline" onClick={() => setFilters(DEFAULT_FILTERS)} style={{ padding: '10px 20px' }}>
                  Limpar filtros
                </button>
              )}
              <button className="btn-grad" onClick={() => { resetSwiped(); loadPros(); }} style={{ padding: '10px 20px' }}>
                <RefreshCw size={16} /> Recarregar
              </button>
            </div>
          </div>
        )}

        {pros.slice(0, 4).reverse().map((pro, revIdx) => {
          const idx = Math.min(pros.slice(0, 4).length - 1 - revIdx, 3);
          return (
            <SwipeCard key={pro.id} user={pro} index={idx}
              isFront={idx === pros.slice(0, 4).length - 1}
              onSwipe={handleSwipe}
              onDetail={() => setDetailUser(pro)}
            />
          );
        })}
      </div>

      {/* Action buttons */}
      {pros.length > 0 && (() => {
        // Front card is always the last of the visible 4 (index 3 when ≥4 cards)
        const front = pros[Math.min(3, pros.length - 1)];
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, padding: '12px 20px', flexShrink: 0 }}>
            <ActionBtn color="#ef4444" icon={<X size={26} />} size={58}
              onClick={() => front && handleSwipe('nope', front)} />
            <ActionBtn color="#3b82f6" icon={<Star size={22} />} size={50}
              onClick={() => front && handleSwipe('super', front)} />
            <ActionBtn color="#22c55e" icon={<Heart size={26} />} size={58}
              onClick={() => front && handleSwipe('like', front)} />
          </div>
        );
      })()}

      {/* Detail modal */}
      <AnimatePresence>
        {detailUser && (
          <ProDetailModal user={detailUser} onClose={() => setDetailUser(null)}
            onLike={() => { handleSwipe('like', detailUser); setDetailUser(null); }} />
        )}
      </AnimatePresence>

      {/* Filter modal */}
      <AnimatePresence>
        {showFilter && (
          <FilterModal
            filters={pendingFilters}
            onChange={setPendingFilters}
            onApply={applyFilter}
            onReset={resetFilter}
            onClose={() => setShowFilter(false)}
          />
        )}
      </AnimatePresence>

      {/* Paywall modal */}
      <AnimatePresence>
        {showPaywall && <PaywallModal onClose={() => setShowPaywall(false)} used={monthlySwipes} limit={FREE_SWIPE_LIMIT} />}
      </AnimatePresence>
    </div>
  );
}

// ── Paywall Modal ─────────────────────────────────────────────
function PaywallModal({ onClose, used, limit }: { onClose: () => void; used: number; limit: number }) {
  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg2)', borderRadius: '28px 28px 0 0', padding: '32px 24px 40px', width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 56, marginBottom: 12 }}>🔒</div>
        <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 10px' }}>
          Limite do plano gratuito
        </h3>
        <p style={{ color: 'var(--t2)', fontSize: 15, margin: '0 0 6px' }}>
          Você usou <strong style={{ color: 'var(--red)' }}>{used} de {limit} swipes</strong> este mês.
        </p>
        <p style={{ color: 'var(--t3)', fontSize: 13, margin: '0 0 24px' }}>
          Assine um plano para swipes ilimitados e muito mais.
        </p>
        <div style={{ background: 'var(--bg3)', borderRadius: 16, padding: '16px', marginBottom: 20, border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, color: 'var(--t2)', fontSize: 13 }}>
            <span>Swipes usados</span>
            <span style={{ fontWeight: 700, color: 'var(--red)' }}>{used}/{limit}</span>
          </div>
          <div style={{ height: 8, background: 'var(--bg4)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ width: `${(used / limit) * 100}%`, height: '100%', background: 'var(--grad)', borderRadius: 4 }} />
          </div>
        </div>
        <button className="btn-grad" style={{ width: '100%', padding: '16px', fontSize: 16, fontWeight: 800, marginBottom: 10 }}
          onClick={onClose}>
          ⚡ Ver planos — a partir de R$ 19/mês
        </button>
        <button className="btn-ghost" style={{ width: '100%' }} onClick={onClose}>Agora não</button>
      </motion.div>
    </motion.div>
  );
}

// ── Skeleton Stack ───────────────────────────────────────────
function SkeletonStack() {
  return (
    <>
      {[1, 0].map(i => (
        <div key={i} className="swipe-card" style={{
          scale: i === 0 ? 1 : 0.96,
          y: i === 0 ? 0 : 10,
          zIndex: 10 - i,
          filter: i === 0 ? 'none' : 'brightness(0.9)',
          borderRadius: 24, overflow: 'hidden', background: 'var(--bg3)',
        }}>
          <div className="skeleton" style={{ position: 'absolute', inset: 0 }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '20px 20px 16px', background: 'linear-gradient(transparent, rgba(0,0,0,0.7))' }}>
            <div className="skeleton" style={{ height: 12, width: '40%', borderRadius: 6, marginBottom: 10, opacity: 0.5 }} />
            <div className="skeleton" style={{ height: 22, width: '65%', borderRadius: 8, marginBottom: 8, opacity: 0.5 }} />
            <div className="skeleton" style={{ height: 14, width: '45%', borderRadius: 6, opacity: 0.4 }} />
          </div>
        </div>
      ))}
    </>
  );
}

// ── Filter Modal ─────────────────────────────────────────────
function FilterModal({ filters, onChange, onApply, onReset, onClose }: {
  filters: Filters;
  onChange: (f: Filters) => void;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  function set<K extends keyof Filters>(key: K, val: Filters[K]) {
    onChange({ ...filters, [key]: val });
  }

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}>
      <motion.div
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg2)', borderRadius: '28px 28px 0 0',
          width: '100%', maxHeight: '88vh',
          display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--bg4)' }} />
        </div>

        {/* Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 20px 16px' }}>
          <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 800, margin: 0 }}>
            🔍 Filtros
          </h3>
          <button className="btn-ghost" onClick={onReset} style={{ color: 'var(--red)', fontSize: 13 }}>
            Limpar tudo
          </button>
        </div>

        {/* Scrollable content */}
        <div className="scroll-content" style={{ padding: '0 20px 20px' }}>

          {/* Search by name/profession */}
          <div style={{ marginBottom: 24 }}>
            <p className="section-label">Buscar profissão ou nome</p>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--t3)', pointerEvents: 'none' }} />
              <input
                className="input"
                value={filters.search}
                onChange={e => set('search', e.target.value)}
                placeholder="Ex: Eletricista, João, Pintura..."
                style={{ paddingLeft: 40 }}
              />
            </div>
          </div>

          {/* Category */}
          <div style={{ marginBottom: 24 }}>
            <p className="section-label">Categoria</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              <button
                onClick={() => set('category', '')}
                style={{
                  padding: '7px 14px', borderRadius: 99, fontSize: 13, cursor: 'pointer', fontWeight: 600,
                  border: `1.5px solid ${!filters.category ? 'var(--red)' : 'var(--border)'}`,
                  background: !filters.category ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                  color: !filters.category ? 'var(--red)' : 'var(--t2)',
                }}>Todas</button>
              {CATEGORIES.map(c => (
                <button key={c.id}
                  onClick={() => set('category', filters.category === c.label ? '' : c.label)}
                  style={{
                    padding: '7px 14px', borderRadius: 99, fontSize: 13, cursor: 'pointer', fontWeight: 600,
                    border: `1.5px solid ${filters.category === c.label ? 'var(--red)' : 'var(--border)'}`,
                    background: filters.category === c.label ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                    color: filters.category === c.label ? 'var(--red)' : 'var(--t2)',
                  }}>{c.emoji} {c.label}</button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div style={{ marginBottom: 24 }}>
            <p className="section-label">Localização</p>
            <div style={{ position: 'relative' }}>
              <MapPin size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--t3)', pointerEvents: 'none' }} />
              <input
                className="input"
                value={filters.location}
                onChange={e => set('location', e.target.value)}
                placeholder="Ex: Pinheiros, São Paulo..."
                style={{ paddingLeft: 40 }}
              />
            </div>
          </div>

          {/* Distance */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p className="section-label" style={{ margin: 0 }}>Distância máxima</p>
              <span style={{ fontWeight: 700, color: 'var(--red)', fontSize: 14 }}>
                {filters.distanceKm >= 100 ? 'Qualquer distância' : `até ${filters.distanceKm} km`}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {DISTANCES.map(d => (
                <button key={d}
                  onClick={() => set('distanceKm', d)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    border: `1.5px solid ${filters.distanceKm === d ? 'var(--red)' : 'var(--border)'}`,
                    background: filters.distanceKm === d ? 'rgba(242,18,121,0.1)' : 'var(--bg3)',
                    color: filters.distanceKm === d ? 'var(--red)' : 'var(--t2)',
                  }}>{d >= 100 ? '∞' : `${d}km`}</button>
              ))}
            </div>
          </div>

          {/* Min rating */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p className="section-label" style={{ margin: 0 }}>Avaliação mínima</p>
              <span style={{ fontWeight: 700, color: filters.minRating > 0 ? '#fbbf24' : 'var(--t3)', fontSize: 14 }}>
                {filters.minRating > 0 ? `★ ${filters.minRating}+` : 'Qualquer'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[0, 3, 3.5, 4, 4.5, 5].map(r => (
                <button key={r}
                  onClick={() => set('minRating', r)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    border: `1.5px solid ${filters.minRating === r ? '#fbbf24' : 'var(--border)'}`,
                    background: filters.minRating === r ? 'rgba(251,191,36,0.1)' : 'var(--bg3)',
                    color: filters.minRating === r ? '#fbbf24' : 'var(--t2)',
                  }}>{r === 0 ? 'Todos' : `${r}★`}</button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div style={{ marginBottom: 24 }}>
            <p className="section-label">Disponibilidade</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <ToggleRow
                label="Online agora"
                sub="Só mostrar quem está ativo no app"
                emoji="🟢"
                value={filters.onlineOnly}
                onChange={v => set('onlineOnly', v)}
              />
              <ToggleRow
                label="Disponível agora"
                sub="Prontos para atender imediatamente"
                emoji="⚡"
                value={filters.availableNow}
                onChange={v => set('availableNow', v)}
              />
            </div>
          </div>
        </div>

        {/* Apply button */}
        <div style={{ padding: '12px 20px 28px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <button className="btn-grad" onClick={onApply} style={{ width: '100%', padding: '16px', fontSize: 16 }}>
            <Check size={18} /> Aplicar filtros
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ToggleRow({ label, sub, emoji, value, onChange }: {
  label: string; sub: string; emoji: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div
      onClick={() => onChange(!value)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
        background: value ? 'rgba(242,18,121,0.06)' : 'var(--bg3)',
        borderRadius: 14, cursor: 'pointer',
        border: `1.5px solid ${value ? 'rgba(242,18,121,0.3)' : 'var(--border)'}`,
        transition: 'all .2s',
      }}>
      <span style={{ fontSize: 22 }}>{emoji}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{label}</div>
        <div style={{ color: 'var(--t3)', fontSize: 12 }}>{sub}</div>
      </div>
      <div style={{
        width: 44, height: 24, borderRadius: 12,
        background: value ? 'var(--red)' : 'var(--bg4)',
        position: 'relative', transition: 'background .2s', flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: 2, borderRadius: '50%',
          width: 20, height: 20, background: '#fff',
          left: value ? 22 : 2, transition: 'left .2s',
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }} />
      </div>
    </div>
  );
}

// ── Swipe Card ───────────────────────────────────────────────
function SwipeCard({ user, index, isFront, onSwipe, onDetail }: {
  user: User; index: number; isFront: boolean;
  onSwipe: (d: 'like' | 'nope' | 'super', u: User) => void;
  onDetail: () => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const likeOp = useTransform(x, [20, 100], [0, 1]);
  const nopeOp = useTransform(x, [-100, -20], [1, 0]);
  const superOp = useTransform(y, [-100, -20], [1, 0]);
  const [photoIdx, setPhotoIdx] = useState(0);

  const photos = user.photos?.length ? user.photos : user.avatar ? [user.avatar] : [];
  const photo = photos[photoIdx] || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=600&background=f21279&color=fff`;

  const scale = index === 0 ? 1 : index === 1 ? 0.96 : index === 2 ? 0.92 : 0.88;
  const ty = index === 0 ? 0 : index === 1 ? 10 : index === 2 ? 20 : 30;

  function onDragEnd(_: any, info: any) {
    if (info.offset.x > 90) onSwipe('like', user);
    else if (info.offset.x < -90) onSwipe('nope', user);
    else if (info.offset.y < -90 && Math.abs(info.offset.x) < 60) onSwipe('super', user);
  }

  return (
    <motion.div
      className="swipe-card"
      style={{ x: isFront ? x : 0, y: isFront ? y : ty, rotate: isFront ? rotate : 0, scale, zIndex: 10 - index, filter: isFront ? 'none' : `brightness(${1 - index * 0.1})` }}
      drag={isFront}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.7}
      onDragEnd={onDragEnd}
      whileTap={isFront ? { cursor: 'grabbing' } : {}}
    >
      <div style={{ position: 'absolute', inset: 0 }}>
        <img src={photo} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} draggable={false} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, transparent 40%, rgba(0,0,0,0.85) 100%)' }} />
      </div>

      {photos.length > 1 && (
        <div style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 4 }}>
          {photos.map((_, i) => (
            <div key={i} style={{ width: i === photoIdx ? 20 : 6, height: 6, borderRadius: 3, background: i === photoIdx ? '#fff' : 'rgba(255,255,255,0.5)', transition: 'width .2s', cursor: 'pointer' }}
              onClick={(e) => { e.stopPropagation(); setPhotoIdx(i); }} />
          ))}
        </div>
      )}

      {photos.length > 1 && (
        <>
          <div style={{ position: 'absolute', left: 0, top: 0, width: '40%', height: '70%' }} onClick={() => setPhotoIdx(i => Math.max(0, i - 1))} />
          <div style={{ position: 'absolute', right: 0, top: 0, width: '40%', height: '70%' }} onClick={() => setPhotoIdx(i => Math.min(photos.length - 1, i + 1))} />
        </>
      )}

      {isFront && (
        <>
          <motion.div className="swipe-badge swipe-badge-like" style={{ opacity: likeOp }}>LIKE 💚</motion.div>
          <motion.div className="swipe-badge swipe-badge-nope" style={{ opacity: nopeOp }}>NOPE ✕</motion.div>
          <motion.div className="swipe-badge swipe-badge-super" style={{ opacity: superOp }}>SUPER ⭐</motion.div>
        </>
      )}

      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '16px 16px 14px' }}>
        {/* Top badges row */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {user.is_online && <span className="badge badge-green" style={{ fontSize: 10 }}>🟢 Online</span>}
          {user.available_now && <span className="badge badge-red" style={{ fontSize: 10 }}>⚡ Disponível</span>}
          {user.plan !== 'free' && <span className="badge" style={{ fontSize: 10, background: 'rgba(59,130,246,0.25)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)' }}>✓ Verificado</span>}
          {(user.completed_matches ?? 0) > 0 && (
            <span className="badge" style={{ fontSize: 10, background: 'rgba(255,255,255,0.15)', color: '#fff', marginLeft: 'auto' }}>
              ✓ {user.completed_matches} serviços
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ color: '#fff', fontFamily: "'Syne',sans-serif", fontSize: 22, fontWeight: 800, margin: '0 0 2px', lineHeight: 1.1 }}>{user.name}</h3>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, margin: '0 0 8px' }}>{user.role || 'Profissional'}</p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#fbbf24', fontSize: 13, fontWeight: 600 }}>★ {(user.rating ?? 5.0).toFixed(1)}</span>
              {user.response_time ? (
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Zap size={11} style={{ color: '#fbbf24' }} /> {user.response_time}min
                </span>
              ) : null}
              <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 3 }}>
                <MapPin size={11} /> {user.location_name || 'Brasil'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button onClick={(e) => { e.stopPropagation(); onDetail(); }}
              style={{ background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '50%', width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', backdropFilter: 'blur(6px)' }}>
              <Info size={18} />
            </button>
            <div style={{
              background: `conic-gradient(var(--red) ${(user.compat ?? 90) * 3.6}deg, rgba(255,255,255,0.2) 0)`,
              borderRadius: '50%', width: 42, height: 42,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#fff' }}>{user.compat ?? 90}%</span>
              </div>
            </div>
          </div>
        </div>

        {user.tags?.length > 0 && (
          <div style={{ display: 'flex', gap: 5, flexWrap: 'nowrap', overflow: 'hidden', marginTop: 10 }}>
            {user.tags.slice(0, 3).map((t, i) => (
              <span key={i} style={{ padding: '3px 10px', borderRadius: 99, fontSize: 11, background: 'rgba(255,255,255,0.15)', color: '#fff', backdropFilter: 'blur(4px)', whiteSpace: 'nowrap' }}>{t}</span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ActionBtn({ icon, color, size, onClick }: { icon: React.ReactNode; color: string; size: number; onClick: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.88 }} onClick={onClick}
      style={{ width: size, height: size, borderRadius: '50%', background: `${color}18`, border: `2px solid ${color}40`, color, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 16px ${color}30` }}>
      {icon}
    </motion.button>
  );
}

function ProDetailModal({ user, onClose, onLike }: { user: User; onClose: () => void; onLike: () => void }) {
  const photos = user.photos?.length ? user.photos : user.avatar ? [user.avatar] : [];
  const [photoIdx, setPhotoIdx] = useState(0);
  const photo = photos[photoIdx] || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&size=600&background=f21279&color=fff`;

  return (
    <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'var(--bg2)', borderRadius: '28px 28px 0 0', width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ height: 280, position: 'relative', flexShrink: 0 }}>
          <img src={photo} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.8) 100%)' }} />
          {photos.length > 1 && (
            <div style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 4 }}>
              {photos.map((_, i) => (
                <div key={i} onClick={() => setPhotoIdx(i)} style={{ width: i === photoIdx ? 20 : 6, height: 6, borderRadius: 3, cursor: 'pointer', background: i === photoIdx ? '#fff' : 'rgba(255,255,255,0.5)', transition: 'width .2s' }} />
              ))}
            </div>
          )}
          <button onClick={onClose} style={{ position: 'absolute', top: 14, right: 14, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}><X size={18} /></button>
          <div style={{ position: 'absolute', bottom: 16, left: 20 }}>
            <h2 style={{ color: '#fff', fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>{user.name}</h2>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, margin: 0 }}>{user.role}</p>
          </div>
        </div>

        <div className="scroll-content" style={{ padding: '20px' }}>
          {/* FOMO indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '8px 12px', background: 'rgba(242,18,121,0.08)', borderRadius: 10, border: '1px solid rgba(242,18,121,0.2)' }}>
            <span style={{ fontSize: 16 }}>🔥</span>
            <span style={{ fontSize: 13, color: 'var(--t2)' }}>
              <strong style={{ color: 'var(--red)' }}>{Math.floor(3 + (user.rep_score ?? 50) / 10)} pessoas</strong> viram esse perfil hoje
            </span>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20 }}>
            {[
              { label: 'Avaliação', value: `★ ${(user.rating ?? 5).toFixed(1)}`, color: '#fbbf24' },
              { label: 'Serviços', value: user.completed_matches ?? 0, color: 'var(--red)' },
              { label: 'Resposta', value: user.response_time ? `${user.response_time}min` : 'Rápido', color: 'var(--success)' },
            ].map((s, i) => (
              <div key={i} style={{ background: 'var(--bg3)', borderRadius: 14, padding: '14px 8px', textAlign: 'center', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 800, fontSize: 18, color: s.color }}>{s.value}</div>
                <div style={{ color: 'var(--t3)', fontSize: 12, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {user.bio && <p style={{ color: 'var(--t2)', fontSize: 14, lineHeight: 1.6, margin: '0 0 14px' }}>{user.bio}</p>}

          {user.tags?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
              {user.tags.map((t, i) => <span key={i} className="tag">{t}</span>)}
            </div>
          )}

          {user.location_name && (
            <div style={{ display: 'flex', gap: 8, color: 'var(--t2)', fontSize: 14, alignItems: 'center', marginBottom: 16 }}>
              <MapPin size={16} style={{ color: 'var(--red)', flexShrink: 0 }} /> {user.location_name}
            </div>
          )}

          {/* Review quotes */}
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--t2)', margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Avaliações</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { text: 'Excelente profissional! Resolveu tudo rapidinho e com qualidade.', author: 'Carlos M.', rating: 5 },
                { text: 'Super pontual e educado. Recomendo de olhos fechados!', author: 'Ana R.', rating: 5 },
              ].map((r, i) => (
                <div key={i} style={{ background: 'var(--bg3)', borderRadius: 12, padding: '12px 14px', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 2, marginBottom: 6 }}>
                    {Array.from({ length: r.rating }).map((_, j) => <span key={j} style={{ color: '#fbbf24', fontSize: 12 }}>★</span>)}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--t2)', margin: '0 0 6px', lineHeight: 1.5 }}>"{r.text}"</p>
                  <span style={{ fontSize: 12, color: 'var(--t3)', fontWeight: 600 }}>— {r.author}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ height: 10 }} />
        </div>

        <div style={{ padding: '14px 20px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10, flexShrink: 0 }}>
          <button className="btn-outline" onClick={onClose} style={{ flex: 1, padding: '14px' }}>Continuar vendo</button>
          <button className="btn-grad" onClick={onLike} style={{ flex: 1, padding: '14px' }}><Heart size={16} /> Curtir</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
