import type { PlantStage } from '@/domain/types';

export interface PlantIllustrationProps {
  stage: PlantStage;
  paused?: boolean;
  size?: number;
  className?: string;
}

export function PlantIllustration({
  stage,
  paused = false,
  size = 160,
  className = ''
}: PlantIllustrationProps) {
  const label = `Your bloom at ${stage} stage${paused ? ', currently resting' : ''}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role="img"
      aria-label={label}
      style={{ opacity: paused ? 0.78 : 1 }}
    >
      <circle
        cx="80"
        cy="80"
        r="72"
        fill="var(--green-soft)"
        stroke="var(--border)"
        strokeWidth="3"
      />
      <path
        d="M52 120 L108 120 L100 142 L60 142 Z"
        fill="#c97d56"
        stroke="#8d5336"
        strokeWidth="2.5"
      />
      <rect
        x="46"
        y="114"
        width="68"
        height="10"
        rx="5"
        fill="#d98e68"
        stroke="#8d5336"
        strokeWidth="2.5"
      />

      {stage === 'seed' && (
        <>
          <ellipse cx="80" cy="116" rx="14" ry="10" fill="#8d6e4c" />
          <path
            d="M80 106 C80 96, 86 92, 90 90"
            stroke="#2fb34a"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}

      {stage === 'sprout' && (
        <>
          <path d="M80 120 L80 76" stroke="#1e8a37" strokeWidth="5" strokeLinecap="round" />
          <path d="M80 92 C66 86, 60 74, 68 68 C76 64, 80 78, 80 92Z" fill="#2fb34a" />
          <path d="M80 84 C94 78, 100 66, 92 60 C84 56, 80 70, 80 84Z" fill="#6fd67f" />
        </>
      )}

      {stage === 'bud' && (
        <>
          <path d="M80 120 L80 58" stroke="#1e8a37" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M80 96 C60 90, 52 74, 62 66 C72 60, 80 78, 80 96Z" fill="#1c7c32" />
          <path d="M80 86 C100 80, 108 64, 98 56 C88 50, 80 68, 80 86Z" fill="#2fb34a" />
          <path d="M80 42 C72 52, 74 62, 80 64 C86 62, 88 52, 80 42Z" fill="#6fd67f" />
        </>
      )}

      {stage === 'opening' && (
        <>
          <path d="M80 120 L80 52" stroke="#1e8a37" strokeWidth="6" strokeLinecap="round" />
          <path d="M80 98 C58 92, 50 74, 62 66 C72 60, 80 80, 80 98Z" fill="#1c7c32" />
          <path d="M80 88 C102 82, 110 64, 98 56 C88 50, 80 70, 80 88Z" fill="#2fb34a" />
          <circle cx="71" cy="46" r="9" fill="#6fd67f" />
          <circle cx="89" cy="46" r="9" fill="#2fb34a" />
          <circle cx="80" cy="36" r="10" fill="#6fd67f" />
          <circle cx="80" cy="44" r="5" fill="#f7c948" />
        </>
      )}

      {stage === 'full-bloom' && (
        <>
          <path d="M80 120 L80 50" stroke="#1e8a37" strokeWidth="6" strokeLinecap="round" />
          <path d="M80 98 C58 92, 50 74, 62 66 C72 60, 80 80, 80 98Z" fill="#1c7c32" />
          <path d="M80 88 C102 82, 110 64, 98 56 C88 50, 80 70, 80 88Z" fill="#2fb34a" />
          <circle cx="80" cy="40" r="14" fill="#6fd67f" />
          <circle cx="66" cy="46" r="10" fill="#2fb34a" />
          <circle cx="94" cy="46" r="10" fill="#2fb34a" />
          <circle cx="80" cy="30" r="10" fill="#2fb34a" />
          <circle cx="69" cy="34" r="8" fill="#6fd67f" />
          <circle cx="91" cy="34" r="8" fill="#6fd67f" />
          <circle cx="80" cy="42" r="7" fill="#f7c948" />
        </>
      )}
    </svg>
  );
}
