import fs from 'node:fs';
import path from 'node:path';
import { put, head } from '@vercel/blob';
import { env } from '../env.js';

/** Uploaded photos. On a normal host they live in UPLOAD_DIR; on Vercel (read-only disk) they go to Vercel Blob
 *  when BLOB_READ_WRITE_TOKEN is set. Files are always addressed as "<id>-<width>.webp". */
export const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;

export async function saveUpload(name: string, data: Buffer) {
  if (useBlob) { await put(`uploads/${name}`, data, { access: 'public', addRandomSuffix: false, allowOverwrite: false, contentType: 'image/webp', cacheControlMaxAge: 31536000 }); return; }
  fs.mkdirSync(env.uploads, { recursive: true });
  fs.writeFileSync(path.join(env.uploads, name), data);
}

/** Public blob URL for an upload, or null when it does not exist. */
export async function blobUrl(name: string) {
  try { return (await head(`uploads/${name}`)).url; } catch { return null; }
}
