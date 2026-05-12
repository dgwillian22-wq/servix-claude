import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { useStore } from '../store';
import BottomNav from '../components/layout/BottomNav';
import MatchModal from '../components/MatchModal';
import Discover from './Discover';
import Matches from './Matches';
import ChatRoom from './ChatRoom';
import SOS from './SOS';
import Jobs from './Jobs';
import Search from './Search';
import ProfilePage from './Profile';
import Admin from './Admin';

export default function AppShell() {
  const { matchUser, setMatchUser, currentUser } = useStore();

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative', paddingBottom: 'calc(64px + var(--safe-bottom))' }}>
        <Routes>
          <Route path="discover" element={<Discover />} />
          <Route path="matches" element={<Matches />} />
          <Route path="chat/:chatId" element={<ChatRoom />} />
          <Route path="sos" element={<SOS />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="search" element={<Search />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="admin" element={
            currentUser?.user_type === 'admin' ? <Admin /> : <Navigate to="/app/discover" replace />
          } />
          <Route path="*" element={<Navigate to="discover" replace />} />
        </Routes>
      </div>

      <BottomNav />

      <AnimatePresence>
        {matchUser && <MatchModal user={matchUser} onClose={() => setMatchUser(null)} />}
      </AnimatePresence>
    </div>
  );
}
