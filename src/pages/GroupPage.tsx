import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Search,
  Bookmark,
  X,
  Tag,
  ChevronDown,
  Edit3,
  HeartHandshake,
  HelpCircle,
  MessageSquareHeart,
  Settings,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { TopicEditor, type TopicEditorPayload } from '../components/TopicEditor';
import { ReadingFrog } from '../components/CuteFrogs';
import { DailyStudyCard } from '../components/DailyStudyCard';
import {
  GROUP_THEMES,
  TOPIC_TYPE_META,
  formatCalendarDate,
  formatRelativeTime,
  getInitials,
  getLocalDateIso,
  getTopicDisplayTitle,
} from '../lib/themes';
import type {
  CoverTheme,
  GroupDailyStreaks,
  GroupInvitation,
  GroupMember,
  GroupTag,
  Profile,
  StudyGroup,
  Topic,
  TopicType,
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
  const [readMap, setReadMap] = useState<Record<string, string>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [groupTags, setGroupTags] = useState<GroupTag[]>([]);
  const [topicTagsMap, setTopicTagsMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Search, Book Index, Post Type, Tag & Bookmark filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'' | TopicType>('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [openFilterMenu, setOpenFilterMenu] = useState<null | 'book' | 'type' | 'tag'>(null);
  const [tagSearchInput, setTagSearchInput] = useState('');

  const todayIso = getLocalDateIso();

  const [tab, setTab] = useState<'topics' | 'members'>('topics');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorType, setEditorType] = useState<TopicType>('sharing');
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [fabMenuState, setFabMenuState] = useState<'closed' | 'open' | 'closing' | 'selecting'>(
    'closed'
  );
  const [selectedFabType, setSelectedFabType] = useState<TopicType | null>(null);
  const fabTimerRef = useRef<number | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);

  // Admin Edit Group inline form in Group Settings
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupTheme, setEditGroupTheme] = useState<CoverTheme>('sage');
  const [savingGroup, setSavingGroup] = useState(false);
  const [groupSavedMsg, setGroupSavedMsg] = useState(false);

  // Invite controls
  const [copiedLink, setCopiedLink] = useState(false);
  const [poppedBookmarkId, setPoppedBookmarkId] = useState<string | null>(null);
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

    const [
      groupRes,
      topicsRes,
      membersRes,
      invRes,
      streaksRes,
      readsRes,
      bookmarksRes,
      tagsRes,
      topicTagsRes,
    ] = await Promise.all([
      supabase.from('study_groups').select('*').eq('id', groupId).maybeSingle(),
      supabase
        .from('topics')
        .select('*, author:profiles!topics_author_id_fkey(*), topic_replies(count)')
        .eq('group_id', groupId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('group_members')
        .select('*, profile:profiles!group_members_user_id_fkey(*)')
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
      user
        ? supabase
            .from('topic_reads')
            .select('topic_id, last_read_at')
            .eq('group_id', groupId)
            .eq('user_id', user.id)
        : Promise.resolve({ data: null, error: null }),
      user
        ? supabase
            .from('topic_bookmarks')
            .select('topic_id')
            .eq('group_id', groupId)
            .eq('user_id', user.id)
        : Promise.resolve({ data: null, error: null }),
      supabase
        .from('group_tags')
        .select('*')
        .eq('group_id', groupId)
        .order('name', { ascending: true }),
      supabase
        .from('topic_tags')
        .select('topic_id, tag_id')
        .eq('group_id', groupId),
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

    if (!readsRes.error && readsRes.data) {
      const nextReads: Record<string, string> = {};
      for (const r of readsRes.data as Array<{ topic_id: string; last_read_at: string }>) {
        nextReads[r.topic_id] = r.last_read_at;
      }
      setReadMap(nextReads);
    }

    if (!bookmarksRes.error && bookmarksRes.data) {
      setBookmarkedIds(
        new Set((bookmarksRes.data as Array<{ topic_id: string }>).map((b) => b.topic_id))
      );
    }

    if (!tagsRes.error && tagsRes.data) {
      setGroupTags(tagsRes.data as GroupTag[]);
    }

    if (!topicTagsRes.error && topicTagsRes.data) {
      const nextMap: Record<string, string[]> = {};
      for (const row of topicTagsRes.data as Array<{ topic_id: string; tag_id: string }>) {
        if (!nextMap[row.topic_id]) nextMap[row.topic_id] = [];
        nextMap[row.topic_id].push(row.tag_id);
      }
      setTopicTagsMap(nextMap);
    }

    setLoading(false);
  }, [groupId, user]);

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
        topic_type: payload.topic_type,
        body: payload.body,
        passages: payload.passages,
        media: payload.media,
        links: payload.links,
      })
      .select('id')
      .single();

    if (error || !data) {
      setSavingTopic(false);
      throw new Error(error?.message || 'Could not publish topic.');
    }

    if (payload.tagIds.length > 0) {
      await supabase.from('topic_tags').insert(
        payload.tagIds.map((tagId) => ({
          topic_id: data.id,
          tag_id: tagId,
          group_id: group.id,
        }))
      );
    }

    setSavingTopic(false);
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

  const handleSwapDailyTopic = async () => {
    if (!group) return;
    const { data, error } = await supabase.rpc('swap_group_daily_topic', {
      p_group_id: group.id,
      p_today: getLocalDateIso(),
    });
    if (!error && data) {
      const updated = data as Topic;
      setTopics((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t))
      );
    }
  };

  const handleSaveDailyThemes = async (themes: string[]) => {
    if (!group) return;
    const { error } = await supabase
      .from('study_groups')
      .update({ daily_themes: themes })
      .eq('id', group.id);
    if (!error) {
      setGroup((prev) => (prev ? { ...prev, daily_themes: themes } : prev));
    }
  };

  const openEditGroupSettings = () => {
    if (!group) return;
    setEditGroupName(group.name);
    setEditGroupDesc(group.description || '');
    setEditGroupTheme(group.cover_theme || 'sage');
    setGroupSavedMsg(false);
    setTab('members');
    setEditGroupOpen(true);
  };

  const handleSaveGroupDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !editGroupName.trim()) return;
    setSavingGroup(true);
    const { data, error } = await supabase
      .from('study_groups')
      .update({
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
        cover_theme: editGroupTheme,
      })
      .eq('id', group.id)
      .select('*')
      .single();
    setSavingGroup(false);
    if (!error && data) {
      setGroup(data as StudyGroup);
      setEditGroupOpen(false);
      setGroupSavedMsg(true);
      setTimeout(() => setGroupSavedMsg(false), 3000);
    }
  };

  const openNewComposer = (type: TopicType) => {
    setEditorType(type);
    setNewMenuOpen(false);
    setFabMenuState('closed');
    setSelectedFabType(null);
    setTab('topics');
    setEditorOpen(true);
  };

  const toggleMobileFabMenu = () => {
    if (fabTimerRef.current) {
      window.clearTimeout(fabTimerRef.current);
      fabTimerRef.current = null;
    }
    if (fabMenuState === 'open') {
      setFabMenuState('closing');
      fabTimerRef.current = window.setTimeout(() => {
        setFabMenuState('closed');
        fabTimerRef.current = null;
      }, 175);
    } else if (fabMenuState === 'closed' || fabMenuState === 'closing') {
      setSelectedFabType(null);
      setFabMenuState('open');
    }
  };

  const dismissMobileFabMenu = () => {
    if (fabMenuState !== 'open') return;
    if (fabTimerRef.current) window.clearTimeout(fabTimerRef.current);
    setFabMenuState('closing');
    fabTimerRef.current = window.setTimeout(() => {
      setFabMenuState('closed');
      fabTimerRef.current = null;
    }, 175);
  };

  const selectMobileFabOption = (type: TopicType) => {
    if (fabMenuState !== 'open') return;
    if (fabTimerRef.current) window.clearTimeout(fabTimerRef.current);
    setSelectedFabType(type);
    setFabMenuState('selecting');
    fabTimerRef.current = window.setTimeout(() => {
      fabTimerRef.current = null;
      openNewComposer(type);
    }, 230);
  };

  useEffect(() => {
    if (!editorOpen) return;
    const raf = requestAnimationFrame(() => {
      editorContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(raf);
  }, [editorOpen, editorType]);

  useEffect(() => {
    return () => {
      if (fabTimerRef.current) window.clearTimeout(fabTimerRef.current);
    };
  }, []);

  const handleRestoreStreak = async (dateIso: string) => {
    if (!group) return;
    const { data, error } = await supabase.rpc('restore_personal_streak', {
      p_group_id: group.id,
      p_date: dateIso,
      p_today: getLocalDateIso(),
    });
    if (!error && data) {
      setStreaks(data as GroupDailyStreaks);
    }
  };

  const handleToggleBookmark = async (e: React.MouseEvent, topicId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!group || !user) return;
    setPoppedBookmarkId(topicId);
    window.setTimeout(() => setPoppedBookmarkId((curr) => (curr === topicId ? null : curr)), 350);
    const exists = bookmarkedIds.has(topicId);
    if (exists) {
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        next.delete(topicId);
        return next;
      });
      await supabase
        .from('topic_bookmarks')
        .delete()
        .eq('user_id', user.id)
        .eq('topic_id', topicId);
    } else {
      setBookmarkedIds((prev) => new Set(prev).add(topicId));
      await supabase.from('topic_bookmarks').insert({
        user_id: user.id,
        topic_id: topicId,
        group_id: group.id,
      });
    }
  };

  const bookIndex = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of topics) {
      const seen = new Set<string>();
      for (const p of t.passages || []) {
        if (p.book && !seen.has(p.book)) {
          seen.add(p.book);
          counts.set(p.book, (counts.get(p.book) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [topics]);

  const tagById = useMemo(() => {
    const map = new Map<string, GroupTag>();
    for (const t of groupTags) map.set(t.id, t);
    return map;
  }, [groupTags]);

  const typeCounts = useMemo(() => {
    const counts: Record<TopicType, number> = {
      discussion: 0,
      sharing: 0,
      question: 0,
      prayer: 0,
    };
    for (const t of topics) {
      const k: TopicType = t.topic_type || 'discussion';
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }, [topics]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tids of Object.values(topicTagsMap)) {
      for (const tid of tids) {
        counts.set(tid, (counts.get(tid) || 0) + 1);
      }
    }
    return counts;
  }, [topicTagsMap]);

  const isTopicUnread = (t: Topic): boolean => {
    const lastRead = readMap[t.id];
    if (!lastRead) return true;
    return new Date(t.updated_at).getTime() > new Date(lastRead).getTime();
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

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      selectedBookFilter ||
      selectedTypeFilter ||
      selectedTagFilter ||
      onlyBookmarked
  );

  const theme = GROUP_THEMES[group.cover_theme] || GROUP_THEMES.sage;
  const todaysDailyTopic = topics.find((t) => t.daily_date === todayIso) || null;
  const regularTopics = topics.filter((t) => t.id !== todaysDailyTopic?.id);
  const filterPool = hasActiveFilter ? topics : regularTopics;
  const filteredTopics = filterPool.filter((t) => {
    if (onlyBookmarked && !bookmarkedIds.has(t.id)) return false;
    if (selectedTypeFilter && (t.topic_type || 'discussion') !== selectedTypeFilter) return false;
    const tTagIds = topicTagsMap[t.id] || [];
    if (selectedTagFilter && !tTagIds.includes(selectedTagFilter)) return false;
    if (selectedBookFilter) {
      const hasBook = (t.passages || []).some((p) => p.book === selectedBookFilter);
      if (!hasBook) return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const inTitle = t.title.toLowerCase().includes(q);
      const inBody = (t.body || '').toLowerCase().includes(q);
      const inPassages = (t.passages || []).some(
        (p) =>
          p.reference.toLowerCase().includes(q) ||
          (p.book || '').toLowerCase().includes(q)
      );
      const inTags = tTagIds.some((id) => tagById.get(id)?.name.toLowerCase().includes(q));
      if (!inTitle && !inBody && !inPassages && !inTags) return false;
    }
    return true;
  });

  const matchingTagsForSearch = groupTags.filter((tag) =>
    tag.name.toLowerCase().includes(tagSearchInput.trim().toLowerCase())
  );
  const selectedTagObj = selectedTagFilter ? tagById.get(selectedTagFilter) : undefined;

  return (
    <Layout mobileTitle={group.name} mobileBackTo="/">
      <div className="space-y-3.5 sm:space-y-5">
        {/* Desktop Group Header Banner (hidden on mobile; group name lives in collapsible top nav) */}
        <div
          className={`hidden md:block relative rounded-3xl bg-gradient-to-br ${theme.banner} p-6 text-white shadow-sm`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white hover:bg-white/25 transition-colors"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Groups</span>
                </Link>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {members.length}
                </span>
                <span>·</span>
                <span>{topics.length} posts</span>
                {streaks && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3 w-3 text-[#ffd28a]" />
                      {streaks.group_current_streak}d
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <h1 className="font-scripture text-3xl font-semibold leading-tight truncate">
                  {group.name}
                </h1>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openEditGroupSettings}
                    className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors cursor-pointer shrink-0"
                    title="Edit group in Group Settings"
                    aria-label="Edit group in Group Settings"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {group.description ? (
                <p className="text-sm text-white/85 line-clamp-2 leading-relaxed">
                  {group.description}
                </p>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={openEditGroupSettings}
                  className="text-xs text-white/70 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  + Add group description
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTab('members')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs sm:text-sm font-medium text-white hover:bg-white/25 backdrop-blur-xs transition-colors cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>Invite</span>
              </button>

              {/* + New... Menu Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNewMenuOpen((v) => !v)}
                  aria-expanded={newMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#1b362b] hover:bg-[#f4f1ea] shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>New...</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      newMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {newMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNewMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 z-40 w-56 overflow-hidden rounded-2xl border border-[#e0d9ca] bg-[#fbfaf7] p-1.5 text-[#1d2b24] shadow-xl"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openNewComposer('sharing')}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-[#edf5ef] transition-colors cursor-pointer"
                      >
                        <MessageSquareHeart className="h-4 w-4 text-[#2f636e] shrink-0" />
                        <div>
                          <p className="font-semibold text-[#1b362b] leading-tight">Sharing</p>
                          <p className="text-[11px] text-[#64756c]">Reflection or testimony</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openNewComposer('question')}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-[#f4ecf7] transition-colors cursor-pointer"
                      >
                        <HelpCircle className="h-4 w-4 text-[#6d4563] shrink-0" />
                        <div>
                          <p className="font-semibold text-[#1b362b] leading-tight">Question</p>
                          <p className="text-[11px] text-[#64756c]">Ask the group anything</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openNewComposer('prayer')}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-[#fbeee9] transition-colors cursor-pointer"
                      >
                        <HeartHandshake className="h-4 w-4 text-[#9b4f3d] shrink-0" />
                        <div>
                          <p className="font-semibold text-[#1b362b] leading-tight">Prayer Request</p>
                          <p className="text-[11px] text-[#64756c]">Invite the group to pray</p>
                        </div>
                      </button>

                      <div className="my-1 border-t border-[#e8e2d5]" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openNewComposer('discussion')}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-[#e3efe7] transition-colors cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4 text-[#275340] shrink-0" />
                        <div>
                          <p className="font-semibold text-[#1b362b] leading-tight">
                            Bible Study Topic
                          </p>
                          <p className="text-[11px] text-[#64756c]">Structured study post</p>
                        </div>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-[#e3ddd0]">
          <div className="flex items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => setTab('topics')}
              className={`inline-flex items-center gap-1.5 sm:gap-2 border-b-2 pb-2.5 sm:pb-3 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer ${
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
              className={`inline-flex items-center gap-1.5 sm:gap-2 border-b-2 pb-2.5 sm:pb-3 text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'members'
                  ? 'border-[#275340] text-[#1b362b]'
                  : 'border-transparent text-[#6b7b72] hover:text-[#1b362b]'
              }`}
            >
              <Settings className="h-4 w-4" />
              Group Settings
              <span className="rounded-full bg-[#ece7dc] px-2 py-0.5 text-xs text-[#4b5c53]">
                {members.length}
              </span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {tab === 'topics' ? (
          <div key="tab-topics" className="lp-tab-fade space-y-3.5 sm:space-y-6">
            {todaysDailyTopic && !editorOpen && (
              <DailyStudyCard
                groupId={group.id}
                dailyTopic={todaysDailyTopic}
                streaks={streaks}
                currentUserId={user?.id}
                selectedThemes={group.daily_themes || []}
                onSwapTopic={handleSwapDailyTopic}
                onSaveThemes={isAdmin ? handleSaveDailyThemes : undefined}
                onRestoreStreak={handleRestoreStreak}
              />
            )}

            {editorOpen && (
              <div ref={editorContainerRef} className="scroll-mt-16 sm:scroll-mt-20">
                <TopicEditor
                  groupId={group.id}
                  availableTags={groupTags}
                  initialTopicType={editorType}
                  onTagCreated={(tag) =>
                    setGroupTags((prev) =>
                      [...prev, tag].sort((a, b) => a.name.localeCompare(b.name))
                    )
                  }
                  onSave={handleCreateTopic}
                  onCancel={() => setEditorOpen(false)}
                  saving={savingTopic}
                />
              </div>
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
            ) : topics.length > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64756c]">
                    Group Discussions &amp; Saved Daily Studies ({filteredTopics.length})
                  </h2>

                  {/* Search + Bookmarked filter */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px] sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8c84]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search topics or passages..."
                        className="w-full rounded-xl border border-[#dad3c4] bg-white pl-8 pr-7 py-2 text-[13px] sm:text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7c8c84] hover:text-[#1b362b] cursor-pointer"
                          aria-label="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setOnlyBookmarked((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                        onlyBookmarked
                          ? 'border-[#275340] bg-[#e3efe7] text-[#1b362b]'
                          : 'border-[#dad3c4] bg-white text-[#54655c] hover:bg-[#f2efe8]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${onlyBookmarked ? 'fill-[#275340]' : ''}`} />
                      <span>Saved</span>
                    </button>
                  </div>
                </div>

                {/* Dropdown Filter Chips: Book, Post Type, and Custom Tag Search */}
                <div className="relative flex flex-wrap items-center gap-2">
                  {openFilterMenu && (
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setOpenFilterMenu(null)}
                    />
                  )}

                  {/* Book Dropdown Chip */}
                  {bookIndex.length > 0 && (
                    <div className="sm:relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFilterMenu((prev) => (prev === 'book' ? null : 'book'))
                        }
                        aria-expanded={openFilterMenu === 'book'}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          selectedBookFilter
                            ? 'border-[#275340] bg-[#275340] text-white'
                            : 'border-[#dad3c4] bg-white text-[#3f5248] hover:bg-[#f2efe8]'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{selectedBookFilter || 'Book'}</span>
                        {selectedBookFilter ? (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBookFilter('');
                              setOpenFilterMenu(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                setSelectedBookFilter('');
                                setOpenFilterMenu(null);
                              }
                            }}
                            className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
                            aria-label="Clear book filter"
                          >
                            <X className="h-3 w-3" />
                          </span>
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                        )}
                      </button>

                      {openFilterMenu === 'book' && (
                        <div className="lp-dropdown-in origin-top sm:origin-top-left absolute left-0 right-0 sm:right-auto top-full mt-1.5 z-30 w-full sm:w-52 max-h-64 overflow-y-auto rounded-2xl border border-[#dfd8c8] bg-[#fbfaf7] p-1.5 shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBookFilter('');
                              setOpenFilterMenu(null);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                              !selectedBookFilter
                                ? 'bg-[#e3efe7] text-[#1b362b]'
                                : 'text-[#42534a] hover:bg-[#ece7dc]'
                            }`}
                          >
                            <span>All Books</span>
                            {!selectedBookFilter && <Check className="h-3.5 w-3.5 text-[#275340]" />}
                          </button>
                          {bookIndex.map(([book, count]) => (
                            <button
                              key={book}
                              type="button"
                              onClick={() => {
                                setSelectedBookFilter(book);
                                setOpenFilterMenu(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                                selectedBookFilter === book
                                  ? 'bg-[#e3efe7] text-[#1b362b] font-semibold'
                                  : 'text-[#3f5248] hover:bg-[#ece7dc]'
                              }`}
                            >
                              <span className="truncate">{book}</span>
                              <span className="ml-2 text-[11px] text-[#73837b]">{count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Post Type Dropdown Chip */}
                  <div className="sm:relative">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenFilterMenu((prev) => (prev === 'type' ? null : 'type'))
                      }
                      aria-expanded={openFilterMenu === 'type'}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        selectedTypeFilter
                          ? 'border-[#275340] bg-[#275340] text-white'
                          : 'border-[#dad3c4] bg-white text-[#3f5248] hover:bg-[#f2efe8]'
                      }`}
                    >
                      <span>
                        {selectedTypeFilter
                          ? TOPIC_TYPE_META[selectedTypeFilter].shortLabel
                          : 'Post Type'}
                      </span>
                      {selectedTypeFilter ? (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTypeFilter('');
                            setOpenFilterMenu(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              setSelectedTypeFilter('');
                              setOpenFilterMenu(null);
                            }
                          }}
                          className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
                          aria-label="Clear post type filter"
                        >
                          <X className="h-3 w-3" />
                        </span>
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                      )}
                    </button>

                    {openFilterMenu === 'type' && (
                      <div className="lp-dropdown-in origin-top sm:origin-top-left absolute left-0 right-0 sm:right-auto top-full mt-1.5 z-30 w-full sm:w-48 rounded-2xl border border-[#dfd8c8] bg-[#fbfaf7] p-1.5 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTypeFilter('');
                            setOpenFilterMenu(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                            !selectedTypeFilter
                              ? 'bg-[#e3efe7] text-[#1b362b]'
                              : 'text-[#42534a] hover:bg-[#ece7dc]'
                          }`}
                        >
                          <span>All Post Types</span>
                          {!selectedTypeFilter && <Check className="h-3.5 w-3.5 text-[#275340]" />}
                        </button>
                        {(['discussion', 'sharing', 'question', 'prayer'] as TopicType[]).map(
                          (typeKey) => (
                            <button
                              key={typeKey}
                              type="button"
                              onClick={() => {
                                setSelectedTypeFilter(typeKey);
                                setOpenFilterMenu(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                                selectedTypeFilter === typeKey
                                  ? 'bg-[#e3efe7] text-[#1b362b] font-semibold'
                                  : 'text-[#3f5248] hover:bg-[#ece7dc]'
                              }`}
                            >
                              <span>{TOPIC_TYPE_META[typeKey].label}</span>
                              <span className="ml-2 text-[11px] text-[#73837b]">
                                {typeCounts[typeKey]}
                              </span>
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* Custom Search Tag Dropdown Chip */}
                  {groupTags.length > 0 && (
                    <div className="sm:relative">
                      <button
                        type="button"
                        onClick={() => {
                          setTagSearchInput('');
                          setOpenFilterMenu((prev) => (prev === 'tag' ? null : 'tag'));
                        }}
                        aria-expanded={openFilterMenu === 'tag'}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          selectedTagObj
                            ? 'text-white'
                            : 'border-[#dad3c4] bg-white text-[#3f5248] hover:bg-[#f2efe8]'
                        }`}
                        style={
                          selectedTagObj
                            ? {
                                backgroundColor: selectedTagObj.color,
                                borderColor: selectedTagObj.color,
                              }
                            : undefined
                        }
                      >
                        <Tag className="h-3.5 w-3.5" />
                        <span>{selectedTagObj ? selectedTagObj.name : 'Tags'}</span>
                        {selectedTagObj ? (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTagFilter('');
                              setOpenFilterMenu(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                setSelectedTagFilter('');
                                setOpenFilterMenu(null);
                              }
                            }}
                            className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
                            aria-label="Clear tag filter"
                          >
                            <X className="h-3 w-3" />
                          </span>
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                        )}
                      </button>

                      {openFilterMenu === 'tag' && (
                        <div className="lp-dropdown-in origin-top sm:origin-top-left absolute left-0 right-0 sm:right-auto top-full mt-1.5 z-30 w-full sm:w-60 rounded-2xl border border-[#dfd8c8] bg-[#fbfaf7] p-2 shadow-lg space-y-1.5">
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8c84]" />
                            <input
                              type="text"
                              autoFocus
                              value={tagSearchInput}
                              onChange={(e) => setTagSearchInput(e.target.value)}
                              placeholder="Search tags..."
                              className="w-full rounded-xl border border-[#dad3c4] bg-white pl-8 pr-7 py-1.5 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                            />
                            {tagSearchInput && (
                              <button
                                type="button"
                                onClick={() => setTagSearchInput('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7c8c84] hover:text-[#1b362b] cursor-pointer"
                                aria-label="Clear tag search"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>

                          <div className="max-h-52 overflow-y-auto space-y-0.5">
                            {!tagSearchInput.trim() && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTagFilter('');
                                  setOpenFilterMenu(null);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                                  !selectedTagFilter
                                    ? 'bg-[#e3efe7] text-[#1b362b]'
                                    : 'text-[#42534a] hover:bg-[#ece7dc]'
                                }`}
                              >
                                <span>All Tags</span>
                                {!selectedTagFilter && (
                                  <Check className="h-3.5 w-3.5 text-[#275340]" />
                                )}
                              </button>
                            )}
                            {matchingTagsForSearch.length === 0 ? (
                              <p className="px-2.5 py-3 text-center text-xs text-[#73837b]">
                                No matching tags
                              </p>
                            ) : (
                              matchingTagsForSearch.map((tag) => {
                                const active = selectedTagFilter === tag.id;
                                return (
                                  <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedTagFilter(tag.id);
                                      setOpenFilterMenu(null);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[#e3efe7] text-[#1b362b] font-semibold'
                                        : 'text-[#3f5248] hover:bg-[#ece7dc]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <span
                                        className="h-2.5 w-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: tag.color }}
                                      />
                                      <span className="truncate">{tag.name}</span>
                                    </span>
                                    <span className="ml-2 text-[11px] text-[#73837b] shrink-0">
                                      {tagCounts.get(tag.id) || 0}
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedBookFilter('');
                        setSelectedTypeFilter('');
                        setSelectedTagFilter('');
                        setOnlyBookmarked(false);
                        setOpenFilterMenu(null);
                      }}
                      className="text-xs font-semibold text-[#316950] hover:underline px-1.5 py-1 cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                {filteredTopics.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#d8d1c2] bg-[#fbfaf7] p-8 text-center text-sm text-[#64756c]">
                    No topics match your current filter.
                  </div>
                ) : (
                  <div className="space-y-2.5 sm:space-y-3.5">
                    {filteredTopics.map((topic) => {
                      const unread = isTopicUnread(topic);
                      const isSaved = bookmarkedIds.has(topic.id);
                      return (
                        <Link
                          key={topic.id}
                          to={`/groups/${group.id}/topics/${topic.id}`}
                          className="group block rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-6 transition-all hover:border-[#bfd6c8] hover:bg-white hover:shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2.5 sm:gap-4">
                            <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2.5">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                {unread && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#275340] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                    New
                                  </span>
                                )}
                                {topic.topic_type && topic.topic_type !== 'discussion' && (
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      TOPIC_TYPE_META[topic.topic_type].badgeClass
                                    }`}
                                  >
                                    {TOPIC_TYPE_META[topic.topic_type].shortLabel}
                                  </span>
                                )}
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
                                {(topicTagsMap[topic.id] || []).map((tid) => {
                                  const tag = tagById.get(tid);
                                  if (!tag) return null;
                                  return (
                                    <span
                                      key={tag.id}
                                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                                      style={{ backgroundColor: tag.color }}
                                    >
                                      <Tag className="h-2.5 w-2.5" />
                                      {tag.name}
                                    </span>
                                  );
                                })}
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

                        <h3 className="font-scripture text-[1.22rem] sm:text-2xl font-semibold text-[#1b362b] group-hover:text-[#2a6249] transition-colors leading-snug">
                          {getTopicDisplayTitle(topic)}
                        </h3>

                        {topic.title.trim() && topic.body && (
                          <p className="text-[13.5px] sm:text-sm text-[#54655c] line-clamp-2 leading-relaxed">
                            {topic.body.replace(/[#>*_`[\]]/g, '')}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-0.5 sm:pt-1 text-xs text-[#6c7c73]">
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
                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(e, topic.id)}
                        className={`rounded-xl p-2 transition-colors cursor-pointer shrink-0 ${
                          isSaved
                            ? 'text-[#275340] bg-[#e3efe7]'
                            : 'text-[#8c9a92] hover:bg-[#ece7dc] hover:text-[#275340]'
                        }`}
                        title={isSaved ? 'Remove bookmark' : 'Bookmark topic'}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? 'fill-[#275340]' : ''} ${
                            poppedBookmarkId === topic.id ? 'lp-pop' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          /* Group Settings Tab (Overview, Basic Stats, Admin Editing, Invites & Members) */
          <div key="tab-settings" className="lp-tab-fade space-y-3.5 sm:space-y-6">
            {/* Group Overview, Stats & Admin Name/Description Editing */}
            <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-6 space-y-3 sm:space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full shrink-0"
                      style={{ backgroundColor: theme.swatch }}
                    />
                    <h2 className="font-scripture text-lg sm:text-2xl font-semibold text-[#1b362b] truncate">
                      {group.name}
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-[#54655c] leading-snug sm:leading-relaxed">
                    {group.description || 'No group description yet.'}
                  </p>
                </div>

                {isAdmin && !editGroupOpen && (
                  <button
                    type="button"
                    onClick={openEditGroupSettings}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6cfc0] bg-white px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#24372e] hover:bg-[#f2efe8] transition-colors cursor-pointer shrink-0"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#316950]" />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              {groupSavedMsg && (
                <div className="rounded-xl border border-[#b9dbc4] bg-[#edf7f0] px-3 py-1.5 text-xs font-medium text-[#1f4736]">
                  Group details updated.
                </div>
              )}

              {/* Basic Group Stats */}
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                <div className="rounded-xl border border-[#e6e0d3] bg-white px-2 py-2 sm:px-3.5 sm:py-2.5 text-center sm:text-left">
                  <p className="text-base sm:text-lg font-bold text-[#1b362b] leading-tight">
                    {members.length}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#64756c] mt-0.5 truncate">
                    Members
                  </p>
                </div>
                <div className="rounded-xl border border-[#e6e0d3] bg-white px-2 py-2 sm:px-3.5 sm:py-2.5 text-center sm:text-left">
                  <p className="text-base sm:text-lg font-bold text-[#1b362b] leading-tight">
                    {topics.length}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#64756c] mt-0.5 truncate">
                    Posts
                  </p>
                </div>
                <div className="rounded-xl border border-[#e6e0d3] bg-white px-2 py-2 sm:px-3.5 sm:py-2.5 text-center sm:text-left">
                  <p className="text-base sm:text-lg font-bold text-[#1b362b] leading-tight">
                    {streaks ? `${streaks.group_current_streak}d` : '0d'}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#64756c] mt-0.5 truncate">
                    Streak
                  </p>
                </div>
                <div className="rounded-xl border border-[#e6e0d3] bg-white px-2 py-2 sm:px-3.5 sm:py-2.5 text-center sm:text-left">
                  <p className="text-base sm:text-lg font-bold text-[#1b362b] leading-tight">
                    {streaks ? streaks.group_total_days : 0}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#64756c] mt-0.5 truncate">
                    Days
                  </p>
                </div>
              </div>

              {/* Admin Inline Edit Form */}
              {isAdmin && editGroupOpen && (
                <form
                  onSubmit={handleSaveGroupDetails}
                  className="rounded-2xl border border-[#dfd8c8] bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1b362b]">
                      Edit Group Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditGroupOpen(false)}
                      className="rounded-lg p-1 text-[#6b7b72] hover:bg-[#ece7dc] cursor-pointer"
                      aria-label="Cancel editing group"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                      Group Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editGroupName}
                      onChange={(e) => setEditGroupName(e.target.value)}
                      className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={editGroupDesc}
                      onChange={(e) => setEditGroupDesc(e.target.value)}
                      placeholder="What are we studying, or what is our group's rhythm?"
                      className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3.5 py-2.5 text-sm text-[#1d2b24] focus:border-[#438466] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#438466]/20 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-2">
                      Banner Theme
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(Object.keys(GROUP_THEMES) as CoverTheme[]).map((key) => {
                        const t = GROUP_THEMES[key];
                        const selected = editGroupTheme === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setEditGroupTheme(key)}
                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                              selected
                                ? 'border-[#275340] bg-[#e9f3ec] text-[#1b362b]'
                                : 'border-[#e0d9ca] bg-[#fbfaf7] text-[#52635a] hover:bg-[#f4f1ea]'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full shrink-0"
                              style={{ backgroundColor: t.swatch }}
                            />
                            <span className="truncate">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditGroupOpen(false)}
                      className="rounded-xl px-4 py-2 text-xs font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingGroup}
                      className="rounded-xl bg-[#275340] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                    >
                      {savingGroup ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="grid gap-3.5 sm:gap-6 lg:grid-cols-12">
            {/* Invite panel */}
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-6">
              {/* Shareable Invite Link */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-6 space-y-2.5 sm:space-y-4">
                <div>
                  <h2 className="font-scripture text-lg sm:text-xl font-semibold text-[#1b362b]">
                    Shareable Invite Link
                  </h2>
                  <p className="mt-0.5 sm:mt-1 text-xs text-[#5f7067]">
                    Anyone with this link can preview and join <strong>{group.name}</strong>.
                  </p>
                </div>

                <div className="flex flex-row gap-1.5 sm:gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="flex-1 min-w-0 rounded-xl border border-[#dad3c4] bg-white px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs font-mono text-[#23362d] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-semibold text-white transition-all cursor-pointer ${
                      copiedLink ? 'bg-[#317a56] lp-pop' : 'bg-[#275340] hover:bg-[#1e4233]'
                    }`}
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#64756c] pt-0.5">
                  <span>
                    Code: <code className="font-mono font-semibold text-[#1b362b]">{group.invite_code}</code>
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleRegenerateCode}
                      disabled={regenerating}
                      className="inline-flex items-center gap-1 text-[#2c664b] hover:underline cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${regenerating ? 'animate-spin' : ''}`} />
                      Reset link
                    </button>
                  )}
                </div>
              </div>

              {/* Email Invite */}
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-6 space-y-2.5 sm:space-y-4">
                <div>
                  <h2 className="font-scripture text-lg sm:text-xl font-semibold text-[#1b362b]">
                    Invite by Email
                  </h2>
                  <p className="mt-0.5 sm:mt-1 text-xs text-[#5f7067]">
                    Add someone's email address so an invitation appears automatically when they
                    sign in to LilyPad.
                  </p>
                </div>

                <form onSubmit={handleInviteByEmail} className="flex flex-row gap-1.5 sm:gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-[#7c8c84]" />
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="friend@example.com"
                      className="w-full rounded-xl border border-[#dad3c4] bg-white pl-8 sm:pl-10 pr-3 py-2 sm:py-2.5 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={invitingEmail}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#275340] px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{invitingEmail ? 'Sending...' : 'Invite'}</span>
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
            <div className="lg:col-span-5 space-y-3 sm:space-y-4">
              <div className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-6 space-y-2.5 sm:space-y-4">
                <h2 className="font-scripture text-lg sm:text-xl font-semibold text-[#1b362b]">
                  Group Members ({members.length})
                </h2>

                <div className="divide-y divide-[#ece7dc]">
                  {members.map((m) => {
                    const mStreak = streaks?.members.find((s) => s.user_id === m.user_id);
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-2 py-2 sm:py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span
                            className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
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
          </div>
        )}
      </div>

      {/* Mobile Bottom-Center Floating + New Pill & Animated Pill Menu */}
      {!editorOpen && (
        <div className="md:hidden">
          {fabMenuState !== 'closed' && (
            <>
              <div
                className={`fixed inset-0 z-40 bg-[#14221b]/28 backdrop-blur-[1px] ${
                  fabMenuState === 'open' ? 'fab-backdrop-in' : 'fab-backdrop-out'
                }`}
                onClick={dismissMobileFabMenu}
              />
              <div
                role="menu"
                className="fixed left-1/2 -translate-x-1/2 bottom-[calc(7.85rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2.5 pointer-events-none"
              >
                {(
                  [
                    {
                      type: 'discussion' as TopicType,
                      label: 'Bible Study Topic',
                      icon: BookOpen,
                      iconBg: 'bg-[#e3efe7]',
                      iconColor: 'text-[#275340]',
                      inDelay: '105ms',
                      outDelay: '0ms',
                    },
                    {
                      type: 'prayer' as TopicType,
                      label: 'Prayer Request',
                      icon: HeartHandshake,
                      iconBg: 'bg-[#fbeee9]',
                      iconColor: 'text-[#9b4f3d]',
                      inDelay: '70ms',
                      outDelay: '18ms',
                    },
                    {
                      type: 'question' as TopicType,
                      label: 'Question',
                      icon: HelpCircle,
                      iconBg: 'bg-[#f4ecf7]',
                      iconColor: 'text-[#6d4563]',
                      inDelay: '35ms',
                      outDelay: '36ms',
                    },
                    {
                      type: 'sharing' as TopicType,
                      label: 'Sharing',
                      icon: MessageSquareHeart,
                      iconBg: 'bg-[#e8f3f4]',
                      iconColor: 'text-[#2f636e]',
                      inDelay: '0ms',
                      outDelay: '54ms',
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const isSelected =
                    fabMenuState === 'selecting' && selectedFabType === item.type;
                  const animClass = isSelected
                    ? 'fab-pill-select ring-2 ring-[#275340] border-[#275340]'
                    : fabMenuState === 'open'
                      ? 'fab-pill-in'
                      : 'fab-pill-out';
                  const animDelay = isSelected
                    ? '0ms'
                    : fabMenuState === 'open'
                      ? item.inDelay
                      : fabMenuState === 'selecting'
                        ? '0ms'
                        : item.outDelay;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      role="menuitem"
                      onClick={() => selectMobileFabOption(item.type)}
                      style={{ animationDelay: animDelay }}
                      className={`${animClass} pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-[#dfd8c8] bg-[#fbfaf7] pl-3 pr-4.5 py-2.5 text-[15px] font-semibold text-[#1b362b] shadow-lg shadow-[#14221b]/18 active:scale-95 transition-colors cursor-pointer whitespace-nowrap`}
                    >
                      <span
                        className={`flex h-7.5 w-7.5 items-center justify-center rounded-full ${item.iconBg} ${item.iconColor}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <button
            type="button"
            onClick={toggleMobileFabMenu}
            aria-expanded={fabMenuState === 'open'}
            aria-haspopup="menu"
            aria-label={fabMenuState === 'open' ? 'Close new post menu' : 'Create new post'}
            className="lp-mobile-fab fixed left-1/2 -translate-x-1/2 bottom-[calc(4.15rem+env(safe-area-inset-bottom))] z-50 inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#275340] px-5.5 text-[15px] font-semibold text-white shadow-lg shadow-[#1b362b]/30 ring-4 ring-[#f6f4ee] active:scale-95 transition-all cursor-pointer"
          >
            {fabMenuState === 'open' ? (
              <>
                <X className="h-5 w-5" />
                <span>Close</span>
              </>
            ) : (
              <>
                <Plus className="h-5 w-5" />
                <span>New</span>
              </>
            )}
          </button>
        </div>
      )}
    </Layout>
  );
}
