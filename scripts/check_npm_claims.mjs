// What the docs say the npm package holds, checked against the built package (dist/).
// Run after scripts/build_npm.mjs (scripts/check_all.mjs does).
//   - every component's .prompt.md ships beside its module;
//   - every name llms.txt imports from '@efolusi/meridian' is exported by index.js;
//   - every package file llms.txt names exists;
//   - the package README has the install command, the React version, the licence and the changelog link;
//   - the package README names every dependency, says what an upgrade can break and which packages ship with it,
//     links a whole first page, and gives the component count the repository README gives for the same commit;
//   - every relative import in a shipped .d.ts names a file the package ships (no source .jsx path).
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

const pkg = JSON.parse(fs.readFileSync(path.join(DIST, 'package.json'), 'utf8'));
for (const dep of Object.keys(pkg.dependencies || {})) {
  if (!readme.includes(`\`${dep}\``)) failures.push(`dist/README.md does not name the dependency ${dep}`);
}
for (const [label, needle] of [
  ['upgrade statement', 'a patch never does'],
  ['first page link', 'guidelines/frameworks.md#vite-or-any-react-bundler'],
  ...['tokens', 'icons', 'guard', 'cli'].map((p) => [`lockstep package ${p}`, `\`@efolusi/meridian-${p}\``]),
]) {
  if (!readme.includes(needle)) failures.push(`dist/README.md has no ${label} (${needle})`);
}
// The rule check_public_facts.py counts the repository README by: components/runtime/ holds helpers.
let components = 0;
for (const group of fs.readdirSync(path.join(ROOT, 'components'))) {
  const dir = path.join(ROOT, 'components', group);
  if (group === 'runtime' || !fs.statSync(dir).isDirectory()) continue;
  components += fs.readdirSync(dir).filter((f) => f.endsWith('.jsx')).length;
}
if (!readme.includes(`${components} accessible React components`))
  failures.push(`dist/README.md does not give the component count ${components}`);

const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
let typeImports = 0;
for (const file of walk(DIST).filter((f) => f.endsWith('.d.ts'))) {
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/(?:from\s+|import\()'(\.{1,2}\/[^']+)'/g)) {
    typeImports += 1;
    const target = path.resolve(path.dirname(file), m[1]);
    const shipped = [target, target.replace(/\.js$/, '.d.ts'), `${target}.d.ts`, path.join(target, 'index.d.ts')];
    if (m[1].endsWith('.jsx') || !shipped.some((t) => fs.existsSync(t) && fs.statSync(t).isFile()))
      failures.push(`${path.relative(ROOT, file)} imports ${m[1]}, which the package does not ship`);
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`npm package claims hold (${guides} usage guides, ${exported.size} exports, ${typeImports} type imports)`);
