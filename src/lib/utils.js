import { ALLOWED_TYPES, IMAGE_TYPES, MAX_FILE_MB } from './constants';

export const formatDate = (value, withTime = false) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
};

export const humanSize = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

export function validateFile(file, docType) {
  if (!file) return 'No file selected.';
  const allowed = docType?.imageOnly ? IMAGE_TYPES : ALLOWED_TYPES;
  if (!allowed.includes(file.type)) {
    return docType?.imageOnly ? 'Photograph must be a JPG or PNG image.' : 'Only PDF, JPG or PNG files are allowed.';
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File is too large. Maximum size is ${MAX_FILE_MB} MB.`;
  return null;
}

// Turn technical errors into messages a student can understand.
export function friendlyError(error) {
  const msg = error?.message || String(error || 'Something went wrong');
  if (error?.code === '23505') return 'You have already applied for this course.';
  if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password.';
  if (/Email not confirmed/i.test(msg)) return 'Please confirm your email first (check your inbox).';
  if (/User already registered/i.test(msg)) return 'An account with this email already exists. Please log in.';
  if (/row-level security|permission denied/i.test(msg)) return 'You do not have permission to do that.';
  if (/Failed to fetch|NetworkError|Network error/i.test(msg)) return 'Network problem. Check your internet connection and try again.';
  return msg;
}

export function downloadCSV(rows, filename) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const isTenDigits = (v) => /^\d{10}$/.test(String(v || '').trim());
export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v || '').trim());
export const toNumberOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
export const emptyToNull = (v) => (v === '' || v === undefined ? null : v);
