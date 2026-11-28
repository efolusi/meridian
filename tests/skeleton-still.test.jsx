import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';
import { Skeleton } from '../components/data/Skeleton.jsx';
import { Loader } from '../components/feedback/Loader.jsx';

// MD172: one rule in both libraries. Glamor (owner decision 2026-11-15, overview.md Motion rule 6): nothing moves on
// its own; the one loop is the spinner, and only while work runs; a skeleton is a still shape. Meridian's Skeleton
// pulsed, and swept a gradient band with `shimmer`; the Loader swept one across its label with variant="shimmer", and the
// Table pulsed its loading rows. A gradient is also what brand.md rules out (MD170). So a skeleton is still, and
// no shimmer exists; a Loader pulses its label while work runs, as the Spinner turns.

const css = (id) => document.getElementById(id).textContent.replace(/\s+/g, '');
const source = (file) => readFileSync(file, 'utf8');

describe('Skeleton is a still shape', () => {
  it('has no animation, no keyframes and no gradient', () => {
    render(<Skeleton />);
    const rules = css('ef-css-skel');
    expect(rules).not.toMatch(/animation|@keyframes|gradient/);
  });

  it('has no shimmer prop and no data-shimmer attribute', () => {
    const { container } = render(<Skeleton />);
    expect(container.querySelector('[data-slot="skeleton"]').hasAttribute('data-shimmer')).toBe(false);
    expect(source('components/data/Skeleton.d.ts')).not.toMatch(/shimmer/i);
    expect(source('components/data/Skeleton.prompt.md')).not.toMatch(/<Skeleton shimmer|Pass `shimmer`/);
  });

  it('is hidden from assistive technology unless the caller says otherwise', () => {
    const { container } = render(<><Skeleton /><Skeleton aria-hidden="false" /></>);
    const [a, b] = container.querySelectorAll('[data-slot="skeleton"]');
    expect(a.getAttribute('aria-hidden')).toBe('true');
    expect(b.getAttribute('aria-hidden')).toBe('false');
  });

  it('renders the same markup on the server', () => {
    const html = renderToString(<Skeleton />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('data-shimmer');
  });

  it('stays visible in Windows High Contrast, where backgrounds are dropped', () => {
    render(<Skeleton />);
    expect(css('ef-css-skel')).toContain('@media(forced-colors:active){.ef-skel{forced-color-adjust:none;background:GrayText}}');
  });

  it('the Table loading rows are still shapes too', () => {
    expect(source('components/data/Table.jsx')).not.toMatch(/ef-table-pulse/);
    expect(source('components/data/Table.d.ts')).not.toMatch(/shimmer/i);
    expect(source('components/data/Table.prompt.md')).not.toMatch(/shimmer/i);
  });
});

describe('Loader has one behaviour', () => {
  it('pulses its label; no shimmer variant, no gradient text', () => {
    const { container } = render(<Loader>Thinking</Loader>);
    expect(container.firstChild.className).toBe('ef-loader ef-loader--pulse');
    const rules = css('ef-css-loader');
    expect(rules).not.toMatch(/shimmer|gradient/);
  });

  it('has no variant prop', () => {
    expect(source('components/feedback/Loader.d.ts')).not.toMatch(/variant|shimmer/);
    expect(source('components/feedback/Loader.prompt.md')).not.toMatch(/variant=|`shimmer`/);
    expect(source('_adherence.oxlintrc.json')).not.toMatch(/'Loader'\] > JSXAttribute\[name\.name='variant'\]/);
  });
});
