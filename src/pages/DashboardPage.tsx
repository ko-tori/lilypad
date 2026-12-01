import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Users,
  BookOpen,
  Link2,
  Mail,
  Check,
  X,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Layout } from '../components/Layout';
import { PondFrogBuddy, ReadingFrog } from '../components/CuteFrogs';
import { GROUP_THEMES, formatRelativeTime } from '../lib/themes';
import type { CoverTheme, PendingInvitation, StudyGroup } from '../types';

interface GroupSummary extends StudyGroup {
  member_count: number;
  topic_count: number;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [loading, setLoading] = useState(true);

  // Create group modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverTheme, setCoverTheme] = useState<CoverTheme>('sage');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Join by code modal
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const [groupsRes, invRes] = await Promise.all([
      supabase
        .from('study_groups')
        .select('*, group_members(count), topics(count)')
        .order('updated_at', { ascending: false }),
      supabase.rpc('get_my_pending_invitations'),
    ]);

    if (!groupsRes.error && groupsRes.data) {
      const mapped: GroupSummary[] = groupsRes.data.map((g: Record<string, unknown>) => {
        const membersArr = g.group_members as Array<{ count: number }> | undefined;
        const topicsArr = g.topics as Array<{ count: number }> | undefined;
        return {
          ...(g as unknown as StudyGroup),
          member_count: membersArr?.[0]?.count ?? 1,
          topic_count: topicsArr?.[0]?.count ?? 0,
        };
      });
      setGroups(mapped);
    }

    if (!invRes.error && invRes.data) {
      setInvitations(invRes.data as PendingInvitation[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setCreateError(null);

    const { data, error } = await supabase.rpc('create_study_group', {
      p_name: name.trim(),
      p_description: description.trim(),
      p_cover_theme: coverTheme,
    });

    setCreating(false);
    if (error || !data) {
      setCreateError(error?.message || 'Could not create study group.');
      return;
    }

    setCreateOpen(false);
    setName('');
    setDescription('');
    setCoverTheme('sage');
    navigate(`/groups/${data.id}`);
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = joinInput.trim();
    if (!trimmed) return;
    // Allow pasting full invite URL or raw code
    const codeMatch = trimmed.match(/\/join\/([a-zA-Z0-9_-]+)/);
    const code = codeMatch ? codeMatch[1] : trimmed;

    setJoining(true);
    setJoinError(null);
    const { data, error } = await supabase.rpc('join_group_by_invite_code', {
      p_code: code,
    });
    setJoining(false);
    if (error || !data || data.length === 0) {
      setJoinError(error?.message || 'Invalid invite code.');
      return;
    }
    setJoinOpen(false);
    setJoinInput('');
    navigate(`/groups/${data[0].group_id}`);
  };

  const handleAcceptInvite = async (invitationId: string) => {
    const { data, error } = await supabase.rpc('accept_email_invitation', {
      p_invitation_id: invitationId,
    });
    if (!error && data) {
      navigate(`/groups/${data}`);
    }
  };

  const handleDeclineInvite = async (invitationId: string) => {
    await supabase
      .from('group_invitations')
      .update({ status: 'declined' })
      .eq('id', invitationId);
    setInvitations((prev) => prev.filter((i) => i.invitation_id !== invitationId));
  };

  return (
    <Layout
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8d1c2] bg-white px-3.5 py-2 text-sm font-medium text-[#24372e] hover:bg-[#f2efe8] transition-colors cursor-pointer"
          >
            <Link2 className="h-4 w-4 text-[#316950]" />
            <span className="hidden sm:inline">Join with Code</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#1e4233] transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Group</span>
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* Pending Email Invitations */}
        {invitations.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#316950]">
              <Mail className="h-4 w-4" />
              <span>Pending Invitations ({invitations.length})</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {invitations.map((inv) => (
                <div
                  key={inv.invitation_id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#cde0d4] bg-[#f1f7f3] p-4"
                >
                  <div className="min-w-0">
                    <p className="font-scripture text-lg font-semibold text-[#1b362b] truncate">
                      {inv.group_name}
                    </p>
                    <p className="text-xs text-[#54695e]">
                      Invited by <strong>{inv.inviter_name}</strong> ·{' '}
                      {formatRelativeTime(inv.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAcceptInvite(inv.invitation_id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#275340] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineInvite(inv.invitation_id)}
                      className="rounded-xl p-1.5 text-[#5c6e64] hover:bg-[#dcebe2] cursor-pointer"
                      title="Decline"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="font-scripture text-3xl sm:text-4xl font-semibold text-[#1b362b]">
                Your Study Groups
              </h1>
              <p className="mt-1 text-sm text-[#5c6e64]">
                Choose a circle to read Scripture, open a new topic, or catch up on reflections.
              </p>
            </div>
            <PondFrogBuddy size={44} className="hidden sm:inline-flex shrink-0" />
          </div>
        </div>

        {/* Groups Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-24 text-[#5c6e64]">
            <Loader2 className="h-6 w-6 animate-spin text-[#316950] mr-2.5" />
            <span className="text-sm">Loading your study groups...</span>
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#cfc7b6] bg-[#fbfaf7] px-6 py-14 text-center">
            <div className="mx-auto flex justify-center mb-3">
              <ReadingFrog size={126} />
            </div>
            <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
              Start your first Bible study group
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5c6e64] leading-relaxed">
              Create a peaceful space for your small group, friends, or family to read through a
              book of the Bible asynchronously — or join one with an invite code.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Create a Study Group
              </button>
              <button
                type="button"
                onClick={() => setJoinOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-5 py-2.5 text-sm font-medium text-[#24372e] hover:bg-[#f2efe8] cursor-pointer"
              >
                <Link2 className="h-4 w-4 text-[#316950]" />
                Join with Invite Code
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const theme = GROUP_THEMES[group.cover_theme] || GROUP_THEMES.sage;
              return (
                <Link
                  key={group.id}
                  to={`/groups/${group.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#c6d9cd] hover:shadow-md"
                >
                  <div className={`h-24 bg-gradient-to-br ${theme.banner} p-5 flex items-end`}>
                    <h2 className="font-scripture text-xl font-semibold text-white line-clamp-1">
                      {group.name}
                    </h2>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <p className="text-sm text-[#52635a] line-clamp-2 min-h-[2.5rem]">
                      {group.description || 'An async Bible study circle on LilyPad.'}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-[#ece7dc] pt-3.5 text-xs text-[#687870]">
                      <div className="flex items-center gap-3.5">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {group.member_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {group.topic_count} {group.topic_count === 1 ? 'topic' : 'topics'}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#275340] group-hover:translate-x-0.5 transition-transform">
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221b]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                Create a Study Group
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                  Group Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Gospel of John — Fall Study"
                  className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                  Description & Rhythm
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are we studying, and what's our weekly rhythm?"
                  className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-2">
                  Banner Theme
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(GROUP_THEMES) as CoverTheme[]).map((key) => {
                    const t = GROUP_THEMES[key];
                    const selected = coverTheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCoverTheme(key)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                          selected
                            ? 'border-[#275340] bg-[#e9f3ec] text-[#1b362b]'
                            : 'border-[#e0d9ca] bg-white text-[#52635a] hover:bg-[#f4f1ea]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#275340] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                >
                  {creating ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join by Invite Code Modal */}
      {joinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14221b]/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                Join a Study Group
              </h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="rounded-lg p-1.5 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#5c6e64] mb-4">
              Paste the invite link or 10-character code shared by your study group.
            </p>
            {joinError && (
              <div className="mb-4 rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
                {joinError}
              </div>
            )}
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <input
                type="text"
                required
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="https://lilypad.yoip.io/join/... or invite code"
                className="w-full rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="rounded-xl bg-[#275340] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                >
                  {joining ? 'Joining...' : 'Join Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
