import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Users, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { LilyPadLogo } from '../components/Layout';
import { PeekingFrog } from '../components/CuteFrogs';
import { GROUP_THEMES } from '../lib/themes';
import type { InvitePreview } from '../types';

export function JoinGroupPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPreview() {
      if (!code) {
        setError('Missing invite code.');
        setLoading(false);
        return;
      }
      const { data, error: rpcError } = await supabase.rpc('get_invite_preview', {
        p_code: code,
      });
      if (!active) return;
      if (rpcError || !data || data.length === 0) {
        setError('This invite link is invalid or has been reset by the group admin.');
      } else {
        setPreview(data[0] as InvitePreview);
      }
      setLoading(false);
    }
    void loadPreview();
    return () => {
      active = false;
    };
  }, [code]);

  const handleJoin = async () => {
    if (!code) return;
    setJoining(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc('join_group_by_invite_code', {
      p_code: code,
    });
    setJoining(false);
    if (rpcError || !data || data.length === 0) {
      setError(rpcError?.message || 'Could not join group.');
      return;
    }
    navigate(`/groups/${data[0].group_id}`, { replace: true });
  };

  const theme = preview ? GROUP_THEMES[preview.cover_theme] || GROUP_THEMES.sage : GROUP_THEMES.sage;

  return (
    <div className="min-h-screen bg-[#f6f4ee] flex flex-col items-center justify-center p-6">
      <Link to="/" className="mb-8 flex items-center gap-2.5">
        <LilyPadLogo size={36} />
        <span className="font-scripture text-2xl font-semibold text-[#1b362b]">LilyPad</span>
      </Link>

      <div className="w-full max-w-md">
        <div className="flex justify-center -mb-2.5 relative z-10">
          <PeekingFrog />
        </div>
        <div className="w-full overflow-hidden rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] shadow-sm">
        {loading || authLoading ? (
          <div className="flex flex-col items-center justify-center py-16 text-[#5f7067]">
            <Loader2 className="h-7 w-7 animate-spin text-[#316950] mb-3" />
            <p className="text-sm">Checking invitation...</p>
          </div>
        ) : error && !preview ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf2f1] text-[#99322a]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
              Invite Not Found
            </h1>
            <p className="text-sm text-[#5f7067]">{error}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233]"
            >
              Go to LilyPad
            </Link>
          </div>
        ) : preview ? (
          <>
            <div className={`bg-gradient-to-br ${theme.banner} px-8 py-8 text-white`}>
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur-xs">
                Study Group Invitation
              </span>
              <h1 className="mt-3 font-scripture text-3xl font-semibold leading-tight">
                {preview.name}
              </h1>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-white/85">
                <Users className="h-3.5 w-3.5" />
                <span>
                  {preview.member_count} {preview.member_count === 1 ? 'member' : 'members'}
                </span>
              </div>
            </div>

            <div className="p-8 space-y-6">
              {preview.description && (
                <p className="text-sm leading-relaxed text-[#42534a]">{preview.description}</p>
              )}

              {error && (
                <div className="rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
                  {error}
                </div>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#275340] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>{joining ? 'Joining...' : 'Join Study Group'}</span>
                  {!joining && <ArrowRight className="h-4 w-4" />}
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[#5f7067] text-center">
                    Sign in or create a free LilyPad account to join this group.
                  </p>
                  <Link
                    to={`/auth?next=${encodeURIComponent(`/join/${code}`)}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#275340] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1e4233] transition-colors"
                  >
                    <span>Sign In to Join</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </>
        ) : null}
        </div>
      </div>
    </div>
  );
}
