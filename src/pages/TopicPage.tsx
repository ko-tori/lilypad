import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Edit3,
  Pin,
  Trash2,
  Send,
  Loader2,
  MessageSquare,
  CornerDownRight,
  AlertTriangle,
  Plus,
  X,
  Sun,
  Bookmark,
  Tag,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { PondFrogBuddy } from '../components/CuteFrogs';
import { PassageCard } from '../components/PassageCard';
import {
  PassageSelectorWidget,
  type PendingPassageState,
} from '../components/PassageSelectorWidget';
import { LinksList, MediaGallery } from '../components/MediaGallery';
import { TopicEditor, type TopicEditorPayload } from '../components/TopicEditor';
import { MarkdownContent } from '../lib/markdown';
import { clearDraft, loadDraft, saveDraft } from '../lib/drafts';
import {
  TOPIC_TYPE_META,
  formatCalendarDate,
  formatRelativeTime,
  getInitials,
  getLocalDateIso,
  getTopicDisplayTitle,
} from '../lib/themes';
import type {
  GroupTag,
  PassageAttachment,
  Profile,
  ReactionType,
  ReplyReaction,
  StudyGroup,
  Topic,
  TopicReaction,
  TopicReply,
} from '../types';

const REACTIONS: Array<{ type: ReactionType; emoji: string; label: string }> = [
  { type: 'amen', emoji: '🙏', label: 'Amen' },
  { type: 'insight', emoji: '💡', label: 'Insightful' },
  { type: 'heart', emoji: '❤️', label: 'Encouraged' },
  { type: 'pray', emoji: '🕊️', label: 'Praying' },
  { type: 'laugh', emoji: '😂', label: 'Haha' },
];

const EMPTY_PENDING: PendingPassageState = {
  hasPending: false,
  label: '',
  preview: null,
};

interface ReplyDraft {
  body: string;
  passage: PassageAttachment | null;
}

function ReplyComposer({
  draftKey,
  label,
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus = false,
  compact = false,
  injectedQuote,
  onQuoteConsumed,
}: {
  draftKey: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  onSubmit: (body: string, passage: PassageAttachment | null) => Promise<void>;
  onCancel?: () => void;
  autoFocus?: boolean;
  compact?: boolean;
  injectedQuote?: string | null;
  onQuoteConsumed?: () => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [initialDraft] = useState<ReplyDraft | null>(() => loadDraft<ReplyDraft>(draftKey));
  const [body, setBody] = useState(initialDraft?.body || '');
  const [passage, setPassage] = useState<PassageAttachment | null>(initialDraft?.passage || null);
  const [showPicker, setShowPicker] = useState(false);
  const [pending, setPending] = useState<PendingPassageState>(EMPTY_PENDING);
  const [confirmUnattached, setConfirmUnattached] = useState(false);
  const [posting, setPosting] = useState(false);
  const [draftSaved, setDraftSaved] = useState(
    Boolean(initialDraft && (initialDraft.body.trim() || initialDraft.passage))
  );

  // Persist draft locally whenever body or passage changes
  useEffect(() => {
    if (body.trim() || passage) {
      saveDraft<ReplyDraft>(draftKey, { body, passage });
      setDraftSaved(true);
    } else {
      clearDraft(draftKey);
      setDraftSaved(false);
    }
  }, [draftKey, body, passage]);

  useEffect(() => {
    if (!injectedQuote) return;
    setBody((prev) => (prev.trim() ? `${prev.trim()}\n\n${injectedQuote}` : injectedQuote));
    onQuoteConsumed?.();
    requestAnimationFrame(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      textareaRef.current?.focus();
    });
  }, [injectedQuote, onQuoteConsumed]);

  const doPost = async (overridePassage?: PassageAttachment | null) => {
    const finalPassage = overridePassage !== undefined ? overridePassage : passage;
    if (!body.trim() && !finalPassage) return;
    setPosting(true);
    setConfirmUnattached(false);
    try {
      await onSubmit(body.trim(), finalPassage);
      clearDraft(draftKey);
      setDraftSaved(false);
      setBody('');
      setPassage(null);
      setShowPicker(false);
      setPending(EMPTY_PENDING);
    } finally {
      setPosting(false);
    }
  };

  const handleDiscardDraft = () => {
    clearDraft(draftKey);
    setBody('');
    setPassage(null);
    setDraftSaved(false);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showPicker && pending.hasPending && !confirmUnattached) {
      setConfirmUnattached(true);
      return;
    }
    await doPost();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`rounded-2xl border border-[#dfd8c8] bg-white space-y-2 sm:space-y-3 shadow-2xs ${
        compact ? 'p-3 sm:p-4' : 'p-3 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowPicker((v) => {
                if (v) {
                  setPending(EMPTY_PENDING);
                  setConfirmUnattached(false);
                }
                return !v;
              });
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
              showPicker
                ? 'bg-[#e3efe7] text-[#1f4736]'
                : 'text-[#316950] hover:bg-[#eef5f0]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{showPicker ? 'Hide Verses' : 'Cite Verse'}</span>
          </button>
          <button
            type="submit"
            disabled={posting || (!body.trim() && !passage)}
            className="sm:hidden inline-flex items-center gap-1 rounded-lg bg-[#275340] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1e4233] disabled:opacity-45 transition-colors cursor-pointer"
          >
            {posting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3 w-3" />}
            <span>Post</span>
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg p-1 text-[#73837b] hover:bg-[#f2efe8] hover:text-[#1b362b] cursor-pointer"
              title="Cancel reply"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {showPicker && (
        <PassageSelectorWidget
          compact
          onAddPassage={(p) => {
            setPassage(p);
            setShowPicker(false);
            setPending(EMPTY_PENDING);
            setConfirmUnattached(false);
          }}
          onPendingChange={(state) => {
            setPending(state);
            if (!state.hasPending) setConfirmUnattached(false);
          }}
        />
      )}

      {passage && (
        <PassageCard passage={passage} compact onRemove={() => setPassage(null)} />
      )}

      <textarea
        ref={textareaRef}
        rows={compact ? 2 : 3}
        autoFocus={autoFocus}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] p-2.5 sm:p-3 text-base sm:text-sm leading-relaxed text-[#1d2b24] placeholder:text-[#94a29a] focus:border-[#438466] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#438466]/20 resize-y"
      />

      {showPicker && pending.hasPending && (
        <div className="rounded-xl border border-[#e6cc8f] bg-[#fef8e8] p-3 text-xs text-[#704f15] space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#b78122] mt-0.5" />
            <span>
              You selected <strong>{pending.label}</strong> but haven’t attached it yet.
            </span>
          </div>
          {confirmUnattached && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {pending.preview && (
                <button
                  type="button"
                  disabled={posting}
                  onClick={() => void doPost(pending.preview)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#275340] px-3 py-1.5 font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Attach & Post
                </button>
              )}
              <button
                type="button"
                disabled={posting}
                onClick={() => void doPost()}
                className="rounded-lg border border-[#d9be80] bg-white px-3 py-1.5 font-semibold text-[#704f15] hover:bg-[#fdf3da] cursor-pointer"
              >
                Post Without Passage
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 min-w-0">
          {draftSaved && (
            <>
              <span className="text-[11px] font-medium text-[#73837b] truncate">
                Draft saved locally
              </span>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="text-[11px] font-medium text-[#99322a] hover:underline cursor-pointer shrink-0"
              >
                Discard
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl px-3 py-1.5 text-xs font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={posting || (!body.trim() && !passage)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>{submitLabel}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function TopicPage() {
  const { groupId, topicId } = useParams<{ groupId: string; topicId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [replies, setReplies] = useState<TopicReply[]>([]);
  const [reactions, setReactions] = useState<TopicReaction[]>([]);
  const [replyReactions, setReplyReactions] = useState<ReplyReaction[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkPop, setBookmarkPop] = useState(false);
  const [poppedReactionKey, setPoppedReactionKey] = useState<string | null>(null);
  const [newlyPostedReplyId, setNewlyPostedReplyId] = useState<string | null>(null);
  const [quotedVerseText, setQuotedVerseText] = useState<string | null>(null);
  const [groupTags, setGroupTags] = useState<GroupTag[]>([]);
  const [topicTagIds, setTopicTagIds] = useState<string[]>([]);

  const loadTopic = useCallback(async () => {
    if (!groupId || !topicId) return;
    setLoading(true);

    const [
      groupRes,
      topicRes,
      repliesRes,
      reactionsRes,
      replyReactionsRes,
      memberRes,
      bookmarkRes,
      groupTagsRes,
      topicTagsRes,
    ] = await Promise.all([
      supabase.from('study_groups').select('*').eq('id', groupId).maybeSingle(),
      supabase
        .from('topics')
        .select('*, author:profiles!topics_author_id_fkey(*)')
        .eq('id', topicId)
        .eq('group_id', groupId)
        .maybeSingle(),
      supabase
        .from('topic_replies')
        .select('*, author:profiles!topic_replies_author_id_fkey(*)')
        .eq('topic_id', topicId)
        .order('created_at', { ascending: true }),
      supabase.from('topic_reactions').select('*').eq('topic_id', topicId),
      supabase.from('reply_reactions').select('*').eq('topic_id', topicId),
      user
        ? supabase
            .from('group_members')
            .select('role')
            .eq('group_id', groupId)
            .eq('user_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase
            .from('topic_bookmarks')
            .select('id')
            .eq('topic_id', topicId)
            .eq('user_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from('group_tags')
        .select('*')
        .eq('group_id', groupId)
        .order('name', { ascending: true }),
      supabase
        .from('topic_tags')
        .select('tag_id')
        .eq('topic_id', topicId),
    ]);

    if (groupRes.data) setGroup(groupRes.data as StudyGroup);
    if (topicRes.data) {
      const loadedTopic = {
        ...(topicRes.data as unknown as Topic),
        author: (topicRes.data as Record<string, unknown>).author as Profile | undefined,
      };
      setTopic(loadedTopic);
      // Mark topic as read for unread indicator tracking (must await PostgrestBuilder to execute)
      if (user) {
        const readTs = new Date(
          Math.max(Date.now(), new Date(loadedTopic.updated_at).getTime() + 1000)
        ).toISOString();
        await supabase.from('topic_reads').upsert(
          {
            user_id: user.id,
            topic_id: topicId,
            group_id: groupId,
            last_read_at: readTs,
          },
          { onConflict: 'user_id,topic_id' }
        );
      }
    }
    if (repliesRes.data) {
      setReplies(repliesRes.data as unknown as TopicReply[]);
    }
    if (reactionsRes.data) {
      setReactions(reactionsRes.data as TopicReaction[]);
    }
    if (replyReactionsRes.data) {
      setReplyReactions(replyReactionsRes.data as ReplyReaction[]);
    }
    if (memberRes.data) {
      const role = (memberRes.data as { role: string }).role;
      setIsAdmin(role === 'owner' || role === 'admin');
    }
    setIsBookmarked(Boolean(bookmarkRes.data));
    if (groupTagsRes.data) {
      setGroupTags(groupTagsRes.data as GroupTag[]);
    }
    if (topicTagsRes.data) {
      setTopicTagIds((topicTagsRes.data as Array<{ tag_id: string }>).map((r) => r.tag_id));
    }

    setLoading(false);
  }, [groupId, topicId, user]);

  useEffect(() => {
    void loadTopic();
  }, [loadTopic]);

  const canManageTopic = Boolean(topic && user && (topic.author_id === user.id || isAdmin));

  // Build parent -> children map for threaded reflections
  const { rootReplies, childrenByParent, replyById } = useMemo(() => {
    const byId = new Map<string, TopicReply>();
    replies.forEach((r) => byId.set(r.id, r));

    const roots: TopicReply[] = [];
    const map = new Map<string, TopicReply[]>();

    for (const r of replies) {
      if (r.parent_reply_id && byId.has(r.parent_reply_id)) {
        const list = map.get(r.parent_reply_id) || [];
        list.push(r);
        map.set(r.parent_reply_id, list);
      } else {
        roots.push(r);
      }
    }
    return { rootReplies: roots, childrenByParent: map, replyById: byId };
  }, [replies]);

  const handleSaveEdit = async (payload: TopicEditorPayload) => {
    if (!topic) return;
    setSavingEdit(true);
    const { data, error } = await supabase
      .from('topics')
      .update({
        title: payload.title,
        topic_type: payload.topic_type,
        body: payload.body,
        passages: payload.passages,
        media: payload.media,
        links: payload.links,
      })
      .eq('id', topic.id)
      .select('*, author:profiles!topics_author_id_fkey(*)')
      .single();

    if (error || !data) {
      setSavingEdit(false);
      throw new Error(error?.message || 'Could not update topic.');
    }

    // Sync topic_tags (add newly selected, remove deselected)
    const toAdd = payload.tagIds.filter((id) => !topicTagIds.includes(id));
    const toRemove = topicTagIds.filter((id) => !payload.tagIds.includes(id));

    if (toRemove.length > 0) {
      await supabase
        .from('topic_tags')
        .delete()
        .eq('topic_id', topic.id)
        .in('tag_id', toRemove);
    }
    if (toAdd.length > 0) {
      await supabase.from('topic_tags').insert(
        toAdd.map((tagId) => ({
          topic_id: topic.id,
          tag_id: tagId,
          group_id: topic.group_id,
        }))
      );
    }

    setTopicTagIds(payload.tagIds);
    setSavingEdit(false);
    setTopic(data as unknown as Topic);
    setEditing(false);
  };

  const handleTogglePin = async () => {
    if (!topic) return;
    const nextPinned = !topic.is_pinned;
    const { error } = await supabase
      .from('topics')
      .update({ is_pinned: nextPinned })
      .eq('id', topic.id);
    if (!error) {
      setTopic((prev) => (prev ? { ...prev, is_pinned: nextPinned } : prev));
    }
  };

  const handleToggleBookmark = async () => {
    if (!topic || !user) return;
    setBookmarkPop(true);
    window.setTimeout(() => setBookmarkPop(false), 350);
    if (isBookmarked) {
      setIsBookmarked(false);
      await supabase
        .from('topic_bookmarks')
        .delete()
        .eq('user_id', user.id)
        .eq('topic_id', topic.id);
    } else {
      setIsBookmarked(true);
      await supabase.from('topic_bookmarks').insert({
        user_id: user.id,
        topic_id: topic.id,
        group_id: topic.group_id,
      });
    }
  };

  const handleDeleteTopic = async () => {
    if (!topic || !groupId) return;
    if (!window.confirm('Delete this discussion topic and all its replies?')) return;
    await supabase.from('topics').delete().eq('id', topic.id);
    navigate(`/groups/${groupId}`);
  };

  const handleToggleTopicReaction = async (type: ReactionType) => {
    if (!topic || !user) return;
    const existing = reactions.find((r) => r.user_id === user.id && r.emoji === type);
    if (existing) {
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
      await supabase.from('topic_reactions').delete().eq('id', existing.id);
    } else {
      const popKey = `topic-${type}`;
      setPoppedReactionKey(popKey);
      window.setTimeout(
        () => setPoppedReactionKey((curr) => (curr === popKey ? null : curr)),
        600
      );
      const { data } = await supabase
        .from('topic_reactions')
        .insert({
          topic_id: topic.id,
          group_id: topic.group_id,
          user_id: user.id,
          emoji: type,
        })
        .select('*')
        .single();
      if (data) {
        setReactions((prev) => [...prev, data as TopicReaction]);
      }
    }
  };

  const handleToggleReplyReaction = async (replyId: string, type: ReactionType) => {
    if (!topic || !user) return;
    const existing = replyReactions.find(
      (r) => r.reply_id === replyId && r.user_id === user.id && r.emoji === type
    );
    if (existing) {
      setReplyReactions((prev) => prev.filter((r) => r.id !== existing.id));
      await supabase.from('reply_reactions').delete().eq('id', existing.id);
    } else {
      const popKey = `reply-${replyId}-${type}`;
      setPoppedReactionKey(popKey);
      window.setTimeout(
        () => setPoppedReactionKey((curr) => (curr === popKey ? null : curr)),
        600
      );
      const { data } = await supabase
        .from('reply_reactions')
        .insert({
          reply_id: replyId,
          topic_id: topic.id,
          group_id: topic.group_id,
          user_id: user.id,
          emoji: type,
        })
        .select('*')
        .single();
      if (data) {
        setReplyReactions((prev) => [...prev, data as ReplyReaction]);
      }
    }
  };

  const handleCreateReply = async (
    body: string,
    passage: PassageAttachment | null,
    parentReplyId: string | null = null
  ) => {
    if (!topic || !user) return;
    const { data, error } = await supabase
      .from('topic_replies')
      .insert({
        topic_id: topic.id,
        group_id: topic.group_id,
        author_id: user.id,
        parent_reply_id: parentReplyId,
        body,
        passage,
      })
      .select('*, author:profiles!topic_replies_author_id_fkey(*)')
      .single();

    if (!error && data) {
      const created = data as unknown as TopicReply;
      setReplies((prev) => [...prev, created]);
      setNewlyPostedReplyId(created.id);
      window.setTimeout(
        () => setNewlyPostedReplyId((curr) => (curr === created.id ? null : curr)),
        1500
      );
      if (parentReplyId) {
        setReplyingToId(null);
      }
      // Keep this topic marked as read after posting our own reflection
      await supabase.from('topic_reads').upsert(
        {
          user_id: user.id,
          topic_id: topic.id,
          group_id: topic.group_id,
          last_read_at: new Date(
            Math.max(Date.now(), new Date(created.created_at).getTime() + 1000)
          ).toISOString(),
        },
        { onConflict: 'user_id,topic_id' }
      );
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!window.confirm('Delete this reflection and any direct replies to it?')) return;
    await supabase.from('topic_replies').delete().eq('id', replyId);
    // Remove the deleted reply and its descendants from local state
    setReplies((prev) => {
      const toRemove = new Set<string>([replyId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const r of prev) {
          if (r.parent_reply_id && toRemove.has(r.parent_reply_id) && !toRemove.has(r.id)) {
            toRemove.add(r.id);
            changed = true;
          }
        }
      }
      return prev.filter((r) => !toRemove.has(r.id));
    });
  };

  const renderReplyNode = (reply: TopicReply, depth = 0): React.ReactNode => {
    const canDelete = user && (reply.author_id === user.id || isAdmin);
    const children = childrenByParent.get(reply.id) || [];
    const thisReactions = replyReactions.filter((r) => r.reply_id === reply.id);
    const parentReply = reply.parent_reply_id ? replyById.get(reply.parent_reply_id) : null;
    const isReplyingHere = replyingToId === reply.id;

    return (
      <div key={reply.id} className="space-y-2.5">
        <div
          className={`rounded-2xl border p-3.5 sm:p-5 space-y-3 min-w-0 break-words ${
            depth === 0
              ? 'border-[#e3ddd0] bg-[#fbfaf7]'
              : 'border-[#e5e0d4] bg-white'
          } ${newlyPostedReplyId === reply.id ? 'lp-reply-enter' : ''}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                style={{ backgroundColor: reply.author?.avatar_color || '#3d7a5e' }}
              >
                {getInitials(reply.author?.display_name || 'Member')}
              </span>
              <span className="text-sm font-semibold text-[#1b362b]">
                {reply.author?.display_name || 'Member'}
              </span>
              {parentReply && depth >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eef4f0] px-2 py-0.5 text-[11px] font-medium text-[#316950]">
                  <CornerDownRight className="h-3 w-3" />
                  {parentReply.author?.display_name || 'Member'}
                </span>
              )}
              <span className="text-xs text-[#73837b]">
                {formatRelativeTime(reply.created_at)}
              </span>
            </div>

            {canDelete && (
              <button
                type="button"
                onClick={() => handleDeleteReply(reply.id)}
                className="rounded-lg p-1.5 text-[#8a9890] hover:bg-[#fdf2f1] hover:text-[#99322a] cursor-pointer"
                title="Delete reflection"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {reply.passage && <PassageCard passage={reply.passage} compact />}
          {reply.body && <MarkdownContent content={reply.body} />}

          {/* Reflection reactions + direct Reply button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#efebe2]">
            <div className="flex flex-wrap items-center gap-1.5">
              {REACTIONS.map((rx) => {
                const count = thisReactions.filter((r) => r.emoji === rx.type).length;
                const active = thisReactions.some(
                  (r) => r.emoji === rx.type && r.user_id === user?.id
                );
                const popKey = `reply-${reply.id}-${rx.type}`;
                const popped = poppedReactionKey === popKey;
                return (
                  <button
                    key={rx.type}
                    type="button"
                    onClick={() => handleToggleReplyReaction(reply.id, rx.type)}
                    title={rx.label}
                    className={`relative inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#316950] bg-[#e3efe7] text-[#1b362b]'
                        : 'border-[#e6e0d3] bg-[#fbfaf7] text-[#5c6e64] hover:bg-[#f2efe8]'
                    } ${popped ? 'lp-pop' : ''}`}
                  >
                    {popped && (
                      <span
                        aria-hidden="true"
                        className="lp-emoji-float absolute -top-2 left-1/2 text-sm"
                      >
                        {rx.emoji}
                      </span>
                    )}
                    <span>{rx.emoji}</span>
                    {count > 0 && (
                      <span className="text-[11px] font-semibold">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setReplyingToId((prev) => (prev === reply.id ? null : reply.id))}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isReplyingHere
                  ? 'bg-[#e3efe7] text-[#1f4736]'
                  : 'text-[#52635a] hover:bg-[#ece7dc] hover:text-[#1b362b]'
              }`}
            >
              <CornerDownRight className="h-3.5 w-3.5" />
              <span>Reply</span>
            </button>
          </div>
        </div>

        {/* Inline composer for replying directly to this reflection */}
        {isReplyingHere && (
          <div className="ml-2.5 sm:ml-7 pl-2.5 sm:pl-4 border-l-2 border-[#b9d6c4]">
            <ReplyComposer
              draftKey={`lilypad_draft_reply_${reply.topic_id}_${reply.id}`}
              compact
              autoFocus
              label={`Replying to ${reply.author?.display_name || 'Member'}`}
              placeholder={`Write a reply to ${reply.author?.display_name || 'this reflection'}...`}
              submitLabel="Post Reply"
              onSubmit={(b, p) => handleCreateReply(b, p, reply.id)}
              onCancel={() => setReplyingToId(null)}
            />
          </div>
        )}

        {/* Nested child replies (indent up to 2 visual levels so mobile stays roomy) */}
        {children.length > 0 && (
          <div
            className={
              depth < 2
                ? 'ml-2.5 sm:ml-7 pl-2.5 sm:pl-4 border-l-2 border-[#d5e3da] space-y-2.5'
                : 'space-y-2.5'
            }
          >
            {children.map((child) => renderReplyNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24 text-[#5c6e64]">
          <Loader2 className="h-6 w-6 animate-spin text-[#316950] mr-2.5" />
          <span className="text-sm">Loading discussion...</span>
        </div>
      </Layout>
    );
  }

  if (!topic || !group) {
    return (
      <Layout>
        <div className="rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-12 text-center space-y-4">
          <h1 className="font-scripture text-2xl font-semibold text-[#1b362b]">
            Topic not found
          </h1>
          <Link
            to={groupId ? `/groups/${groupId}` : '/'}
            className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto w-full max-w-4xl min-w-0 space-y-2.5 sm:space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 min-w-0 -mt-0.5 sm:mt-0">
          <Link
            to={`/groups/${group.id}`}
            className="inline-flex items-center gap-1.5 min-w-0 max-w-full py-1 text-xs font-semibold uppercase tracking-wider text-[#5c6e64] hover:text-[#1b362b]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{group.name}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
            {!editing && (
              <button
                type="button"
                onClick={handleToggleBookmark}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'bg-[#e3efe7] text-[#234a38]'
                    : 'text-[#5c6e64] hover:bg-[#ece7dc]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 shrink-0 ${isBookmarked ? 'fill-[#234a38]' : ''} ${
                    bookmarkPop ? 'lp-pop' : ''
                  }`}
                />
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>
            )}
            {canManageTopic && !editing && (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleTogglePin}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      topic.is_pinned
                        ? 'bg-[#e3efe7] text-[#234a38]'
                        : 'text-[#5c6e64] hover:bg-[#ece7dc]'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5 shrink-0" />
                    <span>{topic.is_pinned ? 'Pinned' : 'Pin'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 shrink-0" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteTopic}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-medium text-[#99322a] hover:bg-[#fdf2f1] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>
        </div>

        {editing ? (
          <TopicEditor
            groupId={group.id}
            availableTags={groupTags}
            initialTagIds={topicTagIds}
            onTagCreated={(tag) =>
              setGroupTags((prev) =>
                [...prev, tag].sort((a, b) => a.name.localeCompare(b.name))
              )
            }
            initialTopic={topic}
            onSave={handleSaveEdit}
            onCancel={() => setEditing(false)}
            saving={savingEdit}
          />
        ) : (
          <article className="rounded-2xl sm:rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-3.5 sm:p-9 shadow-2xs space-y-3 sm:space-y-6 min-w-0 overflow-hidden break-words">
            {/* Topic header */}
            <header className="space-y-2 sm:space-y-3 border-b border-[#ece7dc] pb-3.5 sm:pb-6">
              <div className="flex flex-wrap items-center gap-2">
                {topic.topic_type && topic.topic_type !== 'discussion' && (
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                      TOPIC_TYPE_META[topic.topic_type].badgeClass
                    }`}
                  >
                    {TOPIC_TYPE_META[topic.topic_type].label}
                  </span>
                )}
                {topic.daily_date && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fef4dc] px-3 py-0.5 text-[11px] font-semibold text-[#7a5414]">
                    <Sun className="h-3.5 w-3.5" />
                    Daily Study · {formatCalendarDate(topic.daily_date)}
                  </span>
                )}
                {topic.is_pinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e3efe7] px-2.5 py-0.5 text-[11px] font-semibold text-[#234a38]">
                    <Pin className="h-3 w-3" />
                    Pinned Topic
                  </span>
                )}
                {topicTagIds.map((tid) => {
                  const tag = groupTags.find((t) => t.id === tid);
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
              </div>
              {topic.title.trim() ? (
                <h1 className="font-scripture text-2xl sm:text-4xl font-semibold text-[#1b362b] leading-tight">
                  {topic.title}
                </h1>
              ) : (
                <h1 className="font-scripture text-2xl sm:text-3xl font-semibold text-[#1b362b] leading-tight">
                  {getTopicDisplayTitle({ title: '', topic_type: topic.topic_type })}
                </h1>
              )}
              <div className="flex items-center gap-3 text-xs text-[#64756c]">
                {topic.author && (
                  <div className="flex items-center gap-2 font-medium text-[#2c3d34]">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                      style={{ backgroundColor: topic.author.avatar_color || '#3d7a5e' }}
                    >
                      {getInitials(topic.author.display_name)}
                    </span>
                    <span>{topic.author.display_name}</span>
                  </div>
                )}
                <span>·</span>
                <span>{formatRelativeTime(topic.created_at)}</span>
              </div>
            </header>

            {/* Scripture Passages */}
            {topic.passages && topic.passages.length > 0 && (
              <div className="space-y-3.5">
                {topic.passages.map((p) => (
                  <PassageCard
                    key={p.id}
                    passage={p}
                    allowTranslationSwitch
                    onQuoteVerse={(q) => setQuotedVerseText(q)}
                  />
                ))}
              </div>
            )}

            {/* Freeform Body */}
            {topic.body && (
              <div>
                <MarkdownContent content={topic.body} />
              </div>
            )}

            {/* Media */}
            {topic.media && topic.media.length > 0 && (
              <div className="pt-2">
                <MediaGallery media={topic.media} />
              </div>
            )}

            {/* Links */}
            {topic.links && topic.links.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64756c]">
                  Study Links & Resources
                </h2>
                <LinksList links={topic.links} />
              </div>
            )}

            {/* Reactions bar */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#ece7dc] pt-5">
              {REACTIONS.map((rx) => {
                const count = reactions.filter((r) => r.emoji === rx.type).length;
                const active = reactions.some(
                  (r) => r.emoji === rx.type && r.user_id === user?.id
                );
                const popKey = `topic-${rx.type}`;
                const popped = poppedReactionKey === popKey;
                return (
                  <button
                    key={rx.type}
                    type="button"
                    onClick={() => handleToggleTopicReaction(rx.type)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#316950] bg-[#e3efe7] text-[#1b362b]'
                        : 'border-[#e0d9ca] bg-white text-[#52635a] hover:bg-[#f4f1ea]'
                    } ${popped ? 'lp-pop' : ''}`}
                  >
                    {popped && (
                      <span
                        aria-hidden="true"
                        className="lp-emoji-float absolute -top-2 left-1/2 text-base"
                      >
                        {rx.emoji}
                      </span>
                    )}
                    <span>{rx.emoji}</span>
                    <span>{rx.label}</span>
                    {count > 0 && (
                      <span className="ml-0.5 rounded-full bg-black/8 px-1.5 py-0.2 text-[11px] font-semibold">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </article>
        )}

        {/* Async Discussion Thread */}
        <section className="space-y-3.5 sm:space-y-5">
          {/* Top-level Reflection Composer directly below the study/devo so questions stay visible */}
          <ReplyComposer
            draftKey={`lilypad_draft_reply_${topic.id}`}
            label="Add Your Reflection"
            placeholder="Share a reflection, question, or prayer thought... (Markdown supported)"
            submitLabel="Post Reflection"
            injectedQuote={quotedVerseText}
            onQuoteConsumed={() => setQuotedVerseText(null)}
            onSubmit={(b, p) => handleCreateReply(b, p, null)}
          />

          <div className="flex items-center gap-2 pt-1">
            <MessageSquare className="h-4 w-4 text-[#316950]" />
            <h2 className="font-scripture text-xl sm:text-2xl font-semibold text-[#1b362b]">
              Reflections ({replies.length})
            </h2>
          </div>

          {rootReplies.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#d8d1c2] bg-[#fbfaf7] p-6 text-center text-sm text-[#64756c]">
              <PondFrogBuddy size={48} />
              <p>
                {topic.daily_date === getLocalDateIso()
                  ? 'Be the first to reflect today — posting saves this daily study and builds your group & individual streak!'
                  : 'No reflections yet. Be the first to share what stood out to you!'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {rootReplies.map((reply) => renderReplyNode(reply, 0))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
