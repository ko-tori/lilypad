import { Link } from 'react-router-dom';
import {
  Sun,
  Flame,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Trophy,
} from 'lucide-react';
import { formatCalendarDate, getInitials } from '../lib/themes';
import type { GroupDailyStreaks, Topic } from '../types';

export function DailyStudyCard({
  groupId,
  dailyTopic,
  streaks,
  currentUserId,
}: {
  groupId: string;
  dailyTopic: Topic;
  streaks: GroupDailyStreaks | null;
  currentUserId?: string;
}) {
  const myStreak = streaks?.members.find((m) => m.user_id === currentUserId);
  const groupCurrent = streaks?.group_current_streak ?? 0;
  const groupLongest = streaks?.group_longest_streak ?? 0;
  const groupActiveToday = streaks?.group_active_today ?? false;
  const myCurrent = myStreak?.current_streak ?? 0;
  const myCompletedToday = myStreak?.completed_today ?? false;
  const totalMembers = streaks?.members.length ?? 0;
  const respondedTodayCount = streaks?.today_responder_ids.length ?? 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-[#cde0d3] bg-gradient-to-br from-[#f4faf6] via-[#fbfaf7] to-[#f8f3e7] shadow-2xs">
      {/* Top ribbon with date & streak counters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dfebe3] bg-[#edf6f0]/80 px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#275340] text-[#f9e7be]">
            <Sun className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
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
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              myCompletedToday
                ? 'border-[#b9dbc4] bg-white text-[#1d4633]'
                : 'border-[#dfd8c8] bg-white text-[#4f6157]'
            }`}
            title={`Your best streak: ${myStreak?.longest_streak ?? 0} days`}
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
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0 flex-1">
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
              className="block font-scripture text-2xl sm:text-[1.7rem] font-semibold text-[#1b362b] hover:text-[#2a6249] transition-colors leading-snug"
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

        {/* Footer: participation + individual member streaks strip */}
        <div className="border-t border-[#e5dfd2] pt-4 space-y-3">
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
