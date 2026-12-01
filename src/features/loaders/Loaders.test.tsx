import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ManMattersLoader } from './ManMattersLoader';
import { LittleJoysLoader } from './LittleJoysLoader';
import { BeBodywiseLoader } from './BeBodywiseLoader';
import { RootLabsLoader } from './RootLabsLoader';

describe('Per-brand loaders', () => {
  it('calls onDone when tapped or after reduced-motion timer', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();

    render(<ManMattersLoader onDone={onDone} reducedMotion={true} />);
    expect(screen.getByText('Man Matters')).toBeInTheDocument();
    await user.click(screen.getByRole('button'));
    expect(onDone).toHaveBeenCalled();
  });

  it('renders brand names for Little Joys, Be Bodywise, and Root Labs', () => {
    const noop = vi.fn();
    const { rerender } = render(<LittleJoysLoader onDone={noop} reducedMotion={true} />);
    expect(screen.getByText('Little Joys')).toBeInTheDocument();

    rerender(<BeBodywiseLoader onDone={noop} reducedMotion={true} />);
    expect(screen.getByText('Be Bodywise')).toBeInTheDocument();

    rerender(<RootLabsLoader onDone={noop} reducedMotion={true} />);
    expect(screen.getByText('Root Labs')).toBeInTheDocument();
  });
});
