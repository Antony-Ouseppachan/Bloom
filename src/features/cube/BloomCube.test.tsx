import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { BloomCube } from './BloomCube';

describe('BloomCube', () => {
  it('rotates with arrow keys and opens the active face on Enter', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    // Ensure 3D path is active
    Object.defineProperty(window, 'CSS', {
      value: { supports: () => true },
      configurable: true
    });

    render(<BloomCube divingFace={null} onSelectFace={onSelect} />);

    const app = screen.getByRole('application');
    app.focus();
    await user.keyboard('{ArrowRight}{Enter}');

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]?.id).toBe('be-bodywise');
  });

  it('renders a calm 3x2 tile fallback when hardwareConcurrency <= 2', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    Object.defineProperty(navigator, 'hardwareConcurrency', {
      value: 2,
      configurable: true
    });

    render(<BloomCube divingFace={null} onSelectFace={onSelect} />);

    expect(screen.queryByRole('application')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Man Matters/i }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'man-matters' }));

    // Restore
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      value: 8,
      configurable: true
    });
  });
});
