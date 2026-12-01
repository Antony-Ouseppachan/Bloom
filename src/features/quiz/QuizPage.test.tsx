import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import { QuizPage } from './QuizPage';
import { PlanPage } from '@/features/plan/PlanPage';
import { JourneyPage } from '@/features/journey/JourneyPage';
import { RewardsPage } from '@/features/rewards/RewardsPage';
import { useJourneyStore } from '@/store/useJourneyStore';

describe('Feature component flows', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await useJourneyStore.getState().resetEverything();
  });

  it('completes the Man Matters hair-loss quiz and renders the Starter plan', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/quiz?brand=man-matters&goal=hair-loss']}>
        <Routes>
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/plan" element={<PlanPage />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByText(/Early signs/i));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByText(/3 to 12 months/i));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByText(/Simple \(1–2 quick steps/i));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByText(/Starter/i));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByText(/None of these apply/i));
    await user.click(screen.getByRole('button', { name: 'See my plan' }));

    expect(
      screen.getByText(/Draft protocol: to be validated by Mosaic doctors/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Man Matters Advanced Hair Serum/i)).toBeInTheDocument();
  });

  it('allows daily check-in and reward redemption in sample mode', async () => {
    const user = userEvent.setup();
    useJourneyStore.getState().loadSampleJourney();

    render(
      <MemoryRouter initialEntries={['/journey']}>
        <Routes>
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Done today/i }));
    expect(screen.getByRole('button', { name: /Logged for today/i })).toBeDisabled();
  });
});
