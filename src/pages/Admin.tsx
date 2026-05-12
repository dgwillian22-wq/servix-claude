import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { supabase, isConfigured } from '../lib/supabase';
import type { User } from '../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Users, Activity, TrendingUp, ShieldAlert, Trash2, Eye, Ban } from 'lucide-react';

const DEMO_METRICS = {
  totalUsers: 1284,
  pros: 847,
  clients: 437,
  activeToday: 89,
  matchesTotal: 4521,
  sosTotal: 234,
  revenue: 12480,
};

const DEMO_CHART = [
  { day: 'Seg', users: 42, matches: 120 },
  { day: 'Ter', users: 58, matches: 145 },
  { day: 'Qua', users: 47, matches: 98 },
  { day: 'Qui', users: 72, matches: 183 },
  { day: 'Sex', users: 89, matches: 210 },
  { day: 'Sáb', users: 95, matches: 240 },
  { day: 'Dom', users: 61, matches: 167 },
];

export default function Admin() {
  const [tab, setTab] = useState<'metrics' | 'users' | 'reports'>('metrics');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState(DEMO_METRICS);

  useEffect(() => {
    if (tab === 'users') loadUsers();
  }, [tab]);

  async function loadUsers() {
    setLoading(true);
    if (!isConfigured) {
      // Use demo pros as users list
      const { DEMO_PROS } = await import('../lib/demo');
      setUsers(DEMO_PROS);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false }).limit(50);
    setUsers(data as User[] || []);
    setLoading(false);
  }

  async function deleteUser(id: string) {
    if (!confirm('Tem certeza que deseja deletar este usuário?')) return;
    if (isConfigured) await supabase.from('users').delete().eq('id', id);
    setUsers(u => u.filter(usr => usr.id !== id));
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', background: 'var(--bg2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <ShieldAlert size={20} style={{ color: 'var(--red)' }} />
          <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 800, margin: 0 }}>Painel Admin</h2>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4 }}>
          {[
            { id: 'metrics', label: '📊 Métricas' },
            { id: 'users', label: '👥 Usuários' },
            { id: 'reports', label: '⚠️ Relatórios' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              style={{
                padding: '7px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 13,
                background: tab === t.id ? 'var(--red)' : 'var(--bg3)',
                color: tab === t.id ? '#fff' : 'var(--t2)', fontWeight: 600,
                transition: 'all .2s',
              }}>{t.label}</button>
          ))}
        </div>
      </div>

      <div className="scroll-content" style={{ padding: '20px' }}>
        {tab === 'metrics' && (
          <div>
            {/* Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10, marginBottom: 20 }}>
              {[
                { label: 'Total usuários', value: metrics.totalUsers.toLocaleString(), icon: <Users size={18} />, color: '#3b82f6' },
                { label: 'Ativos hoje', value: metrics.activeToday, icon: <Activity size={18} />, color: '#22c55e' },
                { label: 'Matches totais', value: metrics.matchesTotal.toLocaleString(), icon: <TrendingUp size={18} />, color: 'var(--red)' },
                { label: 'SOS abertos', value: metrics.sosTotal, icon: <ShieldAlert size={18} />, color: '#f59e0b' },
                { label: 'Profissionais', value: metrics.pros, icon: <Users size={18} />, color: '#8b5cf6' },
                { label: 'Receita mês', value: `R$ ${metrics.revenue.toLocaleString()}`, icon: <TrendingUp size={18} />, color: '#22c55e' },
              ].map((s, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="card" style={{ padding: '14px' }}>
                  <div style={{ color: s.color, marginBottom: 6 }}>{s.icon}</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22 }}>{s.value}</div>
                  <div style={{ color: 'var(--t3)', fontSize: 12, marginTop: 2 }}>{s.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Charts */}
            <div className="card" style={{ padding: '16px', marginBottom: 14 }}>
              <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 14px' }}>Novos usuários — 7 dias</p>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={DEMO_CHART}>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--t3)' }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
                  <Line type="monotone" dataKey="users" stroke="var(--red)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card" style={{ padding: '16px' }}>
              <p style={{ fontWeight: 700, fontSize: 14, margin: '0 0 14px' }}>Matches por dia</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={DEMO_CHART}>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--t3)' }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="matches" fill="var(--red)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div>
            {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {users.map((u, i) => (
                <motion.div key={u.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                  className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  {u.avatar
                    ? <img src={u.avatar} className="avatar" style={{ width: 42, height: 42 }} alt="" />
                    : <div className="avatar-placeholder" style={{ width: 42, height: 42, fontSize: 16 }}>{u.name?.[0]?.toUpperCase()}</div>
                  }
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
                    <div style={{ color: 'var(--t3)', fontSize: 12, display: 'flex', gap: 8 }}>
                      <span>{u.user_type}</span>
                      <span>•</span>
                      <span>{u.plan}</span>
                      {u.email && <span>• {u.email}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="icon-btn" style={{ width: 32, height: 32, borderRadius: 8 }} title="Ver perfil"
                      onClick={() => window.open(`/pro/${u.id}`, '_blank')}>
                      <Eye size={14} />
                    </button>
                    <button className="icon-btn" style={{ width: 32, height: 32, borderRadius: 8, color: 'var(--danger)' }}
                      title="Deletar" onClick={() => deleteUser(u.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 20px', gap: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 48 }}>🔍</div>
            <h3 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, margin: 0 }}>Sistema de denúncias</h3>
            <p style={{ color: 'var(--t2)', fontSize: 14, margin: 0 }}>
              Nenhuma denúncia pendente no momento.
            </p>
          </div>
        )}

        <div style={{ height: 80 }} />
      </div>
    </div>
  );
}
