const FIELD_LABELS = {
  email: 'Email',
  password: 'Password',
  password_confirm: 'Password confirmation',
  first_name: 'First name',
  last_name: 'Last name',
  phone_number: 'Phone number',
  detail: 'Error',
};

const REGISTER_FIELDS = new Set(Object.keys(FIELD_LABELS));

function firstMessage(value) {
  if (!value) return null;
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : null;
  if (typeof value === 'string') return value;
  return null;
}

function humanize(field, message) {
  if (!message) return null;
  const lower = message.toLowerCase();
  if (lower.includes('no active account') || lower.includes('invalid email or password')) {
    return 'Invalid email or password.';
  }
  if (lower.includes('already exists')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('too similar')) {
    return 'This password is too similar to your name or email.';
  }
  if (lower.includes('entirely numeric')) {
    return 'Passwords cannot be only numbers.';
  }
  if (lower.includes('too common')) {
    return 'This password is too common. Please choose a harder one.';
  }
  if (lower.includes('at least 8') || lower.includes('too short')) {
    return 'Use at least 8 characters.';
  }
  if (field === 'phone_number' && lower.includes('valid phone')) {
    return message;
  }
  const label = FIELD_LABELS[field];
  return label && !lower.startsWith(label.toLowerCase()) ? `${label}: ${message}` : message;
}

export function collectFieldErrors(data = {}) {
  const errors = {};
  for (const [field, raw] of Object.entries(data)) {
    if (!REGISTER_FIELDS.has(field) || field === 'detail') continue;
    const message = humanize(field, firstMessage(raw));
    if (message) errors[field] = message;
  }
  return errors;
}

export function describeAuthError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
    return 'Cannot reach the server. Please check your connection and try again.';
  }
  const data = err.response.data || {};
  const detail = firstMessage(data.detail);
  if (detail) return humanize('detail', detail) || fallback;
  const nonField = firstMessage(data.non_field_errors);
  if (nonField) return humanize('detail', nonField) || fallback;
  const fieldErrors = collectFieldErrors(data);
  const first = Object.values(fieldErrors)[0];
  return first || fallback;
}
