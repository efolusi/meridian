// MD224: the wrap rules for a Button inside a container are written once, in Button, and a container opts in with data-wrap-buttons.
// jsdom has no layout, so the geometry is measured in Chromium (scripts/check_alert_action.mjs, check_card_footer.mjs,
// check_actions_wrap.mjs); this file pins where the rules live and which containers opt in.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Alert, AlertAction } from '../components/feedback/Alert.jsx';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
} from '../components/feedback/AlertDialog.jsx';
import { Card, CardFooter } from '../components/display/Card.jsx';
import { Item, ItemActions } from '../components/display/Item.jsx';
import { Hero } from '../components/marketing/Hero.jsx';
import { Button } from '../components/forms/Button.jsx';

const files = execFileSync('git', ['ls-files', 'components/*.jsx'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const button = readFileSync('components/forms/Button.jsx', 'utf8').split('\n');
const rule = (selector) => button.find((line) => line.startsWith(selector)) ?? '';
const HOOK = '[data-wrap-buttons]';

describe('the wrap rules live in Button, once', () => {
  it('a Button inside an opted-in container is capped at it and may wrap its label', () => {
    const line = rule(`${HOOK} .ef-btn{`);
    expect(line).toContain('max-width:100%');
    expect(line).toContain('white-space:normal');
  });

  it('each size keeps its own control height as the minimum, not as a fixed height', () => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const line = rule(`${HOOK} .ef-btn--${size}:not(.ef-btn--link){`);
      expect(line).toContain('height:auto');
      expect(line).toContain(`min-height:var(--control-h-${size})`);
      // The Button's own line height stays: a short label's text must not move by a sub-pixel (pixel-identical to main at 1280px).
      expect(line).not.toContain('line-height');
    }
  });

  it('only tokens are used: no raw length or colour in the rules', () => {
    const added = button.filter((l) => l.startsWith(`${HOOK} `));
    // Six app sizes and the two product page sizes (page, page-sm).
    expect(added.length).toBe(8);
    // The one literal is the 1px sm padding (see the next test); every other length is a token.
    for (const l of added) expect(l.replace('padding-block:1px', '')).not.toMatch(/\d+px|#[0-9a-f]{3,8}\b|rgb\(/i);
  });

  // At compact density sm is 24px high (tokens/spacing.css). A 2px padding-block makes a short sm label 25.5px there
  // (13px x 1.5 line height + 4px + 2px border), so sm uses 1px (23.5px, under the 24px minimum). The browser checks measure compact density.
  it('sm keeps a 1px padding-block, so a short label is still its minimum height at compact density', () => {
    const line = rule(`${HOOK} .ef-btn--sm:not(.ef-btn--link){`);
    expect(line).toContain('padding-block:1px');
    expect(line).not.toContain('padding-block:var(--space-0-5)');
  });

  it('Button itself still does not wrap outside an opted-in container', () => {
    const base = button.find((line) => line.startsWith('.ef-btn{display:inline-flex')) ?? '';
    expect(base).toContain('white-space:nowrap');
  });

  it('no other component carries a copy of the rules', () => {
    const copies = files
      .filter((file) => file !== 'components/forms/Button.jsx')
      .filter((file) => /\.ef-btn--xl:not\(\.ef-btn--link\)\{height:auto/.test(readFileSync(file, 'utf8')));
    expect(copies).toEqual([]);
  });
});

describe('the containers opt in', () => {
  const attr = (container) => container.querySelector(`[${HOOK.slice(1, -1)}]`);
  const wrap = (node) => render(node).container;

  it('AlertAction', () => {
    const c = wrap(
      <Alert>
        <AlertAction>
          <Button>Ok</Button>
        </AlertAction>
      </Alert>,
    );
    expect(c.querySelector('.ef-alert__action').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('CardFooter', () => {
    const c = wrap(
      <Card>
        <CardFooter>
          <Button>Ok</Button>
        </CardFooter>
      </Card>,
    );
    expect(c.querySelector('.ef-card__footer').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('ItemActions', () => {
    const c = wrap(
      <Item>
        <ItemActions>
          <Button>Ok</Button>
        </ItemActions>
      </Item>,
    );
    expect(c.querySelector('.ef-item__actions').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('AlertDialogFooter', () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>t</AlertDialogTitle>
          <AlertDialogDescription>d</AlertDialogDescription>
          <AlertDialogFooter />
        </AlertDialogContent>
      </AlertDialog>,
    );
    expect(document.querySelector('.ef-alertdialog__footer').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('the Hero actions', () => {
    const c = wrap(<Hero title="t" actions={<Button>Ok</Button>} />);
    expect(c.querySelector('.ef-hero__actions').hasAttribute('data-wrap-buttons')).toBe(true);
  });

  it('nothing else carries the attribute: a bare Button never wraps', () => {
    const c = wrap(<Button>Ok</Button>);
    expect(attr(c)).toBeNull();
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_actions_wrap.mjs');
  });
});
