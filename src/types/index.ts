export interface Profile {
  id: string;
  display_name: string;
  email: string | null;
  avatar_color: string;
  bio: string;
  notify_enabled?: boolean;
  notify_new_topics?: boolean;
  notify_replies?: boolean;
  notify_daily_study?: boolean;
  notify_daily_time?: string;
  notify_timezone?: string;
  created_at: string;
  updated_at: string;
}

export type TopicType = 'discussion' | 'sharing' | 'question' | 'prayer';

export interface AppNotification {
  id: string;
  user_id: string;
  group_id: string;
  topic_id: string | null;
  actor_id: string | null;
  kind: 'new_topic' | 'new_reply' | 'direct_reply' | 'daily_study';
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export type CoverTheme = 'sage' | 'pond' | 'amber' | 'slate' | 'plum' | 'moss';

export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  cover_theme: CoverTheme;
  invite_code: string;
  daily_themes?: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  profile?: Profile;
}

export interface GroupInvitation {
  id: string;
  group_id: string;
  invited_email: string;
  invited_by: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  created_at: string;
}

export interface PendingInvitation {
  invitation_id: string;
  group_id: string;
  group_name: string;
  group_description: string;
  cover_theme: CoverTheme;
  inviter_name: string;
  created_at: string;
}

export interface InvitePreview {
  id: string;
  name: string;
  description: string;
  cover_theme: CoverTheme;
  member_count: number;
}

export interface PassageVerse {
  verse: number;
  text: string;
}

export interface PassageAttachment {
  id: string;
  reference: string;
  book: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  translation: string;
  translationName?: string;
  text: string;
  verses?: PassageVerse[];
}

export interface MediaAttachment {
  id: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  caption: string;
  storagePath?: string;
}

export interface LinkAttachment {
  id: string;
  url: string;
  title: string;
  description: string;
}

export interface Topic {
  id: string;
  group_id: string;
  author_id: string;
  title: string;
  topic_type?: TopicType;
  body: string;
  passages: PassageAttachment[];
  media: MediaAttachment[];
  links: LinkAttachment[];
  is_pinned: boolean;
  daily_pool_id?: string | null;
  daily_date?: string | null;
  created_at: string;
  updated_at: string;
  author?: Profile;
  reply_count?: number;
}

export interface MemberStreak {
  user_id: string;
  display_name: string;
  avatar_color: string;
  current_streak: number;
  longest_streak: number;
  total_days: number;
  completed_today: boolean;
}

export interface GroupDailyStreaks {
  group_current_streak: number;
  group_longest_streak: number;
  group_active_today: boolean;
  group_total_days: number;
  today_responder_ids: string[];
  members: MemberStreak[];
  my_restores_used_this_month?: number;
  my_restores_limit?: number;
  my_can_restore_date?: string | null;
}

export interface TopicBookmark {
  id: string;
  user_id: string;
  topic_id: string;
  group_id: string;
  created_at: string;
}

export interface GroupTag {
  id: string;
  group_id: string;
  name: string;
  color: string;
  created_by: string | null;
  created_at: string;
}

export interface TopicReply {
  id: string;
  topic_id: string;
  group_id: string;
  author_id: string;
  parent_reply_id: string | null;
  body: string;
  passage: PassageAttachment | null;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export type ReactionType = 'amen' | 'insight' | 'heart' | 'pray' | 'laugh';

export interface TopicReaction {
  id: string;
  topic_id: string;
  group_id: string;
  user_id: string;
  emoji: ReactionType;
  created_at: string;
}

export interface ReplyReaction {
  id: string;
  reply_id: string;
  topic_id: string;
  group_id: string;
  user_id: string;
  emoji: ReactionType;
  created_at: string;
}
