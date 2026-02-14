/**
 * AccessDenied Page — Integration Test
 *
 * Tests 403 page rendering, text content, and navigation button.
 */
import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { render } from '@testing-library/react';
import AccessDeniedPage from '../../pages/AccessDeniedPage';

describe('AccessDeniedPage', () => {
  it('renders 403 heading', () => {
    render(
      <MemoryRouter initialEntries={['/access-denied']}>
        <Routes>
          <Route path="/access-denied" element={<AccessDeniedPage />} />
          <Route path="/schedule" element={<div>Schedule Page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('403')).toBeInTheDocument();
  });

  it('renders Access Denied text', () => {
    render(
      <MemoryRouter initialEntries={['/access-denied']}>
        <Routes>
          <Route path="/access-denied" element={<AccessDeniedPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/access denied/i)).toBeInTheDocument();
  });

  it('renders permission explanation text', () => {
    render(
      <MemoryRouter initialEntries={['/access-denied']}>
        <Routes>
          <Route path="/access-denied" element={<AccessDeniedPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/you do not have the required permissions/i)).toBeInTheDocument();
  });

  it('renders "Return to Schedule" button', () => {
    render(
      <MemoryRouter initialEntries={['/access-denied']}>
        <Routes>
          <Route path="/access-denied" element={<AccessDeniedPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: /return to schedule/i })).toBeInTheDocument();
  });

  it('navigates to /schedule when button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/access-denied']}>
        <Routes>
          <Route path="/access-denied" element={<AccessDeniedPage />} />
          <Route path="/schedule" element={<div data-testid="schedule-page">Schedule Page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /return to schedule/i }));

    await waitFor(() => {
      expect(screen.getByTestId('schedule-page')).toBeInTheDocument();
    });
  });
});
