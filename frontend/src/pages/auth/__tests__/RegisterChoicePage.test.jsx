import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navigateMock,
}));

import RegisterChoicePage from '../RegisterChoicePage';

function renderPage() {
  return render(
    <MemoryRouter>
      <RegisterChoicePage />
    </MemoryRouter>
  );
}

describe('RegisterChoicePage', () => {
  it('offers exactly two public account types (driver and owner)', () => {
    renderPage();
    expect(screen.getByRole('radio', { name: /i’m a driver/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /i’m a station owner/i })).toBeInTheDocument();
  });

  it('navigates to the driver form when the driver card is chosen', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('radio', { name: /i’m a driver/i }));
    expect(navigateMock).toHaveBeenCalledWith('/register/driver');
  });

  it('navigates to the owner form when the owner card is chosen', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('radio', { name: /i’m a station owner/i }));
    expect(navigateMock).toHaveBeenCalledWith('/register/owner');
  });
});
