import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The smoke job runs every check even after one turns red, so one run shows every red at once. A chain that stops at the
// first red hid the a11y step for a whole release train behind a slow speed step.
const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');
const smoke = workflow.slice(workflow.indexOf('\n  smoke:'), workflow.indexOf('\n  next-fixture:'));
const steps = smoke.split('\n      - ').slice(1);

describe('smoke job', () => {
  it('runs every check after the setup steps, also when an earlier check failed', () => {
    const setupDone = steps.findIndex((s) => s.includes('id: playwright'));
    expect(setupDone).toBeGreaterThan(-1);
    const chained = steps
      .slice(setupDone + 1)
      .filter((s) => !/\n\s+if: (always|failure)\(\)/.test(s))
      .filter((s) => !/\n\s+if: \$\{\{ !cancelled\(\) && steps\.[a-z-]+\.outcome == 'success' \}\}/.test(s))
      .map((s) => s.split('\n')[0]);
    expect(chained).toEqual([]);
  });
});
