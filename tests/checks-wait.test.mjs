import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD253: publish and production deploy wait for the exact-SHA checks run, so the wait must outlast the slowest
// checks job plus queue time, and the waiting job's own timeout must outlast the wait plus its own work.
// Every number is read from the files, so changing one without the others fails here.

const QUEUE_MARGIN_MIN = 10;
const OWN_WORK_MIN = 20;

const script = readFileSync('scripts/require_successful_checks.mjs', 'utf8');

// timeout-minutes of one job: the value between `  <job>:` and the next job id.
function jobTimeout(file, job) {
  const src = readFileSync(`.github/workflows/${file}`, 'utf8');
  const body = src.slice(src.indexOf(`\n  ${job}:\n`) + 1);
  const block = body.slice(0, body.slice(1).search(/\n {2}[A-Za-z0-9_-]+:\n/) + 1 || undefined);
  const minutes = Number(block.match(/\n {4}timeout-minutes: (\d+)\n/)?.[1]);
  expect(Number.isInteger(minutes), `${file} ${job} has timeout-minutes`).toBe(true);
  return minutes;
}

// The wait in minutes. One literal only: the function default and the command-line fallback share it.
function waitMinutes() {
  const literals = [...script.matchAll(/(\d+) \* 60_000/g)].map(([, n]) => Number(n));
  expect(literals, 'one source of truth for the wait').toHaveLength(1);
  return literals[0];
}

describe('checks wait (MD253)', () => {
  // smoke starts after the smoke parts, so the two add up. The jobs left out here run on pull requests only or are shorter.
  const slowestChecksJob = Math.max(
    jobTimeout('checks.yml', 'gates'),
    jobTimeout('checks.yml', 'smoke-part') + jobTimeout('checks.yml', 'smoke'),
  );

  it('waits longer than the slowest checks job plus queue time', () => {
    expect(waitMinutes()).toBeGreaterThanOrEqual(slowestChecksJob + QUEUE_MARGIN_MIN);
  });

  it('gives the publish build job the wait plus its own build and check run', () => {
    expect(jobTimeout('publish.yml', 'build')).toBeGreaterThan(waitMinutes() + OWN_WORK_MIN);
  });

  it('gives the production deploy job the wait plus its own build and check run', () => {
    expect(jobTimeout('deploy-production.yml', 'deploy')).toBeGreaterThan(waitMinutes() + OWN_WORK_MIN);
  });
});
