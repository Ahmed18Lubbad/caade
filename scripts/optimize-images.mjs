import { readdir, readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'public');
const manifestPath = path.join(root, 'src', 'lib', 'responsive-images.json');
const outputRoot = path.join(publicRoot, 'media', 'site');
const targetWidths = [400, 800, 1600];
const imagePathPattern = /\/media\/[\w./-]+\.(?:avif|jpe?g|png|webp)/gi;
const dryRun = process.argv.includes('--dry-run');

function imageHash(value) {
  let hash = 14695981039346656037n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return hash.toString(36);
}

function collectImageUrls(value, output) {
  if (typeof value === 'string') {
    for (const match of value.matchAll(imagePathPattern)) output.add(match[0]);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectImageUrls(item, output));
    return;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectImageUrls(item, output));
  }
}

const urls = new Set();
for (const file of await readdir(path.join(publicRoot, 'data'))) {
  if (!file.endsWith('.json')) continue;
  collectImageUrls(JSON.parse(await readFile(path.join(publicRoot, 'data', file), 'utf8')), urls);
}
collectImageUrls(
  await readFile(path.join(root, 'src', 'components', 'site', 'PublicSite.jsx'), 'utf8'),
  urls,
);

const manifest = {};
let originalBytes = 0;
let generatedBytes = 0;
let generatedCount = 0;
const missing = [];

if (!dryRun) await mkdir(outputRoot, { recursive: true });

for (const url of [...urls].sort()) {
  const sourcePath = path.join(publicRoot, url.replace(/^\//, ''));
  let sourceInfo;
  try {
    sourceInfo = await stat(sourcePath);
  } catch {
    missing.push(url);
    continue;
  }
  const metadata = await sharp(sourcePath).metadata();
  if (!metadata.width || metadata.width <= targetWidths[0]) continue;
  originalBytes += sourceInfo.size;

  const hash = imageHash(url);
  const variants = [];
  let lastOutputWidth = 0;
  for (const targetWidth of targetWidths) {
    const outputWidth = Math.min(targetWidth, metadata.width);
    if (outputWidth <= lastOutputWidth) continue;
    const fileName = `responsive__${hash}-${outputWidth}.webp`;
    const targetPath = path.join(outputRoot, fileName);
    const targetUrl = `/media/site/${fileName}`;
    if (!dryRun) {
      await sharp(sourcePath)
        .resize({ width: outputWidth, withoutEnlargement: true })
        .webp({ quality: 78, effort: 5, alphaQuality: 85, smartSubsample: true })
        .toFile(targetPath);
      generatedBytes += (await stat(targetPath)).size;
    }
    variants.push(outputWidth);
    lastOutputWidth = outputWidth;
    generatedCount += 1;
  }
  if (variants.length) manifest[url] = variants;
}

if (!dryRun) await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      imagesFound: urls.size,
      imagesOptimized: Object.keys(manifest).length || generatedCount,
      variants: generatedCount,
      sourceMB: +(originalBytes / 1024 / 1024).toFixed(2),
      variantsMB: dryRun ? null : +(generatedBytes / 1024 / 1024).toFixed(2),
      missing,
      dryRun,
    },
    null,
    2,
  ),
);
