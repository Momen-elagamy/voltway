import { SEEDED_CONTENT_AR } from './seededContentAr';

const MASK_64 = 0xffffffffffffffffn;
const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

function fingerprintText(value) {
  let hash = FNV_OFFSET;
  if (encoder) {
    for (const byte of encoder.encode(value)) {
      hash ^= BigInt(byte);
      hash = (hash * FNV_PRIME) & MASK_64;
    }
  } else {
    for (let i = 0; i < value.length; i += 1) {
      const code = value.charCodeAt(i);
      hash ^= BigInt(code & 0xff);
      hash = (hash * FNV_PRIME) & MASK_64;
      if (code > 0xff) {
        hash ^= BigInt((code >> 8) & 0xff);
        hash = (hash * FNV_PRIME) & MASK_64;
      }
    }
  }
  return hash.toString(16).padStart(16, '0');
}

export function translateSeededContent(lang, value) {
  if (lang !== 'ar' || typeof value !== 'string' || !value) return value;
  return SEEDED_CONTENT_AR[fingerprintText(value)] || value;
}
