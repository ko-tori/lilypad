import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  User,
  X,
  Check,
  Moon,
  Sun,
  Bell,
  Home,
  Download,
  CheckCheck,
  KeyRound,
  ArrowLeft,
  Monitor,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { formatRelativeTime, getInitials } from '../lib/themes';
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
  mobileTitle,
  mobileBackTo,
}: {
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  mobileTitle?: string;
  mobileBackTo?: string;
}) {
  const { profile, signOut, refreshProfile, updatePassword } = useAuth();
  const { theme, preference, setPreference, toggleTheme } = useTheme();
  const {
    notifications,
    unreadCount,
    permission,
    canInstallPwa,
    isStandalone,
    isIosSafari,
    requestBrowserPermission,
    sendTestPush,
    markAsRead,
    markAllAsRead,
    promptInstallPwa,
  } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();

  // Disappearing top nav on downward scroll
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 48) {
        setHeaderHidden(false);
      } else if (y > lastScrollY.current + 10) {
        setHeaderHidden(true);
      } else if (y < lastScrollY.current - 10) {
        setHeaderHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifClosing, setNotifClosing] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileClosing, setProfileClosing] = useState(false);
  const notifTimerRef = useRef<number | null>(null);
  const profileTimerRef = useRef<number | null>(null);

  const closeNotifDrawer = () => {
    if (!notifOpen || notifClosing) return;
    setNotifClosing(true);
    notifTimerRef.current = window.setTimeout(() => {
      setNotifOpen(false);
      setNotifClosing(false);
    }, 120);
  };

  const toggleNotifDrawer = () => {
    if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
    if (notifOpen && !notifClosing) {
      closeNotifDrawer();
    } else {
      setNotifClosing(false);
      setNotifOpen(true);
    }
  };

  const closeProfileModal = () => {
    if (!profileOpen || profileClosing) return;
    setProfileClosing(true);
    profileTimerRef.current = window.setTimeout(() => {
      setProfileOpen(false);
      setProfileClosing(false);
    }, 120);
  };

  useEffect(() => {
    return () => {
      if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
      if (profileTimerRef.current) window.clearTimeout(profileTimerRef.current);
    };
  }, []);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState('#3d7a5e');
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [notifyNewTopics, setNotifyNewTopics] = useState(true);
  const [notifyReplies, setNotifyReplies] = useState(true);
  const [notifyDailyStudy, setNotifyDailyStudy] = useState(true);
  const [notifyDailyTime, setNotifyDailyTime] = useState('08:00');
  const [testingPush, setTestingPush] = useState(false);
  const [testPushFeedback, setTestPushFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [profileStats, setProfileStats] = useState<{
    posts: number;
    replies: number;
    groups: number;
    bookmarks: number;
    reactions: number;
  } | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const loadProfileStats = async (userId: string) => {
    setLoadingStats(true);
    const [postsRes, repliesRes, groupsRes, bookmarksRes, topicRxRes, replyRxRes] =
      await Promise.all([
        supabase
          .from('topics')
          .select('id', { count: 'exact', head: true })
          .eq('author_id', userId)
          .is('daily_date', null),
        supabase
          .from('topic_replies')
          .select('id', { count: 'exact', head: true })
          .eq('author_id', userId),
        supabase
          .from('group_members')
          .select('group_id', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('topic_bookmarks')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('topic_reactions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('reply_reactions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId),
      ]);
    setProfileStats({
      posts: postsRes.count ?? 0,
      replies: repliesRes.count ?? 0,
      groups: groupsRes.count ?? 0,
      bookmarks: bookmarksRes.count ?? 0,
      reactions: (topicRxRes.count ?? 0) + (replyRxRes.count ?? 0),
    });
    setLoadingStats(false);
  };

  const openProfileModal = () => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setBio(profile.bio || '');
    setAvatarColor(profile.avatar_color || '#3d7a5e');
    setNotifyEnabled(Boolean(profile.notify_enabled));
    setNotifyNewTopics(profile.notify_new_topics ?? true);
    setNotifyReplies(profile.notify_replies ?? true);
    setNotifyDailyStudy(profile.notify_daily_study ?? true);
    setNotifyDailyTime(profile.notify_daily_time || '08:00');
    setTestPushFeedback(null);
    setNotifOpen(false);
    setNotifClosing(false);
    setPwOpen(false);
    setNewPassword('');
    setConfirmNewPassword('');
    setPwFeedback(null);
    setProfileClosing(false);
    setProfileOpen(true);
    void loadProfileStats(profile.id);
  };

  const handleChangePassword = async () => {
    setPwFeedback(null);
    if (newPassword.length < 6) {
      setPwFeedback({ type: 'err', msg: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwFeedback({ type: 'err', msg: 'Passwords do not match.' });
      return;
    }
    setPwSaving(true);
    const res = await updatePassword(newPassword);
    setPwSaving(false);
    if (res.error) {
      setPwFeedback({ type: 'err', msg: res.error });
    } else {
      setNewPassword('');
      setConfirmNewPassword('');
      setPwFeedback({ type: 'ok', msg: 'Password updated successfully.' });
    }
  };

  const handleToggleBrowserAlerts = async () => {
    if (!notifyEnabled) {
      if (permission === 'default') {
        const res = await requestBrowserPermission();
        if (res === 'granted') {
          setNotifyEnabled(true);
        }
      } else if (permission === 'granted') {
        setNotifyEnabled(true);
      }
    } else {
      setNotifyEnabled(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !displayName.trim()) return;
    setSaving(true);
    const detectedTz =
      (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().timeZone) || 'UTC';
    await supabase
      .from('profiles')
      .update({
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_color: avatarColor,
        notify_enabled: notifyEnabled,
        notify_new_topics: notifyNewTopics,
        notify_replies: notifyReplies,
        notify_daily_study: notifyDailyStudy,
        notify_daily_time: notifyDailyTime,
        notify_timezone: detectedTz,
      })
      .eq('id', profile.id);
    await refreshProfile();
    setSaving(false);
    closeProfileModal();
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const isHome = location.pathname === '/';

  const hasProfileChanges = Boolean(
    profile &&
      (displayName.trim() !== (profile.display_name || '').trim() ||
        bio.trim() !== (profile.bio || '').trim() ||
        avatarColor !== (profile.avatar_color || '#3d7a5e') ||
        notifyEnabled !== Boolean(profile.notify_enabled) ||
        notifyNewTopics !== (profile.notify_new_topics ?? true) ||
        notifyReplies !== (profile.notify_replies ?? true) ||
        notifyDailyStudy !== (profile.notify_daily_study ?? true) ||
        notifyDailyTime !== (profile.notify_daily_time || '08:00'))
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f4ee] text-[#1d2b24] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-[#275340] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Top Header — disappears smoothly when scrolling down */}
      <header
        className={`sticky top-0 z-30 border-b border-[#e5dfd2] bg-[#fbfaf7]/92 backdrop-blur-md transition-transform duration-250 ease-out ${
          headerHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto flex h-13 sm:h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 min-w-0">
          {mobileTitle ? (
            <>
              {/* Mobile contextual title in collapsible top nav */}
              <div className="flex md:hidden items-center gap-1.5 min-w-0 flex-1">
                {mobileBackTo && (
                  <Link
                    to={mobileBackTo}
                    className="inline-flex h-9 w-9 -ml-1 shrink-0 items-center justify-center rounded-full text-[#316950] hover:bg-[#ece7dc] transition-colors"
                    aria-label="Back to all study groups"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Link>
                )}
                <span className="font-scripture text-[1.18rem] font-semibold leading-none tracking-tight text-[#1b362b] truncate pt-0.5">
                  {mobileTitle}
                </span>
              </div>

              {/* Desktop brand */}
              <Link to="/" className="hidden md:flex items-center gap-2.5 group shrink-0">
                <LilyPadLogo size={32} />
                <div className="leading-tight">
                  <span className="font-scripture text-xl font-semibold tracking-tight text-[#1b362b] group-hover:text-[#316950] transition-colors">
                    LilyPad
                  </span>
                  <span className="block text-[11px] font-medium tracking-wide text-[#6b7b72]">
                    Async Bible Study
                  </span>
                </div>
              </Link>
            </>
          ) : (
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <LilyPadLogo size={30} />
              <div className="flex flex-col justify-center">
                <span className="font-scripture text-[1.18rem] sm:text-xl font-semibold leading-none tracking-tight text-[#1b362b] group-hover:text-[#316950] transition-colors pt-0.5 sm:pt-0">
                  LilyPad
                </span>
                <span className="hidden sm:block text-[11px] font-medium leading-tight tracking-wide text-[#6b7b72] mt-0.5">
                  Async Bible Study
                </span>
              </div>
            </Link>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {headerRight}

            {canInstallPwa && (
              <button
                type="button"
                onClick={() => void promptInstallPwa()}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#cde0d3] bg-[#edf6f0] px-3 py-1.5 text-xs font-semibold text-[#1f4736] hover:bg-[#dfeee4] transition-colors cursor-pointer"
                title="Install LilyPad as an app"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install</span>
              </button>
            )}

            {/* Desktop notifications trigger (mobile uses bottom thumb nav) */}
            {profile && (
              <button
                type="button"
                onClick={toggleNotifDrawer}
                className="relative hidden md:inline-flex rounded-lg p-2 text-[#5c6e64] hover:bg-[#ece7dc] hover:text-[#1d2b24] transition-colors cursor-pointer"
                title="Notifications"
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c94a38] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="hidden md:inline-flex rounded-lg p-2 text-[#5c6e64] hover:bg-[#ece7dc] hover:text-[#1d2b24] transition-colors cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Moonlit Pond Dark Mode'}
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#f5d27a]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {profile && (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#e5dfd2]">
                <button
                  type="button"
                  onClick={openProfileModal}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-[#24372e] hover:bg-[#ece7dc] transition-colors cursor-pointer"
                  title="Edit profile & notification settings"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white shadow-xs"
                    style={{ backgroundColor: profile.avatar_color || '#3d7a5e' }}
                  >
                    {getInitials(profile.display_name)}
                  </span>
                  <span className="max-w-[130px] truncate">{profile.display_name}</span>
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

      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-6xl min-w-0 px-3 py-3 sm:px-6 sm:py-7 pb-20 md:pb-8"
      >
        {children}
      </main>

      <footer className="hidden md:block border-t border-[#e8e2d5] py-5 text-center text-xs text-[#7a877f]">
        <div className="inline-flex items-center gap-2.5">
          <PondFrogBuddy size={34} />
          <span>LilyPad · Gather around Scripture at your own pace</span>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation Bar */}
      {profile && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#e2dcd0] bg-[#fbfaf7]/96 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-3 h-14">
            <Link
              to="/"
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors ${
                isHome ? 'text-[#275340] font-semibold' : 'text-[#64756c]'
              }`}
              aria-current={isHome ? 'page' : undefined}
            >
              <Home className="h-5 w-5" />
              <span>Groups</span>
            </Link>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer ${
                notifOpen ? 'text-[#275340] font-semibold' : 'text-[#64756c]'
              }`}
              aria-label={`Alerts${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            >
              <span className="relative">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c94a38] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </span>
              <span>Alerts</span>
            </button>

            <button
              type="button"
              onClick={openProfileModal}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer ${
                profileOpen ? 'text-[#275340] font-semibold' : 'text-[#64756c]'
              }`}
            >
              <span
                className="flex h-5.5 w-5.5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: profile.avatar_color || '#3d7a5e' }}
              >
                {getInitials(profile.display_name)}
              </span>
              <span>Profile</span>
            </button>
          </div>
        </nav>
      )}

      {/* Notifications Drawer / Modal */}
      {notifOpen && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-start sm:justify-end bg-[#14221b]/40 sm:p-4 sm:pt-16 backdrop-blur-xs ${
            notifClosing ? 'fab-backdrop-out' : 'fab-backdrop-in'
          }`}
          onClick={closeNotifDrawer}
        >
          <div
            className={`w-full sm:max-w-md max-h-[78vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] shadow-xl overflow-hidden ${
              notifClosing ? 'lp-sheet-out' : 'lp-sheet-in'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e6e0d3] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#316950]" />
                <h2 className="font-scripture text-lg font-semibold text-[#1b362b]">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#e3efe7] px-2 py-0.5 text-[11px] font-bold text-[#1f4736]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllAsRead()}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#2c664b] hover:bg-[#e3efe7] cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeNotifDrawer}
                  className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#ece7dc]">
              {notifications.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-[#64756c]">
                  You&apos;re all caught up! New posts and replies from your groups will appear here.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      void markAsRead(n.id);
                      setNotifOpen(false);
                      navigate(
                        n.topic_id
                          ? `/groups/${n.group_id}/topics/${n.topic_id}`
                          : `/groups/${n.group_id}`
                      );
                    }}
                    className={`w-full text-left px-5 py-3.5 transition-colors hover:bg-white cursor-pointer ${
                      n.is_read ? 'opacity-75' : 'bg-[#f2f8f4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1b362b] leading-snug">
                        {!n.is_read && (
                          <span className="inline-block h-2 w-2 rounded-full bg-[#275340] mr-1.5 align-middle" />
                        )}
                        {n.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-[#7a877f]">
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                    {n.body && (
                      <p className="mt-1 text-xs text-[#54655c] line-clamp-2">{n.body}</p>
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-[#e6e0d3] px-5 py-2.5 flex justify-end bg-white/60">
              <button
                type="button"
                onClick={openProfileModal}
                className="text-xs font-semibold text-[#2c664b] hover:underline cursor-pointer"
              >
                Notification Preferences →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile & Notification Settings Modal */}
      {profileOpen && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14221b]/45 sm:p-4 backdrop-blur-xs ${
            profileClosing ? 'fab-backdrop-out' : 'fab-backdrop-in'
          }`}
          onClick={closeProfileModal}
        >
          <div
            className={`w-full sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] shadow-xl ${
              profileClosing ? 'lp-sheet-out' : 'lp-sheet-in'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between border-b border-[#ece7dc] px-5 sm:px-6 py-3.5 sm:py-4">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-[#316950]" />
                <h2 className="font-scripture text-xl font-semibold text-[#1b362b] leading-none pt-0.5">
                  Profile &amp; Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={closeProfileModal}
                className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
                aria-label="Close profile settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
                {/* Profile Activity Stats */}
                <div className="rounded-2xl border border-[#e3ddd0] bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5d6e65]">
                  Your Study Activity
                </span>
                {profile?.created_at && (
                  <span className="text-[11px] text-[#7a877f]">
                    Joined{' '}
                    {new Date(profile.created_at).toLocaleDateString(undefined, {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { label: 'Posts', value: profileStats?.posts },
                  { label: 'Replies', value: profileStats?.replies },
                  { label: 'Groups', value: profileStats?.groups },
                  { label: 'Saved', value: profileStats?.bookmarks },
                  { label: 'Reactions', value: profileStats?.reactions },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-[#f6f4ee] px-1.5 py-2 border border-[#ece7dc]"
                  >
                    <p className="text-base font-bold text-[#1b362b] leading-tight">
                      {loadingStats || stat.value === undefined ? '–' : stat.value}
                    </p>
                    <p className="text-[10px] font-medium text-[#64756c] mt-0.5 truncate">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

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

              {/* Appearance / Theme Preference */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-white px-3 py-2.5 sm:p-3.5 space-y-1.5 sm:space-y-2">
                <div className="flex items-center gap-1.5">
                  <Moon className="h-3.5 w-3.5 text-[#316950]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1b362b]">
                    Appearance
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f2efe8] p-0.5">
                  {(
                    [
                      { key: 'system', label: 'Device', icon: Monitor },
                      { key: 'light', label: 'Light', icon: Sun },
                      { key: 'dark', label: 'Moonlit', icon: Moon },
                    ] as Array<{ key: ThemePreference; label: string; icon: typeof Sun }>
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = preference === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setPreference(opt.key)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-[#1b362b] shadow-xs'
                            : 'text-[#5c6e64] hover:text-[#1b362b]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notification Options */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#316950]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1b362b]">
                      Notifications
                    </span>
                  </div>
                  {permission === 'denied' && (
                    <span className="text-[11px] font-medium text-[#99322a]">
                      Blocked in browser
                    </span>
                  )}
                </div>

                <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                  <span className="text-[#2c3d34]">Device / PWA alerts</span>
                  <input
                    type="checkbox"
                    checked={notifyEnabled && permission === 'granted'}
                    disabled={permission === 'denied' || permission === 'unsupported'}
                    onChange={() => void handleToggleBrowserAlerts()}
                    className="h-4 w-4 accent-[#275340] rounded cursor-pointer"
                  />
                </label>

                {permission === 'unsupported' && (
                  <p className="rounded-xl border border-[#e6cc8f] bg-[#fef8e8] px-3 py-2 text-xs text-[#704f15]">
                    {isIosSafari && !isStandalone
                      ? 'On iPhone/iPad, tap Share → Add to Home Screen, then open LilyPad from your Home Screen to enable push alerts.'
                      : "Push alerts aren't supported in this browser."}
                  </p>
                )}

                {permission === 'denied' && (
                  <p className="text-xs text-[#99322a]">
                    Notifications are blocked in your browser settings for this site.
                  </p>
                )}

                <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                  <span className="text-[#42534a]">New posts in my groups</span>
                  <input
                    type="checkbox"
                    checked={notifyNewTopics}
                    onChange={(e) => setNotifyNewTopics(e.target.checked)}
                    className="h-4 w-4 accent-[#275340] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                  <span className="text-[#42534a]">Replies to my posts &amp; reflections</span>
                  <input
                    type="checkbox"
                    checked={notifyReplies}
                    onChange={(e) => setNotifyReplies(e.target.checked)}
                    className="h-4 w-4 accent-[#275340] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                  <span className="text-[#42534a]">Daily Study reminders</span>
                  <input
                    type="checkbox"
                    checked={notifyDailyStudy}
                    onChange={(e) => setNotifyDailyStudy(e.target.checked)}
                    className="h-4 w-4 accent-[#275340] rounded cursor-pointer"
                  />
                </label>

                {notifyDailyStudy && (
                  <div className="flex items-center justify-between gap-3 pl-3 border-l-2 border-[#c8dfd0]">
                    <span className="text-xs text-[#5c6e64]">
                      Reminder time
                      <span className="ml-1 text-[11px] text-[#7a877f]">
                        (local)
                      </span>
                    </span>
                    <input
                      type="time"
                      value={notifyDailyTime}
                      onChange={(e) => setNotifyDailyTime(e.target.value)}
                      className="rounded-lg border border-[#dad3c4] bg-[#fbfaf7] px-2.5 py-1 text-xs font-medium text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                    />
                  </div>
                )}

                {notifyEnabled && permission === 'granted' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={testingPush}
                      onClick={async () => {
                        setTestingPush(true);
                        setTestPushFeedback(null);
                        const res = await sendTestPush();
                        setTestPushFeedback(res);
                        setTestingPush(false);
                      }}
                      className="text-xs font-semibold text-[#2c664b] hover:underline disabled:opacity-60 cursor-pointer"
                    >
                      {testingPush ? 'Sending test push...' : 'Send Test Push'}
                    </button>
                    {testPushFeedback && (
                      <p
                        className={`rounded-xl px-3 py-2 text-xs ${
                          testPushFeedback.ok
                            ? 'bg-[#e3efe7] text-[#1f4736]'
                            : 'bg-[#fdf2f1] text-[#99322a]'
                        }`}
                      >
                        {testPushFeedback.message}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Change Password (collapsible) */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-white p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setPwOpen((v) => !v);
                    setPwFeedback(null);
                  }}
                  className="flex w-full items-center justify-between text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1b362b]">
                    <KeyRound className="h-4 w-4 text-[#316950]" />
                    Change Password
                  </span>
                  <span className="text-xs font-medium text-[#316950]">
                    {pwOpen ? 'Hide' : 'Update'}
                  </span>
                </button>

                {pwOpen && (
                  <div className="space-y-2.5 pt-1">
                    {pwFeedback && (
                      <div
                        className={`rounded-xl px-3 py-2 text-xs ${
                          pwFeedback.type === 'ok'
                            ? 'bg-[#e3efe7] text-[#1f4736]'
                            : 'bg-[#fdf2f1] text-[#99322a]'
                        }`}
                      >
                        {pwFeedback.msg}
                      </div>
                    )}
                    <input
                      type="password"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 6 characters)"
                      className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                    />
                    <input
                      type="password"
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={pwSaving || !newPassword || !confirmNewPassword}
                        onClick={() => void handleChangePassword()}
                        className="rounded-xl bg-[#275340] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4233] disabled:opacity-50 cursor-pointer"
                      >
                        {pwSaving ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* PWA Install Section */}
              {!isStandalone && (canInstallPwa || isIosSafari) && (
                <div className="rounded-2xl border border-[#cde0d3] bg-[#edf6f0] p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#234a38]">
                    <p className="font-semibold">Install LilyPad App</p>
                    <p className="text-[11px] text-[#4b6055]">
                      {canInstallPwa
                        ? 'Add LilyPad to your home screen for full-screen mobile access.'
                        : 'In Safari, tap Share → Add to Home Screen.'}
                    </p>
                  </div>
                  {canInstallPwa && (
                    <button
                      type="button"
                      onClick={() => void promptInstallPwa()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#275340] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Install
                    </button>
                  )}
                </div>
              )}

              </div>

              {/* Sticky Save / Cancel Bar */}
              <div className="shrink-0 flex items-center justify-between gap-2 border-t border-[#e6e0d3] bg-[#fbfaf7]/96 backdrop-blur-xs px-5 sm:px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#99322a] hover:bg-[#fdf2f1] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeProfileModal}
                    className="rounded-xl px-4 py-2 text-sm font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !hasProfileChanges || !displayName.trim()}
                    className="rounded-xl bg-[#275340] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-45 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
