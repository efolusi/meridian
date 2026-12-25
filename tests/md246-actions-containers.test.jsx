// MD246: the other containers that hold actions, measured at 320px with long Indonesian labels (scripts/check_actions_wrap.mjs). Red on
// main: the Dialog, Drawer and Sheet footers, the Card header action, the SiteHeader actions and menu panel, the Banner action. Green on
// main: the Toast action and the FeatureCard call to action (neither holds a Button). jsdom has no layout; this file pins the opt-ins and
// the rules the browser check measures, and that every scene is in the check.
import { readFileSync } from 'node:fs';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogFooter, DialogTitle, DialogDescription } from '../components/feedback/Dialog.jsx';
import { Drawer, DrawerContent, DrawerFooter, DrawerTitle, DrawerDescription } from '../components/overlay/Drawer.jsx';
import { Sheet, SheetContent, SheetFooter, SheetTitle, SheetDescription } from '../components/overlay/Sheet.jsx';
import { Card, CardAction, CardHeader, CardTitle } from '../components/display/Card.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { Button } from '../components/forms/Button.jsx';

const read = (file) => readFileSync(file, 'utf8');
const rule = (file, selector) =>
  read(file)
    .split('\n')
    .find((line) => line.startsWith(selector)) ?? '';
const optsIn = (selector) => document.querySelector(selector).hasAttribute('data-wrap-buttons');

describe('the footers of Dialog, Drawer and Sheet opt in', () => {
  it('DialogFooter', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>t</DialogTitle>
          <DialogDescription>d</DialogDescription>
          <DialogFooter>
            <Button>Ok</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    expect(optsIn('.ef-dialog__footer')).toBe(true);
  });

  it('DrawerFooter', () => {
    render(
      <Drawer defaultOpen>
        <DrawerContent>
          <DrawerTitle>t</DrawerTitle>
          <DrawerDescription>d</DrawerDescription>
          <DrawerFooter>
            <Button>Ok</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>,
    );
    expect(optsIn('.ef-drawer__footer')).toBe(true);
  });

  it('SheetFooter', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetTitle>t</SheetTitle>
          <SheetDescription>d</SheetDescription>
          <SheetFooter>
            <Button>Ok</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    expect(optsIn('.ef-sheet__footer')).toBe(true);
  });

  it('the footer row wraps from 480px, where it stops being a column', () => {
    const media =
      read('components/feedback/Dialog.jsx')
        .split('\n')
        .find((line) => line.startsWith('@media(min-width:480px){.ef-dialog__footer{')) ?? '';
    expect(media).toContain('flex-direction:row');
    expect(media).toContain('flex-wrap:wrap');
  });
});

describe('the Card header action', () => {
  it('CardAction opts in', () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>t</CardTitle>
          <CardAction>
            <Button>Ok</Button>
          </CardAction>
        </CardHeader>
      </Card>,
    );
    expect(container.querySelector('.ef-card__action').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('the action column is capped, so the title keeps its room', () => {
    expect(rule('components/display/Card.jsx', '.ef-card__header:has(.ef-card__action){')).toContain(
      'grid-template-columns:minmax(0,1fr) fit-content(60%)',
    );
  });
});

describe('the SiteHeader primary action', () => {
  it('the header tools and the menu panel both opt in', () => {
    const { container } = render(<SiteHeader brand="Efolusi" tools={{ primary: { label: 'Ok', href: '#ok' } }} />);
    expect(container.querySelector('.ef-site-header__inner > .ef-header-tools').hasAttribute('data-wrap-buttons')).toBe(
      true,
    );
    expect(container.querySelector('.ef-site-header__panel-actions').hasAttribute('data-wrap-buttons')).toBe(true);
  });
});

describe('the Banner action', () => {
  it('is capped at 60% of the row, so its label wraps and the text keeps its room', () => {
    expect(rule('components/feedback/Banner.jsx', '.ef-banner__action{')).toContain('max-width:60%');
  });
});

describe('the browser check', () => {
  const script = read('scripts/check_actions_wrap.mjs');
  it.each([
    'dialog',
    'drawer',
    'sheet',
    'cardaction',
    'siteheader',
    'siteheaderpanel',
    'banner',
    'toast',
    'featurecard',
  ])('has a scene for %s', (scene) => {
    expect(script).toMatch(new RegExp(`\\n  ${scene}: (\\{|panelFooter\\()`));
  });
});
