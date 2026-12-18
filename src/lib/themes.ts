import type { CoverTheme, TopicType } from '../types';

export const TOPIC_TYPE_META: Record<
  TopicType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    placeholderTitle: string;
    placeholderBody: string;
    titleOptional: boolean;
  }
> = {
  discussion: {
    label: 'Bible Study Topic',
    shortLabel: 'Study',
    badgeClass: 'bg-[#e3efe7] text-[#1f4736]',
    placeholderTitle: 'e.g. Week 3: The Word Became Flesh',
    placeholderBody:
      'Share background notes, observations, or open-ended questions for your group to reflect on...',
    titleOptional: false,
  },
  sharing: {
    label: 'Sharing',
    shortLabel: 'Sharing',
    badgeClass: 'bg-[#e6f0f5] text-[#1f4d61]',
    placeholderTitle: 'Optional title (e.g. Something that encouraged me today)',
    placeholderBody: 'Share a testimony, reflection, praise, or encouragement with the group...',
    titleOptional: true,
  },
  question: {
    label: 'Question',
    shortLabel: 'Question',
    badgeClass: 'bg-[#f4ecf7] text-[#573466]',
    placeholderTitle: 'Optional title (e.g. Question about Romans 8)',
    placeholderBody: 'Ask a Bible, faith, or life question for the group to discuss...',
    titleOptional: true,
  },
  prayer: {
    label: 'Prayer Request',
    shortLabel: 'Prayer Request',
    badgeClass: 'bg-[#fbeee9] text-[#7c3726]',
    placeholderTitle: 'Optional title (e.g. Praying for peace this week)',
    placeholderBody: 'Share what we can pray with you about...',
    titleOptional: true,
  },
};

export function getTopicDisplayTitle(topic: {
  title: string;
  body?: string;
  topic_type?: TopicType;
}): string {
  if (topic.title && topic.title.trim()) return topic.title.trim();
  const cleanBody = (topic.body || '')
    .replace(/^#+\s*/gm, '')
    .replace(/[*_`>-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanBody) {
    return cleanBody.length > 80 ? `${cleanBody.slice(0, 77)}...` : cleanBody;
  }
  const type = topic.topic_type || 'discussion';
  return TOPIC_TYPE_META[type].label;
}

export const GROUP_THEMES: Record<
  CoverTheme,
  {
    label: string;
    banner: string;
    badgeBg: string;
    badgeText: string;
    swatch: string;
  }
> = {
  sage: {
    label: 'Sage Pond',
    banner: 'from-[#234a38] via-[#316950] to-[#4e8f70]',
    badgeBg: 'bg-[#e3efe7]',
    badgeText: 'text-[#234a38]',
    swatch: '#316950',
  },
  pond: {
    label: 'Still Water',
    banner: 'from-[#1f444d] via-[#2f636e] to-[#4e8a94]',
    badgeBg: 'bg-[#e1eff1]',
    badgeText: 'text-[#1f444d]',
    swatch: '#2f636e',
  },
  moss: {
    label: 'Olive Grove',
    banner: 'from-[#394c2c] via-[#536c41] to-[#748f5c]',
    badgeBg: 'bg-[#eaf0e3]',
    badgeText: 'text-[#394c2c]',
    swatch: '#536c41',
  },
  amber: {
    label: 'Warm Parchment',
    banner: 'from-[#6c4b27] via-[#916738] to-[#b58752]',
    badgeBg: 'bg-[#f6ece0]',
    badgeText: 'text-[#6c4b27]',
    swatch: '#916738',
  },
  slate: {
    label: 'Evening Sky',
    banner: 'from-[#2e3b52] via-[#455675] to-[#65799c]',
    badgeBg: 'bg-[#e6eaf2]',
    badgeText: 'text-[#2e3b52]',
    swatch: '#455675',
  },
  plum: {
    label: 'Fig & Vine',
    banner: 'from-[#4d2f45] via-[#6d4563] to-[#916385]',
    badgeBg: 'bg-[#f2e8ef]',
    badgeText: 'text-[#4d2f45]',
    swatch: '#6d4563',
  },
};

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Returns local calendar date as YYYY-MM-DD (avoids UTC day-boundary drift). */
export function getLocalDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCalendarDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const local = new Date(y, m - 1, d);
  return local.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
