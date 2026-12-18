import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LilyPadLogo } from '../components/Layout';
import { PeekingFrog } from '../components/CuteFrogs';

export function ResetPasswordPage() {
  const { user, loading, updatePassword, clearPasswordRecovery } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
    } else {
      setDone(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f4ee] flex flex-col items-center justify-center p-6">
      <div className="mb-6 flex items-center gap-2.5">
        <LilyPadLogo size={36} />
        <span className="font-scripture text-2xl font-semibold text-[#1b362b]">LilyPad</span>
      </div>

      <div className="relative w-full max-w-md pt-6">
        <div className="flex justify-center -mb-2.5 relative z-10">
          <PeekingFrog />
        </div>

        <div className="w-full rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-8 shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-[#5c6e64]">
              <Loader2 className="h-5 w-5 animate-spin text-[#316950] mr-2" />
              <span className="text-sm">Verifying reset link...</span>
            </div>
          ) : done ? (
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e3efe7] text-[#275340]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                Password updated
              </h1>
              <p className="text-sm text-[#53645b] leading-relaxed">
                Your password has been changed successfully. You can now continue to your study
                groups.
              </p>
              <button
                type="button"
                onClick={() => {
                  clearPasswordRecovery();
                  navigate('/', { replace: true });
                }}
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : !user ? (
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf2f1] text-[#99322a]">
                <KeyRound className="h-6 w-6" />
              </div>
              <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                Reset link expired
              </h1>
              <p className="text-sm text-[#53645b] leading-relaxed">
                This password reset link is invalid or has expired. Please request a fresh one from
                the sign-in page.
              </p>
              <Link
                to="/auth"
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233]"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                  Set a new password
                </h1>
                <p className="mt-1 text-sm text-[#5f7067]">
                  Choose a new password for <strong>{user.email}</strong>.
                </p>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#275340] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>{submitting ? 'Updating...' : 'Update Password'}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
