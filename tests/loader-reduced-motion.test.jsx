import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Loader } from '../components/feedback/Loader.jsx';
import { Table } from '../components/data/Table.jsx';

// MD172: the shimmer stays (owner: decorations are made professional, not deleted). Under reduced motion the SWEEP (movement across
// space) is replaced by a slow opacity pulse in place, about 1.6 s, with no travel, and nothing goes fully still: a still loader reads
// as frozen, and a still Table loading row (1.10:1 on its surface) reads as an empty table (MD122, the review of 2.7.1). A spinner
// and an indeterminate bar keep running as before. The shimmer Loader paints its label with -webkit-text-fill-color: transparent
// over a clipped gradient; Windows High Contrast drops the background, so the label vanished: in forced colours it is plain text.
const css = (id) => document.getElementById(id).textContent.replace(/\s+/g, '');

describe('Loader', () => {
  it('pulses in place under reduced motion: the shimmer sweep is plain text breathing its opacity', () => {
    render(<Loader variant="shimmer" dots>Thinking</Loader>);
    const rules = css('ef-css-loader');
    expect(rules).toContain('@media(prefers-reduced-motion:reduce){.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor;animation:ef-loader-pulsevar(--ef-loader-dur,var(--dur-loop-slow))var(--ease-standard)infiniteboth}}');
  });

  it('leaves the pulse variant and the dots running under reduced motion: they move in place already', () => {
    render(<Loader dots>Thinking</Loader>);
    expect(css('ef-css-loader')).not.toMatch(/prefers-reduced-motion:reduce\)\{[^}]*animation:none/);
  });

  it('keeps its label visible in Windows High Contrast', () => {
    render(<Loader variant="shimmer">Thinking</Loader>);
    expect(css('ef-css-loader')).toContain('@media(forced-colors:active){.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor}}');
  });
});

describe('Table loading rows', () => {
  it('pulse in place under reduced motion, on the Skeleton colour: --surface-sunken bars are 1.10:1 on the table and vanish at the dip of the pulse', () => {
    render(<Table loading columns={[{ key: 'a', label: 'A' }]} rows={[]} />);
    const rules = css('ef-css-table');
    expect(rules).toContain('@keyframesef-table-calm{0%,100%{opacity:1}50%{opacity:.6}}');
    expect(rules).toContain('@media(prefers-reduced-motion:reduce){.ef-table__skel{background:var(--border-default);animation:ef-table-calmvar(--dur-loop-slow)var(--ease-standard)infinite}}');
  });

  it('draw their bars in Windows High Contrast, where the background is dropped', () => {
    render(<Table loading columns={[{ key: 'a', label: 'A' }]} rows={[]} />);
    expect(css('ef-css-table')).toContain('@media(forced-colors:active){.ef-table__skel{forced-color-adjust:none;background:GrayText}}');
  });

  it('say they are busy while loading, and not otherwise', () => {
    const { container, rerender } = render(<Table loading columns={[{ key: 'a', label: 'A' }]} rows={[]} />);
    expect(container.querySelector('table').getAttribute('aria-busy')).toBe('true');
    rerender(<Table columns={[{ key: 'a', label: 'A' }]} rows={[{ a: 'x' }]} />);
    expect(container.querySelector('table').hasAttribute('aria-busy')).toBe(false);
  });
});
