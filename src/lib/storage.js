import { supabase, SUPABASE_URL, SUPABASE_KEY } from './supabaseClient';

export const BUCKET = 'documents';

// Upload with a real progress percentage (supabase-js itself has no progress callback).
export async function uploadWithProgress(path, file, onProgress) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your session expired. Please log in again.');

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = 'Upload failed. Please try again.';
      try {
        message = JSON.parse(xhr.responseText).message || message;
      } catch (_) { /* ignore */ }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error('Network error while uploading.'));
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file);
    xhr.send(body);
  });
}

export async function getSignedUrl(path, downloadName) {
  const options = downloadName ? { download: downloadName } : undefined;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120, options);
  if (error) throw error;
  return data.signedUrl;
}

export const removeFiles = (paths) => supabase.storage.from(BUCKET).remove(paths);
