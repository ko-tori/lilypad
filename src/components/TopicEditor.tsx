import React, { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  Sparkles,
  Image as ImageIcon,
  Link2,
  Upload,
  Plus,
  Loader2,
  Eye,
  Edit3,
  X,
  AlertTriangle,
  Tag,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { MarkdownContent } from '../lib/markdown';
import { inferMediaType, normalizeUrl, uploadTopicMediaFile } from '../lib/media';
import type { GroupTag, LinkAttachment, MediaAttachment, PassageAttachment, Topic } from '../types';
import { PassageCard } from './PassageCard';
import {
  PassageSelectorWidget,
  type PendingPassageState,
} from './PassageSelectorWidget';
import { LinksList, MediaGallery } from './MediaGallery';

export interface TopicEditorPayload {
  title: string;
  body: string;
  passages: PassageAttachment[];
  media: MediaAttachment[];
  links: LinkAttachment[];
  tagIds: string[];
}

const TAG_COLORS = [
  '#316950',
  '#2f636e',
  '#916738',
  '#6d4563',
  '#455675',
  '#536c41',
  '#9b4f3d',
];

export function TopicEditor({
  groupId,
  availableTags,
  initialTagIds = [],
  onTagCreated,
  initialTopic,
  onSave,
  onCancel,
  saving,
}: {
  groupId: string;
  availableTags: GroupTag[];
  initialTagIds?: string[];
  onTagCreated?: (tag: GroupTag) => void;
  initialTopic?: Topic | null;
  onSave: (payload: TopicEditorPayload) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}) {
  const { user } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState(initialTopic?.title || '');
  const [body, setBody] = useState(initialTopic?.body || '');
  const [bodyPreview, setBodyPreview] = useState(false);
  const [passages, setPassages] = useState<PassageAttachment[]>(initialTopic?.passages || []);
  const [media, setMedia] = useState<MediaAttachment[]>(initialTopic?.media || []);
  const [links, setLinks] = useState<LinkAttachment[]>(initialTopic?.links || []);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(initialTagIds);
  const [localTags, setLocalTags] = useState<GroupTag[]>(availableTags);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);
  const [creatingTag, setCreatingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);

  // Media URL form
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaCaption, setMediaCaption] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Link form
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkDesc, setLinkDesc] = useState('');

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingPassage, setPendingPassage] = useState<PendingPassageState>({
    hasPending: false,
    label: '',
    preview: null,
  });
  const [confirmUnattached, setConfirmUnattached] = useState(false);

  const insertFormatting = (prefix: string, suffix = '', placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end) || placeholder;
    const next = body.slice(0, start) + prefix + selected + suffix + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const insertReflectionTemplate = () => {
    const template = `## Context & Observation\nWhat stands out to you most in this passage?\n\n## Reflection Questions\n- What does this teach us about God's character?\n- How does this speak into your week right now?\n\n## Prayer Focus\nShare one thing we can pray for you this week.`;
    setBody((prev) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setMediaError(null);
    setUploadingMedia(true);
    try {
      const uploaded = await uploadTopicMediaFile(file, user.id);
      setMedia((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          type: uploaded.type,
          url: uploaded.url,
          storagePath: uploaded.storagePath,
          caption: mediaCaption.trim() || file.name.replace(/\.[^.]+$/, ''),
        },
      ]);
      setMediaCaption('');
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddMediaUrl = () => {
    const normalized = normalizeUrl(mediaUrl);
    if (!normalized) return;
    setMediaError(null);
    try {
      new URL(normalized);
    } catch {
      setMediaError('Please enter a valid image, video, or audio URL.');
      return;
    }
    setMedia((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        type: inferMediaType(normalized),
        url: normalized,
        caption: mediaCaption.trim(),
      },
    ]);
    setMediaUrl('');
    setMediaCaption('');
  };

  const handleAddLink = () => {
    const normalized = normalizeUrl(linkUrl);
    if (!normalized) return;
    try {
      new URL(normalized);
    } catch {
      return;
    }
    setLinks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        url: normalized,
        title: linkTitle.trim() || normalized,
        description: linkDesc.trim(),
      },
    ]);
    setLinkUrl('');
    setLinkTitle('');
    setLinkDesc('');
  };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleCreateTag = async () => {
    const trimmed = newTagName.trim().replace(/^#+/, '');
    if (!trimmed || !user) return;
    setTagError(null);

    // If a tag with this name already exists in this group, just select it
    const existing = localTags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      if (!selectedTagIds.includes(existing.id)) {
        setSelectedTagIds((prev) => [...prev, existing.id]);
      }
      setNewTagName('');
      return;
    }

    setCreatingTag(true);
    const { data, error } = await supabase
      .from('group_tags')
      .insert({
        group_id: groupId,
        name: trimmed,
        color: newTagColor,
        created_by: user.id,
      })
      .select('*')
      .single();

    setCreatingTag(false);
    if (error || !data) {
      setTagError(error?.message || 'Could not create tag.');
      return;
    }

    const created = data as GroupTag;
    setLocalTags((prev) => [...prev, created]);
    setSelectedTagIds((prev) => [...prev, created.id]);
    onTagCreated?.(created);
    setNewTagName('');
  };

  const saveTopic = async (overridePassages?: PassageAttachment[]) => {
    setSubmitError(null);
    setConfirmUnattached(false);
    try {
      await onSave({
        title: title.trim(),
        body: body.trim(),
        passages: overridePassages ?? passages,
        media,
        links,
        tagIds: selectedTagIds,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save topic.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setSubmitError('Please give your discussion topic a title.');
      return;
    }
    if (pendingPassage.hasPending && !confirmUnattached) {
      setConfirmUnattached(true);
      return;
    }
    await saveTopic();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#dfd8c8] bg-[#fbfaf7] shadow-sm overflow-hidden"
    >
      {/* Editor Header */}
      <div className="flex items-center justify-between border-b border-[#e6e0d3] bg-white px-6 py-4">
        <div>
          <h2 className="font-scripture text-2xl font-semibold text-[#1b362b]">
            {initialTopic ? 'Edit Discussion Topic' : 'Open a New Discussion Topic'}
          </h2>
          <p className="text-xs text-[#64756c]">
            Anchor your conversation with Scripture passages, reflection notes, media, and links.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl p-2 text-[#64756c] hover:bg-[#f2efe8] cursor-pointer"
          aria-label="Close editor"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-6 space-y-7">
        {submitError && (
          <div className="rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
            {submitError}
          </div>
        )}

        {/* 1. Title */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
            Topic Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Week 3: The Word Became Flesh"
            className="w-full rounded-2xl border border-[#dad3c4] bg-white px-4 py-3 font-scripture text-xl font-medium text-[#1b362b] placeholder:text-[#9aa79f] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
          />
        </div>

        {/* 1b. Per-Group Tags */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf4ef] text-[#275340]">
                <Tag className="h-4 w-4" />
              </span>
              <div>
                <span className="text-sm font-semibold text-[#1b362b]">Group Tags</span>
                <span className="ml-2 text-[11px] text-[#6b7b72]">
                  Saved only for this study group
                </span>
              </div>
            </div>
          </div>

          {localTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {localTags.map((tag) => {
                const active = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'text-white shadow-2xs'
                        : 'border-[#ddd6c7] bg-[#fbfaf7] text-[#3f5248] hover:bg-[#f1ede4]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: tag.color, borderColor: tag.color }
                        : undefined
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#ffffff' : tag.color }}
                    />
                    <span>{tag.name}</span>
                    {active && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreateTag();
                }
              }}
              placeholder="New group tag (e.g. Sermon Notes, Prayer, Q&A)..."
              maxLength={32}
              className="flex-1 min-w-[180px] rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-1.5 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <div className="flex items-center gap-1">
              {TAG_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewTagColor(c)}
                  className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                    newTagColor === c ? 'scale-115 ring-2 ring-offset-1 ring-[#275340]' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  title="Tag color"
                />
              ))}
            </div>
            <button
              type="button"
              disabled={creatingTag || !newTagName.trim()}
              onClick={() => void handleCreateTag()}
              className="inline-flex items-center gap-1 rounded-xl border border-[#d6cfc0] bg-[#fbfaf7] px-3 py-1.5 text-xs font-semibold text-[#234a38] hover:bg-[#eef4f0] disabled:opacity-50 cursor-pointer"
            >
              {creatingTag ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Add Tag
            </button>
          </div>

          {tagError && <p className="text-xs text-[#99322a]">{tagError}</p>}
        </section>

        {/* 2. Scripture Passage Selector */}
        <section className="space-y-3">
          <PassageSelectorWidget
            onAddPassage={(p) => {
              setPassages((prev) => [...prev, p]);
              setConfirmUnattached(false);
            }}
            onPendingChange={(state) => {
              setPendingPassage(state);
              if (!state.hasPending) setConfirmUnattached(false);
            }}
          />

          {passages.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
                Attached Passages ({passages.length})
              </p>
              {passages.map((p) => (
                <PassageCard
                  key={p.id}
                  passage={p}
                  onRemove={() => setPassages((prev) => prev.filter((item) => item.id !== p.id))}
                />
              ))}
            </div>
          )}
        </section>

        {/* 3. Freeform Text Editor */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
              Notes, Context & Study Questions
            </label>
            <div className="inline-flex rounded-lg bg-[#ece7dc] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setBodyPreview(false)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                  !bodyPreview ? 'bg-white text-[#1b362b] shadow-2xs' : 'text-[#5c6e64]'
                }`}
              >
                <Edit3 className="h-3 w-3" />
                Write
              </button>
              <button
                type="button"
                onClick={() => setBodyPreview(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${
                  bodyPreview ? 'bg-white text-[#1b362b] shadow-2xs' : 'text-[#5c6e64]'
                }`}
              >
                <Eye className="h-3 w-3" />
                Preview
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#dad3c4] bg-white focus-within:border-[#438466] focus-within:ring-2 focus-within:ring-[#438466]/20">
            {!bodyPreview && (
              <div className="flex flex-wrap items-center gap-1 border-b border-[#ece7dc] bg-[#f8f6f0] px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => insertFormatting('## ', '', 'Heading')}
                  className="rounded-lg p-1.5 text-[#4a5c53] hover:bg-[#e8e2d5] cursor-pointer"
                  title="Heading"
                >
                  <Heading2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('**', '**', 'bold text')}
                  className="rounded-lg p-1.5 text-[#4a5c53] hover:bg-[#e8e2d5] cursor-pointer"
                  title="Bold"
                >
                  <Bold className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*', '*', 'italic text')}
                  className="rounded-lg p-1.5 text-[#4a5c53] hover:bg-[#e8e2d5] cursor-pointer"
                  title="Italic"
                >
                  <Italic className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n- ', '', 'Discussion point')}
                  className="rounded-lg p-1.5 text-[#4a5c53] hover:bg-[#e8e2d5] cursor-pointer"
                  title="Bullet list"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n> ', '', 'Quoted thought')}
                  className="rounded-lg p-1.5 text-[#4a5c53] hover:bg-[#e8e2d5] cursor-pointer"
                  title="Blockquote"
                >
                  <Quote className="h-4 w-4" />
                </button>
                <div className="mx-1 h-4 w-px bg-[#dcd5c7]" />
                <button
                  type="button"
                  onClick={insertReflectionTemplate}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#275340] hover:bg-[#e3efe7] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Study Prompt Template
                </button>
              </div>
            )}

            {bodyPreview ? (
              <div className="min-h-[160px] p-4">
                {body.trim() ? (
                  <MarkdownContent content={body} />
                ) : (
                  <p className="text-sm italic text-[#8a9890]">Nothing written yet.</p>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share background notes, observations, or open-ended questions for your group to reflect on..."
                className="w-full bg-white p-4 text-sm leading-relaxed text-[#1d2b24] placeholder:text-[#94a29a] focus:outline-none resize-y"
              />
            )}
          </div>
        </section>

        {/* 4. Media Section */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f3ede1] text-[#7c5a30]">
                <ImageIcon className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-[#1b362b]">
                Media (Images, YouTube/Vimeo Videos, Audio)
              </span>
            </div>

            <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef4f0] px-3 py-1.5 text-xs font-semibold text-[#234a38] hover:bg-[#dfece3] transition-colors cursor-pointer">
              {uploadingMedia ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,audio/*"
                disabled={uploadingMedia}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="Paste image, YouTube, Vimeo, or audio URL..."
              className="sm:col-span-6 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <input
              type="text"
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
              placeholder="Optional caption"
              className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddMediaUrl}
              disabled={!mediaUrl.trim()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-[#d6cfc0] bg-[#fbfaf7] px-3 py-2 text-xs font-semibold text-[#234a38] hover:bg-[#eef4f0] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add URL
            </button>
          </div>

          {mediaError && (
            <p className="text-xs text-[#99322a]">{mediaError}</p>
          )}

          <MediaGallery
            media={media}
            onRemove={(id) => setMedia((prev) => prev.filter((m) => m.id !== id))}
          />
        </section>

        {/* 5. Links Section */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#e7eef5] text-[#355170]">
              <Link2 className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[#1b362b]">
              Study Links & Resources
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://bibleproject.com/..."
              className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Link title (e.g. BibleProject Overview)"
              className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <input
              type="text"
              value={linkDesc}
              onChange={(e) => setLinkDesc(e.target.value)}
              placeholder="Short note (optional)"
              className="sm:col-span-2 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddLink}
              disabled={!linkUrl.trim()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-[#d6cfc0] bg-[#fbfaf7] px-3 py-2 text-xs font-semibold text-[#234a38] hover:bg-[#eef4f0] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Link
            </button>
          </div>

          <LinksList
            links={links}
            onRemove={(id) => setLinks((prev) => prev.filter((l) => l.id !== id))}
          />
        </section>

        {/* Unattached passage warning */}
        {pendingPassage.hasPending && (
          <div className="rounded-2xl border border-[#e6cc8f] bg-[#fef8e8] p-4 text-sm text-[#704f15] space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#b78122] mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[#5b3f0e]">
                  You have an unattached Scripture passage ({pendingPassage.label})
                </p>
                <p className="text-xs text-[#7c5a1e] leading-relaxed">
                  {pendingPassage.preview
                    ? 'You fetched this passage but haven’t attached it to the topic yet.'
                    : 'You selected a passage in the Scripture selector above, but haven’t fetched and attached it yet.'}
                </p>
              </div>
            </div>

            {confirmUnattached && (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {pendingPassage.preview && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const next = [...passages, pendingPassage.preview!];
                      setPassages(next);
                      void saveTopic(next);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e4233] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Attach & {initialTopic ? 'Save' : 'Publish'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveTopic()}
                  className="rounded-xl border border-[#d9be80] bg-white px-4 py-2 text-xs font-semibold text-[#704f15] hover:bg-[#fdf3da] cursor-pointer"
                >
                  {initialTopic ? 'Save Without It' : 'Publish Without It'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-[#e6e0d3] pt-5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#5c6e64] hover:bg-[#ece7dc] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{initialTopic ? 'Save Changes' : 'Publish Discussion Topic'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
