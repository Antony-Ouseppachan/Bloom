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
