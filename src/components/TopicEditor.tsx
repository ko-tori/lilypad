import React, { useEffect, useRef, useState } from 'react';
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
  ChevronDown,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { MarkdownContent } from '../lib/markdown';
import { inferMediaType, normalizeUrl, uploadTopicMediaFile } from '../lib/media';
import { TOPIC_TYPE_META } from '../lib/themes';
import { clearDraft, loadDraft, saveDraft } from '../lib/drafts';
import type {
  GroupTag,
  LinkAttachment,
  MediaAttachment,
  PassageAttachment,
  Topic,
  TopicType,
} from '../types';
import { PassageCard } from './PassageCard';
import {
  PassageSelectorWidget,
  type PendingPassageState,
} from './PassageSelectorWidget';
import { LinksList, MediaGallery } from './MediaGallery';

export interface TopicEditorPayload {
  title: string;
  topic_type: TopicType;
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

interface TopicDraft {
  topicType: TopicType;
  title: string;
  body: string;
  passages: PassageAttachment[];
  media: MediaAttachment[];
  links: LinkAttachment[];
  selectedTagIds: string[];
}

function hasTopicDraftContent(d: TopicDraft | null): boolean {
  if (!d) return false;
  return Boolean(
    d.title.trim() ||
      d.body.trim() ||
      d.passages.length > 0 ||
      d.media.length > 0 ||
      d.links.length > 0 ||
      d.selectedTagIds.length > 0
  );
}

export function TopicEditor({
  groupId,
  availableTags,
  initialTagIds = [],
  initialTopicType = 'discussion',
  onTagCreated,
  initialTopic,
  onSave,
  onCancel,
  saving,
}: {
  groupId: string;
  availableTags: GroupTag[];
  initialTagIds?: string[];
  initialTopicType?: TopicType;
  onTagCreated?: (tag: GroupTag) => void;
  initialTopic?: Topic | null;
  onSave: (payload: TopicEditorPayload) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}) {
  const { user } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const draftKey = initialTopic
    ? `lilypad_draft_topic_edit_${initialTopic.id}`
    : `lilypad_draft_topic_new_${groupId}`;
  const [restoredDraft] = useState<TopicDraft | null>(() => {
    const d = loadDraft<TopicDraft>(draftKey);
    return hasTopicDraftContent(d) ? d : null;
  });

  const [topicType, setTopicType] = useState<TopicType>(
    restoredDraft?.topicType || initialTopic?.topic_type || initialTopicType
  );
  const [title, setTitle] = useState(restoredDraft?.title ?? initialTopic?.title ?? '');
  const [body, setBody] = useState(restoredDraft?.body ?? initialTopic?.body ?? '');
  const [bodyPreview, setBodyPreview] = useState(false);
  const [passages, setPassages] = useState<PassageAttachment[]>(
    restoredDraft?.passages ?? initialTopic?.passages ?? []
  );
  const [media, setMedia] = useState<MediaAttachment[]>(
    restoredDraft?.media ?? initialTopic?.media ?? []
  );
  const [links, setLinks] = useState<LinkAttachment[]>(
    restoredDraft?.links ?? initialTopic?.links ?? []
  );
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
    restoredDraft?.selectedTagIds ?? initialTagIds
  );
  const [draftSaved, setDraftSaved] = useState(Boolean(restoredDraft));
  const [localTags, setLocalTags] = useState<GroupTag[]>(availableTags);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);
  const [creatingTag, setCreatingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);

  // Collapsible sections — collapsed by default for a clean mobile experience
  const [scriptureOpen, setScriptureOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(initialTagIds.length > 0);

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

  const meta = TOPIC_TYPE_META[topicType];
  const resourceCount = media.length + links.length;

  // Save draft locally whenever topic fields change
  useEffect(() => {
    const draft: TopicDraft = {
      topicType,
      title,
      body,
      passages,
      media,
      links,
      selectedTagIds,
    };
    const isDirtyForEdit =
      !initialTopic ||
      title !== (initialTopic.title || '') ||
      body !== (initialTopic.body || '') ||
      topicType !== (initialTopic.topic_type || 'discussion') ||
      JSON.stringify(passages) !== JSON.stringify(initialTopic.passages || []) ||
      JSON.stringify(media) !== JSON.stringify(initialTopic.media || []) ||
      JSON.stringify(links) !== JSON.stringify(initialTopic.links || []) ||
      JSON.stringify(selectedTagIds) !== JSON.stringify(initialTagIds);

    if (hasTopicDraftContent(draft) && isDirtyForEdit) {
      saveDraft<TopicDraft>(draftKey, draft);
      setDraftSaved(true);
    } else {
      clearDraft(draftKey);
      setDraftSaved(false);
    }
  }, [
    draftKey,
    initialTopic,
    initialTagIds,
    topicType,
    title,
    body,
    passages,
    media,
    links,
    selectedTagIds,
  ]);

  const handleDiscardDraft = () => {
    clearDraft(draftKey);
    setTopicType(initialTopic?.topic_type || initialTopicType);
    setTitle(initialTopic?.title || '');
    setBody(initialTopic?.body || '');
    setPassages(initialTopic?.passages || []);
    setMedia(initialTopic?.media || []);
    setLinks(initialTopic?.links || []);
    setSelectedTagIds(initialTagIds);
    setDraftSaved(false);
  };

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
        topic_type: topicType,
        body: body.trim(),
        passages: overridePassages ?? passages,
        media,
        links,
        tagIds: selectedTagIds,
      });
      clearDraft(draftKey);
      setDraftSaved(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save topic.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meta.titleOptional && !title.trim()) {
      setSubmitError('Please give your discussion topic a title.');
      return;
    }
    if (!title.trim() && !body.trim() && passages.length === 0) {
      setSubmitError('Please write a message, add a title, or attach a passage.');
      return;
    }
    if (scriptureOpen && pendingPassage.hasPending && !confirmUnattached) {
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
      <div className="flex items-center justify-between gap-2 border-b border-[#e6e0d3] bg-white px-3.5 sm:px-6 py-2.5 sm:py-3.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h2 className="font-scripture text-lg sm:text-2xl font-semibold text-[#1b362b] leading-none pt-0.5">
            {initialTopic ? `Edit ${meta.label}` : `New ${meta.label}`}
          </h2>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ${meta.badgeClass}`}
          >
            {meta.shortLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#64756c] hover:bg-[#f2efe8] cursor-pointer"
          aria-label="Close editor"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-3.5 sm:p-6 space-y-2.5 sm:space-y-5">
        {submitError && (
          <div className="rounded-xl border border-[#e7c2be] bg-[#fdf2f1] px-4 py-3 text-sm text-[#99322a]">
            {submitError}
          </div>
        )}

        {/* Quick type switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['sharing', 'question', 'prayer', 'discussion'] as TopicType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicType(t)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                topicType === t
                  ? 'bg-[#275340] text-white'
                  : 'bg-[#ece7dc] text-[#4b5c53] hover:bg-[#e1dacb]'
              }`}
            >
              {TOPIC_TYPE_META[t].label}
            </button>
          ))}
        </div>

        {/* 1. Title (Optional for Sharing / Question / Prayer Request) */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#5c6e64] mb-1.5">
            Title {meta.titleOptional && <span className="normal-case font-normal text-[#7a877f]">(optional)</span>}
          </label>
          <input
            type="text"
            required={!meta.titleOptional}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={meta.placeholderTitle}
            className="w-full rounded-2xl border border-[#dad3c4] bg-white px-4 py-2.5 font-scripture text-lg sm:text-xl font-medium text-[#1b362b] placeholder:text-[#9aa79f] focus:border-[#438466] focus:outline-none focus:ring-2 focus:ring-[#438466]/20"
          />
        </div>

        {/* 2. Freeform Text Editor */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
              {topicType === 'prayer'
                ? 'Prayer Request'
                : topicType === 'question'
                  ? 'Your Question'
                  : topicType === 'sharing'
                    ? 'What’s on Your Heart'
                    : 'Notes, Context & Study Questions'}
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
                {topicType === 'discussion' && (
                  <>
                    <div className="mx-1 h-4 w-px bg-[#dcd5c7]" />
                    <button
                      type="button"
                      onClick={insertReflectionTemplate}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#275340] hover:bg-[#e3efe7] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Template
                    </button>
                  </>
                )}
              </div>
            )}

            {bodyPreview ? (
              <div className="min-h-[130px] p-4">
                {body.trim() ? (
                  <MarkdownContent content={body} />
                ) : (
                  <p className="text-sm italic text-[#8a9890]">Nothing written yet.</p>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={meta.placeholderBody}
                className="w-full bg-white p-3.5 sm:p-4 text-sm leading-relaxed text-[#1d2b24] placeholder:text-[#94a29a] focus:outline-none resize-y"
              />
            )}
          </div>
        </section>

        {/* 3. Collapsible Scripture Passage Selector (collapsed by default) */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setScriptureOpen((v) => !v)}
            aria-expanded={scriptureOpen}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3 text-left hover:bg-[#f8f6f0] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-[#e3efe7] text-[#275340]">
                <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="text-[13.5px] sm:text-sm font-semibold text-[#1b362b]">
                Scripture Passages
              </span>
              {passages.length > 0 && (
                <span className="rounded-full bg-[#e3efe7] px-2 py-0.5 text-[11px] font-bold text-[#1f4736]">
                  {passages.length}
                </span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#64756c] transition-transform ${
                scriptureOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-220 ease-out ${
              scriptureOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="border-t border-[#ece7dc] p-3.5 sm:p-4 space-y-3">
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
              </div>
            </div>
          </div>

          {passages.length > 0 && (
            <div className="border-t border-[#ece7dc] p-4 space-y-3 bg-[#fbfaf7]">
              {passages.map((p) => (
                <PassageCard
                  key={p.id}
                  passage={p}
                  compact
                  onRemove={() => setPassages((prev) => prev.filter((item) => item.id !== p.id))}
                />
              ))}
            </div>
          )}
        </section>

        {/* 4. Collapsible Media & Resources (collapsed by default) */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setResourcesOpen((v) => !v)}
            aria-expanded={resourcesOpen}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3 text-left hover:bg-[#f8f6f0] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-[#f3ede1] text-[#7c5a30]">
                <ImageIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="text-[13.5px] sm:text-sm font-semibold text-[#1b362b]">
                Media &amp; Resources
              </span>
              {resourceCount > 0 && (
                <span className="rounded-full bg-[#f3ede1] px-2 py-0.5 text-[11px] font-bold text-[#7c5a30]">
                  {resourceCount}
                </span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#64756c] transition-transform ${
                resourcesOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-220 ease-out ${
              resourcesOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="border-t border-[#ece7dc] p-3.5 sm:p-4 space-y-4 sm:space-y-5">
              {/* Media upload / URL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
                    Images, Videos &amp; Audio
                  </span>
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

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="Paste image, YouTube, Vimeo, or audio URL..."
                    className="sm:col-span-6 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={mediaCaption}
                    onChange={(e) => setMediaCaption(e.target.value)}
                    placeholder="Optional caption"
                    className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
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

                {mediaError && <p className="text-xs text-[#99322a]">{mediaError}</p>}
              </div>

              {/* Study Links */}
              <div className="space-y-3 border-t border-[#ece7dc] pt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5c6e64]">
                  <Link2 className="h-3.5 w-3.5 text-[#355170]" />
                  <span>Study Links</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://bibleproject.com/..."
                    className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Link title"
                    className="sm:col-span-4 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={linkDesc}
                    onChange={(e) => setLinkDesc(e.target.value)}
                    placeholder="Short note"
                    className="sm:col-span-2 rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-2 text-xs sm:text-sm text-[#1d2b24] focus:border-[#438466] focus:outline-none"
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
              </div>
            </div>
            </div>
          </div>

          {resourceCount > 0 && (
            <div className="border-t border-[#ece7dc] p-4 space-y-3 bg-[#fbfaf7]">
              <MediaGallery
                media={media}
                onRemove={(id) => setMedia((prev) => prev.filter((m) => m.id !== id))}
              />
              <LinksList
                links={links}
                onRemove={(id) => setLinks((prev) => prev.filter((l) => l.id !== id))}
              />
            </div>
          )}
        </section>

        {/* 5. Collapsible Per-Group Tags */}
        <section className="rounded-2xl border border-[#ded8c9] bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setTagsOpen((v) => !v)}
            aria-expanded={tagsOpen}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3 text-left hover:bg-[#f8f6f0] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-[#edf4ef] text-[#275340]">
                <Tag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="text-[13.5px] sm:text-sm font-semibold text-[#1b362b]">Group Tags</span>
              {selectedTagIds.length > 0 && (
                <span className="rounded-full bg-[#e3efe7] px-2 py-0.5 text-[11px] font-bold text-[#1f4736]">
                  {selectedTagIds.length}
                </span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#64756c] transition-transform ${
                tagsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-220 ease-out ${
              tagsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="border-t border-[#ece7dc] p-3.5 sm:p-4 space-y-3">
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

              <div className="flex flex-wrap items-center gap-2">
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
                  placeholder="New group tag..."
                  maxLength={32}
                  className="flex-1 min-w-[150px] rounded-xl border border-[#dad3c4] bg-[#fbfaf7] px-3 py-1.5 text-xs text-[#1d2b24] focus:border-[#438466] focus:outline-none"
                />
                <div className="flex items-center gap-1">
                  {TAG_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewTagColor(c)}
                      className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                        newTagColor === c
                          ? 'scale-115 ring-2 ring-offset-1 ring-[#275340]'
                          : 'opacity-75 hover:opacity-100'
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
                  Add
                </button>
              </div>

              {tagError && <p className="text-xs text-[#99322a]">{tagError}</p>}
              </div>
            </div>
          </div>
        </section>

        {/* Unattached passage warning */}
        {scriptureOpen && pendingPassage.hasPending && (
          <div className="rounded-2xl border border-[#e6cc8f] bg-[#fef8e8] p-4 text-sm text-[#704f15] space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#b78122] mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[#5b3f0e]">
                  You have an unattached Scripture passage ({pendingPassage.label})
                </p>
                <p className="text-xs text-[#7c5a1e] leading-relaxed">
                  {pendingPassage.preview
                    ? 'You fetched this passage but haven’t attached it yet.'
                    : 'You selected a passage above, but haven’t fetched and attached it yet.'}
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
                    Attach &amp; Post
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveTopic()}
                  className="rounded-xl border border-[#d9be80] bg-white px-4 py-2 text-xs font-semibold text-[#704f15] hover:bg-[#fdf3da] cursor-pointer"
                >
                  Post Without It
                </button>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6e0d3] pt-4">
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
          <div className="flex items-center gap-2.5 shrink-0">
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#275340] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 transition-colors shadow-xs cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{initialTopic ? 'Save Changes' : `Post ${meta.shortLabel}`}</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
