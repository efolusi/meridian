import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keyframesOf, rulesOf } from './helpers/component-css.mjs';

// WCAG 2.2.2 (Pause, Stop, Hide): a blink that starts on its own stops within five seconds. The Terminal caret
// blinks once a second, five times, and then rests visible; under reduced motion the guard in tokens/base.css
// runs it once for 0.01 ms, so it rests visible from the start. scripts/check_reduced_motion.mjs proves both in
// Chromium; this test pins the rule the browser reads.
const src = readFileSync('components/code/Terminal.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const caret = rulesOf(css).find((r) => r.selector === '.ef-term__caret').body;

describe('the Terminal caret stops blinking after five seconds', () => {
  it('blinks once a second, five times, and never forever', () => {
    expect(caret).toMatch(/animation:ef-term-caret 1s steps\(1\) 5(;|$)/);
    expect(caret).not.toMatch(/infinite/);
  });

  it('rests visible: each blink ends on, and the rule hides nothing when the blinks are over', () => {
    const [frames] = keyframesOf(css).filter((k) => k.name === 'ef-term-caret');
    expect(frames.body.replace(/\s/g, '')).toBe('0%,100%{opacity:1}50%{opacity:0}');
    expect(caret).not.toMatch(/opacity|animation-fill-mode|forwards|both/);
  });

  it('is not one of the loops the reduced-motion test lists as infinite', () => {
    const guardTest = readFileSync('tests/md122-reduced-motion-guard.test.mjs', 'utf8');
    expect(guardTest).not.toContain("'.ef-term__caret'");
  });

  it('the browser check proves the rest, with and without reduced motion', () => {
    const check = readFileSync('scripts/check_reduced_motion.mjs', 'utf8');
    expect(check).toContain("'.ef-term__caret'");
    expect(check).toMatch(/WCAG 2\.2\.2/);
  });
});
