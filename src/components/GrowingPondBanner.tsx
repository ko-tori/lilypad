import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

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
  const { theme } = useTheme();
  const isDark = theme === 'dark';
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
        }, 2300);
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
    setTimeout(() => setMainJumping(false), 860);
  };

  const jumpFriendFrog = () => {
    if (friendJumping) return;
    setFriendJumping(true);
    setTimeout(() => setFriendJumping(false), 860);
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

  // Day vs. Moonlit Pond palette
  const waterFill = isDark ? '#1B3B3A' : '#C4E2D3';
  const waterInner = isDark ? '#25504E' : '#93C4AB';
  const rippleStroke = isDark ? '#A7E3D7' : '#FFFFFF';
  const reedColor = isDark ? '#3F785B' : '#4E8B67';
  const reedHead = isDark ? '#7E5A38' : '#7D5534';
  const grassFill = isDark ? '#2F5E45' : '#65A37B';

  return (
    <div className="lp-pond-banner flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#d4e5da] bg-gradient-to-r from-[#eaf4ee] via-[#f2f8f4] to-[#f8f5eb] p-3.5 sm:px-5">
      {/* Living Animated SVG Pond */}
      <svg
        width="200"
        height="82"
        viewBox="0 0 192 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 select-none overflow-visible ${gusting ? 'pond-gust' : ''}`}
        aria-label={`Pond milestone: ${currentStage.name}`}
      >
        {/* Stage 365+: Subtle golden sky arc */}
        {effectiveDays >= 365 && (
          <path
            d="M22 26C50 2 142 2 170 26"
            stroke="#E8BE5B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="4 4"
            className="pond-glow-slow"
          />
        )}

        {/* Stage 14+: Sun (light mode) or Crescent Moon (Moonlit Pond dark mode) */}
        {effectiveDays >= 14 && (
          isDark ? (
            <g className="pond-glow-slow">
              <circle cx="164" cy="18" r="14" fill="#DDEEF5" opacity="0.16" />
              <path
                d="M167 10.5C162 11 158.5 15 159.2 20C159.8 24.4 163.8 27.3 168 26.8C164.4 25.4 162.8 21.8 163.4 18C163.9 14.8 165.3 12.2 167 10.5Z"
                fill="#F7EFC7"
              />
            </g>
          ) : (
            <g className="pond-glow-slow">
              <circle cx="164" cy="19" r="9.5" fill="#F8D87C" opacity="0.72" />
              <circle cx="164" cy="19" r="15.5" fill="#F8D87C" opacity="0.3" />
            </g>
          )
        )}

        {/* Stage 200+: Miniature wooden bridge anchored on grassy bank tufts */}
        {effectiveDays >= 200 && (
          <g opacity="0.92">
            <path
              d="M122 30C134 17 152 17 164 30"
              stroke="#8C6239"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M126 27C136 17 150 17 160 27"
              stroke="#B58352"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="132" y1="22.5" x2="132" y2="28.5" stroke="#8C6239" strokeWidth="1.4" />
            <line x1="143" y1="19.5" x2="143" y2="27.5" stroke="#8C6239" strokeWidth="1.4" />
            <line x1="154" y1="22.5" x2="154" y2="28.5" stroke="#8C6239" strokeWidth="1.4" />
            {/* Grassy bank anchors at both bridge feet */}
            <ellipse cx="122" cy="30.5" rx="7" ry="3.2" fill={grassFill} />
            <ellipse cx="164" cy="30.5" rx="7.5" ry="3.2" fill={grassFill} />
          </g>
        )}

        {/* Stage 3+: Soft swaying shoreline reeds / cattails on back-right bank */}
        {effectiveDays >= 3 && (
          <g className="pond-gust-layer pond-gust-sway" style={{ transformOrigin: '176px 36px' }}>
            <g className="pond-willow-2" opacity="0.88">
              <path d="M174 37Q175 26 172 19" stroke={reedColor} strokeWidth="1.4" strokeLinecap="round" fill="none" />
              <ellipse cx="172.3" cy="21" rx="1.6" ry="3.4" transform="rotate(-10 172.3 21)" fill={reedHead} />
              <path d="M179 38Q181 28 183 22" stroke={reedColor} strokeWidth="1.3" strokeLinecap="round" fill="none" />
              <path d="M170 37Q167 30 165 26" stroke={reedColor} strokeWidth="1.2" strokeLinecap="round" fill="none" />
            </g>
          </g>
        )}

        {/* Organic Curved Pond Water Silhouette */}
        <path
          d="M12 46C10 31 28 24 58 25C86 26 108 22 140 24C168 26 184 34 182 48C180 63 158 72 122 72C90 72 64 74 36 70C18 67 13 58 12 46Z"
          fill={waterFill}
          opacity={isDark ? '0.95' : '0.82'}
        />
        <path
          d="M28 50C32 41 62 38 98 39C136 40 166 43 166 53C166 62 134 67 96 67C58 67 25 60 28 50Z"
          fill={waterInner}
          opacity={isDark ? '0.55' : '0.38'}
        />

        {/* Moonlit water shimmer reflection in dark mode */}
        {isDark && effectiveDays >= 14 && (
          <g className="pond-moon-shimmer">
            <line x1="154" y1="36" x2="170" y2="36" stroke="#F7EFC7" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="157" y1="40" x2="167" y2="40" stroke="#F7EFC7" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="159" y1="44" x2="165" y2="44" stroke="#F7EFC7" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        )}

        {/* Stage 100+: Smoothly swimming Orange Koi Fish */}
        {effectiveDays >= 100 && (
          <g className="pond-koi">
            <path
              d="M104 63C110 59.5 117.5 60.5 122 63C117.5 65.5 110 66.5 104 63Z"
              fill="#EE8649"
              stroke="#9C4B1F"
              strokeWidth="0.85"
            />
            <path
              d="M121 63L126.5 60.3L125.2 63L126.5 65.7L121 63Z"
              fill="#F6B06A"
              className="pond-koi-tail"
            />
            <circle cx="107.8" cy="62.4" r="0.8" fill="#1B362B" />
          </g>
        )}

        {/* Stage 200+: Second smaller Gold/White Koi Fish */}
        {effectiveDays >= 200 && (
          <g className="pond-koi-2">
            <path
              d="M66 43C70.5 40.3 76 41 79.5 43C76 45 70.5 45.7 66 43Z"
              fill="#FFF4D6"
              stroke="#C98A36"
              strokeWidth="0.8"
            />
            <ellipse cx="73" cy="43" rx="2.5" ry="1.3" fill="#F29E4C" />
            <path
              d="M79 43L83.5 41L82.5 43L83.5 45L79 43Z"
              fill="#F7C97E"
              className="pond-koi-tail"
            />
            <circle cx="69" cy="42.6" r="0.7" fill="#1B362B" />
          </g>
        )}

        {/* Stage 60+: Wooden Shepherd's Hook Post anchoring the Paper Lantern on the left bank */}
        {effectiveDays >= 60 && (
          <g>
            {/* Tiny grassy bank at post base */}
            <ellipse cx="14" cy="42" rx="6" ry="2.6" fill={grassFill} />
            {/* Curved dark-wood post */}
            <path
              d="M13 42V22C13 17 17 15 21 15C24 15 26 17 26 20"
              stroke="#6E4E2E"
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />
            {/* Swaying glowing paper lantern hung from the hook */}
            <g transform="translate(19 20)">
              <g className="pond-gust-layer pond-gust-lantern" style={{ transformOrigin: '7px 0px' }}>
                <g className="pond-lantern">
                  <circle
                    cx="7"
                    cy="11"
                    r={isDark ? 14 : 10}
                    fill="#FBE08C"
                    opacity={isDark ? 0.55 : 0.35}
                    className="pond-glow"
                  />
                  <line x1="7" y1="0" x2="7" y2="5" stroke="#7A5414" strokeWidth="1.2" />
                  <rect x="2.5" y="5" width="9" height="11" rx="3.8" fill="#FBE08C" stroke="#7A5414" strokeWidth="1.2" />
                  <line x1="4" y1="8.5" x2="10" y2="8.5" stroke="#D9A33A" strokeWidth="0.7" opacity="0.7" />
                  <line x1="4" y1="12.5" x2="10" y2="12.5" stroke="#D9A33A" strokeWidth="0.7" opacity="0.7" />
                </g>
              </g>
            </g>
          </g>
        )}

        {/* Stage 200+: Soft swaying weeping willow boughs framing the far-left edge cleanly */}
        {effectiveDays >= 200 && (
          <g className="pond-gust-layer pond-gust-sway" style={{ transformOrigin: '6px 4px' }}>
            <g className="pond-willow" opacity="0.86">
              <path d="M2 4C8 12 8 24 5 35" stroke="#4D8A66" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M8 2C13 10 13 20 10 29" stroke="#5FA079" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            <g className="pond-willow-2" opacity="0.8">
              <path d="M14 2C18 9 18 16 16 23" stroke="#75B58E" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* Dedicated Ripple Layer — synced with pad drift, always rendered UNDER all lily pads */}
        <g className="pond-gust-layer pond-gust-pads" pointerEvents="none">
          {effectiveDays >= 100 && (
            <g className="pond-pad-drift-3">
              <ellipse
                cx="34"
                cy="57"
                rx="16"
                ry="6.5"
                stroke={rippleStroke}
                strokeWidth="0.85"
                fill="none"
                className="pond-ripple-3"
              />
            </g>
          )}
          {effectiveDays >= 1 && (
            <g className="pond-pad-drift-1">
              <ellipse
                cx="78"
                cy="51"
                rx="30"
                ry="11.5"
                stroke={rippleStroke}
                strokeWidth="1"
                fill="none"
                className="pond-ripple-1"
              />
              {mainJumping && (
                <ellipse
                  cx="78"
                  cy="51"
                  rx="30"
                  ry="11.5"
                  stroke={rippleStroke}
                  strokeWidth="1.35"
                  fill="none"
                  className="pond-splash"
                />
              )}
            </g>
          )}
          {effectiveDays >= 7 && (
            <g className="pond-pad-drift-2">
              <ellipse
                cx="142"
                cy="54"
                rx="24"
                ry="9"
                stroke={rippleStroke}
                strokeWidth="0.95"
                fill="none"
                className="pond-ripple-2"
              />
              {friendJumping && (
                <ellipse
                  cx="142"
                  cy="54"
                  rx="24"
                  ry="9"
                  stroke={rippleStroke}
                  strokeWidth="1.25"
                  fill="none"
                  className="pond-splash"
                />
              )}
            </g>
          )}
        </g>

        {/* Drifting Lily Pads + Objects on them */}
        <g className="pond-gust-layer pond-gust-pads">
          {/* Stage 100+: Third small lily pad + Stage 365+ Celestial Lotus */}
          {effectiveDays >= 100 && (
            <g className="pond-pad-drift-3">
              <ellipse
                cx="34"
                cy="57"
                rx="15.5"
                ry="6.2"
                fill="#56A279"
                stroke="#214335"
                strokeWidth="1.4"
              />
              {effectiveDays >= 365 && (
                <g transform="translate(30 46)">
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

          {/* Main Lily Pad + Main Frog (jump + music note on click!) + Pink Lotus + Steaming Teacup */}
          <g className="pond-pad-drift-1">
            <path
              d="M48 51C48 43 62 39 78 39C94 39 108 43 108 51C108 58 94 62 78 62C62 62 48 58 48 51Z"
              fill="#4F9A72"
              stroke="#214335"
              strokeWidth="1.6"
            />
            <path d="M101 45L88 51" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />

            {/* Stage 1+: Main Frog Buddy */}
            {effectiveDays >= 1 && (
              <g
                onClick={jumpMainFrog}
                className={`pond-frog-clickable ${mainJumping ? 'pond-frog-jumping' : ''}`}
              >
                <ellipse cx="76" cy="40" rx="12" ry="9.5" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <ellipse cx="76" cy="42.5" rx="7.5" ry="5.5" fill="#E1F3E3" />
                <circle cx="70" cy="30" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <circle cx="82" cy="30" r="4.8" fill="#70B382" stroke="#214335" strokeWidth="1.6" />
                <circle cx="70" cy="30" r="2.4" fill="#FFF" />
                <circle cx="82" cy="30" r="2.4" fill="#FFF" />
                <circle cx="70.4" cy="30" r="1.4" fill="#1B362B" />
                <circle cx="81.6" cy="30" r="1.4" fill="#1B362B" />
                <ellipse cx="67" cy="37" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
                <ellipse cx="85" cy="37" rx="2.1" ry="1.2" fill="#F2A7A0" opacity="0.85" />
                <path d="M73 37.5C74.5 39 77.5 39 79 37.5" stroke="#214335" strokeWidth="1.4" strokeLinecap="round" />
                {effectiveDays >= 60 && (
                  <path
                    d="M71 24L73 19L76 22L79 19L81 24H71Z"
                    fill="#F5C95B"
                    stroke="#7A5414"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            )}

            {/* Floating music note when main frog jumps */}
            {mainJumping && (
              <g transform="translate(86 16)" className="pond-note" pointerEvents="none">
                <path
                  d="M4 9V2L9 0.5V7.5"
                  stroke={isDark ? '#FBE27D' : '#275340'}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <circle cx="2.5" cy="9.2" r="1.8" fill={isDark ? '#FBE27D' : '#275340'} />
                <circle cx="7.5" cy="7.8" r="1.8" fill={isDark ? '#FBE27D' : '#275340'} />
              </g>
            )}

            {/* Stage 3+: Gently swaying Pink Lotus */}
            {effectiveDays >= 3 && (
              <g transform="translate(95 38)">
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
              <g transform="translate(53 43)">
                <rect x="0" y="3" width="9" height="6" rx="2" fill="#FFFDF8" stroke="#214335" strokeWidth="1.2" />
                <path d="M9 4.5C11 4.5 11 7.5 9 7.5" stroke="#214335" strokeWidth="1.2" fill="none" />
                <path
                  d="M3 1.5C2.2 -0.5 4.2 -1.8 3.2 -3.8"
                  stroke={isDark ? '#CBE6DC' : '#9AB0A4'}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  className="pond-steam-1"
                />
                <path
                  d="M6.2 1.5C5.4 -0.5 7.4 -1.8 6.4 -3.8"
                  stroke={isDark ? '#CBE6DC' : '#9AB0A4'}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  fill="none"
                  className="pond-steam-2"
                />
              </g>
            )}
          </g>

          {/* Stage 7+: Second Lily Pad + Stage 30+ Expressive Twin Reader Frog + Tiny Open Book */}
          {effectiveDays >= 7 && (
            <g className="pond-pad-drift-2">
              <ellipse
                cx="142"
                cy="54"
                rx="24"
                ry="9"
                fill="#5DA880"
                stroke="#214335"
                strokeWidth="1.5"
              />
              {effectiveDays >= 30 && (
                <>
                  <g
                    transform="translate(131 32)"
                    onClick={jumpFriendFrog}
                    className="cursor-pointer"
                  >
                    <g className={`pond-frog-clickable ${friendJumping ? 'pond-frog-jumping' : ''}`}>
                      <ellipse cx="11" cy="17" rx="9.5" ry="7.5" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                      <ellipse cx="11" cy="19" rx="5.8" ry="4.2" fill="#E3F4E5" />
                      <circle cx="6.5" cy="9.5" r="3.8" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                      <circle cx="15.5" cy="9.5" r="3.8" fill="#7AC29A" stroke="#214335" strokeWidth="1.4" />
                      <circle cx="6.5" cy="9.5" r="1.9" fill="#FFFFFF" />
                      <circle cx="15.5" cy="9.5" r="1.9" fill="#FFFFFF" />
                      <circle cx="6.8" cy="9.6" r="1.1" fill="#1B362B" />
                      <circle cx="15.2" cy="9.6" r="1.1" fill="#1B362B" />
                      <ellipse cx="4.5" cy="15" rx="1.7" ry="1" fill="#F2A7A0" opacity="0.85" />
                      <ellipse cx="17.5" cy="15" rx="1.7" ry="1" fill="#F2A7A0" opacity="0.85" />
                      <path d="M8.5 15.2C9.8 16.5 12.2 16.5 13.5 15.2" stroke="#214335" strokeWidth="1.2" strokeLinecap="round" />
                    </g>
                  </g>
                  {/* Tiny open Bible resting on the pad in front of the twin reader frog */}
                  <g transform="translate(135 50)">
                    <path d="M7 2C4.5 0.5 2 0.5 0 1.5V7.5C2 6.5 4.5 6.5 7 8V2Z" fill="#FFFDF8" stroke="#214335" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M7 2C9.5 0.5 12 0.5 14 1.5V7.5C12 6.5 9.5 6.5 7 8V2Z" fill="#F7F1E2" stroke="#214335" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M7 7.5V10L8 9.2L9 10V7.5" fill="#E3B35A" />
                  </g>
                  {/* Floating music note when friend frog jumps */}
                  {friendJumping && (
                    <g transform="translate(152 24)" className="pond-note" pointerEvents="none">
                      <path
                        d="M3 8V1.5L7.5 0.5"
                        stroke={isDark ? '#FBE27D' : '#275340'}
                        strokeWidth="1.35"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                      <circle cx="1.8" cy="8.2" r="1.6" fill={isDark ? '#FBE27D' : '#275340'} />
                    </g>
                  )}
                </>
              )}
            </g>
          )}
        </g>

        {/* Stage 7+: Fluttering & darting Dragonfly */}
        {effectiveDays >= 7 && (
          <g className="pond-dragonfly">
            <g transform="translate(114 19)">
              <ellipse cx="4.5" cy="4" rx="5.5" ry="2" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" className="pond-wing-l" />
              <ellipse cx="11.5" cy="4" rx="5.5" ry="2" fill="#AEE6F2" stroke="#2D6D7A" strokeWidth="1" className="pond-wing-r" />
              <line x1="8" y1="3" x2="8" y2="12" stroke="#2D6D7A" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* Stage 30+: Dynamically glowing & drifting fireflies */}
        {effectiveDays >= 30 && (
          <>
            <circle cx="40" cy="28" r={isDark ? 2.6 : 2.2} fill="#FBE27D" className="pond-firefly-1" />
            <circle cx="162" cy="36" r={isDark ? 2.4 : 2.0} fill="#FBE27D" className="pond-firefly-2" />
            <circle cx="110" cy="14" r={isDark ? 2.2 : 1.8} fill="#FBE27D" className="pond-firefly-3" />
          </>
        )}

        {/* Extra year stars placed directly along the cubic Bézier sky arc M22 26 C50 2 142 2 170 26 */}
        {Array.from({ length: visibleExtraStars }).map((_, idx) => {
          const step = visibleExtraStars > 1 ? Math.min(0.13, 0.68 / (visibleExtraStars - 1)) : 0;
          const t =
            visibleExtraStars === 1
              ? 0.5
              : 0.5 + (idx - (visibleExtraStars - 1) / 2) * step;
          const u = 1 - t;
          const cx =
            u * u * u * 22 +
            3 * u * u * t * 50 +
            3 * u * t * t * 142 +
            t * t * t * 170;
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

        {/* Breeze streaks + drifting lotus petals during a wind gust */}
        {gusting && (
          <g pointerEvents="none">
            <g className="pond-breeze">
              <path d="M24 22Q56 18 86 22" stroke={rippleStroke} strokeWidth="1.3" strokeLinecap="round" fill="none" />
              <path d="M44 31Q76 28 110 31" stroke={rippleStroke} strokeWidth="1" strokeLinecap="round" fill="none" />
            </g>
            {effectiveDays >= 3 && (
              <>
                <ellipse cx="64" cy="24" rx="2.6" ry="1.4" fill="#F9C5BE" className="pond-petal-1" />
                <ellipse cx="86" cy="30" rx="2.2" ry="1.2" fill="#FCE0DB" className="pond-petal-2" />
                <ellipse cx="52" cy="36" rx="2.4" ry="1.3" fill="#F9C5BE" className="pond-petal-3" />
              </>
            )}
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
