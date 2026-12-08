import React from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
  Clock,
  DollarSign,
  MapPin,
  Award,
  Settings,
  Star,
  User,
  Wrench,
} from 'lucide-react';

interface AjMascotProps {
  variant?: 'avatar' | 'stage' | 'hero';
  mood?: 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';
  heroTheme?: 'key_details' | 'contract' | 'profile';
  onClick?: () => void;
}

export const AjMascot: React.FC<AjMascotProps> = ({
  variant = 'stage',
  mood = 'idle',
  heroTheme = 'key_details',
  onClick,
}) => {
  const isListening = mood === 'listening';
  const isSpeaking = mood === 'speaking';
  const isThinking = mood === 'thinking';

  if (variant === 'avatar') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="AJ Assistant Avatar"
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-2 ring-white/40 transition-transform active:scale-95"
      >
        {isListening && (
          <span className="aj-pulse-ring absolute inset-0 rounded-full border-2 border-white/80" />
        )}
        <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true">
          <defs>
            <linearGradient id="ajHeadGradSm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#65D6D2" />
              <stop offset="100%" stopColor="#1B8DA3" />
            </linearGradient>
            <linearGradient id="ajRainbowSm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2CD4D9" />
              <stop offset="33%" stopColor="#6E7BF2" />
              <stop offset="66%" stopColor="#F059A8" />
              <stop offset="100%" stopColor="#F5B841" />
            </linearGradient>
          </defs>
          {/* Antenna */}
          <line x1="32" y1="6" x2="32" y2="13" stroke="#2D9FB2" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="5.5" r="2.8" fill="#4BC7C9" />
          {/* Head */}
          <rect x="13" y="13" width="38" height="27" rx="13.5" fill="url(#ajHeadGradSm)" />
          {/* Visor */}
          <rect x="18.5" y="18.5" width="27" height="16" rx="8" fill="#0B2E48" />
          {/* Happy Eyes */}
          {isListening ? (
            <>
              <circle cx="26" cy="26" r="2.3" fill="#63F2EB" />
              <circle cx="38" cy="26" r="2.3" fill="#63F2EB" />
            </>
          ) : (
            <>
              <path d="M23.5 26.5 Q26 23.5 28.5 26.5" fill="none" stroke="#63F2EB" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M35.5 26.5 Q38 23.5 40.5 26.5" fill="none" stroke="#63F2EB" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          {/* Smile */}
          <path d="M29.5 30.2 Q32 32.5 34.5 30.2" fill="none" stroke="#63F2EB" strokeWidth="1.8" strokeLinecap="round" />
          {/* Rainbow AJ Core */}
          <circle cx="32" cy="50" r="9.5" fill="url(#ajRainbowSm)" />
          <polygon
            points="32,42.5 38.5,46.2 38.5,53.8 32,57.5 25.5,53.8 25.5,46.2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
          <text
            x="32"
            y="52.6"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.8"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            AJ
          </text>
        </svg>
      </button>
    );
  }

  const floatingCards =
    heroTheme === 'contract'
      ? [
          { Icon: DollarSign, pos: 'top-1 left-2 sm:left-6', delay: '0s' },
          { Icon: CalendarClock, pos: 'top-1 right-2 sm:right-6', delay: '0.4s' },
          { Icon: MapPin, pos: 'top-20 -left-2 sm:left-0', delay: '0.8s' },
          { Icon: CheckSquare, pos: 'top-20 -right-2 sm:right-0', delay: '1.1s' },
          { Icon: Clock, pos: 'bottom-2 left-1 sm:left-4', delay: '0.6s' },
          { Icon: Building2, pos: 'bottom-2 right-1 sm:right-4', delay: '1.4s' },
        ]
      : [
          { Icon: User, pos: 'top-1 left-2 sm:left-6', delay: '0s' },
          { Icon: Star, pos: 'top-1 right-2 sm:right-6', delay: '0.4s' },
          { Icon: Briefcase, pos: 'top-20 -left-2 sm:left-0', delay: '0.8s' },
          { Icon: Settings, pos: 'top-20 -right-2 sm:right-0', delay: '1.1s' },
          { Icon: Award, pos: 'bottom-2 left-1 sm:left-4', delay: '0.6s' },
          { Icon: Wrench, pos: 'bottom-2 right-1 sm:right-4', delay: '1.4s' },
        ];

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {variant === 'hero' && (
        <div className="relative flex h-60 w-72 items-center justify-center sm:w-80">
          {floatingCards.map(({ Icon, pos, delay }, idx) => (
            <div
              key={idx}
              style={{ animationDelay: delay }}
              className={`aj-float absolute ${pos} flex h-12 w-16 flex-col justify-between rounded-xl border border-white/25 bg-white/15 p-2 shadow-sm backdrop-blur-sm`}
            >
              <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-white/95" />
                <div className="h-1 w-6 rounded-full bg-white/60" />
              </div>
              <div className="space-y-1">
                <div className="h-1 w-10 rounded-full bg-white/40" />
                <div className="h-1 w-7 rounded-full bg-white/30" />
              </div>
            </div>
          ))}
          <AjBotSvg isListening={isListening} isSpeaking={isSpeaking} isThinking={isThinking} size="lg" />
        </div>
      )}

      {variant === 'stage' && (
        <div className="relative flex items-center justify-center py-2">
          {isListening && (
            <>
              <span className="aj-pulse-ring absolute h-28 w-28 rounded-full border-2 border-white/60" />
              <span
                style={{ animationDelay: '0.6s' }}
                className="aj-pulse-ring absolute h-28 w-28 rounded-full border border-cyan-200/50"
              />
            </>
          )}
          {isSpeaking && (
            <span className="absolute h-24 w-24 rounded-full bg-cyan-300/20 blur-md transition-opacity" />
          )}
          <button
            type="button"
            onClick={onClick}
            className="group relative cursor-pointer rounded-full p-2 focus-visible:outline-2 focus-visible:outline-white"
            aria-label={isSpeaking ? 'Tap to interrupt AJ' : 'AJ Assistant Orb'}
          >
            <AjBotSvg isListening={isListening} isSpeaking={isSpeaking} isThinking={isThinking} size="md" />
          </button>
        </div>
      )}
    </div>
  );
};

const AjBotSvg: React.FC<{
  isListening: boolean;
  isSpeaking: boolean;
  isThinking: boolean;
  size: 'md' | 'lg';
}> = ({ isListening, isSpeaking, isThinking, size }) => {
  const cls = size === 'lg' ? 'h-44 w-44 aj-float' : 'h-24 w-24';
  return (
    <svg viewBox="0 0 120 130" className={cls} aria-hidden="true">
      <defs>
        <radialGradient id="ajBodyGlow" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#8EEAE4" />
          <stop offset="55%" stopColor="#3BB8C3" />
          <stop offset="100%" stopColor="#14738D" />
        </radialGradient>
        <linearGradient id="ajVisor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#08243A" />
          <stop offset="100%" stopColor="#0E4466" />
        </linearGradient>
        <linearGradient id="ajCoreRainbow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#26E2D8" />
          <stop offset="30%" stopColor="#5D7BFF" />
          <stop offset="65%" stopColor="#E654AA" />
          <stop offset="100%" stopColor="#F5BD41" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="60" cy="122" rx="22" ry="4.5" fill="rgba(5, 34, 54, 0.28)" />

      {/* Antenna */}
      <line x1="60" y1="12" x2="60" y2="25" stroke="#5ED5D4" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="10" r="5" fill={isListening ? '#9CFBF5' : '#65DCD9'} />

      {/* Floating arms */}
      <path d="M23 73 C14 78, 13 94, 21 96 C26 97, 29 86, 28 77 Z" fill="url(#ajBodyGlow)" opacity="0.92" />
      <path d="M97 73 C106 78, 107 94, 99 96 C94 97, 91 86, 92 77 Z" fill="url(#ajBodyGlow)" opacity="0.92" />

      {/* Rounded robot head */}
      <rect x="24" y="24" width="72" height="50" rx="25" fill="url(#ajBodyGlow)" />
      <rect x="25.5" y="25.5" width="69" height="47" rx="23.5" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />

      {/* Dark Visor */}
      <rect x="33" y="34" width="54" height="31" rx="15.5" fill="url(#ajVisor)" />

      {/* Eyes */}
      {isThinking ? (
        <>
          <circle cx="48" cy="49" r="3" fill="#63F2EB" opacity="0.7" />
          <circle cx="60" cy="49" r="3" fill="#63F2EB" />
          <circle cx="72" cy="49" r="3" fill="#63F2EB" opacity="0.7" />
        </>
      ) : isListening ? (
        <>
          <circle cx="48" cy="48" r="4.2" fill="#7BFBF4" />
          <circle cx="72" cy="48" r="4.2" fill="#7BFBF4" />
          <path d="M54 56 Q60 60 66 56" fill="none" stroke="#7BFBF4" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M42 49 Q48 42 54 49" fill="none" stroke="#7BFBF4" strokeWidth="4" strokeLinecap="round" />
          <path d="M66 49 Q72 42 78 49" fill="none" stroke="#7BFBF4" strokeWidth="4" strokeLinecap="round" />
          {isSpeaking ? (
            <ellipse cx="60" cy="57" rx="5.5" ry="4" fill="#7BFBF4" />
          ) : (
            <path d="M55 55.5 Q60 60.5 65 55.5" fill="#7BFBF4" />
          )}
        </>
      )}

      {/* Glowing Rainbow AJ Hexagon Core */}
      <circle cx="60" cy="96" r="19" fill="rgba(255,255,255,0.22)" />
      <circle cx="60" cy="96" r="15.5" fill="url(#ajCoreRainbow)" />
      <polygon
        points="60,84 70.5,90 70.5,102 60,108 49.5,102 49.5,90"
        fill="rgba(11, 56, 84, 0.28)"
        stroke="#FFFFFF"
        strokeWidth="2.2"
      />
      <text
        x="60"
        y="100.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        AJ
      </text>
    </svg>
  );
};
