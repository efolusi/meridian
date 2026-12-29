// What the docs say the npm package holds, checked against the built package (dist/).
// Run after scripts/build_npm.mjs (scripts/check_all.mjs does).
//   - every component's .prompt.md ships beside its module;
//   - every name llms.txt imports from '@efolusi/meridian' is exported by index.js;
//   - every package file llms.txt names exists;
//   - the package README has the install command, the React version, the licence and the changelog link.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const failures = [];

if (!fs.existsSync(path.join(DIST, 'index.js'))) {
  console.error('dist/ is not built: run node scripts/build_npm.mjs first');
  process.exit(1);
}

let guides = 0;
for (const group of fs.readdirSync(path.join(ROOT, 'components')).sort()) {
  const dir = path.join(ROOT, 'components', group);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.prompt.md'))) {
    guides += 1;
    if (!fs.existsSync(path.join(DIST, group, f))) failures.push(`dist/${group}/${f} is missing`);
  }
}

const exported = new Set();
for (const m of fs.readFileSync(path.join(DIST, 'index.js'), 'utf8').matchAll(/export \{([^}]*)\}/g)) {
  for (const name of m[1].split(','))
    exported.add(
      name
        .trim()
        .split(/\s+as\s+/)
        .pop(),
    );
}
const llms = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
for (const m of llms.matchAll(/import \{([^}]*)\} from '@efolusi\/meridian'/g)) {
  for (const name of m[1]
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)) {
    if (!exported.has(name)) failures.push(`llms.txt imports ${name}, which index.js does not export`);
  }
}
for (const m of llms.matchAll(/@efolusi\/meridian\/([\w./-]+\.[a-z]+)/g)) {
  if (!fs.existsSync(path.join(DIST, m[1])))
    failures.push(`llms.txt names @efolusi/meridian/${m[1]}, which the package does not ship`);
}

const readme = fs.readFileSync(path.join(DIST, 'README.md'), 'utf8');
for (const [label, needle] of [
  ['install command', 'npm install @efolusi/meridian'],
  ['React version', '`react-dom` 18 or later'],
  ['licence', 'Licence: Apache-2.0'],
  ['changelog link', 'https://github.com/efolusi/meridian/blob/main/CHANGELOG.md'],
]) {
  if (!readme.includes(needle)) failures.push(`dist/README.md has no ${label} (${needle})`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`npm package claims hold (${guides} usage guides, ${exported.size} exports)`);
