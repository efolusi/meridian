import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD54 (warm glass, design-tokens docs/glass.md): sheets, drawers and the context menu sit on thick glass. An opacity entrance
// shows the text behind them for the length of the animation, so they enter by transform only, and under reduced motion they
// appear at once (no ef-reduce-fade).
// Decided 2026-12-07 for three panels: DropdownMenu, Popover and HoverCard fade in, and the fade is bounded: its own animation over
// --dur-fast (120 ms), never over the move's duration, so the panel is opaque after 120 ms. Under reduced motion they cross-fade.
// Sheet and Drawer stay transform-only (a large panel that lets text read through is worse); the context menu and the Command
// palette do not animate in at all.
const SLIDERS = {
  'components/overlay/Sheet.jsx': 'ef-sheet',
  'components/overlay/Drawer.jsx': 'ef-drawer',
  'components/overlay/ContextMenu.jsx': 'ef-context-menu__content',
};
const FADERS = {
  'components/overlay/Popover.jsx': { cls: 'ef-popover__panel', enter: 'ef-pop-in', fade: 'ef-pop-fade' },
  'components/overlay/DropdownMenu.jsx': {
    cls: 'ef-dropdown-menu__content',
    enter: 'ef-dropdown-menu-in',
    fade: 'ef-dropdown-menu-fade',
  },
  'components/overlay/HoverCard.jsx': {
    cls: 'ef-hovercard__panel',
    enter: 'ef-hovercard-in',
    fade: 'ef-hovercard-fade',
  },
};

const keyframes = (css) =>
  [...css.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => ({ name: m[1], body: m[2] }));

describe('overlays on glass that slide never animate opacity', () => {
  for (const [file, cls] of Object.entries(SLIDERS)) {
    const src = readFileSync(file, 'utf8');
    it(`${file}: its keyframes move, they do not fade`, () => {
      const frames = keyframes(src);
      expect(frames.length, file).toBeGreaterThan(0);
      for (const k of frames) expect(k.body, `${file} @keyframes ${k.name}`).not.toMatch(/opacity/);
    });
    it(`${file}: under reduced motion it appears at once`, () => {
      const reduce = [...src.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^@]*?\}\})/g)]
        .map((m) => m[1])
        .filter((b) => b.includes(cls));
      expect(reduce.length, `${file} has a reduced-motion rule for .${cls}`).toBeGreaterThan(0);
      for (const b of reduce) {
        expect(b, file).not.toMatch(/ef-reduce-fade/);
        expect(b, file).toMatch(/animation:none/);
      }
    });
  }
});

describe('menus and popovers fade in, and the fade is short', () => {
  for (const [file, { cls, enter, fade }] of Object.entries(FADERS)) {
    const src = readFileSync(file, 'utf8');
    it(`${file}: its fade keyframe goes from opacity 0, and the move keyframe has no opacity`, () => {
      const frame = keyframes(src).find((k) => k.name === fade);
      expect(frame, `${file} @keyframes ${fade}`).toBeDefined();
      expect(frame.body.replace(/\s/g, ''), `${file} @keyframes ${fade}`).toBe('from{opacity:0}');
      const move = keyframes(src).find((k) => k.name === enter);
      expect(move.body, `${file} @keyframes ${enter}`).not.toMatch(/opacity/);
    });
    it(`${file}: the fade runs over --dur-fast on --ease-enter, in the same animation list as the move`, () => {
      expect(src).toMatch(
        new RegExp(
          `\\.${cls}\\{[^}]*animation:${enter} var\\(--dur-(?:base|fast)\\) var\\(--ease-enter\\),${fade} var\\(--dur-fast\\) var\\(--ease-enter\\)\\}`,
        ),
      );
    });
    it(`${file}: under reduced motion it cross-fades over --dur-fast`, () => {
      const reduce = [...src.matchAll(/@media \(prefers-reduced-motion:reduce\)\{([^@]*?\}\})/g)]
        .map((m) => m[1])
        .filter((b) => b.includes(cls));
      expect(reduce.length, `${file} has a reduced-motion rule for .${cls}`).toBeGreaterThan(0);
      for (const b of reduce) expect(b, file).toMatch(/animation-name:ef-reduce-fade/);
    });
  }
});

// MD54: the panels sit on thick glass: the material.thick tint with the fixed sheet blur.
const THICK_BG = 'background:color-mix(in srgb,var(--material-tint) calc(var(--material-thick) * 100%),transparent)';
const THICK_BLUR = 'backdrop-filter:blur(var(--material-blur-thick)) saturate(var(--material-saturate))';
const PANEL = {
  'components/overlay/Popover.jsx': '.ef-popover__panel',
  'components/overlay/DropdownMenu.jsx': '.ef-dropdown-menu__content',
  'components/overlay/ContextMenu.jsx': '.ef-context-menu__content',
  'components/overlay/HoverCard.jsx': '.ef-hovercard__panel',
  'components/overlay/Drawer.jsx': '.ef-drawer[data-vaul-drawer-direction]',
  'components/overlay/Sheet.jsx': '.ef-sheet[data-side]',
};
describe('overlay panels are thick glass', () => {
  for (const [file, sel] of Object.entries(PANEL)) {
    it(`${file}: ${sel}`, () => {
      const src = readFileSync(file, 'utf8');
      const at = src.indexOf(`${sel}{`);
      expect(at, `${file} has a ${sel} rule`).toBeGreaterThanOrEqual(0);
      const body = src.slice(at, src.indexOf('}', at));
      expect(body).toContain(THICK_BG);
      expect(body).toContain(`-webkit-${THICK_BLUR}`);
      expect(body).toContain(THICK_BLUR);
      expect(body).not.toContain('background:var(--surface-card)');
    });
  }
});
