import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { App } from '@/app/App';

describe('App', () => {
  it('renders the intro and settles to the cube tagline when skipped', async () => {
    const user = userEvent.setup();
    render(<App />);

    const intro = await screen.findByRole('button', { name: /Intro animation/i });
    await user.click(intro);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Pick a goal. Show up. See the change.'
      );
    });
  });
});
