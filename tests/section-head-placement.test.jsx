import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SectionHead } from '../components/marketing/Section.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// A section heading takes one of five named placements: stacked (the default), a head row, beside a visual
// (plain or mirrored) and the centred hero. Each one is a fixed layout in the component's CSS, not free CSS.
const src = readFileSync('components/marketing/Section.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const media = css.slice(css.indexOf('@media (min-width:1024px){.ef-section-head'));
const wide = media.slice(0, media.indexOf('}}') + 2);
const narrow = css.replace(wide, '');
const bodyOf = (text, selector) =>
  rulesOf(text)
    .filter((r) => r.selector === selector)
    .map((r) => r.body)
    .join(';');
const BESIDE = '.ef-section-head:is([data-placement="beside"],[data-placement="beside-mirrored"])';

const head = (props) => render(<SectionHead title="Questions" {...props} />).container.firstChild;

describe('SectionHead placement: markup', () => {
  it('is stacked by default, with the eyebrow, title and lede as before and no wrapper', () => {
    const el = head({ eyebrow: 'Help', lede: 'What people ask first.' });
    expect(el.getAttribute('data-placement')).toBe('stacked');
    expect([...el.children].map((c) => c.className)).toEqual([
      'ef-section-head__eyebrow',
      'ef-section-head__title',
      'ef-section-head__lede',
    ]);
    expect(el.hasAttribute('data-align')).toBe(false);
  });

  it('an unknown placement draws stacked', () => {
    expect(head({ placement: 'center' }).getAttribute('data-placement')).toBe('stacked');
  });

  it('row puts the heading in a text block and the aside on its right', () => {
    const el = head({ placement: 'row', lede: 'Under the title.', aside: <a href="#all">All questions</a> });
    expect(el.getAttribute('data-placement')).toBe('row');
    const [text, side] = el.children;
    expect(text.className).toBe('ef-section-head__text');
    expect(text.querySelector('.ef-section-head__lede').textContent).toBe('Under the title.');
    expect(side.className).toBe('ef-section-head__aside');
    expect(side.textContent).toBe('All questions');
  });

  it('row with no aside moves the lede to the right', () => {
    const el = head({ placement: 'row', lede: 'One line on the right.' });
    const [text, side] = el.children;
    expect(text.querySelector('.ef-section-head__lede')).toBeNull();
    expect(side.querySelector('.ef-section-head__lede').textContent).toBe('One line on the right.');
  });

  it('row with nothing for the right draws stacked', () => {
    expect(head({ placement: 'row' }).getAttribute('data-placement')).toBe('stacked');
  });

  it.each(['beside', 'beside-mirrored'])('%s keeps the text first in the DOM, then the visual', (placement) => {
    const el = head({ placement, lede: 'Short.', visual: <img alt="The vault on a phone" src="x.png" />, children: <a href="#v">Open the vault</a> });
    expect(el.getAttribute('data-placement')).toBe(placement);
    const [text, visual] = el.children;
    expect(text.className).toBe('ef-section-head__text');
    expect(text.querySelector('h2').textContent).toBe('Questions');
    expect(text.lastChild.textContent).toBe('Open the vault');
    expect(visual.className).toBe('ef-section-head__visual');
    expect(screen.getAllByAltText('The vault on a phone')).toHaveLength(1);
  });

  it('beside with no visual draws stacked', () => {
    expect(head({ placement: 'beside-mirrored' }).getAttribute('data-placement')).toBe('stacked');
  });

  it('hero has no wrapper and keeps the heading level it is given', () => {
    const el = head({ placement: 'hero', as: 'h1' });
    expect(el.getAttribute('data-placement')).toBe('hero');
    expect(el.firstChild.tagName).toBe('H1');
  });
});

describe('SectionHead placement: layout CSS', () => {
  it('stacked is a column no wider than the text measure, on the left edge', () => {
    const body = bodyOf(narrow, '.ef-section-head');
    expect(body).toMatch(/flex-direction:column/);
    expect(body).toMatch(/max-width:var\(--container-text\)/);
    expect(body).not.toMatch(/margin-inline:auto|text-align:center/);
  });

  it('row spreads the heading and its aside across the row, centred on each other, and wraps', () => {
    const body = bodyOf(narrow, '.ef-section-head[data-placement="row"]');
    expect(body).toMatch(/flex-direction:row/);
    expect(body).toMatch(/align-items:center/);
    expect(body).toMatch(/justify-content:space-between/);
    expect(body).toMatch(/flex-wrap:wrap/);
    expect(body).toMatch(/max-width:none/);
    expect(bodyOf(narrow, '.ef-section-head__text')).toMatch(/max-width:var\(--container-text\)/);
    expect(bodyOf(narrow, '.ef-section-head__aside')).toMatch(/min-width:0/);
  });

  it('beside is one column under 1024px, text then visual', () => {
    expect(bodyOf(narrow, BESIDE)).toMatch(/display:grid;grid-template-columns:minmax\(0,1fr\)(;|$)/);
    expect(bodyOf(narrow, `${BESIDE} .ef-section-head__text`)).toBe('');
  });

  it('beside is two equal columns from 1024px; the text centres on a taller visual, the visual starts at the top', () => {
    expect(bodyOf(wide, BESIDE)).toMatch(/grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
    const text = bodyOf(wide, `${BESIDE} .ef-section-head__text`);
    expect(text).toMatch(/grid-column:1/);
    expect(text).toMatch(/grid-row:1/);
    expect(text).toMatch(/align-self:center/);
    const visual = bodyOf(wide, `${BESIDE} .ef-section-head__visual`);
    expect(visual).toMatch(/grid-column:2/);
    expect(visual).toMatch(/align-self:start/);
  });

  it('beside-mirrored swaps the columns from 1024px and nothing else', () => {
    expect(bodyOf(wide, '.ef-section-head[data-placement="beside-mirrored"] .ef-section-head__text')).toBe('grid-column:2');
    expect(bodyOf(wide, '.ef-section-head[data-placement="beside-mirrored"] .ef-section-head__visual')).toBe('grid-column:1');
    expect(css).not.toMatch(/row-reverse|order:/);
  });

  it('hero centres the block and its text; no other placement centres', () => {
    expect(bodyOf(css, '.ef-section-head[data-placement="hero"]')).toBe('margin-inline:auto;text-align:center;align-items:center');
    const centring = rulesOf(css).filter((r) => r.selector.includes('section-head') && /text-align:center/.test(r.body));
    expect(centring.map((r) => r.selector)).toEqual(['.ef-section-head[data-placement="hero"]']);
  });
});
