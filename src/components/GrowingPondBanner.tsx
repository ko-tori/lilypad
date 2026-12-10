import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface PondStage {
  minDays: number;
  name: string;
}

const POND_STAGES: PondStage[] = [
  { minDays: 0, name: 'Still Pond' },
  { minDays: 1, name: 'First Ripples' },
  { minDays: 3, name: 'Lotus Bloom' },
  { minDays: 7, name: 'Dragonfly Visit' },
  { minDays: 14, name: 'Tea by the Water' },
  { minDays: 30, name: 'Twin Readers' },
  { minDays: 60, name: 'Sanctuary Garden' },
  { minDays: 100, name: 'Koi Waters' },
  { minDays: 200, name: 'Willow & Bridge' },
  { minDays: 365, name: 'Year of Grace' },
];

export function GrowingPondBanner({
  streakDays,
  longestDays,
}: {
  streakDays: number;
  longestDays: number;
}) {
  const effectiveDays = Math.max(streakDays, longestDays);
  const [mainJumping, setMainJumping] = useState(false);
  const [friendJumping, setFriendJumping] = useState(false);
  const [gusting, setGusting] = useState(false);

  // Occasional gentle gust of wind every ~10-15 seconds
  useEffect(() => {
    let gustTimeout: ReturnType<typeof setTimeout>;
    let nextTimeout: ReturnType<typeof setTimeout>;

    const scheduleGust = () => {
      const delay = 9000 + Math.random() * 6000;
      nextTimeout = setTimeout(() => {
        setGusting(true);
        gustTimeout = setTimeout(() => {
          setGusting(false);
          scheduleGust();
        }, 2200);
      }, delay);
    };

    scheduleGust();
    return () => {
      clearTimeout(gustTimeout);
      clearTimeout(nextTimeout);
    };
  }, []);

  const jumpMainFrog = () => {
    if (mainJumping) return;
    setMainJumping(true);
    setTimeout(() => setMainJumping(false), 680);
  };

  const jumpFriendFrog = () => {
    if (friendJumping) return;
    setFriendJumping(true);
    setTimeout(() => setFriendJumping(false), 680);
  };

  let stageIndex = 0;
  for (let i = POND_STAGES.length - 1; i >= 0; i--) {
    if (effectiveDays >= POND_STAGES[i].minDays) {
      stageIndex = i;
      break;
    }
  }

  const currentStage = POND_STAGES[stageIndex];
  const nextStage = POND_STAGES[stageIndex + 1] || null;
  const completedYears = Math.floor(effectiveDays / 365);
  const extraYears = Math.max(0, completedYears - 1);
  const nextYearNumber = completedYears + 1;
  const nextYearDays = nextYearNumber * 365;

  const progressPct = nextStage
    ? Math.min(
        100,
        Math.round(
          ((effectiveDays - currentStage.minDays) /
            Math.max(1, nextStage.minDays - currentStage.minDays)) *
            100
        )
      )
    : Math.min(
        100,
        Math.round(((effectiveDays - completedYears * 365) / 365) * 100)
      );

  const visibleExtraStars = Math.min(extraYears, 6);

  return (
    <div className="lp-pond-banner flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#d4e5da] bg-gradient-to-r from-[#eaf4ee] via-[#f2f8f4] to-[#f8f5eb] p-3.5 sm:px-5">
      {/* Living Animated SVG Pond */}
      <svg
        width="192"
        height="80"
        viewBox="0 0 184 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 select-none overflow-visible ${gusting ? 'pond-gust' : ''}`}
        aria-label={`Pond milestone: ${currentStage.name}`}
      >
        {/* Stage 365+: Subtle golden sky arc */}
        {effectiveDays >= 365 && (
          <path
            d="M20 26C48 2 136 2 164 26"
            stroke="#E8BE5B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="4 4"
            className="pond-glow-slow"
          />
        )}

        {/* Stage 200+: Miniature wooden bridge in background */}
        {effectiveDays >= 200 && (
          <g opacity="0.9">
            <path
              d="M118 28C130 16 148 16 160 28"
              stroke="#8C6239"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M122 25C132 16 146 16 156 25"
              stroke="#B58352"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="128" y1="21" x2="128" y2="27" stroke="#8C6239" strokeWidth="1.4" />
            <line x1="139" y1="18" x2="139" y2="26" stroke="#8C6239" strokeWidth="1.4" />
            <line x1="150" y1="21" x2="150" y2="27" stroke="#8C6239" strokeWidth="1.4" />
          </g>
        )}

        {/* Pond water */}
        <rect x="4" y="18" width="176" height="54" rx="27" fill="#CBE4D7" opacity="0.72" />
        <ellipse cx="92" cy="52" rx="76" ry="16" fill="#9AC7B0" opacity="0.35" />

        {/* Stage 100+: Graceful Koi Fish swimming slowly beneath the water */}
        {effectiveDays >= 100 && (
          <g className="pond-koi" opacity="0.88">
            <path
              d="M96 62C102 58 110 59 115 62C110 65 102 66 96 62Z"
              fill="#EE8649"
              stroke="#9C4B1F"
              strokeWidth="0.9"
            />
            <path
              d="M114 62L120 59.2L118.6 62L120 64.8L114 62Z"
              fill="#F6B06A"
              className="pond-koi-tail"
            />
            <circle cx="100" cy="61.5" r="0.8" fill="#1B362B" />
          </g>
        )}

        {/* Stage 14+: warm breathing sunbeams */}
        {effectiveDays >= 14 && (
          <g className="pond-glow-slow">
            <circle cx="158" cy="20" r="9.5" fill="#F8D87C" opacity="0.7" />
            <circle cx="158" cy="20" r="15.5" fill="#F8D87C" opacity="0.32" />
          </g>
        )}

        {/* Stage 200+: Soft swaying weeping willow boughs on the left */}
        {effectiveDays >= 200 && (
          <g className="pond-gust-layer pond-gust-sway" style={{ transformOrigin: '14px 6px' }}>
            <g className="pond-willow" opacity="0.86">
              <path d="M8 6C14 14 14 26 11 38" stroke="#4D8A66" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M15 4C21 13 21 24 18 35" stroke="#5FA079" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            <g className="pond-willow-2" opacity="0.82">
              <path d="M22 6C26 14 26 22 24 30" stroke="#75B58E" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* Drifting Lily Pads + Ripples radiating from them (none at 0d) */}
        <g className="pond-gust-layer pond-gust-pads">
          {/* Stage 100+: Third small lily pad + Stage 365+ Celestial Lotus */}
          {effectiveDays >= 100 && (
            <g className="pond-pad-drift-3">
              <ellipse
                cx="30"
                cy="55"
                rx="17"
                ry="7"
                stroke="#FFFFFF"
                strokeWidth="0.85"
                fill="none"
                className="pond-ripple-3"
              />
              <ellipse
                cx="30"
                cy="55"
                rx="16"
                ry="6.5"
                fill="#56A279"
                stroke="#214335"
                strokeWidth="1.4"
              />
              {effectiveDays >= 365 && (
                <g transform="translate(26 44)">
                  <g className="pond-lotus-sway">
                    <ellipse cx="0" cy="5" rx="3.5" ry="5.5" transform="rotate(-28 0 5)" fill="#FFF8DC" stroke="#8C6B23" strokeWidth="1.1" />
                    <ellipse cx="7" cy="5" rx="3.5" ry="5.5" transform="rotate(28 7 5)" fill="#FFF8DC" stroke="#8C6B23" strokeWidth="1.1" />
                    <ellipse cx="3.5" cy="3" rx="3.3" ry="6" fill="#FFFFFF" stroke="#8C6B23" strokeWidth="1.1" />
                    <circle cx="3.5" cy="5.5" r="1.8" fill="#F5C95B" />
                  </g>
                </g>
              )}
            </g>
          )}

          {/* Main Lily Pad + Main Frog (jump on click!) + Pink Lotus + Steaming Teacup */}
          <g className="pond-pad-drift-1">
            {effectiveDays >= 1 && (
              <ellipse
                cx="72"
                cy="50"
                rx="30"
                ry="11.5"
                stroke="#FFFFFF"
                strokeWidth="1"
                fill="none"
                className="pond-ripple-1"
              />
            )}
            {mainJumping && (
              <ellipse
                cx="72"
                cy="50"
                rx="30"
                ry="11.5"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                fill="none"
                className="pond-splash"
              />
            )}
            <path
              d="M42 50C42 42 56 38 72 38C88 38 102 42 102 50C102 57 88 61 72 61C56 61 42 57 42 50Z"
              fill="#4F9A72"
              stroke="#214335"
              strokeWidth="1.6"
            />
            <path d="M95 44L82 50" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />

            {/* Stage 1+: Main Frog Buddy — jumps when clicked! */}
            {effectiveDays >= 1 && (
              <g
                onClick={jumpMainFrog}
                className={`pond-frog-clickable ${mainJumping ? 'pond-frog-jumping' : ''}`}
              >
                <title>Click to make the frog jump!</title>
                <ellipse cx="70" cy="39" rx="12" ry="9.5" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <ellipse cx="70" cy="41.5" rx="7.5" ry="5.5" fill="#E1F3E3" />
                <circle cx="64" cy="29" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <circle cx="76" cy="29" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <circle cx="64" cy="29" r="2.4" fill="#FFF" />
                <circle cx="76" cy="29" r="2.4" fill="#FFF" />
                <circle cx="64.4" cy="29" r="1.4" fill="#1B362B" />
                <circle cx="75.6" cy="29" r="1.4" fill="#1B362B" />
                <ellipse cx="61" cy="36" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
                <ellipse cx="79" cy="36" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
                <path d="M67 36.5C68.5 38 71.5 38 73 36.5" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />
                {effectiveDays >= 60 && (
                  <path
                    d="M65 23L67 18L70 21L73 18L75 23H65Z"
                    fill="#F5C95B"
                    stroke="#7A5414"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            )}

            {/* Stage 3+: Gently swaying Pink Lotus */}
            {effectiveDays >= 3 && (
              <g transform="translate(89 37)">
                <g className="pond-lotus-sway">
                  <ellipse cx="0" cy="5" rx="4" ry="6" transform="rotate(-28 0 5)" fill="#F9D5CE" stroke="#214335" strokeWidth="1.2" />
                  <ellipse cx="8" cy="5" rx="4" ry="6" transform="rotate(28 8 5)" fill="#F9D5CE" stroke="#214335" strokeWidth="1.2" />
                  <ellipse cx="4" cy="3" rx="3.8" ry="6.5" fill="#FFF2EE" stroke="#214335" strokeWidth="1.2" />
                  <circle cx="4" cy="6" r="2" fill="#F2C864" />
                </g>
              </g>
            )}

            {/* Stage 14+: Cozy teacup with rising steam */}
            {effectiveDays >= 14 && (
              <g transform="translate(47 42)">
                <rect x="0" y="3" width="9" height="6" rx="2" fill="#FFFDF8" stroke="#214335" strokeWidth="1.2" />
                <path d="M9 4.5C11 4.5 11 7.5 9 7.5" stroke="#214335" strokeWidth="1.2" fill="none" />
                <path
                  d="M3 1.5C2.2 -0.5 4.2 -1.8 3.2 -3.8"
                  stroke="#9AB0A4"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  className="pond-steam-1"
                />
                <path
                  d="M6.2 1.5C5.4 -0.5 7.4 -1.8 6.4 -3.8"
                  stroke="#9AB0A4"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  className="pond-steam-2"
                />
              </g>
            )}
          </g>

          {/* Stage 7+: Second Lily Pad + Stage 30+ Second Frog (also jumps on click!) */}
          {effectiveDays >= 7 && (
            <g className="pond-pad-drift-2">
              <ellipse
                cx="134"
                cy="53"
                rx="24"
                ry="9"
                stroke="#FFFFFF"
                strokeWidth="0.95"
                fill="none"
                className="pond-ripple-2"
              />
              {friendJumping && (
                <ellipse
                  cx="134"
                  cy="53"
                  rx="24"
                  ry="9"
                  stroke="#FFFFFF"
                  strokeWidth="1.25"
                  fill="none"
                  className="pond-splash"
                />
              )}
              <ellipse
                cx="134"
                cy="53"
                rx="24"
                ry="9"
                fill="#5DA880"
                stroke="#214335"
                strokeWidth="1.5"
              />
              {effectiveDays >= 30 && (
                <g
                  transform="translate(121 31)"
                  onClick={jumpFriendFrog}
                  className="cursor-pointer"
                >
                  <title>Click to make the frog friend jump!</title>
                  <g className={`pond-frog-clickable ${friendJumping ? 'pond-frog-jumping' : ''}`}>
                    <ellipse cx="12" cy="18" rx="9" ry="7" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                    <circle cx="8" cy="10" r="3.5" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                    <circle cx="16" cy="10" r="3.5" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                    <circle cx="8" cy="10" r="1.4" fill="#1B362B" />
                    <circle cx="16" cy="10" r="1.4" fill="#1B362B" />
                  </g>
                </g>
              )}
            </g>
          )}
        </g>

        {/* Stage 7+: Fluttering & darting Dragonfly */}
        {effectiveDays >= 7 && (
          <g className="pond-dragonfly">
            <g transform="translate(108 18)">
              <ellipse cx="4.5" cy="4" rx="5.5" ry="2" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" className="pond-wing-l" />
              <ellipse cx="11.5" cy="4" rx="5.5" ry="2" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" className="pond-wing-r" />
              <line x1="8" y1="3" x2="8" y2="12" stroke="#2D6D7A" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* Stage 30+: Dynamically glowing & drifting fireflies */}
        {effectiveDays >= 30 && (
          <>
            <circle cx="34" cy="27" r="2.3" fill="#FBE27D" className="pond-firefly-1" />
            <circle cx="155" cy="36" r="2.1" fill="#FBE27D" className="pond-firefly-2" />
            <circle cx="104" cy="14" r="1.9" fill="#FBE27D" className="pond-firefly-3" />
          </>
        )}

        {/* Stage 60+: Swaying glowing paper lantern */}
        {effectiveDays >= 60 && (
          <g transform="translate(18 28)">
            <g className="pond-gust-layer pond-gust-lantern" style={{ transformOrigin: '7px 0px' }}>
              <g className="pond-lantern">
                <circle cx="7" cy="10" r="10" fill="#FBE08C" opacity="0.35" className="pond-glow" />
                <rect x="2" y="4" width="10" height="12" rx="4" fill="#FBE08C" stroke="#7A5414" strokeWidth="1.3" />
                <line x1="7" y1="0" x2="7" y2="4" stroke="#7A5414" strokeWidth="1.3" />
              </g>
            </g>
          </g>
        )}

        {/* Extra year stars placed directly along the cubic Bézier sky arc M20 26 C48 2 136 2 164 26 */}
        {Array.from({ length: visibleExtraStars }).map((_, idx) => {
          const step = visibleExtraStars > 1 ? Math.min(0.13, 0.68 / (visibleExtraStars - 1)) : 0;
          const t =
            visibleExtraStars === 1
              ? 0.5
              : 0.5 + (idx - (visibleExtraStars - 1) / 2) * step;
          const u = 1 - t;
          const cx =
            u * u * u * 20 +
            3 * u * u * t * 48 +
            3 * u * t * t * 136 +
            t * t * t * 164;
          const cy =
            u * u * u * 26 +
            3 * u * u * t * 2 +
            3 * u * t * t * 2 +
            t * t * t * 26;
          return (
            <path
              key={idx}
              d={`M${cx.toFixed(1)} ${(cy - 3.5).toFixed(1)} L${(cx + 1.1).toFixed(1)} ${(cy - 1.1).toFixed(1)} L${(cx + 3.5).toFixed(1)} ${cy.toFixed(1)} L${(cx + 1.1).toFixed(1)} ${(cy + 1.1).toFixed(1)} L${cx.toFixed(1)} ${(cy + 3.5).toFixed(1)} L${(cx - 1.1).toFixed(1)} ${(cy + 1.1).toFixed(1)} L${(cx - 3.5).toFixed(1)} ${cy.toFixed(1)} L${(cx - 1.1).toFixed(1)} ${(cy - 1.1).toFixed(1)} Z`}
              fill="#F5C95B"
              stroke="#8C6B23"
              strokeWidth="0.6"
              className="pond-star"
              style={{ animationDelay: `${idx * 0.45}s` }}
            />
          );
        })}

        {/* Subtle visual breeze streak during a wind gust */}
        {gusting && (
          <g className="pond-breeze" pointerEvents="none">
            <path d="M22 22Q54 18 82 22" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            <path d="M40 30Q72 27 104 30" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" fill="none" />
          </g>
        )}
      </svg>

      <div className="flex-1 min-w-0 w-full space-y-1.5 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#234a38]">
              Pond Milestone · {currentStage.name}
            </span>
            {completedYears >= 1 && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-[#e3c678] bg-[#fef6dd] px-2 py-0.5 text-[11px] font-bold text-[#7a5414]"
                title={`${completedYears} full ${completedYears === 1 ? 'year' : 'years'} of daily study`}
              >
                <Sparkles className="h-3 w-3 text-[#c99224]" />
                {completedYears === 1 ? 'Year 1' : `Year ${completedYears}`}
                {extraYears > 0 && (
                  <span className="ml-0.5 text-[10px]">
                    {'★'.repeat(Math.min(extraYears, 5))}
                    {extraYears > 5 ? `+${extraYears - 5}` : ''}
                  </span>
                )}
              </span>
            )}
          </div>

          {nextStage ? (
            <span className="text-[11px] font-medium text-[#5c7266]">
              Next: <strong>{nextStage.name}</strong> ({nextStage.minDays}d)
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-[#7c5a1e]">
              Next: <strong>Year {nextYearNumber} Star</strong> ({nextYearDays}d)
            </span>
          )}
        </div>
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
