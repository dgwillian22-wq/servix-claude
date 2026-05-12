import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase, isConfigured } from './lib/supabase';
import { useStore } from './store';
import type { User } from './types';
import { DEMO_USER } from './lib/demo';

import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import AppShell from './pages/AppShell';
import PublicProfile from './pages/PublicProfile';

export default function App() {
  const { currentUser, setCurrentUser, theme } = useStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    // Demo mode — no Supabase configured, auto-set a guest user
    if (!isConfigured) {
      // Only set demo user if visiting the app routes directly
      if (window.location.pathname.startsWith('/app') || window.location.pathname === '/onboarding') {
        setCurrentUser(DEMO_USER);
      }
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) {
        await loadUser(data.session.user.id);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await loadUser(session.user.id);
      } else {
        setCurrentUser(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadUser(authId: string) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('auth_id', authId)
      .single();
    if (data) setCurrentUser(data as User);
  }

  if (loading) return <SplashScreen />;

  return (
    <Routes>
      <Route path="/" element={
        currentUser
          ? <Navigate to="/app/discover" replace />
          : <Landing />
      } />
      <Route path="/onboarding" element={
        !currentUser
          ? <Navigate to="/" replace />
          : <Onboarding />
      } />
      <Route path="/app/*" element={
        !currentUser
          ? <Navigate to="/" replace />
          : <AppShell />
      } />
      <Route path="/pro/:slug" element={<PublicProfile />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function SplashScreen() {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100vh', gap: 16,
      background: 'var(--bg)'
    }}>
      <div style={{ fontSize: 56 }}>🔥</div>
      <div style={{
        fontFamily: "'Syne',sans-serif",
        fontSize: 28, fontWeight: 800,
        background: 'var(--grad)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
      }}>SERVIX</div>
      <div className="spinner" style={{ marginTop: 8 }} />
    </div>
  );
}
