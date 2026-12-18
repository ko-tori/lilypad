import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  Flame,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Trophy,
  Shuffle,
  SlidersHorizontal,
  ShieldCheck,
  Loader2,
  X,
} from 'lucide-react';
import { formatCalendarDate, getInitials } from '../lib/themes';
import type { GroupDailyStreaks, Topic } from '../types';
import { GrowingPondBanner } from './GrowingPondBanner';

export const DAILY_THEME_CATEGORIES: Array<{ label: string; themes: string[] }> = [
  {
    label: 'Grace & Identity',
    themes: [
      'Unmerited Favor',
      'Righteousness in Christ',
      'Finished Work',
      "Abba's Love",
      'No Condemnation',
      'Identity as Beloved',
      'Grace Over Sin',
      'New Covenant',
      'Christ in You',
      'Holy Communion',
    ],
  },
  {
    label: 'Peace, Healing & Provision',
    themes: [
      'Rest & Peace',
      "Shepherd's Care",
      'Divine Health',
      'Provision & Supply',
      'Protection & Psalm 91',
      'Joy & Hope',
      'Faith & Speaking Life',
      'Renewed Mind',
      'Seeing Jesus in Scripture',
      'Wisdom & Favor',
    ],
  },
  {
    label: 'Work, Rest & Money',
    themes: ['Work & Vocation', 'Rest & Sabbath', 'Money & Stewardship'],
  },
  {
    label: 'Relationships & Family',
    themes: [
      'Relationships & Marriage',
      'Friendship & Community',
      'Family & Parenting',
      'Forgiveness & Conflict',
    ],
  },
  {
    label: 'Apologetics & Hard Questions',
    themes: ['Apologetics & Evidence', 'Hard Questions & Doubt', 'Suffering & Lament'],
  },
  {
    label: 'Wisdom, Character & Mission',
    themes: [
      'Wisdom & Decisions',
      'Prayer & Listening',
      'Character & Integrity',
      'Leadership & Service',
      'Justice & Compassion',
      'Courage & Calling',
      'Creation & Wonder',
    ],
  },
];

export function DailyStudyCard({
  groupId,
  dailyTopic,
  streaks,
  currentUserId,
  selectedThemes,
  onSwapTopic,
  onSaveThemes,
  onRestoreStreak,
}: {
  groupId: string;
  dailyTopic: Topic;
  streaks: GroupDailyStreaks | null;
  currentUserId?: string;
  selectedThemes: string[];
  onSwapTopic?: () => Promise<void>;
  onSaveThemes?: (themes: string[]) => Promise<void>;
  onRestoreStreak?: (dateIso: string) => Promise<void>;
}) {
  const [swapping, setSwapping] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [streakCelebrate, setStreakCelebrate] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [draftThemes, setDraftThemes] = useState<string[]>(selectedThemes);
  const [savingThemes, setSavingThemes] = useState(false);

  const myStreak = streaks?.members.find((m) => m.user_id === currentUserId);
  const groupCurrent = streaks?.group_current_streak ?? 0;
  const groupLongest = streaks?.group_longest_streak ?? 0;
  const groupActiveToday = streaks?.group_active_today ?? false;
  const myCurrent = myStreak?.current_streak ?? 0;
  const myCompletedToday = myStreak?.completed_today ?? false;
  const totalMembers = streaks?.members.length ?? 0;
  const respondedTodayCount = streaks?.today_responder_ids.length ?? 0;

  const restoresUsed = streaks?.my_restores_used_this_month ?? 0;
  const restoresLimit = streaks?.my_restores_limit ?? 2;
  const restoresLeft = Math.max(0, restoresLimit - restoresUsed);
  const canRestoreDate = streaks?.my_can_restore_date || null;

  const handleSwap = async () => {
    if (!onSwapTopic || swapping) return;
    setSwapping(true);
    try {
      await onSwapTopic();
    } finally {
      setSwapping(false);
    }
  };

  const handleRestore = async () => {
    if (!onRestoreStreak || !canRestoreDate || restoring) return;
    setRestoring(true);
    try {
      await onRestoreStreak(canRestoreDate);
      setStreakCelebrate(true);
      window.setTimeout(() => setStreakCelebrate(false), 1000);
    } finally {
      setRestoring(false);
    }
  };

  const toggleCategory = (catThemes: string[]) => {
    const allIn = catThemes.every((t) => draftThemes.includes(t));
    if (allIn) {
      setDraftThemes((prev) => prev.filter((t) => !catThemes.includes(t)));
    } else {
      setDraftThemes((prev) => Array.from(new Set([...prev, ...catThemes])));
    }
  };

  const handleApplyThemes = async () => {
    if (!onSaveThemes) return;
    setSavingThemes(true);
    try {
      await onSaveThemes(draftThemes);
      setThemesOpen(false);
    } finally {
      setSavingThemes(false);
    }
  };

  return (
    <section className="lp-daily-card overflow-hidden rounded-2xl sm:rounded-3xl border border-[#cde0d3] bg-gradient-to-br from-[#f4faf6] via-[#fbfaf7] to-[#f8f3e7] shadow-2xs">
      {/* Top ribbon with date, controls & streak counters */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-[#dfebe3] bg-[#edf6f0]/80 px-3.5 py-2.5 sm:px-6 sm:py-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#275340] text-[#f9e7be]">
            <Sun className="h-4 w-4" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1f4736]">
              Today&apos;s Daily Study
            </span>
            {dailyTopic.daily_date && (
              <span className="text-xs font-medium text-[#5c7266]">
                · {formatCalendarDate(dailyTopic.daily_date)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Group Streak Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              groupActiveToday
                ? 'border-[#b9dbc4] bg-[#e2f2e7] text-[#1d4633]'
                : 'border-[#e4d5b3] bg-[#fef7e6] text-[#7c5616]'
            }`}
            title={`Group longest streak: ${groupLongest} ${groupLongest === 1 ? 'day' : 'days'}`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                groupCurrent > 0 ? 'text-[#d96b27] fill-[#f29d4b]' : 'text-[#9aa79f]'
              }`}
            />
            <span>
              Group: {groupCurrent} {groupCurrent === 1 ? 'day' : 'days'}
            </span>
            {groupActiveToday && <CheckCircle2 className="h-3.5 w-3.5 text-[#2c7a52]" />}
          </div>

          {/* Individual Streak Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
              myCompletedToday
                ? 'border-[#b9dbc4] bg-white text-[#1d4633]'
                : 'border-[#dfd8c8] bg-white text-[#4f6157]'
            } ${streakCelebrate ? 'lp-streak-glow lp-pop' : ''}`}
            title={`Your best streak: ${myStreak?.longest_streak ?? 0}d · Grace Shields left this month: ${restoresLeft}/${restoresLimit}`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                myCurrent > 0 ? 'text-[#d96b27] fill-[#f29d4b]' : 'text-[#9aa79f]'
              }`}
            />
            <span>
              You: {myCurrent} {myCurrent === 1 ? 'day' : 'days'}
            </span>
            {myCompletedToday && <CheckCircle2 className="h-3.5 w-3.5 text-[#2c7a52]" />}
          </div>

          {/* Daily Pool Controls */}
          {onSwapTopic && respondedTodayCount === 0 && (
            <button
              type="button"
              onClick={handleSwap}
              disabled={swapping}
              className="inline-flex items-center gap-1 rounded-full border border-[#cde0d3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#275340] hover:bg-[#e7f2eb] disabled:opacity-50 transition-colors cursor-pointer"
              title="Pick a different daily topic from the pool"
            >
              {swapping ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Shuffle className="h-3 w-3" />
              )}
              <span>Swap</span>
            </button>
          )}

          {onSaveThemes && (
            <button
              type="button"
              onClick={() => {
                setDraftThemes(selectedThemes);
                setThemesOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                themesOpen || selectedThemes.length > 0
                  ? 'border-[#316950] bg-[#e2f2e7] text-[#1d4633]'
                  : 'border-[#cde0d3] bg-white text-[#275340] hover:bg-[#e7f2eb]'
              }`}
              title="Choose which themes appear in this group's daily pool"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>
                Themes{selectedThemes.length > 0 ? ` (${selectedThemes.length})` : ''}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Theme filter panel */}
      {themesOpen && (
        <div className="border-b border-[#dfebe3] bg-white/90 px-5 py-4 sm:px-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1f4736]">
                Daily Pool Theme Preferences
              </p>
              <p className="text-[11px] text-[#5c7266]">
                Choose categories to focus on, or leave all unselected to draw from all 500 topics.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setThemesOpen(false)}
              className="rounded-lg p-1 text-[#64756c] hover:bg-[#ece7dc] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {DAILY_THEME_CATEGORIES.map((cat) => {
              const active = cat.themes.every((t) => draftThemes.includes(t));
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => toggleCategory(cat.themes)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#275340] bg-[#275340] text-white'
                      : 'border-[#d6cfc0] bg-[#fbfaf7] text-[#3f5248] hover:bg-[#edf5ef]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setDraftThemes([])}
              className="text-xs font-medium text-[#5c6e64] hover:text-[#1b362b] hover:underline cursor-pointer"
            >
              Reset to All 500 Topics
            </button>
            <button
              type="button"
              disabled={savingThemes}
              onClick={handleApplyThemes}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
            >
              {savingThemes && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Preferences
            </button>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-3.5 sm:p-6 space-y-2.5 sm:space-y-5">
        {/* Restore Personal Streak banner (when eligible) */}
        {canRestoreDate && onRestoreStreak && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e6cc8f] bg-[#fef8e8] px-4 py-3 text-xs text-[#6f4e14]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#b78122]" />
              <span>
                Missed <strong>{formatCalendarDate(canRestoreDate)}</strong>? Use a monthly{' '}
                <strong>Grace Shield</strong> ({restoresLeft}/{restoresLimit} left) to restore your
                personal streak!
              </span>
            </div>
            <button
              type="button"
              onClick={handleRestore}
              disabled={restoring}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#275340] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1e4233] disabled:opacity-60 cursor-pointer"
            >
              {restoring ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              Restore My Streak
            </button>
          </div>
        )}

        {/* Topic Title & CTA (cross-fades smoothly when swapped) */}
        <div
          key={dailyTopic.daily_pool_id || dailyTopic.id}
          className="lp-swap-in flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4"
        >
          <div className="space-y-1 sm:space-y-2.5 min-w-0 flex-1">
            {dailyTopic.passages && dailyTopic.passages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {dailyTopic.passages.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e3efe7] px-3 py-0.5 text-xs font-semibold text-[#1f4736]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#316950]" />
                    {p.reference} ({p.translation})
                  </span>
                ))}
              </div>
            )}

            <Link
              to={`/groups/${groupId}/topics/${dailyTopic.id}`}
              className="block font-scripture text-xl sm:text-[1.7rem] font-semibold text-[#1b362b] hover:text-[#2a6249] transition-colors leading-snug"
            >
              {dailyTopic.title}
            </Link>

            {dailyTopic.passages?.[0]?.text ? (
              <p className="font-scripture italic text-sm sm:text-[0.98rem] text-[#354b40] line-clamp-2 leading-relaxed">
                “{dailyTopic.passages[0].text}”
              </p>
            ) : dailyTopic.body ? (
              <p className="text-sm text-[#4a5d53] line-clamp-2 leading-relaxed">
                {dailyTopic.body
                  .replace(/^##\s+.*$/gm, '')
                  .replace(/[*_`>-]/g, '')
                  .trim()}
              </p>
            ) : null}
          </div>

          <Link
            to={`/groups/${groupId}/topics/${dailyTopic.id}`}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#275340] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1e4233] transition-colors shadow-xs"
          >
            <span>{myCompletedToday ? 'View Reflections' : 'Reflect Today'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Growing Pond Milestones */}
        <GrowingPondBanner streakDays={groupCurrent} longestDays={groupLongest} />

        {/* Footer: participation + individual member streaks strip */}
        <div className="border-t border-[#e5dfd2] pt-3 sm:pt-4 space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5d6e65]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 font-medium text-[#2c3f35]">
                <MessageSquare className="h-3.5 w-3.5 text-[#316950]" />
                {respondedTodayCount} of {totalMembers}{' '}
                {totalMembers === 1 ? 'member' : 'members'} reflected today
              </span>
              {groupLongest > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[#6b7b72]">
                  <Trophy className="h-3.5 w-3.5 text-[#b5873a]" />
                  Group best: {groupLongest}d
                </span>
              )}
              <span
                className="hidden md:inline-flex items-center gap-1 text-[#6b7b72]"
                title="Personal Grace Shields let you restore a missed streak day (2 per month)"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#438466]" />
                {restoresLeft}/{restoresLimit} shields
              </span>
            </div>
            {!groupActiveToday && (
              <span className="text-[11px] text-[#7c5a1e]">
                Respond today to save this study &amp; grow the streak
              </span>
            )}
          </div>

          {streaks && streaks.members.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {streaks.members.map((m) => (
                <div
                  key={m.user_id}
                  className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs ${
                    m.completed_today
                      ? 'border-[#bfd9c8] bg-[#edf7f0] text-[#1d4432]'
                      : 'border-[#e4ddd0] bg-white/80 text-[#54655c]'
                  }`}
                  title={`${m.display_name}: ${m.current_streak}d current streak · ${m.longest_streak}d best · ${m.total_days} total days`}
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                    style={{ backgroundColor: m.avatar_color || '#3d7a5e' }}
                  >
                    {getInitials(m.display_name)}
                  </span>
                  <span className="font-medium max-w-[110px] truncate">
                    {m.display_name}
                    {m.user_id === currentUserId ? ' (you)' : ''}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-semibold">
                    <Flame
                      className={`h-3 w-3 ${
                        m.current_streak > 0
                          ? 'text-[#d96b27] fill-[#f29d4b]'
                          : 'text-[#b5beb8]'
                      }`}
                    />
                    {m.current_streak}d
                  </span>
                  {m.completed_today && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2c7a52]" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
