import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { App } from '@/app/App';

describe('App', () => {
  it('assembles the cube and reveals the tagline', async () => {
    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
          'Pick a goal. Show up. See the change.'
        );
      },
      { timeout: 3000 }
    );
  });
});
