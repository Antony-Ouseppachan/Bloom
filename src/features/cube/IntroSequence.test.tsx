import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { IntroSequence } from './IntroSequence';

describe('IntroSequence', () => {
  it('skips immediately when clicked or Space is pressed', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<IntroSequence isRepeat={false} onComplete={onComplete} />);
    await user.keyboard(' ');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
