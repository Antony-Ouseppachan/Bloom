import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { App } from '@/app/App';

describe('Phase 1 App scaffold', () => {
  it('renders the hero headline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Building habits that show.'
    );
  });
});
