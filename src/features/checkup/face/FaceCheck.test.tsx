import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConsentScreen } from './ConsentScreen';

describe('Same-person check UI components', () => {
  it('renders ConsentScreen with plain-language privacy copy and equal skip without opening camera', async () => {
    const user = userEvent.setup();
    const onConsent = vi.fn();
    const onSkip = vi.fn();

    render(<ConsentScreen onConsent={onConsent} onSkip={onSkip} />);

    expect(screen.getByText(/face landmarks and a numeric face reference/i)).toBeInTheDocument();
    expect(screen.getByText(/IndexedDB storage/i)).toBeInTheDocument();
    expect(
      screen.getByText(/This check isn’t perfect\. It just helps keep your progress photos/i)
    ).toBeInTheDocument();

    // Never uses disallowed security/biometric terms
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(verification|authenticated|secure|biometric)\b/i);

    await user.click(screen.getByRole('button', { name: /Continue without this check/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Turn on same-person check/i }));
    expect(onConsent).toHaveBeenCalledTimes(1);
  });
});
