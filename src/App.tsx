import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MotionConfig } from 'motion/react';
import { auth } from './lib/firebase.ts';
import { normalizeLanguage, type LanguageCode } from './lib/i18n.ts';
import { AuthGate } from './components/AuthGate.tsx';
import { CustomerVerifyPortal } from './components/CustomerVerifyPortal.tsx';
import {
  DashboardWorkspace,
  type DashboardTab,
} from './components/DashboardWorkspace.tsx';
import { LandingPage } from './components/LandingPage.tsx';

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return 'en';
    return normalizeLanguage(window.localStorage.getItem('shieldcod_lang'));
  });

  const handleLanguageChange = useCallback((lang: LanguageCode) => {
    setLanguage(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('shieldcod_lang', lang);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setPathname(path);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  let view = (
    <LandingPage
      isAuthenticated={Boolean(user)}
      language={language}
      onLanguageChange={handleLanguageChange}
      onNavigate={navigate}
    />
  );

  // Public 1-tap customer verification link: /verify/:token
  if (pathname.startsWith('/verify/')) {
    const token = pathname.replace('/verify/', '').split('/')[0] ?? '';
    view = <CustomerVerifyPortal token={token} onNavigate={navigate} />;
  } else if (!authReady && (pathname.startsWith('/dashboard') || pathname === '/login')) {
    view = (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-600">
          Loading ShieldCOD workspace...
        </div>
      </div>
    );
  } else if (pathname === '/login') {
    view = user ? (
      <DashboardWorkspace
        user={user}
        activeTab="overview"
        language={language}
        onLanguageChange={handleLanguageChange}
        onNavigate={navigate}
      />
    ) : (
      <AuthGate onNavigate={navigate} />
    );
  } else if (pathname.startsWith('/dashboard')) {
    if (!user) {
      view = <AuthGate onNavigate={navigate} />;
    } else {
      let activeTab: DashboardTab = 'overview';
      if (pathname.startsWith('/dashboard/orders')) {
        activeTab = 'orders';
      } else if (pathname.startsWith('/dashboard/blacklist')) {
        activeTab = 'blacklist';
      } else if (pathname.startsWith('/dashboard/billing')) {
        activeTab = 'billing';
      } else if (pathname.startsWith('/dashboard/audit')) {
        activeTab = 'audit';
      } else if (pathname.startsWith('/dashboard/branding')) {
        activeTab = 'branding';
      } else if (pathname.startsWith('/dashboard/settings')) {
        activeTab = 'settings';
      }

      view = (
        <DashboardWorkspace
          user={user}
          activeTab={activeTab}
          language={language}
          onLanguageChange={handleLanguageChange}
          onNavigate={navigate}
        />
      );
    }
  }

  return <MotionConfig reducedMotion="user">{view}</MotionConfig>;
}
