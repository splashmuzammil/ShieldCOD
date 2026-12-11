import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';
import { playError, playSuccess, playTap } from '../lib/sound.ts';
import { ShieldCodLogo } from './ShieldCodLogo.tsx';

interface AuthGateProps {
  onNavigate: (path: string) => void;
}

export function AuthGate({ onNavigate }: AuthGateProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGoogleSignIn() {
    playTap();
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      playSuccess();
      onNavigate('/dashboard');
    } catch (err) {
      playError();
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto w-full max-w-md rounded-xl border border-slate-200 bg-white p-8"
      >
        <button
          type="button"
          onClick={() => {
            playTap();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </button>

        <div className="mt-6 flex items-center gap-3.5">
          <ShieldCodLogo size="lg" />
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Sign in to ShieldCOD
            </h1>
            <p className="text-sm text-slate-600">
              Protect your Cash-on-Delivery margins
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600">
          Sign in with your Google account to auto-provision your merchant
          workspace, webhook secret key, and live COD order simulator.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
          >
            <path
              fill="#EA4335"
              d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.29 6.61l3.66 2.84C5.81 6.86 8.65 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.94 3.71-8.7z"
            />
            <path
              fill="#FBBC05"
              d="M4.95 14.55c-.22-.66-.35-1.36-.35-2.05s.13-1.39.35-2.05L1.29 7.61C.47 9.23 0 11.06 0 12.5s.47 3.27 1.29 4.89l3.66-2.84z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.08.72-2.45 1.16-4.22 1.16-3.35 0-6.19-2.26-7.05-5.32l-3.66 2.84C3.26 21.31 7.31 24 12 24z"
            />
          </svg>
          {loading ? 'Signing in...' : 'Continue with Google'}
        </button>
      </motion.div>
    </div>
  );
}
