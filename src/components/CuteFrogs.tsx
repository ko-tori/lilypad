import { useState } from 'react';

/**
 * A cute little frog peeking over the top edge of a card, with rosy cheeks and tiny hands.
 */
export function PeekingFrog({ className = '' }: { className?: string }) {
  const [ribbit, setRibbit] = useState(false);

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#438466] ${className}`}
      onClick={() => {
        setRibbit(true);
        setTimeout(() => setRibbit(false), 1400);
      }}
      role="button"
      tabIndex={0}
      aria-label="Cute peeking frog"
      title="Boop the frog!"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          setRibbit(true);
          setTimeout(() => setRibbit(false), 1400);
        }
      }}
    >
      {ribbit && (
        <span className="absolute -top-7 rounded-full border border-[#cde0d4] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#275340] shadow-xs animate-bounce">
          ribbit!
        </span>
      )}
      <svg
        width="88"
        height="48"
        viewBox="0 0 88 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
      >
        {/* Eye bumps */}
        <circle cx="27" cy="17" r="11" fill="#68A87A" stroke="#214335" strokeWidth="2.2" />
        <circle cx="61" cy="17" r="11" fill="#68A87A" stroke="#214335" strokeWidth="2.2" />
        {/* Head */}
        <path
          d="M14 44C14 27 25 18 44 18C63 18 74 27 74 44H14Z"
          fill="#68A87A"
          stroke="#214335"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Soft belly/chin highlight */}
        <path d="M26 44C28 36 35 33 44 33C53 33 60 36 62 44H26Z" fill="#DDF0DF" />
        {/* Eyes */}
        <circle cx="27" cy="16.5" r="6" fill="#FFFFFF" />
        <circle cx="61" cy="16.5" r="6" fill="#FFFFFF" />
        <circle cx="28" cy="16.5" r="3.4" fill="#1B362B" />
        <circle cx="60" cy="16.5" r="3.4" fill="#1B362B" />
        {/* Eye sparkles */}
        <circle cx="29.3" cy="15" r="1.3" fill="#FFFFFF" />
        <circle cx="61.3" cy="15" r="1.3" fill="#FFFFFF" />
        {/* Rosy cheeks */}
        <ellipse cx="22" cy="31" rx="4.5" ry="2.6" fill="#F2A7A0" opacity="0.75" />
        <ellipse cx="66" cy="31" rx="4.5" ry="2.6" fill="#F2A7A0" opacity="0.75" />
        {/* Sweet smile */}
        <path
          d="M36 30.5C38.5 33.8 49.5 33.8 52 30.5"
          stroke="#214335"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Tiny paws gripping the edge */}
        <ellipse cx="19" cy="43" rx="6.5" ry="3.8" fill="#5B9B6D" stroke="#214335" strokeWidth="2" />
        <ellipse cx="69" cy="43" rx="6.5" ry="3.8" fill="#5B9B6D" stroke="#214335" strokeWidth="2" />
      </svg>
    </div>
  );
}

/**
 * A cozy frog sitting on a lily pad reading a tiny open book/Scripture.
 */
export function ReadingFrog({
  size = 112,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.85)}
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`frog-bob select-none ${className}`}
      aria-hidden="true"
    >
      {/* Water ripple */}
      <ellipse cx="70" cy="105" rx="58" ry="10" fill="#99C6AE" opacity="0.28" />
      {/* Lily pad */}
      <path
        d="M16 96C16 83 40 76 70 76C100 76 124 83 124 96C124 107 100 112 70 112C43 112 20 107 16 96Z"
        fill="#4D946E"
        stroke="#214335"
        strokeWidth="2.2"
      />
      {/* Lily pad notch */}
      <path d="M108 84L88 94L118 96" fill="#F6F4EE" opacity="0.18" />
      <path d="M108 84L88 94" stroke="#214335" strokeWidth="2" strokeLinecap="round" />
      {/* Little lotus blossom on pad */}
      <g transform="translate(103 74)">
        <ellipse cx="0" cy="4" rx="5" ry="7" transform="rotate(-25 0 4)" fill="#F9DFD8" stroke="#214335" strokeWidth="1.5" />
        <ellipse cx="7" cy="4" rx="5" ry="7" transform="rotate(25 7 4)" fill="#F9DFD8" stroke="#214335" strokeWidth="1.5" />
        <ellipse cx="3.5" cy="2" rx="4.5" ry="7.5" fill="#FFF3EE" stroke="#214335" strokeWidth="1.5" />
        <circle cx="3.5" cy="6" r="2.2" fill="#F2C864" />
      </g>

      {/* Frog body */}
      <ellipse cx="68" cy="70" rx="28" ry="24" fill="#68A87A" stroke="#214335" strokeWidth="2.2" />
      {/* Belly */}
      <ellipse cx="68" cy="75" rx="18" ry="15" fill="#DDF0DF" />
      {/* Feet tucked on pad */}
      <ellipse cx="44" cy="89" rx="10" ry="5" fill="#5A9A6C" stroke="#214335" strokeWidth="2" />
      <ellipse cx="92" cy="89" rx="10" ry="5" fill="#5A9A6C" stroke="#214335" strokeWidth="2" />

      {/* Eye bumps */}
      <circle cx="52" cy="44" r="10.5" fill="#68A87A" stroke="#214335" strokeWidth="2.2" />
      <circle cx="84" cy="44" r="10.5" fill="#68A87A" stroke="#214335" strokeWidth="2.2" />
      {/* Head top cover */}
      <path d="M44 54C46 44 56 40 68 40C80 40 90 44 92 54" fill="#68A87A" />
      {/* Eyes looking gently down at the book */}
      <circle cx="52" cy="44" r="5.6" fill="#FFFFFF" />
      <circle cx="84" cy="44" r="5.6" fill="#FFFFFF" />
      <circle cx="53" cy="45.8" r="3.1" fill="#1B362B" />
      <circle cx="83" cy="45.8" r="3.1" fill="#1B362B" />
      <circle cx="54.2" cy="44.3" r="1.2" fill="#FFFFFF" />
      <circle cx="84.2" cy="44.3" r="1.2" fill="#FFFFFF" />

      {/* Rosy cheeks */}
      <ellipse cx="48" cy="56" rx="4.2" ry="2.4" fill="#F2A7A0" opacity="0.8" />
      <ellipse cx="88" cy="56" rx="4.2" ry="2.4" fill="#F2A7A0" opacity="0.8" />
      {/* Happy smile */}
      <path
        d="M62 56C64.5 58.8 71.5 58.8 74 56"
        stroke="#214335"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Open tiny book held in front */}
      <g transform="translate(47 64)">
        {/* Left page */}
        <path
          d="M21 5C14 1 6 1 1 4V22C6 19 14 19 21 23V5Z"
          fill="#FFFDF8"
          stroke="#214335"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Right page */}
        <path
          d="M21 5C28 1 36 1 41 4V22C36 19 28 19 21 23V5Z"
          fill="#F9F4E8"
          stroke="#214335"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Tiny text lines */}
        <path d="M6 9H16M6 13H16M6 17H13" stroke="#8FA899" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M26 9H36M26 13H36M26 17H33" stroke="#8FA899" strokeWidth="1.4" strokeLinecap="round" />
        {/* Gold bookmark ribbon */}
        <path d="M21 22V27L23.5 25.5L26 27V22" fill="#E3B35A" />
      </g>

      {/* Little paws holding the book */}
      <circle cx="48" cy="77" r="4.5" fill="#68A87A" stroke="#214335" strokeWidth="1.9" />
      <circle cx="88" cy="77" r="4.5" fill="#68A87A" stroke="#214335" strokeWidth="1.9" />
    </svg>
  );
}

/**
 * A tiny interactive frog sitting on a lily pad — hops & says "ribbit!" when clicked.
 */
export function PondFrogBuddy({
  size = 44,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const [hopping, setHopping] = useState(false);

  const triggerHop = () => {
    setHopping(true);
    setTimeout(() => setHopping(false), 900);
  };

  return (
    <button
      type="button"
      onClick={triggerHop}
      className={`group relative inline-flex items-center justify-center rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#438466] ${className}`}
      title="Say hi to the pond frog!"
      aria-label="Interactive pond frog"
    >
      {hopping && (
        <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#cde0d4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#275340] shadow-xs">
          ribbit!
        </span>
      )}
      <svg
        width={size}
        height={Math.round(size * 0.85)}
        viewBox="0 0 64 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`transition-transform duration-300 ${
          hopping ? 'frog-hop' : 'group-hover:-translate-y-0.5'
        }`}
      >
        {/* Lily pad */}
        <ellipse cx="32" cy="45" rx="26" ry="6.5" fill="#59A079" stroke="#214335" strokeWidth="1.8" />
        {/* Frog body */}
        <ellipse cx="32" cy="33" rx="15" ry="12" fill="#74B586" stroke="#214335" strokeWidth="1.8" />
        <ellipse cx="32" cy="36" rx="9" ry="7" fill="#E1F3E3" />
        {/* Eyes */}
        <circle cx="24" cy="20" r="6" fill="#74B586" stroke="#214335" strokeWidth="1.8" />
        <circle cx="40" cy="20" r="6" fill="#74B586" stroke="#214335" strokeWidth="1.8" />
        <circle cx="24" cy="20" r="3.2" fill="#FFFFFF" />
        <circle cx="40" cy="20" r="3.2" fill="#FFFFFF" />
        <circle cx="24.6" cy="20" r="1.8" fill="#1B362B" />
        <circle cx="39.4" cy="20" r="1.8" fill="#1B362B" />
        {/* Cheeks */}
        <ellipse cx="21" cy="29" rx="2.6" ry="1.5" fill="#F2A7A0" opacity="0.85" />
        <ellipse cx="43" cy="29" rx="2.6" ry="1.5" fill="#F2A7A0" opacity="0.85" />
        {/* Smile */}
        <path
          d="M28 29.5C29.8 31.5 34.2 31.5 36 29.5"
          stroke="#214335"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
