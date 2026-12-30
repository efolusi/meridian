import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A smoke part runs every check of its own even after one turns red, so one run shows every red at once. A chain that stops at the
// first red hid the a11y step for a whole release train behind a slow speed step.
const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');
const between = (from, to) => workflow.slice(workflow.indexOf(`\n  ${from}:\n`), workflow.indexOf(`\n  ${to}:\n`));
const job = between('smoke-part', 'smoke');
const steps = job.split('\n      - ').slice(1);
const checks = steps.slice(steps.findIndex((s) => s.includes('id: playwright')) + 1);
const parts = job
  .match(/\n {8}part: \[(.+)\]\n/)[1]
  .split(',')
  .map((part) => part.trim());
const partOf = (step) => step.match(/\n\s+if: \$\{\{ .*\bmatrix\.part == '([a-z-]+)' /)?.[1];

describe('smoke parts', () => {
  it('run every check after the setup steps, also when an earlier check failed', () => {
    expect(checks.length).toBeGreaterThan(20);
    const chained = checks
      .filter((s) => !/\n\s+if: \$\{\{ (always|failure)\(\) && matrix\.part == '[a-z-]+' \}\}/.test(s))
      .filter(
        (s) =>
          !/\n\s+if: \$\{\{ !cancelled\(\) && matrix\.part == '[a-z-]+' && steps\.[a-z-]+\.outcome == 'success' \}\}/.test(
            s,
          ),
      )
      .map((s) => s.split('\n')[0]);
    expect(chained).toEqual([]);
  });

  it('give every step to a part that runs, and every part a step', () => {
    // A step with a misspelled part would be skipped in every part, and the run would stay green.
    expect([...new Set(checks.map(partOf))].sort()).toEqual([...parts].sort());
  });

  it('show every red part in one run', () => {
    expect(job).toMatch(/\n {6}fail-fast: false\n/);
  });
});

describe('smoke, the required status check', () => {
  const smoke = between('smoke', 'next-fixture');

  it('waits for every part and runs also when one failed: a skipped required check counts as passed', () => {
    expect(smoke).toMatch(/\n {4}needs: smoke-part\n/);
    expect(smoke).toMatch(/\n {4}if: \$\{\{ always\(\) \}\}\n/);
    expect(smoke).toContain('RESULT: ${{ needs.smoke-part.result }}');
  });

  it.each([
    ['success', true],
    ['failure', false],
    ['cancelled', false],
    ['skipped', false],
    ['', false],
  ])('parts "%s": green is %s', (result, green) => {
    const script = smoke.match(/\n {8}run: \|\n((?: {10}.*\n)+)/)[1];
    const run = spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, RESULT: result } });
    expect(run.error).toBeUndefined();
    expect(run.status === 0).toBe(green);
  });
});
