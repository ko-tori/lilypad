import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Users,
  BookOpen,
  MessageSquare,
  Pin,
  Copy,
  Check,
  RefreshCw,
  Mail,
  UserPlus,
  Image as ImageIcon,
  Link2,
  Trash2,
  Loader2,
  LogOut,
  Flame,
  Sun,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { TopicEditor, type TopicEditorPayload } from '../components/TopicEditor';
import { ReadingFrog } from '../components/CuteFrogs';
import { DailyStudyCard } from '../components/DailyStudyCard';
import {
  GROUP_THEMES,
  formatCalendarDate,
  formatRelativeTime,
  getInitials,
  getLocalDateIso,
} from '../lib/themes';
import type {
  GroupDailyStreaks,
  GroupInvitation,
  GroupMember,
  Profile,
  StudyGroup,
  Topic,
} from '../types';

export function GroupPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [streaks, setStreaks] = useState<GroupDailyStreaks | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [invitations, setInvitations] = useState<GroupInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const todayIso = getLocalDateIso();

  const [tab, setTab] = useState<'topics' | 'members'>('topics');
  const [editorOpen, setEditorOpen] = useState(false);
  const [savingTopic, setSavingTopic] = useState(false);

  // Invite controls
  const [copiedLink, setCopiedLink] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitingEmail, setInvitingEmail] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const loadGroup = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    const today = getLocalDateIso();

    // First sync today's daily topic (cleans up unanswered past daily topics & assigns today's)
    await supabase.rpc('sync_group_daily_topic', {
      p_group_id: groupId,
      p_today: today,
    });

    const [groupRes, topicsRes, membersRes, invRes, streaksRes] = await Promise.all([
      supabase.from('study_groups').select('*').eq('id', groupId).maybeSingle(),
      supabase
        .from('topics')
        .select('*, author:profiles(*), topic_replies(count)')
        .eq('group_id', groupId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('group_members')
        .select('*, profile:profiles(*)')
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true }),
      supabase
        .from('group_invitations')
        .select('*')
        .eq('group_id', groupId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      supabase.rpc('get_group_daily_streaks', {
        p_group_id: groupId,
        p_today: today,
      }),
    ]);

    if (groupRes.error || !groupRes.data) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setGroup(groupRes.data as StudyGroup);

    if (!topicsRes.error && topicsRes.data) {
      const mapped = topicsRes.data.map((t: Record<string, unknown>) => {
        const repliesArr = t.topic_replies as Array<{ count: number }> | undefined;
        return {
          ...(t as unknown as Topic),
          author: t.author as Profile | undefined,
          reply_count: repliesArr?.[0]?.count ?? 0,
        };
      });
      setTopics(mapped);
    }

    if (!membersRes.error && membersRes.data) {
      setMembers(membersRes.data as unknown as GroupMember[]);
    }

    if (!invRes.error && invRes.data) {
      setInvitations(invRes.data as GroupInvitation[]);
    }

    if (!streaksRes.error && streaksRes.data) {
      setStreaks(streaksRes.data as GroupDailyStreaks);
    }

    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  const myMembership = members.find((m) => m.user_id === user?.id);
  const isAdmin = myMembership?.role === 'owner' || myMembership?.role === 'admin';

  const inviteUrl = group ? `${window.location.origin}/join/${group.invite_code}` : '';

  const handleCopyInviteLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRegenerateCode = async () => {
    if (!group) return;
    setRegenerating(true);
    const { data, error } = await supabase.rpc('regenerate_invite_code', {
      p_group_id: group.id,
    });
    setRegenerating(false);
    if (!error && data) {
      setGroup((prev) => (prev ? { ...prev, invite_code: data as string } : prev));
    }
  };

  const handleInviteByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !user || !inviteEmail.trim()) return;
    setInvitingEmail(true);
    setInviteFeedback(null);

    const { data, error } = await supabase
      .from('group_invitations')
      .upsert(
        {
          group_id: group.id,
          invited_email: inviteEmail.trim().toLowerCase(),
          invited_by: user.id,
          status: 'pending',
        },
        { onConflict: 'group_id,invited_email' }
      )
      .select('*')
      .single();

    setInvitingEmail(false);
    if (error) {
      setInviteFeedback({ type: 'err', msg: error.message });
      return;
    }

    setInviteEmail('');
    setInviteFeedback({
      type: 'ok',
      msg: `Invitation saved for ${data.invited_email}. They'll see it on their LilyPad dashboard, or you can share the invite link directly.`,
    });
    setInvitations((prev) => [
      data as GroupInvitation,
      ...prev.filter((i) => i.id !== data.id),
    ]);
  };

  const handleRevokeInvitation = async (invId: string) => {
    await supabase.from('group_invitations').delete().eq('id', invId);
    setInvitations((prev) => prev.filter((i) => i.id !== invId));
  };

  const handleCreateTopic = async (payload: TopicEditorPayload) => {
    if (!group || !user) return;
    setSavingTopic(true);
    const { data, error } = await supabase
      .from('topics')
      .insert({
        group_id: group.id,
        author_id: user.id,
        title: payload.title,
        body: payload.body,
        passages: payload.passages,
        media: payload.media,
        links: payload.links,
      })
      .select('id')
      .single();

    setSavingTopic(false);
    if (error || !data) {
      throw new Error(error?.message || 'Could not publish topic.');
    }
    setEditorOpen(false);
    navigate(`/groups/${group.id}/topics/${data.id}`);
  };

  const handleLeaveGroup = async () => {
    if (!group || !user) return;
    if (!window.confirm('Leave this study group? You can rejoin later with an invite link.')) {
      return;
    }
    await supabase
      .from('group_members')
      .delete()
      .eq('group_id', group.id)
      .eq('user_id', user.id);
    navigate('/');
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24 text-[#5c6e64]">
          <Loader2 className="h-6 w-6 animate-spin text-[#316950] mr-2.5" />
          <span className="text-sm">Opening study group...</span>
        </div>
      </Layout>
    );
  }

  if (notFound || !group) {
    return (
      <Layout>
        <div className="rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-12 text-center space-y-4">
          <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
            Study group not found
          </h1>
          <p className="text-sm text-[#5c6e64]">
            You may not have access to this group, or it may have been removed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e4233]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </Layout>
    );
  }

  const theme = GROUP_THEMES[group.cover_theme] || GROUP_THEMES.sage;
  const todaysDailyTopic = topics.find((t) => t.daily_date === todayIso) || null;
  const regularTopics = topics.filter((t) => t.id !== todaysDailyTopic?.id);

  return (
    <Layout>
      <div className="space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5c6e64] hover:text-[#1b362b] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Study Groups
        </Link>

        {/* Group Banner */}
        <div
          className={`overflow-hidden rounded-3xl bg-gradient-to-br ${theme.banner} p-6 sm:p-8 text-white shadow-sm`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
                <Users className="h-3.5 w-3.5" />
                <span>
                  {members.length} {members.length === 1 ? 'member' : 'members'}
                </span>
                <span>·</span>
                <span>
                  {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
                </span>
                {streaks && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-[#ffd28a]" />
                      {streaks.group_current_streak}d group streak
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-scripture text-3xl sm:text-4xl font-semibold leading-tight">
                {group.name}
              </h1>
              {group.description && (
                <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                  {group.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setTab('members')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/25 backdrop-blur-xs transition-colors cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                Invite
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('topics');
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#1b362b] hover:bg-[#f4f1ea] shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                New Topic
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-[#e3ddd0]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab('topics')}
              className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'topics'
                  ? 'border-[#275340] text-[#1b362b]'
                  : 'border-transparent text-[#6b7b72] hover:text-[#1b362b]'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Discussion Topics
              <span className="rounded-full bg-[#ece7dc] px-2 py-0.5 text-xs text-[#4b5c53]">
                {topics.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('members');
                setEditorOpen(false);
              }}
              className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'members'
                  ? 'border-[#275340] text-[#1b362b]'
                  : 'border-transparent text-[#6b7b72] hover:text-[#1b362b]'
              }`}
            >
              <Users className="h-4 w-4" />
              Members & Invites
              <span className="rounded-full bg-[#ece7dc] px-2 py-0.5 text-xs text-[#4b5c53]">
                {members.length}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {tab === 'topics' ? (
          <div className="space-y-6">
            {todaysDailyTopic && !editorOpen && (
              <DailyStudyCard
                groupId={group.id}
                dailyTopic={todaysDailyTopic}
                streaks={streaks}
                currentUserId={user?.id}
              />
            )}

            {editorOpen && (
              <TopicEditor
                onSave={handleCreateTopic}
                onCancel={() => setEditorOpen(false)}
                saving={savingTopic}
              />
            )}

            {regularTopics.length === 0 && !editorOpen && !todaysDailyTopic ? (
              <div className="rounded-3xl border border-dashed border-[#cfc7b6] bg-[#fbfaf7] px-6 py-14 text-center">
                <div className="mx-auto flex justify-center mb-3">
                  <ReadingFrog size={120} />
                </div>
                <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
                  No discussion topics yet
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5c6e64]">
                  Open the first topic with a Scripture passage, reflection prompts, media, or
                  commentary links to start the conversation.
                </p>
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Open First Topic
                </button>
              </div>
            ) : regularTopics.length > 0 ? (
              <div className="space-y-3.5">
                {todaysDailyTopic && (
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64756c] pt-1">
                    Group Discussions &amp; Saved Daily Studies
                  </h2>
                )}
                {regularTopics.map((topic) => (
                  <Link
                    key={topic.id}
                    to={`/groups/${group.id}/topics/${topic.id}`}
                    className="group block rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-5 sm:p-6 transition-all hover:border-[#bfd6c8] hover:bg-white hover:shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {topic.daily_date && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef4dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#7a5414]">
                              <Sun className="h-3 w-3" />
                              Daily Study · {formatCalendarDate(topic.daily_date)}
                            </span>
                          )}
                          {topic.is_pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#e3efe7] px-2.5 py-0.5 text-[11px] font-semibold text-[#234a38]">
                              <Pin className="h-3 w-3" />
                              Pinned
                            </span>
                          )}
                          {topic.passages?.slice(0, 3).map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1 rounded-full bg-[#f0ece1] px-2.5 py-0.5 text-[11px] font-semibold text-[#3f5248]"
                            >
                              <BookOpen className="h-3 w-3 text-[#316950]" />
                              {p.reference}
                            </span>
                          ))}
                          {topic.passages && topic.passages.length > 3 && (
                            <span className="text-[11px] text-[#6b7b72]">
                              +{topic.passages.length - 3} more
                            </span>
                          )}
                        </div>

                        <h3 className="font-scripture text-xl sm:text-2xl font-semibold text-[#1b362b] group-hover:text-[#2a6249] transition-colors">
                          {topic.title}
                        </h3>

                        {topic.body && (
                          <p className="text-sm text-[#54655c] line-clamp-2 leading-relaxed">
                            {topic.body.replace(/[#>*_`[\]]/g, '')}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#6c7c73]">
                          {topic.author && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#3b4d44]">
                              <span
                                className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                                style={{ backgroundColor: topic.author.avatar_color || '#3d7a5e' }}
                              >
                                {getInitials(topic.author.display_name)}
                              </span>
                              {topic.author.display_name}
                            </span>
                          )}
                          <span>{formatRelativeTime(topic.created_at)}</span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {topic.reply_count || 0}{' '}
                            {topic.reply_count === 1 ? 'reply' : 'replies'}
                          </span>
                          {topic.media && topic.media.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="h-3.5 w-3.5" />
                              {topic.media.length}
                            </span>
                          )}
                          {topic.links && topic.links.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Link2 className="h-3.5 w-3.5" />
                              {topic.links.length}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          /* Members & Invites Tab */
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Invite panel */}
            <div className="lg:col-span-7 space-y-6">
              {/* Shareable Invite Link */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 space-y-4">
                <div>
                  <h2 className="font-scripture text-xl font-semibold text-[#1b362b]">
                    Shareable Invite Link
                  </h2>
                  <p className="mt-1 text-xs text-[#5f7067]">
                    Anyone with this link can preview and join <strong>{group.name}</strong>.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="flex-1 rounded-xl border border-[#dad3c4] bg-white px-3.5 py-2.5 text-xs font-mono text-[#23362d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#64756c] pt-1">
                  <span>
                    Invite code: <code className="font-mono font-semibold text-[#1b362b]">{group.invite_code}</code>
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleRegenerateCode}
                      disabled={regenerating}
                      className="inline-flex items-center gap-1 text-[#2c664b] hover:underline cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${regenerating ? 'animate-spin' : ''}`} />
                      Reset invite link
                    </button>
                  )}
                </div>
              </div>

              {/* Email Invite */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 space-y-4">
                <div>
                  <h2 className="font-scripture text-xl font-semibold text-[#1b362b]">
                    Invite by Email
                  </h2>
                  <p className="mt-1 text-xs text-[#5f7067]">
                    Add someone's email address so an invitation appears automatically when they
                    sign in to LilyPad.
                  </p>
                </div>

                <form onSubmit={handleInviteByEmail} className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c8c84]" />
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="friend@example.com"
                      className="w-full rounded-xl border border-[#dad3c4] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={invitingEmail}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    {invitingEmail ? 'Inviting...' : 'Send Invite'}
                  </button>
                </form>

                {inviteFeedback && (
                  <div
                    className={`rounded-xl px-4 py-2.5 text-xs ${
                      inviteFeedback.type === 'ok'
                        ? 'border border-[#c5dfd0] bg-[#eef7f1] text-[#1f4736]'
                        : 'border border-[#e7c2be] bg-[#fdf2f1] text-[#99322a]'
                    }`}
                  >
                    {inviteFeedback.msg}
                  </div>
                )}

                {invitations.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64756c]">
                      Pending Email Invitations ({invitations.length})
                    </p>
                    {invitations.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between rounded-xl border border-[#e6e0d3] bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-medium text-[#1b362b]">{inv.invited_email}</span>
                          <span className="ml-2 text-[#78877f]">
                            · {formatRelativeTime(inv.created_at)}
                          </span>
                        </div>
                        {(isAdmin || inv.invited_by === user?.id) && (
                          <button
                            type="button"
                            onClick={() => handleRevokeInvitation(inv.id)}
                            className="rounded-lg p-1 text-[#8d524c] hover:bg-[#fdf2f1] cursor-pointer"
                            title="Revoke invitation"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Member Roster */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 space-y-4">
                <h2 className="font-scripture text-xl font-semibold text-[#1b362b]">
                  Group Members ({members.length})
                </h2>

                <div className="divide-y divide-[#ece7dc]">
                  {members.map((m) => {
                    const mStreak = streaks?.members.find((s) => s.user_id === m.user_id);
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                            style={{ backgroundColor: m.profile?.avatar_color || '#3d7a5e' }}
                          >
                            {getInitials(m.profile?.display_name || 'Member')}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1b362b] truncate">
                              {m.profile?.display_name || 'Member'}
                              {m.user_id === user?.id && (
                                <span className="ml-1.5 text-xs font-normal text-[#6b7b72]">
                                  (you)
                                </span>
                              )}
                            </p>
                            {mStreak && (
                              <p className="text-[11px] text-[#64756c] inline-flex items-center gap-1">
                                <Flame
                                  className={`h-3 w-3 ${
                                    mStreak.current_streak > 0
                                      ? 'text-[#d96b27] fill-[#f29d4b]'
                                      : 'text-[#b5beb8]'
                                  }`}
                                />
                                <span>
                                  {mStreak.current_streak}d streak · best {mStreak.longest_streak}d
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="rounded-full bg-[#ece7dc] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#4b5c53] shrink-0">
                          {m.role}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {myMembership && myMembership.role !== 'owner' && (
                  <div className="border-t border-[#e6e0d3] pt-4">
                    <button
                      type="button"
                      onClick={handleLeaveGroup}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#99322a] hover:underline cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave study group
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
