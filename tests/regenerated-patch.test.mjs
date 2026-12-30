import { describe, expect, it } from 'vitest';
import { budgetChanges, isLooser, isNoise, summary } from '../scripts/regenerated_patch.mjs';

const BUDGET = 'scripts/size_budget.json';

describe('regenerated.patch (the regenerate job of checks.yml)', () => {
  it('lists the budget entries that moved, and calls growth and a removed entry looser', () => {
    const changes = budgetChanges({ same: 1, up: 100, down: 100, gone: 5 }, { same: 1, up: 900, down: 50, fresh: 7 });
    expect(changes).toEqual([
      { name: 'up', before: 100, after: 900 },
      { name: 'down', before: 100, after: 50 },
      { name: 'gone', before: 5, after: null },
      { name: 'fresh', before: null, after: 7 },
    ]);
    expect(changes.filter(isLooser).map((c) => c.name)).toEqual(['up', 'gone']);
  });

  it('warns in the summary when the patch loosens the budget, with the numbers', () => {
    const text = summary(
      ['_ds_bundle.js', BUDGET],
      budgetChanges({ '_ds_bundle.js': 1000 }, { '_ds_bundle.js': 1500 }),
    );
    expect(text).toContain('Warning: this patch loosens the size budget');
    expect(text).toContain('| `_ds_bundle.js` | 1000 | 1500 | +500 (looser) |');
    expect(text).toContain('git apply regenerated.patch');
  });

  it('does not warn when the budget only shrinks', () => {
    const text = summary([BUDGET], budgetChanges({ a: 1000 }, { a: 400 }));
    expect(text).not.toContain('Warning');
    expect(text).toContain('| `a` | 1000 | 400 | -600 |');
  });

  it('offers no patch for budget noise the gate accepts, and says the failure is something else', () => {
    expect(isNoise([BUDGET], { a: 1000 }, { a: 1100 })).toBe(true);
    expect(isNoise([BUDGET], { a: 1000 }, { a: 2000 })).toBe(false);
    expect(isNoise(['_ds_bundle.js', BUDGET], { a: 1000 }, { a: 1100 })).toBe(false);
    expect(summary([], [])).toContain('failed on something else');
  });
});
