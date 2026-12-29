import { describe, expect, it } from 'vitest';
import { componentRules } from './helpers/component-css.mjs';

// No component removes the focus indicator. A rule that turns the outline off (`outline:none` or `outline:0`)
// either draws the ring in the same rule, or names here the rule in the same file that draws it for that element: the
// group around an inner field (`:focus-within`), the highlighted row of a list, the thumb of a slider, the dot of a
// page control. Every other element keeps the base ring of tokens/base.css. A new `outline:none` fails until it is
// listed with its indicator, and a listed indicator that is gone or draws no ring fails too.
const INDICATOR = {
  '.ef-composer__input': '.ef-composer:has(.ef-composer__input:focus-visible)',
  '.ef-promptsteps__other': '.ef-promptsteps__opt--other:has(.ef-promptsteps__other:focus-visible)',
  '.ef-richcomposer__input': '.ef-richcomposer:has(.ef-richcomposer__input:focus-visible)',
  // Recharts makes the chart surface a Tab stop (its accessibility layer); the layers and sectors take no keyboard focus.
  '.ef-chart .recharts-layer': '.ef-chart:has(.recharts-surface:focus-visible)',
  '.ef-chart .recharts-sector': '.ef-chart:has(.recharts-surface:focus-visible)',
  '.ef-chart .recharts-surface': '.ef-chart:has(.recharts-surface:focus-visible)',
  '.ef-chart .recharts-surface:focus-visible': '.ef-chart:has(.recharts-surface:focus-visible)',
  '.ef-combobox__item': '.ef-combobox__item[data-highlighted="true"]',
  '.ef-combobox__chips-input': '.ef-combobox__chips:focus-within',
  '.ef-input-group__control:focus': '.ef-input-group:focus-within',
  '.ef-otp__input:focus': '.ef-otp__slot[data-active]',
  '.ef-number__el:focus': '.ef-number:focus-within',
  // The choice rings its radio or checkbox, so a focused choice shows one ring (scripts/check_focus_ring.mjs).
  '.ef-questionnaire__choice input:focus-visible': '.ef-questionnaire__choice:has(input:focus-visible)',
  '.ef-questionnaire__input': '.ef-questionnaire__input:focus-visible',
  '.ef-slider__input:focus-visible': '.ef-slider__input:focus-visible::-webkit-slider-thumb',
  '.ef-menubar__trigger': '.ef-menubar__trigger:focus-visible',
  '.ef-navigation-menu__trigger': '.ef-navigation-menu__trigger:focus-visible',
  '.ef-navigation-menu__link': '.ef-navigation-menu__link:focus-visible',
  '.ef-dots__dot:focus-visible': '.ef-dots__dot:focus-visible::before',
  '.ef-command__input': '.ef-command__input-wrap:focus-within',
  '.ef-command__item': '.ef-command__item[data-selected="true"]',
  '.ef-context-menu__item': '.ef-context-menu__item:focus-visible',
  '.ef-dropdown-menu__item': '.ef-dropdown-menu__item:focus-visible',
};
const rules = componentRules();
const decls = (body) => body.split(';').map((d) => d.trim());
const offOutline = (body) => decls(body).some((d) => /^outline:\s*(none|0)$/.test(d));
const drawsRing = (body) => /focus-ring/.test(body);
const partsOf = (selector) =>
  selector
    .replace(/^@media[^{]*\{/, '')
    .split(/,(?![^(]*\))/)
    .map((s) => s.trim());

describe('no component removes the focus indicator', () => {
  const off = rules.filter((r) => offOutline(r.body) && !drawsRing(r.body));

  it('finds the rules it guards', () => {
    expect(off.length).toBeGreaterThan(10);
  });

  it('every outline:none without a ring in its own rule names the rule that draws the ring', () => {
    const bare = [];
    for (const r of off) {
      for (const part of partsOf(r.selector)) {
        const indicator = INDICATOR[part];
        if (!indicator) {
          bare.push(`${r.file}: ${part} turns the outline off and draws no ring`);
          continue;
        }
        const drawn = rules.some(
          (x) => x.file === r.file && partsOf(x.selector).includes(indicator) && drawsRing(x.body),
        );
        if (!drawn) bare.push(`${r.file}: ${part} names ${indicator}, which draws no ring`);
      }
    }
    expect(bare).toEqual([]);
  });

  it('a fixed rule carries the band outline, so a box-shadow of the page cannot take its ring away', () => {
    const r = rules.find(
      (x) => x.file === 'components/ai/PromptSteps.jsx' && x.selector === '.ef-promptsteps:focus-visible',
    );
    expect(r?.body).toContain('outline:2px solid var(--focus-ring-color);outline-offset:2px');
  });

  it('a dialog panel that takes focus draws the ring over its own elevation', () => {
    for (const [file, sel] of [
      ['components/feedback/Dialog.jsx', '.ef-dialog__content:focus-visible'],
      ['components/feedback/AlertDialog.jsx', '.ef-alertdialog__content:focus-visible'],
    ]) {
      const r = rules.find((x) => x.file === file && x.selector === sel);
      expect(r?.body, sel).toContain('outline:2px solid var(--focus-ring-color);outline-offset:2px');
      expect(r?.body, sel).toContain('box-shadow:var(--focus-ring),var(--shadow-xl)');
    }
  });
});
