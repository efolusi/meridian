import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD298 (MD-M2, 2026-12-06 motion and feel audit): menus and popovers arrive instead of popping, and the menus a person
// opens many times a day do not animate on the way in. They sit on glass, so they keep the MD54 rule: transform only, no
// opacity (tests/overlay-no-opacity-entrance.test.mjs). Enter over --dur-base (HoverCard: --dur-fast, it opens on hover like a
// Tooltip), travel --shift-sm away from the trigger, exit over --dur-fast; under reduced motion they appear at once.
const read = (name) => readFileSync(`components/overlay/${name}.jsx`, 'utf8');
const flat = (s) => s.replace(/\s/g, '');
const keyframe = (src, name) => new RegExp(`@keyframes ${name}\\{([^@]*?\\}\\})`).exec(src)?.[1] ?? '';

const PANELS = [
  {
    file: 'DropdownMenu',
    panel: '.ef-dropdown-menu__content',
    enter: 'ef-dropdown-menu-in',
    exit: 'ef-dropdown-menu-out',
    duration: '--dur-base',
    scales: true,
  },
  {
    file: 'Popover',
    panel: '.ef-popover__panel',
    enter: 'ef-pop-in',
    exit: 'ef-popover-out',
    duration: '--dur-base',
    scales: false,
  },
  {
    file: 'HoverCard',
    panel: '.ef-hovercard__panel',
    enter: 'ef-hovercard-in',
    exit: 'ef-hovercard-out',
    duration: '--dur-fast',
    scales: false,
  },
];

describe('a menu or popover arrives over its token, 4 px from the trigger side, with no opacity', () => {
  for (const { file, panel, enter, exit, duration, scales } of PANELS) {
    const src = read(file);
    const text = flat(src);

    it(`${file}: enters over var(${duration}) on --ease-enter`, () => {
      expect(text).toContain(`animation:${enter}var(${duration})var(--ease-enter)`);
    });

    it(`${file}: the enter and the exit travel by --shift-sm through the side variables, with no literal px and no opacity`, () => {
      for (const name of [enter, exit]) {
        const body = flat(keyframe(src, name));
        expect(body, name).toContain('translate(var(--ef-enter-x,0px),var(--ef-enter-y,0px))');
        expect(body, name).not.toMatch(/opacity|\d+px(?!\))/);
        if (scales) expect(body, name).toContain('scale(var(--motion-enter-scale-sm))');
      }
    });

    it(`${file}: moves away from the trigger on every side`, () => {
      const p = panel.replace('.', '\\.');
      expect(text).toMatch(
        new RegExp(`${p}\\[data-side=bottom\\]\\{--ef-enter-y:calc\\(-1\\*var\\(--shift-sm\\)\\)\\}`),
      );
      expect(text).toMatch(new RegExp(`${p}\\[data-side=top\\]\\{--ef-enter-y:var\\(--shift-sm\\)\\}`));
      expect(text).toMatch(new RegExp(`${p}\\[data-side=left\\]\\{--ef-enter-x:var\\(--shift-sm\\)\\}`));
      expect(text).toMatch(
        new RegExp(`${p}\\[data-side=right\\]\\{--ef-enter-x:calc\\(-1\\*var\\(--shift-sm\\)\\)\\}`),
      );
    });

    it(`${file}: exits over --dur-fast, no longer than its enter`, () => {
      expect(text).toContain(`animation:${exit}var(--dur-fast)var(--ease-exit)forwards`);
    });

    it(`${file}: under reduced motion it appears at once (the shift is 0 and the scale 1 there too)`, () => {
      expect(text).toContain(`@media(prefers-reduced-motion:reduce){${panel}{animation:none}}`);
    });
  }
});

describe('the menus that are opened many times a day do not animate in', () => {
  it('ContextMenu has no enter keyframes and no enter animation, and keeps its exit', () => {
    const src = read('ContextMenu');
    expect(src).not.toMatch(/animation:ef-context-menu-in/);
    expect(src).not.toMatch(/@keyframes ef-context-menu-in/);
    expect(flat(src)).toContain('animation:ef-context-menu-outvar(--dur-fast)var(--ease-exit)forwards');
  });

  it('the Command palette holds its dialog still on the way in, scrim included, and keeps the exit', () => {
    const text = flat(read('Command'));
    expect(text).toContain(
      '.ef-dialog__overlay[data-state="open"]:has(>.ef-command-dialog),.ef-dialog__overlay[data-state="open"]>.ef-command-dialog{animation:none}',
    );
    // only the open state is switched off: the closed rule of the Dialog is not touched here
    expect(text).not.toMatch(/data-state="closed"\][^{]*\{animation:none/);
  });
});
