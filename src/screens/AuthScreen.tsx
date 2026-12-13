import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Leaf } from 'lucide-react';
import { Button } from '../components/ui/Button';
import type { AuthMode, AuthUser } from '../types/domain';

interface AuthScreenProps {
  initialUser: AuthUser;
  onCompleteAuth: (user: AuthUser) => void;
  onCancel: () => void;
}

export function AuthScreen({ initialUser, onCompleteAuth, onCancel }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState(initialUser.name);
  const [email, setEmail] = useState(initialUser.email);
  const [password, setPassword] = useState('grownest2026');
  const [error, setError] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const heading =
    mode === 'signin'
      ? 'Welcome back'
      : mode === 'register'
        ? 'Create account'
        : 'Reset password';

  const subtitle =
    mode === 'signin'
      ? 'Sign in to manage your GrowNest AI voice agents.'
      : mode === 'register'
        ? 'Set up your GrowNest AI workspace in seconds.'
        : 'Enter your work email and we will queue a reset link.';

  const submitLabel =
    mode === 'signin'
      ? 'Sign in'
      : mode === 'register'
        ? 'Create account'
        : 'Send reset link';

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setResetSentTo(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSentTo(null);

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid work email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        setResetSentTo(cleanEmail);
      }, 250);
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const derivedName =
      mode === 'register'
        ? name.trim()
        : name.trim() || cleanEmail.split('@')[0] || 'Nithya Sundari';

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onCompleteAuth({
        name: derivedName,
        email: cleanEmail,
        role: mode === 'register' ? 'Workspace Admin' : initialUser.role,
      });
    }, 250);
  };

  return (
    <div className="min-h-screen bg-auth-gradient flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-[16px] shadow-[var(--shadow-panel)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-brand-600 text-card flex items-center justify-center shadow-[var(--shadow-primary-btn)]">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-[15px] font-bold text-heading">GrowNest AI</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">
                VOICE AGENT PLATFORM
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Dashboard
          </button>
        </div>

        <div>
          <h1 className="text-[22px] font-bold text-heading">{heading}</h1>
          <p className="mt-1 text-[13px] text-muted">{subtitle}</p>
        </div>

        {resetSentTo && (
          <div
            role="status"
            className="p-3.5 rounded-[12px] bg-status-success-bg border border-brand-200 text-xs text-status-success flex items-start gap-2.5"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Password reset instructions queued for <strong>{resetSentTo}</strong>. You can sign
              in once updated.
            </span>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="p-3 rounded-[12px] bg-status-danger-bg text-xs font-medium text-status-danger"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-heading mb-1.5">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-heading mb-1.5">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="text-xs font-semibold text-heading">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </div>
          )}

          <Button type="submit" loading={submitting} className="w-full">
            {submitLabel}
          </Button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="relative flex items-center justify-center">
              <span className="border-t border-border w-full" aria-hidden="true" />
              <span className="px-3 bg-card text-[11px] uppercase tracking-[0.08em] text-muted whitespace-nowrap">
                or continue with
              </span>
              <span className="border-t border-border w-full" aria-hidden="true" />
            </div>

            <Button
              variant="secondary"
              onClick={() =>
                onCompleteAuth({
                  name: name.trim() || initialUser.name,
                  email: email.trim() || initialUser.email,
                  role: initialUser.role,
                })
              }
              className="w-full"
            >
              Continue with Google
            </Button>
          </>
        )}

        <p className="text-center text-xs text-muted">
          {mode === 'signin' ? (
            <>
              New to GrowNest AI?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
