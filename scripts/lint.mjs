import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();

function discoverSyntaxTargets() {
  const files = [];
  const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (['node_modules', '.next', 'out'].includes(entry.name)) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (
        entry.isFile() &&
        ['.js', '.mjs'].includes(path.extname(full)) &&
        !full.endsWith('.config.js')
      ) {
        files.push(full);
      }
    }
  };

  for (const directory of ['public', 'scripts']) {
    const full = path.join(root, directory);
    if (fs.existsSync(full)) walk(full);
  }

  return files;
}

function runSyntaxCheck(file) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.error) {
    console.error(`Failed to run syntax check for ${file}: ${result.error.message}`);
    return false;
  }
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    console.error(`Syntax check failed: ${file} (exit code ${result.status})`);
    return false;
  }
  return true;
}

const targets = discoverSyntaxTargets();
for (const file of targets) {
  if (!runSyntaxCheck(file)) process.exit(1);
}

const packageJsonPath = path.join(root, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
for (const script of ['build', 'lint', 'check']) {
  if (!packageJson.scripts?.[script]) {
    console.error(`Missing npm script: ${script}`);
    process.exit(1);
  }
}

const eslintBin = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!fs.existsSync(eslintBin)) {
  console.error(`ESLint executable not found at ${eslintBin}. Install dev dependencies and try again.`);
  process.exit(1);
}

const eslint = spawnSync(process.execPath, [eslintBin, 'src', 'app'], { encoding: 'utf8' });
if (eslint.error) {
  console.error(`Failed to run ESLint: ${eslint.error.message}`);
  process.exit(1);
}
if (eslint.stdout) process.stdout.write(eslint.stdout);
if (eslint.stderr) process.stderr.write(eslint.stderr);
if (eslint.status !== 0) {
  console.error(`ESLint exited with code ${eslint.status}.`);
  process.exit(eslint.status || 1);
}

console.log(`Lint passed (${targets.length} script files syntax-checked + ESLint on src/app).`);
