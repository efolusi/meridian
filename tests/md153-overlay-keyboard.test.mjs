import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// MD153: overlays and menus were tested in jsdom only, which has no layout and hid the MD96 and MD144 faults (focus never
// entering a menu). The real-browser walks run in the smoke job: scripts/check_menu_focus.mjs for the three menus, and
// scripts/check_overlay_keyboard.mjs for Dialog, Drawer and Popover. This holds the map between the six components and the
// walk that covers each, so a component dropped from a walk, or a walk dropped from the workflow, is caught between smoke runs.
const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');
const menuWalk = readFileSync('scripts/check_menu_focus.mjs', 'utf8');
const overlayWalk = readFileSync('scripts/check_overlay_keyboard.mjs', 'utf8');

const COVERED_BY = {
  DropdownMenu: ['scripts/check_menu_focus.mjs', menuWalk],
  ContextMenu: ['scripts/check_menu_focus.mjs', menuWalk],
  Menubar: ['scripts/check_menu_focus.mjs', menuWalk],
  Dialog: ['scripts/check_overlay_keyboard.mjs', overlayWalk],
  Drawer: ['scripts/check_overlay_keyboard.mjs', overlayWalk],
  Popover: ['scripts/check_overlay_keyboard.mjs', overlayWalk],
};

describe('the real-browser keyboard walk of the overlays', () => {
  it.each(Object.entries(COVERED_BY))(
    '%s is rendered by a walk that the smoke job runs',
    (component, [script, source]) => {
      expect(source).toMatch(new RegExp(`C\\.${component}\\b|'${component}'`));
      expect(workflow).toContain(script);
    },
  );

  it('opens each overlay with the keyboard and reads where focus is, not a mock', () => {
    for (const source of [menuWalk, overlayWalk]) {
      expect(source).toContain('page.keyboard.press');
      expect(source).toContain('document.activeElement');
      expect(source).toContain('chromium');
    }
  });

  it('checks Escape and the return of focus to the trigger for every overlay', () => {
    expect(overlayWalk).toContain("press('Escape')");
    expect(overlayWalk).toContain('returns focus to the trigger');
    expect(menuWalk).toContain("press('Escape')");
    expect(menuWalk).toContain('returns focus to the trigger');
  });

  it('checks the page scroll lock on the components that have one, with a control that scrolls', () => {
    const dialog = readFileSync('components/feedback/Dialog.jsx', 'utf8');
    expect(dialog).toContain('useScrollLock(');
    expect(overlayWalk).toContain('document.body.style.overflow');
    expect(overlayWalk).toContain('mouse.wheel');
    expect(overlayWalk).toContain('the wheel scrolls the page again after close');
  });
});
