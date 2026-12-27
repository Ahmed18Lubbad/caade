import { readFile } from 'node:fs/promises';
import path from 'node:path';

let cachedPayload;

// Read the editable content files once at build time so every page can embed them.
export async function readContentPayload() {
  if (!cachedPayload) {
    const read = async (name) =>
      JSON.parse(await readFile(path.join(process.cwd(), 'public', 'data', name), 'utf8'));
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
