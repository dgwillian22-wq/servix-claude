import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import { Compass, MessageCircle, Zap, Briefcase, Search, User, ShieldCheck } from 'lucide-react';

const TABS = [
  { id: 'discover', path: '/app/discover', icon: <Compass size={22} />, label: 'Descobrir' },
  { id: 'matches',  path: '/app/matches',  icon: <MessageCircle size={22} />, label: 'Matches' },
  { id: 'sos',      path: '/app/sos',      icon: <Zap size={22} />, label: 'SOS' },
  { id: 'jobs',     path: '/app/jobs',     icon: <Briefcase size={22} />, label: 'Vagas' },
  { id: 'search',   path: '/app/search',   icon: <Search size={22} />, label: 'Buscar' },
  { id: 'profile',  path: '/app/profile',  icon: <User size={22} />, label: 'Perfil' },
];

export default function BottomNav() {
  const nav = useNavigate();
  const loc = useLocation();
  const { currentUser, notifications } = useStore();
  const isAdmin = currentUser?.user_type === 'admin';

  const tabs = isAdmin
    ? [...TABS, { id: 'admin', path: '/app/admin', icon: <ShieldCheck size={22} />, label: 'Admin' }]
    : TABS;

  return (
    <nav className="bottom-nav" style={{ justifyContent: 'space-around' }}>
      {tabs.map(tab => {
        const active = loc.pathname.startsWith(tab.path);
        const isSOS = tab.id === 'sos';
        return (
          <button key={tab.id}
            onClick={() => nav(tab.path)}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 4, padding: '4px 12px',
              background: isSOS
                ? active ? 'var(--grad)' : 'rgba(242,18,121,0.12)'
                : 'none',
              border: 'none', cursor: 'pointer',
              borderRadius: isSOS ? 14 : 0,
              color: active
                ? isSOS ? '#fff' : 'var(--red)'
                : isSOS ? 'var(--red)' : 'var(--t3)',
              transition: 'color .2s',
              position: 'relative',
            }}>
            <div style={{ position: 'relative' }}>
              {tab.icon}
              {tab.id === 'matches' && notifications > 0 && (
                <div style={{
                  position: 'absolute', top: -4, right: -6,
                  width: 16, height: 16, borderRadius: '50%',
                  background: 'var(--red)', color: '#fff',
                  fontSize: 10, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '2px solid var(--bg2)',
                }}>{Math.min(notifications, 9)}</div>
              )}
            </div>
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 500 }}>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
