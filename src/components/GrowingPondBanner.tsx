interface PondStage {
  minDays: number;
  name: string;
  caption: string;
}

const POND_STAGES: PondStage[] = [
  { minDays: 0, name: 'Still Pond', caption: 'Reflect today to invite your first frog onto the pad' },
  { minDays: 1, name: 'First Ripples', caption: 'A friendly frog has arrived on the lily pad!' },
  { minDays: 3, name: 'Lotus Bloom', caption: 'A soft pink lotus blossom has opened on your pond' },
  { minDays: 7, name: 'Dragonfly Visit', caption: 'A dragonfly and second lily pad joined your 7-day pond' },
  { minDays: 14, name: 'Tea by the Water', caption: 'Two weeks strong — warm tea and golden ripples' },
  { minDays: 30, name: 'Twin Readers', caption: '30-day milestone! Two frogs reading Scripture under fireflies' },
  { minDays: 60, name: 'Sanctuary Garden', caption: '60+ days! A glowing lantern lights your thriving pond garden' },
];

export function GrowingPondBanner({
  streakDays,
  longestDays,
}: {
  streakDays: number;
  longestDays: number;
}) {
  const effectiveDays = Math.max(streakDays, longestDays);

  let stageIndex = 0;
  for (let i = POND_STAGES.length - 1; i >= 0; i--) {
    if (effectiveDays >= POND_STAGES[i].minDays) {
      stageIndex = i;
      break;
    }
  }

  const currentStage = POND_STAGES[stageIndex];
  const nextStage = POND_STAGES[stageIndex + 1] || null;
  const progressPct = nextStage
    ? Math.min(
        100,
        Math.round(
          ((effectiveDays - currentStage.minDays) /
            Math.max(1, nextStage.minDays - currentStage.minDays)) *
            100
        )
      )
    : 100;

  return (
    <div className="lp-pond-banner flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#d4e5da] bg-gradient-to-r from-[#eaf4ee] via-[#f2f8f4] to-[#f8f5eb] p-3.5 sm:px-5">
      {/* Illustrated SVG Pond that blooms with milestones */}
      <svg
        width="172"
        height="72"
        viewBox="0 0 172 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 select-none"
        aria-label={`Pond milestone: ${currentStage.name}`}
      >
        {/* Pond water */}
        <rect x="2" y="14" width="168" height="54" rx="27" fill="#CBE4D7" opacity="0.7" />
        <ellipse cx="86" cy="48" rx="72" ry="16" fill="#9AC7B0" opacity="0.35" />

        {/* Stage 14+: subtle warm sunbeams */}
        {effectiveDays >= 14 && (
          <g opacity="0.45">
            <circle cx="148" cy="18" r="10" fill="#F8D87C" />
            <circle cx="148" cy="18" r="16" fill="#F8D87C" opacity="0.35" />
          </g>
        )}

        {/* Main lily pad (always present) */}
        <path
          d="M36 47C36 39 50 35 66 35C82 35 96 39 96 47C96 54 82 58 66 58C50 58 36 54 36 47Z"
          fill="#4F9A72"
          stroke="#214335"
          strokeWidth="1.6"
        />
        <path d="M89 41L76 47" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />

        {/* Stage 7+: second lily pad */}
        {effectiveDays >= 7 && (
          <ellipse
            cx="124"
            cy="50"
            rx="24"
            ry="9"
            fill="#5DA880"
            stroke="#214335"
            strokeWidth="1.5"
          />
        )}

        {/* Stage 1+: Main Frog Buddy */}
        {effectiveDays >= 1 && (
          <g className="frog-bob">
            <ellipse cx="64" cy="36" rx="12" ry="9.5" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
            <ellipse cx="64" cy="38.5" rx="7.5" ry="5.5" fill="#E1F3E3" />
            <circle cx="58" cy="26" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
            <circle cx="70" cy="26" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
            <circle cx="58" cy="26" r="2.4" fill="#FFF" />
            <circle cx="70" cy="26" r="2.4" fill="#FFF" />
            <circle cx="58.4" cy="26" r="1.4" fill="#1B362B" />
            <circle cx="69.6" cy="26" r="1.4" fill="#1B362B" />
            <ellipse cx="55" cy="33" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
            <ellipse cx="73" cy="33" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
            <path d="M61 33.5C62.5 35 65.5 35 67 33.5" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />
            {/* Stage 60+: tiny golden crown */}
            {effectiveDays >= 60 && (
              <path
                d="M59 20L61 15L64 18L67 15L69 20H59Z"
                fill="#F5C95B"
                stroke="#7A5414"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}

        {/* Stage 3+: Blooming Lotus */}
        {effectiveDays >= 3 && (
          <g transform="translate(83 34)">
            <ellipse cx="0" cy="5" rx="4" ry="6" transform="rotate(-28 0 5)" fill="#F9D5CE" stroke="#214335" strokeWidth="1.2" />
            <ellipse cx="8" cy="5" rx="4" ry="6" transform="rotate(28 8 5)" fill="#F9D5CE" stroke="#214335" strokeWidth="1.2" />
            <ellipse cx="4" cy="3" rx="3.8" ry="6.5" fill="#FFF2EE" stroke="#214335" strokeWidth="1.2" />
            <circle cx="4" cy="6" r="2" fill="#F2C864" />
          </g>
        )}

        {/* Stage 7+: Dragonfly */}
        {effectiveDays >= 7 && (
          <g transform="translate(104 16)">
            <ellipse cx="5" cy="4" rx="5.5" ry="2" transform="rotate(-18 5 4)" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" />
            <ellipse cx="11" cy="4" rx="5.5" ry="2" transform="rotate(18 11 4)" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" />
            <line x1="8" y1="3" x2="8" y2="12" stroke="#2D6D7A" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {/* Stage 14+: Cozy teacup on the pad */}
        {effectiveDays >= 14 && (
          <g transform="translate(41 39)">
            <rect x="0" y="3" width="9" height="6" rx="2" fill="#FFFDF8" stroke="#214335" strokeWidth="1.2" />
            <path d="M9 4.5C11 4.5 11 7.5 9 7.5" stroke="#214335" strokeWidth="1.2" fill="none" />
            <path d="M3 1C3 0 4 0 4 1M6 1C6 0 7 0 7 1" stroke="#9AB0A4" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}

        {/* Stage 30+: Second little frog friend + fireflies */}
        {effectiveDays >= 30 && (
          <>
            <g transform="translate(111 28)">
              <ellipse cx="12" cy="18" rx="9" ry="7" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
              <circle cx="8" cy="10" r="3.5" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
              <circle cx="16" cy="10" r="3.5" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
              <circle cx="8" cy="10" r="1.4" fill="#1B362B" />
              <circle cx="16" cy="10" r="1.4" fill="#1B362B" />
            </g>
            <circle cx="28" cy="24" r="2.2" fill="#FBE27D" />
            <circle cx="145" cy="34" r="2" fill="#FBE27D" />
            <circle cx="98" cy="12" r="1.8" fill="#FBE27D" />
          </>
        )}

        {/* Stage 60+: Glowing lantern */}
        {effectiveDays >= 60 && (
          <g transform="translate(14 26)">
            <rect x="2" y="4" width="10" height="12" rx="4" fill="#FBE08C" stroke="#7A5414" strokeWidth="1.3" />
            <line x1="7" y1="0" x2="7" y2="4" stroke="#7A5414" strokeWidth="1.3" />
          </g>
        )}
      </svg>

      <div className="flex-1 min-w-0 w-full space-y-1.5 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#234a38]">
            Pond Milestone · {currentStage.name}
          </span>
          {nextStage ? (
            <span className="text-[11px] font-medium text-[#5c7266]">
              Next: <strong>{nextStage.name}</strong> ({nextStage.minDays}d)
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-[#7c5a1e]">
              Max Pond Bloom Unlocked!
            </span>
          )}
        </div>
        <p className="text-xs text-[#4b6055]">{currentStage.caption}</p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#d8e7de]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#316950] to-[#68a586] transition-all duration-500"
            style={{ width: `${Math.max(progressPct, effectiveDays > 0 ? 12 : 4)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
