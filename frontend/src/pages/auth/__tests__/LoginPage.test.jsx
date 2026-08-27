import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const loginApiMock = vi.fn();
const getMeMock = vi.fn();

vi.mock('../../../api/auth', () => ({
  login: (...args) => loginApiMock(...args),
  register: vi.fn(),
  getMe: (...args) => getMeMock(...args),
  updateProfile: vi.fn(),
  uploadAvatar: vi.fn(),
  refreshToken: vi.fn(),
}));

import { AuthProvider } from '../../../contexts/AuthContext';
import LoginPage from '../LoginPage';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{location.pathname}</div>;
}

function renderLoginAt(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<div>register page</div>} />
          <Route path="/dashboard" element={<LocationProbe />} />
          <Route path="/owner" element={<LocationProbe />} />
          <Route path="/admin" element={<LocationProbe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

async function submitCredentials(user, email, password) {
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ['customer', '/dashboard'],
  ['station_owner', '/owner'],
  ['admin', '/admin'],
])('LoginPage redirects role "%s"', (role, expectedPath) => {
  it(`lands on ${expectedPath} after a successful sign-in`, async () => {
    // AuthProvider bootstraps via getMe only when a token exists; none does.
    getMeMock.mockResolvedValue({ data: { id: 1, email: 'me@example.com', role } });
    loginApiMock.mockResolvedValue({
      data: { tokens: { access: 'a-token', refresh: 'r-token' } },
    });

    const user = userEvent.setup();
    renderLoginAt();

    await submitCredentials(user, 'me@example.com', 'Sup3rSecret!');

    const probe = await screen.findByTestId('location-probe');
    expect(probe).toHaveTextContent(expectedPath);
    // Third arg = optional TOTP code, fourth = optional return-to path.
    expect(loginApiMock).toHaveBeenCalledWith('me@example.com', 'Sup3rSecret!', undefined);
  });
});

describe('LoginPage failure handling', () => {
  it('shows a friendly message for wrong credentials (no generic errors)', async () => {
    loginApiMock.mockRejectedValueOnce({
      response: { status: 401, data: { detail: 'No active account found with the given credentials' } },
    });

    const user = userEvent.setup();
    renderLoginAt();
    await submitCredentials(user, 'me@example.com', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    expect(screen.queryByTestId('location-probe')).not.toBeInTheDocument();
  });

  it('explains network problems instead of failing silently', async () => {
    loginApiMock.mockRejectedValueOnce(new Error('Network Error'));

    const user = userEvent.setup();
    renderLoginAt();
    await submitCredentials(user, 'me@example.com', 'whatever');

    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot reach the server/i);
  });

  it('validates fields inline before submitting', async () => {
    const user = userEvent.setup();
    renderLoginAt();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(loginApiMock).not.toHaveBeenCalled();
  });
});

describe('LoginPage return-to-intended-page', () => {
  it('routes the owner to their workspace home regardless of captured page', async () => {
    getMeMock.mockResolvedValue({
      data: { id: 7, email: 'owner@example.com', role: 'station_owner' },
    });
    loginApiMock.mockResolvedValue({
      data: { tokens: { access: 'a-token', refresh: 'r-token' } },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: { pathname: '/owner/stations' } } }]}
      >
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/owner" element={<LocationProbe />} />
            <Route path="/owner/stations" element={<LocationProbe />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await submitCredentials(user, 'owner@example.com', 'OwnerPass123!');

    const probe = await screen.findByTestId('location-probe');
    // Owners always land on /owner after login — cross-role redirects ignored.
    expect(probe).toHaveTextContent('/owner');
    expect(loginApiMock).toHaveBeenCalledWith('owner@example.com', 'OwnerPass123!', undefined);
  });

  it('never returns the user to an auth page even if one was captured', async () => {
    getMeMock.mockResolvedValue({
      data: { id: 1, email: 'me@example.com', role: 'customer' },
    });
    loginApiMock.mockResolvedValue({
      data: { tokens: { access: 'a-token', refresh: 'r-token' } },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: { pathname: '/login' } } }]}
      >
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<LocationProbe />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await submitCredentials(user, 'me@example.com', 'Whatever123!');

    const probe = await screen.findByTestId('location-probe');
    expect(probe).toHaveTextContent('/dashboard');
  });
});



