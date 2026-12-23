/* One place for the locale: an Arabic screen gets Arabic month names and
   Latin digits, which is how Egyptian software normally reads. */
const LOCALES = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' };

export function formatDateTime(value, lang = 'en') {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(LOCALES[lang] || LOCALES.en, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(value, lang = 'en') {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(LOCALES[lang] || LOCALES.en, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(value, lang = 'en') {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(LOCALES[lang] || LOCALES.en, { hour: 'numeric', minute: '2-digit' });
}

export function formatMoney(value, currency = 'USD') {
  const n = Number(value);
  if (value === null || value === undefined || Number.isNaN(n)) return '—';
  return n.toLocaleString(undefined, {
    style: 'currency',
    currency,
  });
}

export function timeAgo(value, lang = 'en') {
  if (!value) return '—';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '—';
  const ar = lang === 'ar';
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return ar ? 'الآن' : 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return ar ? `قبل ${minutes} دقيقة` : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return ar ? `قبل ${hours} ساعة` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return ar ? `قبل ${days} يوم` : `${days}d ago`;
  return formatDate(value, lang);
}

export function isToday(value) {
  if (!value) return false;
  const d = new Date(value);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

export function formatWhen(value, lang = 'en') {
  if (!value) return '—';
  if (isToday(value)) {
    return `${lang === 'ar' ? 'اليوم' : 'Today'} · ${formatTime(value, lang)}`;
  }
  return formatDateTime(value, lang);
}
