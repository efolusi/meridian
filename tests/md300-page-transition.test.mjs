import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD300 (MD-M4, 2026-12-06 motion and feel audit): the page transition is shipped by tokens/base.css, so every page that
// loads the library cross-fades on a page change, on the tokens, with an opt-out. Pages used to cut hard, or carry their own copy.
const base = readFileSync('tokens/base.css', 'utf8');
const flat = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s/g, '');
const css = flat(base);

describe('the shipped page transition', () => {
  it('turns on the cross-document view transition, after the cascade layer (an at-rule cannot sit in @layer)', () => {
    const at = css.indexOf('@view-transition{navigation:auto}');
    expect(at).toBeGreaterThan(-1);
    const start = css.indexOf('@layermeridian{');
    let depth = 0;
    let end = -1;
    for (let i = css.indexOf('{', start); i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    expect(end).toBeGreaterThan(start);
    expect(at).toBeGreaterThan(end);
  });

  it('fades the root over --dur-base on --ease-enter, under no-preference only', () => {
    expect(css).toContain(
      '@media(prefers-reduced-motion:no-preference){::view-transition-group(*),::view-transition-old(root),::view-transition-new(root){animation-duration:var(--dur-base);animation-timing-function:var(--ease-enter)}}',
    );
  });

  it('moves nothing: opacity only (no transform, clip or filter on the root snapshots)', () => {
    const block =
      /::view-transition-group\(\*\),::view-transition-old\(root\),::view-transition-new\(root\)\{([^}]*)\}/.exec(
        css,
      )[1];
    expect(block).not.toMatch(/transform|clip-path|filter|translate|scale/);
  });

  it('writes no literal duration or curve', () => {
    const block = /@view-transition\{navigation:auto\}([\s\S]*)$/.exec(css)[1];
    expect(block).not.toMatch(/\d(ms|s)\b/);
    expect(block).not.toMatch(/cubic-bezier|ease-in|ease-out|linear/);
  });

  it('opts out with data-page-transition="off": no animation on the groups and the snapshots', () => {
    for (const part of ['group', 'old', 'new']) {
      expect(css).toContain(`html[data-page-transition="off"]::view-transition-${part}(*)`);
    }
    expect(css).toMatch(/html\[data-page-transition="off"\]::view-transition-new\(\*\)\{animation:none!important\}/);
  });

  it('keeps the reduced-motion rule: old and new cross-fade over --dur-fast, the groups stop', () => {
    expect(css).toContain(
      '@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-image-pair(*){animation-duration:var(--ef-motion-guard)!important;animation-iteration-count:1!important}::view-transition-old(*),::view-transition-new(*){animation-duration:var(--dur-fast)!important;animation-iteration-count:1!important}}',
    );
    // and the shipped rule does not undo it: under reduce it applies nothing of its own
    expect(css).not.toMatch(/prefers-reduced-motion:reduce\)\{[^}]*view-transition-old\(root\)/);
  });

  it('is documented in guidelines/motion.md with the opt-out and the reduced-motion behaviour', () => {
    const page = readFileSync('guidelines/motion.md', 'utf8');
    const at = page.indexOf('## Page transition');
    const text = page.slice(at, page.indexOf('\n## ', at + 1));
    expect(text).toContain('@view-transition { navigation: auto }');
    expect(text).toContain('data-page-transition="off"');
    expect(text).toContain('--dur-base');
    expect(text).toContain('--ease-enter');
    expect(text).toMatch(/reduce/);
    expect(text).toMatch(/startViewTransition/);
  });
});
