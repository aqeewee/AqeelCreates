import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../components/AuthContext';

export function AuthPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user, authReady, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && user) {
      onNavigate('/admin');
    }
  }, [authReady, user, onNavigate]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      onNavigate('/admin');
    } catch {
      setError('Sign-in did not complete. Please try again.');
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--card)] p-8 sm:p-10">
        <span className="eyebrow mb-4">aqeel creates · Studio</span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mb-3">
          Private <span className="text-primary">area.</span>
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          Sign in to manage inquiries, availability and social links.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="w-full h-11 px-5 border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-semibold inline-flex items-center justify-center gap-3 hover:border-primary transition-colors disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>

        {error && (
          <p className="mt-4 text-xs text-[var(--destructive)]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-8 pt-6 border-t border-[var(--border)]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to the portfolio
          </a>
        </div>
      </div>
    </main>
  );
}
