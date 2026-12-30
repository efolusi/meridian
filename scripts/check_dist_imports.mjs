// Every relative import in the npm build resolves to a file the package ships. A component whose import the build did not
// rewrite (seen in 2.21.1 work: `../runtime/glyphs.js`, which the package does not carry) builds without an error and
// breaks only in a consumer's bundler ("Module not found"). Run after scripts/build_npm.mjs. Optional argv[2]: the folder
// to read (default dist/). Exit 1 lists every import that does not resolve.
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dist = path.resolve(root, process.argv[2] || 'dist');
if (!fs.existsSync(dist)) {
  console.error(`check_dist_imports: ${path.relative(root, dist)} does not exist; run scripts/build_npm.mjs first`);
  process.exit(1);
}

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(m?js|d\.ts)$/.test(e.name)) files.push(p);
  }
};
walk(dist);

// import ... from '<spec>', export ... from '<spec>', import '<spec>', import('<spec>')
const SPEC = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\1/g;
const missing = [];
let count = 0;
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(SPEC)) {
    count++;
    const target = path.resolve(path.dirname(file), m[2]);
    const candidates = file.endsWith('.d.ts')
      ? // TypeScript reads './X.js' and './X.jsx' as './X.d.ts'.
        [target, target.replace(/\.jsx?$/, '.d.ts'), `${target}.d.ts`, path.join(target, 'index.d.ts')]
      : [target];
    if (!candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile()))
      missing.push(`${path.relative(root, file)}: '${m[2]}' does not resolve`);
  }
}
if (missing.length) {
  console.error(`${missing.length} relative import(s) in the npm build do not resolve:\n${missing.join('\n')}`);
  process.exit(1);
}
console.log(`check_dist_imports: ${count} relative imports in ${files.length} files all resolve`);
