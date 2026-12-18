import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Users, MessageSquareHeart, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LilyPadLogo } from '../components/Layout';
import { PeekingFrog, ReadingFrog } from '../components/CuteFrogs';

export function AuthPage() {
  const { signIn, signUp, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/';

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (mode === 'forgot') {
      const res = await sendPasswordReset(email);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else {
        setResetSent(true);
      }
      return;
    }

    if (mode === 'signin') {
      const res = await signIn(email, password);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else {
        navigate(nextPath, { replace: true });
      }
    } else {
      if (!displayName.trim()) {
        setError('Please enter your name.');
        setSubmitting(false);
        return;
      }
      const res = await signUp(email, password, displayName);
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
      } else if (res.needsConfirmation) {
        setConfirmationSent(true);
      } else {
        navigate(nextPath, { replace: true });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f4ee] flex flex-col lg:flex-row">
      {/* Left editorial panel */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1b362b] via-[#275340] to-[#3a755a] text-[#f6f4ee] lg:w-[48%] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div
          className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full opacity-15"
          style={{
            background:
              'radial-gradient(circle, rgba(169,224,194,0.9) 0%, rgba(169,224,194,0) 70%)',
          }}
        />

        <div className="flex items-center gap-3">
          <LilyPadLogo size={40} />
          <div>
            <h1 className="font-scripture text-2xl font-semibold tracking-tight text-white">
              LilyPad
            </h1>
            <p className="text-xs tracking-wide text-[#b9dec9]">Async Bible Study</p>
          </div>
        </div>

        <div className="my-10 lg:my-0 space-y-6 max-w-md">
          <p className="font-scripture text-3xl sm:text-4xl leading-snug text-white">
            Still waters for unhurried Scripture study together.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-[#d7ebe0]">
            Create private study groups, open rich discussion topics with attached Bible passages,
            media, and commentary links, and reflect together on your own schedule.
          </p>

          <div className="space-y-3 pt-2 text-sm text-[#e4f3ea]">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12">
                <BookOpen className="h-4 w-4 text-[#a9e0c2]" />
              </span>
              <span>Built-in Scripture passage selector with instant verse lookup</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12">
                <Users className="h-4 w-4 text-[#a9e0c2]" />
              </span>
              <span>Private study groups with one-click invite links & email invites</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12">
                <MessageSquareHeart className="h-4 w-4 text-[#a9e0c2]" />
              </span>
              <span>Thoughtful async threads with notes, images, videos & study links</span>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <blockquote className="border-l-2 border-[#7ac29a]/60 pl-4 font-scripture text-sm italic text-[#cbe5d6]">
            “He leads me beside still waters. He restores my soul.”
            <span className="not-italic block mt-1 text-xs text-[#9ecbb2]">— Psalm 23:2–3</span>
          </blockquote>
          <ReadingFrog size={118} className="shrink-0 hidden sm:block drop-shadow-md" />
        </div>
      </div>

      {/* Right auth card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="relative w-full max-w-md pt-6">
          <div className="flex justify-center -mb-2.5 relative z-10">
            <PeekingFrog />
          </div>
          <div className="w-full rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-8 shadow-sm">
          {confirmationSent || resetSent ? (
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e3efe7] text-[#275340]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                Check your inbox
              </h2>
              <p className="text-sm text-[#53645b] leading-relaxed">
                {resetSent ? (
                  <>
                    We sent a password reset link to <strong>{email}</strong>. Open the link in your
                    email to choose a new password.
                  </>
                ) : (
                  <>
                    We sent a confirmation link to <strong>{email}</strong>. Once confirmed, sign in
                    to start studying with your group.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setConfirmationSent(false);
                  setResetSent(false);
                  setMode('signin');
                }}
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                  {mode === 'signin'
                    ? 'Welcome back'
                    : mode === 'signup'
                      ? 'Create your account'
                      : 'Reset your password'}
                </h2>
                <p className="mt-1 text-sm text-[#5f7067]">
                  {mode === 'signin'
                    ? 'Sign in to rejoin your study groups.'
                    : mode === 'signup'
                      ? 'Join a group or start a new Bible study circle.'
                      : 'Enter your email and we’ll send you a reset link.'}
                </p>
              </div>

              {mode !== 'forgot' && (
                <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#ece7dc] p-1 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                    }}
                    className={`rounded-lg py-2 transition-all cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-white text-[#1b362b] shadow-xs'
                        : 'text-[#62736a] hover:text-[#1b362b]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className={`rounded-lg py-2 transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-white text-[#1b362b] shadow-xs'
                        : 'text-[#62736a] hover:text-[#1b362b]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {error && (
                <div className="mb-4 rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Hannah Kim"
                      className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                  />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setError(null);
                          }}
                          className="text-xs font-medium text-[#316950] hover:text-[#1b362b] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#275340] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : mode === 'signin'
                        ? 'Sign In'
                        : mode === 'signup'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                  </span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>

                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                    }}
                    className="w-full pt-1 text-center text-xs font-semibold text-[#5c6e64] hover:text-[#1b362b] cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                )}
              </form>
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
