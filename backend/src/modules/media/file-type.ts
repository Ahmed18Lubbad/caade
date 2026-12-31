import path from 'node:path';

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);

const ALLOWED_EXTENSIONS: Record<SupportedImageMime, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
};

export function looksLikeActiveMarkup(buffer: Buffer): boolean {
  const head = buffer.subarray(0, 1024).toString('utf8').replace(/^\uFEFF/, '').trimStart().toLowerCase();
  return head.startsWith('<?xml') || head.startsWith('<svg') || head.startsWith('<!doctype html') || head.startsWith('<html');
}

export function detectImageMime(buffer: Buffer): SupportedImageMime | null {
  if (buffer.length >= PNG_SIGNATURE.length && buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return buffer.length >= PNG_IEND.length && buffer.subarray(-PNG_IEND.length).equals(PNG_IEND) ? 'image/png' : null;
  }

  if (buffer.length >= JPEG_SIGNATURE.length && buffer.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) {
    return buffer.length >= JPEG_EOI.length && buffer.subarray(-JPEG_EOI.length).equals(JPEG_EOI) ? 'image/jpeg' : null;
  }

  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') {
    const riffSize = buffer.readUInt32LE(4);
    const chunk = buffer.subarray(12, 16).toString('latin1');
    const hasVp8 = chunk === 'VP8 ' || chunk === 'VP8L' || chunk === 'VP8X';
    return riffSize === buffer.length - 8 && hasVp8 ? 'image/webp' : null;
  }

  return null;
}

export function extensionForMime(mime: SupportedImageMime): string {
  return mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
}

export function isCompatibleDeclaredMime(declared: string, detected: SupportedImageMime): boolean {
  const normalized = declared.split(';')[0].trim().toLowerCase();
  if (!normalized || normalized === 'application/octet-stream') return true;
  return normalized === detected;
}

export function hasAllowedExtension(mime: SupportedImageMime, filename: string): boolean {
  const extension = path.extname(filename).toLowerCase().replace(/^\./, '');
  if (!extension) return true;
  return ALLOWED_EXTENSIONS[mime].includes(extension);
}