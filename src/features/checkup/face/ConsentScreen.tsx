import { ShieldCheck, Sparkles } from 'lucide-react';
import { FACE_CHECK_CONFIG } from '@/domain/face/config';
import { Button, Card, Chip } from '@/ui';

interface ConsentScreenProps {
  onConsent: () => void;
  onSkip: () => void;
}

export function ConsentScreen({ onConsent, onSkip }: ConsentScreenProps) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Chip tone="green">Optional · On-device only</Chip>
      </div>
      <div className="space-y-1.5">
        <h2 className="text-xl font-extrabold m-0">Keep your progress photos to one person?</h2>
        <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">
          {FACE_CHECK_CONFIG.copy.selfDescription}
        </p>
      </div>

      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--card-muted)]/60 p-4 space-y-2 text-xs text-[var(--ink)]">
        <div className="flex items-start gap-2">
          <Sparkles
            className="w-4 h-4 text-[var(--green-btn)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            <strong>What is analysed:</strong> face landmarks and a numeric face reference on this
            device to coach framing and run a light same-person check.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <ShieldCheck
            className="w-4 h-4 text-[var(--green-btn)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            <strong>Where it lives:</strong> only in your browser’s IndexedDB storage. Zero uploads,
            zero cloud calls, and you can delete your face data anytime.
          </span>
        </div>
      </div>

      <p className="text-xs text-[var(--ink-muted)] m-0">{FACE_CHECK_CONFIG.copy.disclaimer}</p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button type="button" fullWidth onClick={onConsent}>
          Turn on same-person check
        </Button>
        <Button type="button" variant="secondary" fullWidth onClick={onSkip}>
          Continue without this check
        </Button>
      </div>
    </Card>
  );
}
