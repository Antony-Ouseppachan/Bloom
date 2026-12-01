import { motion, useReducedMotion } from 'motion/react';
import type { BwGender } from '@/store/useBeBodywiseStore';

interface Avatar3DProps {
  variant: BwGender;
  selected?: boolean;
  size?: number;
}

const PALETTES: Record<
  BwGender,
  {
    orbTop: string;
    orbBottom: string;
    skinLight: string;
    skinDark: string;
    hairLight: string;
    hairDark: string;
    shirtLight: string;
    shirtDark: string;
    cheek: string;
  }
> = {
  female: {
    orbTop: '#d7f3e3',
    orbBottom: '#8ad8ae',
    skinLight: '#fde0c8',
    skinDark: '#eab58f',
    hairLight: '#3f2c27',
    hairDark: '#231613',
    shirtLight: '#2f855a',
    shirtDark: '#1b5538',
    cheek: '#f48c8c'
  },
  male: {
    orbTop: '#dbeafe',
    orbBottom: '#93c5fd',
    skinLight: '#f8d7be',
    skinDark: '#dfa67f',
    hairLight: '#283244',
    hairDark: '#151b26',
    shirtLight: '#215794',
    shirtDark: '#123359',
    cheek: '#ee9a8d'
  },
  'non-binary': {
    orbTop: '#ede9fe',
    orbBottom: '#c4b5fd',
    skinLight: '#fce2ce',
    skinDark: '#e4b38e',
    hairLight: '#3b2e4a',
    hairDark: '#21182c',
    shirtLight: '#4f7a65',
    shirtDark: '#2e4e3f',
    cheek: '#f094a7'
  }
};

export function Avatar3D({ variant, selected = false, size = 92 }: Avatar3DProps) {
  const reduced = useReducedMotion();
  const p = PALETTES[variant];
  const uid = `av3d-${variant}`;

  return (
    <motion.div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size, perspective: 500 }}
      animate={
        reduced
          ? undefined
          : {
              y: selected ? [-2, -6, -2] : [0, -3.5, 0],
              rotateY: selected ? [-4, 4, -4] : [0, 0, 0]
            }
      }
      transition={{
        duration: selected ? 2.8 : 3.6,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      whileHover={reduced ? undefined : { scale: 1.07, rotateX: 5, rotateY: -6 }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="overflow-visible drop-shadow-[0_12px_20px_rgba(16,40,28,0.16)]"
      >
        <defs>
          <radialGradient id={`${uid}-orb`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={p.orbTop} />
            <stop offset="100%" stopColor={p.orbBottom} />
          </radialGradient>
          <radialGradient id={`${uid}-skin`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={p.skinLight} />
            <stop offset="100%" stopColor={p.skinDark} />
          </radialGradient>
          <linearGradient id={`${uid}-hair`} x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor={p.hairLight} />
            <stop offset="100%" stopColor={p.hairDark} />
          </linearGradient>
          <linearGradient id={`${uid}-shirt`} x1="30%" y1="0%" x2="70%" y2="100%">
            <stop offset="0%" stopColor={p.shirtLight} />
            <stop offset="100%" stopColor={p.shirtDark} />
          </linearGradient>
          <clipPath id={`${uid}-clip`}>
            <circle cx="60" cy="60" r="52" />
          </clipPath>
        </defs>

        {/* 3D Clay Backdrop Sphere */}
        <circle cx="60" cy="60" r="52" fill={`url(#${uid}-orb)`} />
        {/* Specular rim highlight */}
        <ellipse
          cx="43"
          cy="30"
          rx="18"
          ry="9"
          transform="rotate(-24 43 30)"
          fill="white"
          fillOpacity="0.38"
        />

        <g clipPath={`url(#${uid}-clip)`}>
          {/* Back hair layer for female / non-binary */}
          {variant === 'female' && (
            <path
              d="M32 54 C30 82, 34 102, 42 108 L78 108 C86 102, 90 82, 88 54 C86 30, 34 30, 32 54 Z"
              fill={`url(#${uid}-hair)`}
            />
          )}
          {variant === 'non-binary' && (
            <path
              d="M33 50 C31 74, 36 88, 44 92 L76 92 C84 88, 89 74, 87 50 C85 30, 35 30, 33 50 Z"
              fill={`url(#${uid}-hair)`}
            />
          )}

          {/* Shoulders / Torso */}
          <path
            d="M24 116 C26 94, 42 86, 60 86 C78 86, 94 94, 96 116 Z"
            fill={`url(#${uid}-shirt)`}
          />
          {/* Neck */}
          <rect x="52" y="72" width="16" height="18" rx="8" fill={p.skinDark} />

          {/* Animated Head */}
          <motion.g
            animate={reduced ? undefined : { rotate: [-1.5, 1.5, -1.5] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '60px 64px' }}
          >
            {/* Ears */}
            <circle cx="37" cy="56" r="5.5" fill={p.skinDark} />
            <circle cx="83" cy="56" r="5.5" fill={p.skinDark} />

            {/* 3D Face */}
            <ellipse cx="60" cy="54" rx="23" ry="25" fill={`url(#${uid}-skin)`} />
            {/* Soft forehead highlight */}
            <ellipse
              cx="53"
              cy="41"
              rx="8"
              ry="4"
              transform="rotate(-15 53 41)"
              fill="white"
              fillOpacity="0.28"
            />

            {/* Cheeks */}
            <circle cx="46" cy="60" r="4" fill={p.cheek} fillOpacity="0.35" />
            <circle cx="74" cy="60" r="4" fill={p.cheek} fillOpacity="0.35" />

            {/* Eyes with natural blink */}
            <motion.g
              animate={reduced ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{
                duration: 4.2,
                repeat: Infinity,
                times: [0, 0.88, 0.92, 0.96, 1],
                ease: 'easeInOut'
              }}
              style={{ transformOrigin: '60px 54px' }}
            >
              <circle cx="51" cy="54" r="2.7" fill="#1b221e" />
              <circle cx="50" cy="53" r="0.9" fill="white" />
              <circle cx="69" cy="54" r="2.7" fill="#1b221e" />
              <circle cx="68" cy="53" r="0.9" fill="white" />
            </motion.g>

            {/* Smile */}
            <path
              d="M54 64 Q60 69 66 64"
              stroke="#7c4a38"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />

            {/* Front Hair per variant */}
            {variant === 'female' && (
              <path
                d="M36 48 C37 31, 49 25, 62 26 C75 27, 84 35, 84 49 C78 39, 67 36, 56 38 C48 40, 41 44, 36 48 Z"
                fill={`url(#${uid}-hair)`}
              />
            )}
            {variant === 'male' && (
              <path
                d="M36 47 C36 31, 47 24, 61 24 C75 24, 84 32, 84 47 C79 38, 70 35, 58 36 C48 37, 41 40, 36 47 Z"
                fill={`url(#${uid}-hair)`}
              />
            )}
            {variant === 'non-binary' && (
              <path
                d="M36 49 C36 31, 48 24, 61 25 C75 25, 84 34, 84 48 C77 37, 63 39, 51 37 C43 36, 39 42, 36 49 Z"
                fill={`url(#${uid}-hair)`}
              />
            )}
          </motion.g>
        </g>

        {/* Subtle ring border */}
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke={selected ? '#198754' : 'white'}
          strokeOpacity={selected ? 0.9 : 0.45}
          strokeWidth={selected ? 3 : 1.5}
        />
      </svg>
    </motion.div>
  );
}

const FULL_OUTFITS: Record<
  BwGender,
  {
    aura: string;
    topLight: string;
    topDark: string;
    pantsLight: string;
    pantsDark: string;
    shoe: string;
  }
> = {
  female: {
    aura: 'rgba(25, 135, 84, 0.20)',
    topLight: '#34a86e',
    topDark: '#17663f',
    pantsLight: '#283630',
    pantsDark: '#161f1b',
    shoe: '#f4f7f5'
  },
  male: {
    aura: 'rgba(33, 87, 148, 0.20)',
    topLight: '#2f6db3',
    topDark: '#18406e',
    pantsLight: '#262f3b',
    pantsDark: '#151b23',
    shoe: '#eef3f7'
  },
  'non-binary': {
    aura: 'rgba(139, 92, 246, 0.18)',
    topLight: '#6b8f7b',
    topDark: '#3c5949',
    pantsLight: '#2f293a',
    pantsDark: '#1b1722',
    shoe: '#f3f1f8'
  }
};

export function FullAvatar3D({ variant, kid = false }: { variant: BwGender; kid?: boolean }) {
  const reduced = useReducedMotion();
  const p = PALETTES[variant];
  const o = FULL_OUTFITS[variant];
  const uid = `full3d-${kid ? 'kid-' : ''}${variant}`;

  if (kid) {
    const kidTop = variant === 'female' ? '#f472b6' : variant === 'male' ? '#38bdf8' : '#fbbf24';
    const kidTopDark =
      variant === 'female' ? '#db2777' : variant === 'male' ? '#0284c7' : '#d97706';

    return (
      <motion.div
        className="relative flex items-center justify-center select-none"
        style={{ width: 170, height: 210, perspective: 700 }}
        initial={reduced ? undefined : { opacity: 0, scale: 0.88, rotateY: -16 }}
        animate={reduced ? undefined : { opacity: 1, scale: 1, rotateY: 0 }}
        exit={reduced ? undefined : { opacity: 0, scale: 0.88, rotateY: 16 }}
        transition={{ type: 'spring', stiffness: 280, damping: 20 }}
      >
        <div
          className="absolute inset-4 rounded-full blur-2xl pointer-events-none"
          style={{ background: 'rgba(251, 191, 36, 0.22)' }}
          aria-hidden="true"
        />

        <motion.svg
          width="170"
          height="210"
          viewBox="0 0 200 230"
          fill="none"
          aria-hidden="true"
          className="relative overflow-visible drop-shadow-[0_14px_20px_rgba(12,30,22,0.16)]"
          animate={reduced ? undefined : { y: [0, -7, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <defs>
            <radialGradient id={`${uid}-skin`} cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor={p.skinLight} />
              <stop offset="100%" stopColor={p.skinDark} />
            </radialGradient>
            <linearGradient id={`${uid}-hair`} x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stopColor={p.hairLight} />
              <stop offset="100%" stopColor={p.hairDark} />
            </linearGradient>
            <linearGradient id={`${uid}-top`} x1="25%" y1="0%" x2="75%" y2="100%">
              <stop offset="0%" stopColor={kidTop} />
              <stop offset="100%" stopColor={kidTopDark} />
            </linearGradient>
          </defs>

          {/* Pedestal shadow */}
          <motion.ellipse
            cx="100"
            cy="214"
            rx="38"
            ry="7"
            fill="currentColor"
            className="text-black/15 dark:text-black/40"
            animate={reduced ? undefined : { scaleX: [1, 0.86, 1], opacity: [0.9, 0.65, 0.9] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '100px 214px' }}
          />

          {/* Kid Pigtails / Back hair */}
          {variant === 'female' && (
            <>
              <circle cx="66" cy="68" r="11" fill={`url(#${uid}-hair)`} />
              <circle cx="134" cy="68" r="11" fill={`url(#${uid}-hair)`} />
            </>
          )}

          {/* Short Kid Legs & Sneakers */}
          <rect x="81" y="160" width="14" height="36" rx="7" fill="#334155" />
          <rect x="105" y="160" width="14" height="36" rx="7" fill="#334155" />
          <rect x="76" y="192" width="22" height="11" rx="5.5" fill="#ffffff" />
          <rect x="102" y="192" width="22" height="11" rx="5.5" fill="#ffffff" />

          {/* Left Arm */}
          <motion.g
            animate={reduced ? undefined : { rotate: [4, -8, 4] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '76px 124px' }}
          >
            <path
              d="M76 122 C64 132, 62 146, 66 156 C68 161, 75 160, 76 154 Z"
              fill={`url(#${uid}-top)`}
            />
            <circle cx="70" cy="158" r="6" fill={`url(#${uid}-skin)`} />
          </motion.g>

          {/* Right Arm (happy wave) */}
          <motion.g
            animate={reduced ? undefined : { rotate: [-6, 14, -6] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '124px 124px' }}
          >
            <path
              d="M124 122 C136 132, 138 146, 134 156 C132 161, 125 160, 124 154 Z"
              fill={`url(#${uid}-top)`}
            />
            <circle cx="130" cy="158" r="6" fill={`url(#${uid}-skin)`} />
          </motion.g>

          {/* Kid Tee */}
          <path
            d="M75 120 C75 112, 86 108, 100 108 C114 108, 125 112, 125 120 L121 164 C114 168, 86 168, 79 164 Z"
            fill={`url(#${uid}-top)`}
          />
          <circle cx="100" cy="138" r="7" fill="white" fillOpacity="0.35" />

          {/* Kid Head (bigger, rounder proportions) */}
          <motion.g
            animate={reduced ? undefined : { rotate: [-2, 2, -2] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '100px 80px' }}
          >
            <circle cx="70" cy="80" r="6" fill={p.skinDark} />
            <circle cx="130" cy="80" r="6" fill={p.skinDark} />
            <ellipse cx="100" cy="78" rx="29" ry="28" fill={`url(#${uid}-skin)`} />
            <circle cx="81" cy="85" r="5.5" fill={p.cheek} fillOpacity="0.45" />
            <circle cx="119" cy="85" r="5.5" fill={p.cheek} fillOpacity="0.45" />

            {/* Big Cute Blinking Eyes */}
            <motion.g
              animate={reduced ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{
                duration: 3.8,
                repeat: Infinity,
                times: [0, 0.88, 0.92, 0.96, 1],
                ease: 'easeInOut'
              }}
              style={{ transformOrigin: '100px 76px' }}
            >
              <circle cx="88" cy="76" r="3.6" fill="#1b221e" />
              <circle cx="87" cy="74.5" r="1.2" fill="white" />
              <circle cx="112" cy="76" r="3.6" fill="#1b221e" />
              <circle cx="111" cy="74.5" r="1.2" fill="white" />
            </motion.g>

            {/* Cheerful Kid Smile */}
            <path
              d="M92 88 Q100 95 108 88"
              stroke="#7c4a38"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />

            {/* Kid Hair */}
            {variant === 'male' ? (
              <path
                d="M71 69 C72 49, 86 41, 101 41 C116 41, 129 50, 129 69 C121 59, 108 56, 95 58 C84 60, 77 64, 71 69 Z"
                fill={`url(#${uid}-hair)`}
              />
            ) : variant === 'female' ? (
              <path
                d="M70 72 C71 50, 85 43, 100 43 C115 43, 129 50, 130 72 C121 60, 109 56, 100 60 C91 56, 79 60, 70 72 Z"
                fill={`url(#${uid}-hair)`}
              />
            ) : (
              <path
                d="M94 52 C92 40, 107 37, 107 47 C107 52, 100 53, 99 49"
                stroke={`url(#${uid}-hair)`}
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </motion.g>
        </motion.svg>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="relative flex items-center justify-center select-none"
      style={{ width: 180, height: 240, perspective: 700 }}
      initial={reduced ? undefined : { opacity: 0, scale: 0.9, rotateY: -18 }}
      animate={reduced ? undefined : { opacity: 1, scale: 1, rotateY: 0 }}
      exit={reduced ? undefined : { opacity: 0, scale: 0.9, rotateY: 18 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
    >
      {/* Ambient 3D Stage Glow */}
      <div
        className="absolute inset-4 rounded-full blur-2xl pointer-events-none"
        style={{ background: o.aura }}
        aria-hidden="true"
      />

      <motion.svg
        width="180"
        height="240"
        viewBox="0 0 200 270"
        fill="none"
        aria-hidden="true"
        className="relative overflow-visible drop-shadow-[0_18px_24px_rgba(12,30,22,0.18)]"
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <radialGradient id={`${uid}-skin`} cx="38%" cy="30%" r="70%">
            <stop offset="0%" stopColor={p.skinLight} />
            <stop offset="100%" stopColor={p.skinDark} />
          </radialGradient>
          <linearGradient id={`${uid}-hair`} x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor={p.hairLight} />
            <stop offset="100%" stopColor={p.hairDark} />
          </linearGradient>
          <linearGradient id={`${uid}-top`} x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor={o.topLight} />
            <stop offset="100%" stopColor={o.topDark} />
          </linearGradient>
          <linearGradient id={`${uid}-pants`} x1="30%" y1="0%" x2="70%" y2="100%">
            <stop offset="0%" stopColor={o.pantsLight} />
            <stop offset="100%" stopColor={o.pantsDark} />
          </linearGradient>
        </defs>

        {/* Ground Pedestal Shadow */}
        <motion.ellipse
          cx="100"
          cy="252"
          rx="44"
          ry="8"
          fill="currentColor"
          className="text-black/15 dark:text-black/40"
          animate={reduced ? undefined : { scaleX: [1, 0.88, 1], opacity: [0.9, 0.65, 0.9] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '100px 252px' }}
        />

        {/* Back Hair */}
        {variant === 'female' && (
          <path
            d="M68 50 C62 84, 65 112, 74 120 L126 120 C135 112, 138 84, 132 50 C128 24, 72 24, 68 50 Z"
            fill={`url(#${uid}-hair)`}
          />
        )}
        {variant === 'non-binary' && (
          <path
            d="M68 48 C65 76, 68 94, 78 100 L122 100 C132 94, 135 76, 132 48 C128 24, 72 24, 68 48 Z"
            fill={`url(#${uid}-hair)`}
          />
        )}

        {/* Legs / Trousers */}
        <path
          d="M78 164 L74 232 C74 236, 79 239, 85 239 C91 239, 95 236, 95 232 L98 182 L102 182 L105 232 C105 236, 109 239, 115 239 C121 239, 126 236, 126 232 L122 164 Z"
          fill={`url(#${uid}-pants)`}
        />

        {/* Sneakers */}
        <rect x="70" y="232" width="26" height="12" rx="6" fill={o.shoe} />
        <rect x="104" y="232" width="26" height="12" rx="6" fill={o.shoe} />

        {/* Left Arm (gentle sway) */}
        <motion.g
          animate={reduced ? undefined : { rotate: [2, -4, 2] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '72px 104px' }}
        >
          <path
            d="M72 102 C60 116, 56 138, 60 156 C62 162, 70 162, 72 155 C72 140, 74 124, 78 112 Z"
            fill={`url(#${uid}-top)`}
          />
          <circle cx="65" cy="160" r="6.5" fill={`url(#${uid}-skin)`} />
        </motion.g>

        {/* Right Arm (friendly wave motion) */}
        <motion.g
          animate={reduced ? undefined : { rotate: [-4, 10, -4] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '128px 104px' }}
        >
          <path
            d="M128 102 C140 116, 144 138, 140 156 C138 162, 130 162, 128 155 C128 140, 126 124, 122 112 Z"
            fill={`url(#${uid}-top)`}
          />
          <circle cx="135" cy="160" r="6.5" fill={`url(#${uid}-skin)`} />
        </motion.g>

        {/* Torso / Top */}
        <path
          d={
            variant === 'female'
              ? 'M73 100 C73 92, 86 88, 100 88 C114 88, 127 92, 127 100 L122 166 C115 170, 85 170, 78 166 Z'
              : 'M70 100 C70 91, 84 88, 100 88 C116 88, 130 91, 130 100 L124 166 C116 170, 84 170, 76 166 Z'
          }
          fill={`url(#${uid}-top)`}
        />
        {/* 3D Specular Highlight on Torso */}
        <ellipse
          cx="90"
          cy="118"
          rx="10"
          ry="18"
          transform="rotate(-12 90 118)"
          fill="white"
          fillOpacity="0.14"
        />

        {/* Neck */}
        <rect x="92" y="74" width="16" height="18" rx="8" fill={p.skinDark} />

        {/* Head */}
        <motion.g
          animate={reduced ? undefined : { rotate: [-1.5, 1.5, -1.5] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '100px 64px' }}
        >
          {/* Ears */}
          <circle cx="74" cy="56" r="6" fill={p.skinDark} />
          <circle cx="126" cy="56" r="6" fill={p.skinDark} />

          {/* Face Sphere */}
          <ellipse cx="100" cy="54" rx="25" ry="27" fill={`url(#${uid}-skin)`} />
          <ellipse
            cx="91"
            cy="40"
            rx="9"
            ry="4.5"
            transform="rotate(-15 91 40)"
            fill="white"
            fillOpacity="0.3"
          />

          {/* Cheeks */}
          <circle cx="84" cy="60" r="4.5" fill={p.cheek} fillOpacity="0.35" />
          <circle cx="116" cy="60" r="4.5" fill={p.cheek} fillOpacity="0.35" />

          {/* Blinking Eyes */}
          <motion.g
            animate={reduced ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{
              duration: 4.2,
              repeat: Infinity,
              times: [0, 0.88, 0.92, 0.96, 1],
              ease: 'easeInOut'
            }}
            style={{ transformOrigin: '100px 53px' }}
          >
            <circle cx="90" cy="53" r="3" fill="#1b221e" />
            <circle cx="89" cy="52" r="1" fill="white" />
            <circle cx="110" cy="53" r="3" fill="#1b221e" />
            <circle cx="109" cy="52" r="1" fill="white" />
          </motion.g>

          {/* Smile */}
          <path
            d="M93 64 Q100 70 107 64"
            stroke="#7c4a38"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Front Hair */}
          {variant === 'female' && (
            <path
              d="M73 46 C74 28, 87 22, 102 23 C117 24, 127 33, 127 48 C120 37, 108 34, 96 36 C86 38, 79 42, 73 46 Z"
              fill={`url(#${uid}-hair)`}
            />
          )}
          {variant === 'male' && (
            <path
              d="M73 45 C73 28, 85 20, 100 20 C116 20, 127 29, 127 45 C121 36, 111 33, 98 34 C87 35, 79 38, 73 45 Z"
              fill={`url(#${uid}-hair)`}
            />
          )}
          {variant === 'non-binary' && (
            <path
              d="M73 48 C73 29, 86 21, 101 22 C117 22, 127 32, 127 47 C119 35, 103 37, 90 35 C81 34, 76 40, 73 48 Z"
              fill={`url(#${uid}-hair)`}
            />
          )}
        </motion.g>
      </motion.svg>
    </motion.div>
  );
}
