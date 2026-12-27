import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const ar = readJson('public/data/ar.json');
const en = readJson('public/data/en.json');
const imageAliases = readJson('src/features/site/data/image-aliases.json');

for (const collection of ['programs', 'news', 'stories', 'gallery', 'projects', 'partners']) {
  // Gallery captions are maintained independently in each language because the
  // source collections contain different editorial selections.
  if (collection === 'gallery') continue;
  const left = ar[collection] || [];
  const right = en[collection] || [];
  const rightIds = new Set(right.map((item) => item?.id).filter(Boolean));
  for (const item of left)
    if (item?.id && !rightIds.has(item.id))
      errors.push(`${collection}: missing English id ${item.id}`);
  const leftIds = new Set(left.map((item) => item?.id).filter(Boolean));
  for (const item of right)
    if (item?.id && !leftIds.has(item.id))
      errors.push(`${collection}: missing Arabic id ${item.id}`);
}

const mediaReferences = new Set();
const sourceRoots = ['app', 'src', 'public', 'scripts'];
const sourceExtensions = new Set(['.css', '.html', '.js', '.jsx', '.json', '.mjs', '.ts', '.tsx']);
const mediaPathPattern =
  /\/media\/[A-Za-z0-9_./-]+\.(?:avif|gif|jpe?g|png|svg|webp|woff2?)(?=$|[?#"'\s),])/gi;
function scan(directory) {
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'media') scan(relative);
      continue;
    }
    if (!entry.isFile() || !sourceExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    const source = fs.readFileSync(path.join(root, relative), 'utf8');
    for (const match of source.matchAll(mediaPathPattern)) mediaReferences.add(match[0]);
  }
}
for (const directory of sourceRoots) if (fs.existsSync(path.join(root, directory))) scan(directory);
function resolveMediaReference(reference) {
  const seen = new Set();
  let resolved = reference;
  while (imageAliases[resolved] && !seen.has(resolved)) {
    seen.add(resolved);
    resolved = imageAliases[resolved];
  }
  return resolved;
}

for (const reference of mediaReferences) {
  const resolved = resolveMediaReference(reference);
  if (!fs.existsSync(path.join(root, 'public', resolved.slice(1))))
    errors.push(`Missing media asset: ${reference} (resolved to ${resolved})`);
}

const largeAssets = [...mediaReferences]
  .map((reference) => ({ reference, resolved: resolveMediaReference(reference) }))
  .filter(({ resolved }) => fs.existsSync(path.join(root, 'public', resolved.slice(1))))
  .filter(
    ({ resolved }) =>
      fs.statSync(path.join(root, 'public', resolved.slice(1))).size > 2.5 * 1024 * 1024,
  )
  .map(({ reference }) => reference);
if (largeAssets.length)
  console.warn(
    `Warning: ${largeAssets.length} media asset(s) exceed 2.5 MB: ${largeAssets.join(', ')}`,
  );

if (errors.length) {
  console.error(`Content check failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else console.log(`Content check passed (${mediaReferences.size} media references checked).`);
