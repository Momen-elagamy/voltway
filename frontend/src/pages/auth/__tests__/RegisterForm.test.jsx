import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const navigateMock = vi.fn();
const authRegisterMock = vi.fn();
const ownerRegisterMock = vi.fn();
const ownerStatusMock = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navigateMock,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ register: authRegisterMock }),
}));

vi.mock('../../../api/ownerAuth', () => ({
  ownerRegister: (...args) => ownerRegisterMock(...args),
  getOwnerApplicationStatus: (...args) => ownerStatusMock(...args),
}));

import RegisterForm from '../../../components/auth/RegisterForm';

const VALID = {
  'First name': 'Sara',
  'Last name': 'Driver',
  Email: 'sara@example.com',
  Password: 'Sup3rSecret!',
  'Confirm password': 'Sup3rSecret!',
};

async function fillForm(user, overrides = {}) {
  const values = { ...VALID, ...overrides };
  await user.type(screen.getByLabelText('First name'), values['First name']);
  await user.type(screen.getByLabelText('Last name'), values['Last name']);
  await user.type(screen.getByLabelText('Email'), values.Email);
  await user.type(screen.getByLabelText('Password'), values.Password);
  if (values['Confirm password'] !== null) {
    await user.type(screen.getByLabelText('Confirm password'), values['Confirm password']);
  }
}

function renderForm(userType) {
  return render(
    <MemoryRouter>
      <RegisterForm userType={userType} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('RegisterForm (driver)', () => {
  it('shows inline validation errors when submitted empty', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('First name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password.')).toBeInTheDocument();
    expect(authRegisterMock).not.toHaveBeenCalled();
  });

  it('rejects a weak password with a clear inline message', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    await fillForm(user, { Password: 'short1', 'Confirm password': 'short1' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();
    expect(authRegisterMock).not.toHaveBeenCalled();
  });

  it('rejects a numeric-only password', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    await fillForm(user, { Password: '123456789', 'Confirm password': '123456789' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Include at least one letter.')).toBeInTheDocument();
  });

  it('flags mismatched passwords under the confirm field', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    await fillForm(user, { 'Confirm password': 'Different123!' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
  });

  it('submits with role=customer and includes the phone number', async () => {
    authRegisterMock.mockResolvedValueOnce({});
    const user = userEvent.setup();
    renderForm('driver');
    await fillForm(user);
    await user.type(screen.getByLabelText(/phone/i), '555-0100');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(authRegisterMock).toHaveBeenCalledWith(
      expect.objectContaining({ email: VALID.Email, role: 'customer', phone_number: '555-0100' })
    );
  });

  it('maps a duplicate-email server error to a friendly message', async () => {
    authRegisterMock.mockRejectedValueOnce({
      response: {
        status: 400,
        data: { email: ['An account with this email already exists. Try signing in instead.'] },
      },
    });
    const user = userEvent.setup();
    renderForm('driver');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
  });
});

describe('RegisterForm (owner)', () => {
  it('routes to onboarding when no application exists yet', async () => {
    ownerRegisterMock.mockResolvedValueOnce({
      data: { tokens: { access: 'a-token', refresh: 'r-token' } },
    });
    ownerStatusMock.mockResolvedValueOnce({ data: { has_application: false, status: null } });

    const user = userEvent.setup();
    renderForm('owner');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /create owner account/i }));

    expect(ownerRegisterMock).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('access_token')).toBe('a-token');
    expect(navigateMock).toHaveBeenCalledWith('/owner/onboarding');
  });

  it('routes to pending when an application already exists', async () => {
    ownerRegisterMock.mockResolvedValueOnce({
      data: { tokens: { access: 'a-token', refresh: 'r-token' } },
    });
    ownerStatusMock.mockResolvedValueOnce({ data: { has_application: true, status: 'pending' } });

    const user = userEvent.setup();
    renderForm('owner');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /create owner account/i }));

    expect(navigateMock).toHaveBeenCalledWith('/owner/pending');
  });

  it('disables the submit button while submitting', async () => {
    let resolveRegister;
    ownerRegisterMock.mockReturnValueOnce(
      new Promise((resolve) => { resolveRegister = resolve; })
    );

    const user = userEvent.setup();
    renderForm('owner');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /create owner account/i }));

    const busyButton = await screen.findByRole('button', { name: /creating account/i });
    expect(busyButton).toBeDisabled();

    resolveRegister({ data: { tokens: { access: 'a', refresh: 'r' } } });
    ownerStatusMock.mockResolvedValueOnce({ data: { has_application: false, status: null } });
  });
});

describe('Password UX', () => {
  it('toggles password visibility via the eye button', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    // The confirm-password field has its own toggle; scope to this one's group.
    const passwordGroup = input.closest('.vw-form-group');
    await user.click(within(passwordGroup).getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(within(passwordGroup).getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('renders the strength meter and labels a strong password', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    expect(screen.queryByText('Strong')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Password'), 'Str0ng&LongPassword!');
    expect(screen.getByText('Strong')).toBeInTheDocument();
  });

  it('labels a weak password as Weak', async () => {
    const user = userEvent.setup();
    renderForm('driver');
    await user.type(screen.getByLabelText('Password'), '1234');
    expect(screen.getByText('Weak')).toBeInTheDocument();
  });
});
