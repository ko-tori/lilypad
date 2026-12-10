import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User, X, Check, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getInitials } from '../lib/themes';
import { supabase } from '../lib/supabase';
import { PondFrogBuddy } from './CuteFrogs';

export function LilyPadLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#234A38" />
      <path
        d="M32 14C20.954 14 12 22.059 12 32C12 41.941 20.954 50 32 50C43.046 50 52 41.941 52 32C52 26.8 49.55 22.12 45.65 18.85L33.5 31.2C32.8 31.9 31.65 31.6 31.4 30.65L27.5 14.55C28.95 14.19 30.45 14 32 14Z"
        fill="#7AC29A"
      />
      <path
        d="M32 32C32 32 24 26 18 32M32 32C32 32 25 40 20 42M32 32C32 32 37 42 44 41"
        stroke="#234A38"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="40.5" cy="18.5" r="4.5" fill="#F8E7C9" />
    </svg>
  );
}

const AVATAR_COLORS = ['#3d7a5e', '#2f636e', '#536c41', '#916738', '#455675', '#6d4563'];

export function Layout({
  children,
  headerRight,
}: {
  children: React.ReactNode;
  headerRight?: React.ReactNode;
}) {
  const { profile, signOut, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState('#3d7a5e');
  const [saving, setSaving] = useState(false);

  const openProfileModal = () => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setBio(profile.bio || '');
    setAvatarColor(profile.avatar_color || '#3d7a5e');
    setProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !displayName.trim()) return;
    setSaving(true);
    await supabase
      .from('profiles')
      .update({
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_color: avatarColor,
      })
      .eq('id', profile.id);
    await refreshProfile();
    setSaving(false);
    setProfileOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f4ee] text-[#1d2b24]">
      <header className="sticky top-0 z-30 border-b border-[#e5dfd2] bg-[#fbfaf7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <LilyPadLogo size={34} />
            <div className="leading-tight">
              <span className="font-scripture text-xl font-semibold tracking-tight text-[#1b362b] group-hover:text-[#316950] transition-colors">
                LilyPad
              </span>
              <span className="hidden sm:block text-[11px] font-medium tracking-wide text-[#6b7b72]">
                Async Bible Study
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {headerRight}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-[#5c6e64] hover:bg-[#ece7dc] hover:text-[#1d2b24] transition-colors cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Moonlit Pond Dark Mode'}
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#f5d27a]" /> : <Moon className="h-4 w-4" />}
            </button>
            {profile && (
              <div className="flex items-center gap-2 pl-2 border-l border-[#e5dfd2]">
                <button
                  type="button"
                  onClick={openProfileModal}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-[#24372e] hover:bg-[#ece7dc] transition-colors cursor-pointer"
                  title="Edit profile"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white shadow-xs"
                    style={{ backgroundColor: profile.avatar_color || '#3d7a5e' }}
                  >
                    {getInitials(profile.display_name)}
                  </span>
                  <span className="hidden sm:inline max-w-[130px] truncate">
                    {profile.display_name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg p-2 text-[#5c6e64] hover:bg-[#ece7dc] hover:text-[#1d2b24] transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-7 sm:px-6">{children}</main>

      <footer className="border-t border-[#e8e2d5] py-5 text-center text-xs text-[#7a877f]">
        <div className="inline-flex items-center gap-2.5">
          <PondFrogBuddy size={34} />
          <span>LilyPad · Gather around Scripture at your own pace</span>
        </div>
      </footer>

      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221b]/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-[#316950]" />
                <h2 className="font-scripture text-xl font-semibold text-[#1b362b]">
                  Your Profile
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5d6e65] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5d6e65] mb-1.5">
                  Short Bio (optional)
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Favorite book of the Bible, prayer focus, or a quick hello..."
                  className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5d6e65] mb-2">
                  Avatar Color
                </label>
                <div className="flex items-center gap-2.5">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatarColor(c)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform hover:scale-105 cursor-pointer"
                      style={{ backgroundColor: c }}
                    >
                      {avatarColor === c && <Check className="h-4 w-4" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#275340] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
