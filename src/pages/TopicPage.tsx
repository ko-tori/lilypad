import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { PondFrogBuddy } from '../components/CuteFrogs';
import { PassageCard } from '../components/PassageCard';
import { PassageSelectorWidget } from '../components/PassageSelectorWidget';
import { LinksList, MediaGallery } from '../components/MediaGallery';
import { TopicEditor, type TopicEditorPayload } from '../components/TopicEditor';
import { MarkdownContent } from '../lib/markdown';
import { formatRelativeTime, getInitials } from '../lib/themes';
import type {
  PassageAttachment,
  Profile,
  ReactionType,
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
];

export function TopicPage() {
  const { groupId, topicId } = useParams<{ groupId: string; topicId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [replies, setReplies] = useState<TopicReply[]>([]);
  const [reactions, setReactions] = useState<TopicReaction[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  // Reply composer
  const [replyBody, setReplyBody] = useState('');
  const [replyPassage, setReplyPassage] = useState<PassageAttachment | null>(null);
  const [showReplyVersePicker, setShowReplyVersePicker] = useState(false);
  const [postingReply, setPostingReply] = useState(false);

  const loadTopic = useCallback(async () => {
    if (!groupId || !topicId) return;
    setLoading(true);

    const [groupRes, topicRes, repliesRes, reactionsRes, memberRes] = await Promise.all([
      supabase.from('study_groups').select('*').eq('id', groupId).maybeSingle(),
      supabase
        .from('topics')
        .select('*, author:profiles(*)')
        .eq('id', topicId)
        .eq('group_id', groupId)
        .maybeSingle(),
      supabase
        .from('topic_replies')
        .select('*, author:profiles(*)')
        .eq('topic_id', topicId)
        .order('created_at', { ascending: true }),
      supabase.from('topic_reactions').select('*').eq('topic_id', topicId),
      user
        ? supabase
            .from('group_members')
            .select('role')
            .eq('group_id', groupId)
            .eq('user_id', user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (groupRes.data) setGroup(groupRes.data as StudyGroup);
    if (topicRes.data) {
      setTopic({
        ...(topicRes.data as unknown as Topic),
        author: (topicRes.data as Record<string, unknown>).author as Profile | undefined,
      });
    }
    if (repliesRes.data) {
      setReplies(repliesRes.data as unknown as TopicReply[]);
    }
    if (reactionsRes.data) {
      setReactions(reactionsRes.data as TopicReaction[]);
    }
    if (memberRes.data) {
      const role = (memberRes.data as { role: string }).role;
      setIsAdmin(role === 'owner' || role === 'admin');
    }

    setLoading(false);
  }, [groupId, topicId, user]);

  useEffect(() => {
    void loadTopic();
  }, [loadTopic]);

  const canManageTopic = Boolean(topic && user && (topic.author_id === user.id || isAdmin));

  const handleSaveEdit = async (payload: TopicEditorPayload) => {
    if (!topic) return;
    setSavingEdit(true);
    const { data, error } = await supabase
      .from('topics')
      .update({
        title: payload.title,
        body: payload.body,
        passages: payload.passages,
        media: payload.media,
        links: payload.links,
      })
      .eq('id', topic.id)
      .select('*, author:profiles(*)')
      .single();

    setSavingEdit(false);
    if (error || !data) {
      throw new Error(error?.message || 'Could not update topic.');
    }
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

  const handleDeleteTopic = async () => {
    if (!topic || !groupId) return;
    if (!window.confirm('Delete this discussion topic and all its replies?')) return;
    await supabase.from('topics').delete().eq('id', topic.id);
    navigate(`/groups/${groupId}`);
  };

  const handleToggleReaction = async (type: ReactionType) => {
    if (!topic || !user) return;
    const existing = reactions.find((r) => r.user_id === user.id && r.emoji === type);
    if (existing) {
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
      await supabase.from('topic_reactions').delete().eq('id', existing.id);
    } else {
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

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic || !user || (!replyBody.trim() && !replyPassage)) return;
    setPostingReply(true);
    const { data, error } = await supabase
      .from('topic_replies')
      .insert({
        topic_id: topic.id,
        group_id: topic.group_id,
        author_id: user.id,
        body: replyBody.trim(),
        passage: replyPassage,
      })
      .select('*, author:profiles(*)')
      .single();

    setPostingReply(false);
    if (!error && data) {
      setReplies((prev) => [...prev, data as unknown as TopicReply]);
      setReplyBody('');
      setReplyPassage(null);
      setShowReplyVersePicker(false);
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!window.confirm('Delete this reply?')) return;
    await supabase.from('topic_replies').delete().eq('id', replyId);
    setReplies((prev) => prev.filter((r) => r.id !== replyId));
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
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to={`/groups/${group.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5c6e64] hover:text-[#1b362b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {group.name}
          </Link>

          {canManageTopic && !editing && (
            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleTogglePin}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    topic.is_pinned
                      ? 'bg-[#e3efe7] text-[#234a38]'
                      : 'text-[#5c6e64] hover:bg-[#ece7dc]'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                  {topic.is_pinned ? 'Pinned' : 'Pin'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={handleDeleteTopic}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium text-[#99322a] hover:bg-[#fdf2f1] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>

        {editing ? (
          <TopicEditor
            initialTopic={topic}
            onSave={handleSaveEdit}
            onCancel={() => setEditing(false)}
            saving={savingEdit}
          />
        ) : (
          <article className="rounded-3xl border border-[#e3ddd0] bg-[#fbfaf7] p-6 sm:p-9 shadow-2xs space-y-6">
            {/* Topic header */}
            <header className="space-y-3 border-b border-[#ece7dc] pb-6">
              {topic.is_pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e3efe7] px-2.5 py-0.5 text-[11px] font-semibold text-[#234a38]">
                  <Pin className="h-3 w-3" />
                  Pinned Topic
                </span>
              )}
              <h1 className="font-scripture text-3xl sm:text-4xl font-semibold text-[#1b362b] leading-tight">
                {topic.title}
              </h1>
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
                  <PassageCard key={p.id} passage={p} />
                ))}
              </div>
            )}

            {/* Freeform Body */}
            {topic.body && (
              <div className="pt-1">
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
                return (
                  <button
                    key={rx.type}
                    type="button"
                    onClick={() => handleToggleReaction(rx.type)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#316950] bg-[#e3efe7] text-[#1b362b]'
                        : 'border-[#e0d9ca] bg-white text-[#52635a] hover:bg-[#f4f1ea]'
                    }`}
                  >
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
        <section className="space-y-5">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#316950]" />
            <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
              Reflections ({replies.length})
            </h2>
          </div>

          {replies.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#d8d1c2] bg-[#fbfaf7] p-6 text-center text-sm text-[#64756c]">
              <PondFrogBuddy size={48} />
              <p>No reflections yet. Be the first to share what stood out to you!</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {replies.map((reply) => {
                const canDelete = user && (reply.author_id === user.id || isAdmin);
                return (
                  <div
                    key={reply.id}
                    className="rounded-2xl border border-[#e3ddd0] bg-[#fbfaf7] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                          style={{ backgroundColor: reply.author?.avatar_color || '#3d7a5e' }}
                        >
                          {getInitials(reply.author?.display_name || 'Member')}
                        </span>
                        <div>
                          <span className="text-sm font-semibold text-[#1b362b]">
                            {reply.author?.display_name || 'Member'}
                          </span>
                          <span className="ml-2 text-xs text-[#73837b]">
                            {formatRelativeTime(reply.created_at)}
                          </span>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReply(reply.id)}
                          className="rounded-lg p-1.5 text-[#8a9890] hover:bg-[#fdf2f1] hover:text-[#99322a] cursor-pointer"
                          title="Delete reply"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {reply.passage && <PassageCard passage={reply.passage} compact />}
                    {reply.body && <MarkdownContent content={reply.body} />}
                  </div>
                );
              })}
            </div>
          )}

          {/* Reply Composer */}
          <form
            onSubmit={handlePostReply}
            className="rounded-2xl border border-[#dfd8c8] bg-white p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
                Add Your Reflection
              </label>
              <button
                type="button"
                onClick={() => setShowReplyVersePicker((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  showReplyVersePicker
                    ? 'bg-[#e3efe7] text-[#1f4736]'
                    : 'text-[#316950] hover:bg-[#eef5f0]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                {showReplyVersePicker ? 'Hide Verse Selector' : 'Cite a Verse'}
              </button>
            </div>

            {showReplyVersePicker && (
              <PassageSelectorWidget
                compact
                onAddPassage={(p) => {
                  setReplyPassage(p);
                  setShowReplyVersePicker(false);
                }}
              />
            )}

            {replyPassage && (
              <PassageCard
                passage={replyPassage}
                compact
                onRemove={() => setReplyPassage(null)}
              />
            )}

            <textarea
              rows={3}
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Share a reflection, question, or prayer thought... (Markdown supported)"
              className="w-full rounded-xl border border-[#dad3c4] bg-[#fbfaf7] p-3.5 text-sm leading-relaxed text-[#1d2b24] placeholder:text-[#94a29a] focus:border-[#438466] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#438466]/20 resize-y"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={postingReply || (!replyBody.trim() && !replyPassage)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {postingReply ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Post Reflection</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </Layout>
  );
}
