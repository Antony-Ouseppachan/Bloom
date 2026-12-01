import { BRAND } from '@/brand/constants';
import { Logo, LogoMark } from '@/brand/Logo';
import { Card, Chip, Notice } from '@/ui';

const CONCEPTS = [
  {
    name: 'Concept A — Radial Tile Blossom (Chosen)',
    chosen: true,
    notes:
      'Six 4.8×6.4 rounded-square petal-tiles rotated 60° around a 24-unit grid with a subtle 4° unfolding offset and a 2.1-unit centre circle. Chosen for crisp legibility at 16 px, clear Mosaic + bloom duality, and effortless spring-unfold animation.'
  },
  {
    name: 'Concept B — Interlocking Pinwheel',
    chosen: false,
    notes:
      'Four overlapping curved tiles forming a tight pinwheel. Rejected because overlapping transparency loses contrast at 16 px and feels more corporate-tech than calm botanical wellness.'
  },
  {
    name: 'Concept C — Stacked Leaf Monogram',
    chosen: false,
    notes:
      'Three ascending rounded diamonds forming a sprout. Rejected because it reads as a generic eco-leaf rather than a blooming flower built from daily habit tiles.'
  }
];

const SWATCHES = [
  { name: 'Fern', hex: '#6fd67f', token: '--green-light' },
  { name: 'Leaf', hex: '#2fb34a', token: '--green' },
  { name: 'Button Green (AA)', hex: '#1c7c32', token: '--green-btn' },
  { name: 'Forest', hex: '#1e8a37', token: '--green-deep' },
  { name: 'Mist', hex: '#e8f3ec', token: '--mist' },
  { name: 'Canvas', hex: '#f5f8f6', token: '--bg' },
  { name: 'Deep', hex: '#0f2a1b', token: '--deep' },
  { name: 'Ink', hex: '#23282f', token: '--ink' }
];

export function BrandSheetPage() {
  return (
    <div className="space-y-6">
      <div>
        <Chip tone="green" className="mb-2">
          Brand &amp; Logo System
        </Chip>
        <h1 className="text-3xl font-extrabold mb-1">{BRAND.name} Identity Sheet</h1>
        <p className="text-[var(--ink-muted)] max-w-prose">
          The “mosaic bloom” mark: six rounded petal-tiles arranged radially on a 24-unit grid,
          echoing Mosaic’s modular geometry without imitating its “m” monogram.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {CONCEPTS.map((c) => (
          <Card key={c.name} className={c.chosen ? 'border-[var(--green)]' : ''}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-base font-extrabold m-0">{c.name}</h2>
              {c.chosen && <Chip tone="green">Selected</Chip>}
            </div>
            <p className="text-sm text-[var(--ink-muted)] m-0">{c.notes}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="text-xl font-extrabold m-0">Lockups &amp; Mono Variants</h2>
          <div className="grid grid-cols-2 gap-3">
            <Card muted compact className="flex items-center justify-center min-h-[96px]">
              <Logo variant="horizontal" size="md" animated />
            </Card>
            <Card muted compact className="flex items-center justify-center min-h-[96px]">
              <Logo variant="stacked" size="md" />
            </Card>
            <Card
              compact
              className="flex items-center justify-center min-h-[96px] bg-[#0f2a1b] text-white border-[#2a3d32]"
            >
              <img src="/brand/logo-reversed.svg" alt="Bloom reversed logo" className="h-8" />
            </Card>
            <Card muted compact className="flex items-center justify-center gap-4 min-h-[96px]">
              <LogoMark size={32} tone="mono" />
              <LogoMark size={16} />
            </Card>
          </div>
          <Notice>
            <strong>Clear space &amp; minimum size:</strong> Keep clear space equal to 1 petal-tile
            width (4.8 units on a 24-unit grid) on all sides. Minimum mark size:{' '}
            <strong>16 px</strong>. Minimum horizontal lockup: <strong>96 px</strong>.
          </Notice>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-xl font-extrabold m-0">24-Unit Construction Grid</h2>
          <div className="flex items-center justify-center p-4 rounded-[14px] bg-[var(--card-muted)] border border-[var(--border)]">
            <svg
              width="168"
              height="168"
              viewBox="0 0 24 24"
              role="img"
              aria-label="24-unit logo construction grid"
            >
              <defs>
                <pattern id="grid24" width="2" height="2" patternUnits="userSpaceOnUse">
                  <path d="M 2 0 L 0 0 0 2" fill="none" stroke="var(--border)" strokeWidth="0.15" />
                </pattern>
              </defs>
              <rect width="24" height="24" fill="url(#grid24)" />
              <circle
                cx="12"
                cy="12"
                r="10.2"
                fill="none"
                stroke="var(--green)"
                strokeWidth="0.2"
                strokeDasharray="0.6 0.6"
              />
              <g transform="translate(12 12)">
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#6fd67f"
                  transform="rotate(4)"
                />
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#4ec764"
                  transform="rotate(64)"
                />
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#2fb34a"
                  transform="rotate(124)"
                />
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#259e3f"
                  transform="rotate(184)"
                />
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#1e8a37"
                  transform="rotate(244)"
                />
                <rect
                  x="-2.4"
                  y="-10.2"
                  width="4.8"
                  height="6.4"
                  rx="1.6"
                  fill="#3dc057"
                  transform="rotate(304)"
                />
                <circle cx="0" cy="0" r="2.1" fill="#1e8a37" />
              </g>
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Notice tone="sky">
              <strong>Do:</strong> Use on canvas, mist, or deep forest backgrounds with full clear
              space.
            </Notice>
            <Notice tone="berry">
              <strong>Don’t:</strong> Stretch, rotate individual petals, or place light-green text
              on white.
            </Notice>
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="text-xl font-extrabold m-0">Palette Tokens</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SWATCHES.map((s) => (
            <div
              key={s.name}
              className="rounded-[14px] border border-[var(--border)] overflow-hidden"
            >
              <div className="h-12" style={{ backgroundColor: s.hex }} />
              <div className="p-2.5 text-xs">
                <div className="font-bold">{s.name}</div>
                <div className="text-[var(--ink-muted)]">{s.hex}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
