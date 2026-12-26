// MD252: the browser check (scripts/check_actions_wrap.mjs) measured only the default side of Drawer (bottom) and Sheet (right), and
// stayed green when the Dialog footer stopped wrapping. jsdom has no layout; this file pins that the sides exist, that the scenes
// the check runs are the ones that exist, and that the row-wrap assertion is in the script and in its CI step.
import { readFileSync } from 'node:fs';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerTitle } from '../components/overlay/Drawer.jsx';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetTitle } from '../components/overlay/Sheet.jsx';
import { Button } from '../components/forms/Button.jsx';

const script = readFileSync('scripts/check_actions_wrap.mjs', 'utf8');
const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');

describe('the sides the check runs are real sides of the components', () => {
  it.each(['top', 'left', 'right', 'bottom'])('Drawer direction %s', (direction) => {
    render(
      <Drawer defaultOpen direction={direction}>
        <DrawerContent>
          <DrawerTitle>t</DrawerTitle>
          <DrawerDescription>d</DrawerDescription>
          <DrawerFooter>
            <Button>Ok</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>,
    );
    expect(document.querySelector('.ef-drawer').getAttribute('data-vaul-drawer-direction')).toBe(direction);
  });

  it.each(['top', 'left', 'right', 'bottom'])('Sheet side %s', (side) => {
    render(
      <Sheet defaultOpen>
        <SheetContent side={side}>
          <SheetTitle>t</SheetTitle>
          <SheetDescription>d</SheetDescription>
          <SheetFooter>
            <Button>Ok</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    expect(document.querySelector('.ef-sheet').getAttribute('data-side')).toBe(side);
  });
});

describe('the browser check runs every side', () => {
  it.each(['drawertop', 'drawerleft', 'drawerright', 'sheettop', 'sheetleft', 'sheetbottom'])(
    'has a scene for %s',
    (scene) => {
      expect(script).toMatch(new RegExp(`\\n  ${scene}: panelFooter\\(`));
    },
  );

  it('opens each side by its scene name (Drawer direction, Sheet side)', () => {
    expect(script).toContain('direction: side');
    expect(script).toContain('{ side }');
    expect(script).toMatch(/\['top', 'left', 'right'\]\.map\(\(side\) => \[`drawer\$\{side\}`, side\]\)/);
    expect(script).toMatch(/\['top', 'left', 'bottom'\]\.map\(\(side\) => \[`sheet\$\{side\}`, side\]\)/);
  });
});

describe('the browser check fails a footer that stops wrapping', () => {
  it('sets rowWrap on the Dialog footer and on the panel footers', () => {
    expect(script).toMatch(/dialog: \{[^}]*rowWrap: 480/);
    expect(script).toMatch(/const panelFooter = [^;]*rowWrap: 480/);
  });

  it('compares the room the buttons need with the rows they sit in', () => {
    expect(script).toContain('squeezed, not wrapped');
    expect(script).toContain('and sit in ${rows} rows');
  });

  it('the CI step names the containers the script runs, the donut included', () => {
    const step = workflow.split('\n').find((line) => line.includes('scripts/check_actions_wrap.mjs')) ?? '';
    expect(step).toContain('check_actions_wrap.mjs');
    // The step's name and the comment lines right above it (MD259: the name is short, the list of containers is the comment).
    const lines = workflow.split('\n');
    // Walk up from the run line past the step's own keys (name, if) to the comment block above it.
    let from = lines.indexOf(step);
    while (!lines[from].trim().startsWith('- name:')) from -= 1;
    const nameLine = from;
    while (lines[from - 1].trim().startsWith('#')) from -= 1;
    const name = lines.slice(from, nameLine + 1).join(' ');
    for (const word of [
      'Dialog',
      'Drawer',
      'Sheet',
      'Card',
      'SiteHeader',
      'Banner',
      'Toast',
      'FeatureCard',
      'DonutChart',
    ])
      expect(name).toContain(word);
  });
});
