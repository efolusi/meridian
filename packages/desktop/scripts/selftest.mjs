// Starts the built shell with MERIDIAN_DESKTOP_SELFTEST=1 and checks what its first frame rendered:
// a Meridian token resolved, the SideNav and SegmentedControl parts, the terminal view and a theme.
// Opens a window for a few seconds. Usage: node scripts/selftest.mjs [path to the built binary]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const bin = process.argv[2] ?? fileURLToPath(new URL('../src-tauri/target/debug/meridian-desktop', import.meta.url));
const TIMEOUT_MS = 60_000;

const child = spawn(bin, [], {
  env: { ...process.env, MERIDIAN_DESKTOP_SELFTEST: '1' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let out = '';
child.stdout.on('data', (d) => (out += d));
const timer = setTimeout(() => child.kill('SIGTERM'), TIMEOUT_MS);

child.on('close', (code) => {
  clearTimeout(timer);
  const line = out.split('\n').find((l) => l.startsWith('meridian-desktop-selftest '));
  if (!line) fail(`no report within ${TIMEOUT_MS / 1000} s (exit ${code})`);
  const report = JSON.parse(line.slice('meridian-desktop-selftest '.length));
  const missing = ['token', 'sidenav', 'segmented', 'terminal'].filter((k) => report[k] !== true);
  if (!['light', 'dark'].includes(report.theme)) missing.push('theme');
  if (missing.length) fail(`missing: ${missing.join(', ')} (${line})`);
  console.log(`selftest passed: ${JSON.stringify(report)}`);
});

function fail(why) {
  console.error(`selftest failed: ${why}`);
  process.exit(1);
}
