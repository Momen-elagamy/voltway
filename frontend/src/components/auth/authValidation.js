import { z } from 'zod';

export const PHONE_REGEX = /^\+?[0-9][0-9\s\-()]{5,19}$/;

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[A-Za-z]/, 'Include at least one letter.')
  .regex(/[0-9]/, 'Include at least one number.');

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => !value || PHONE_REGEX.test(value), {
    message: 'Enter a valid phone number (e.g. 555-0100).',
  })
  .optional()
  .or(z.literal(''));

export function buildRegisterSchema() {
  return z
    .object({
      first_name: z.string().trim().min(1, 'First name is required.'),
      last_name: z.string().trim().min(1, 'Last name is required.'),
      email: z
        .string()
        .trim()
        .min(1, 'Email is required.')
        .email('Enter a valid email address.'),
      phone_number: phoneSchema,
      password: passwordSchema,
      password_confirm: z.string().min(1, 'Please confirm your password.'),
    })
    .refine((data) => data.password === data.password_confirm, {
      message: 'Passwords do not match.',
      path: ['password_confirm'],
    });
}

export function scorePassword(password = '') {
  if (!password) return { score: 0, label: '' };
  const checks = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  let raw = checks.filter(Boolean).length;
  if (/^[0-9]+$/.test(password)) raw = Math.min(raw, 1);
  if (/^(password|12345678|qwerty|abc12345)/i.test(password)) raw = Math.min(raw, 2);
  const score = Math.max(0, Math.min(raw - 1, 3));
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] };
}
