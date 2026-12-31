import { readFile } from 'node:fs/promises';
import path from 'node:path';

let cachedPayload;

// Keep development data fresh and cache the payload for production builds.
export async function readContentPayload() {
  const read = async (name) =>
    JSON.parse(await readFile(path.join(process.cwd(), 'public', 'data', name), 'utf8'));

  if (process.env.NODE_ENV !== 'production') {
    const [ar, en, fieldGallery] = await Promise.all([
      read('ar.json'),
      read('en.json'),
      read('field-gallery.json'),
    ]);
    return { ar, en, fieldGallery };
  }

  if (!cachedPayload) {
    cachedPayload = Promise.all([
      read('ar.json'),
      read('en.json'),
      read('field-gallery.json'),
    ]).then(([ar, en, fieldGallery]) => ({
      ar,
      en,
      fieldGallery,
    }));
  }
  return cachedPayload;
}

// JSON that is safe to place inside a <script> element.
export function serializeContent(payload) {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
