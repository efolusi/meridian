import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Loader } from '../components/feedback/Loader.jsx';
import { Table } from '../components/data/Table.jsx';

// MD172 follow-up: the shimmer is kept (owner: decorations are made professional, not deleted), and two defects of it are
// fixed. 1. Under reduced motion the Skeleton, the Table loading rows and the Loader kept moving (MD122 left loading
// loops running), while Skeleton.d.ts promised a still block. They rest now; a spinner and an indeterminate bar still run,
// because a frozen spinner reads as a hung page and has no words beside it. 2. The shimmer Loader paints its label with
// -webkit-text-fill-color: transparent over a clipped gradient; Windows High Contrast drops the background, so the label
// vanished. In forced colours it is plain text.
const css = (id) => document.getElementById(id).textContent.replace(/\s+/g, '');

describe('Loader', () => {
  it('rests under reduced motion: no pulse, no sweep, no dots animation', () => {
    render(<Loader variant="shimmer" dots>Thinking</Loader>);
    expect(css('ef-css-loader')).toContain('@media(prefers-reduced-motion:reduce){.ef-loader--pulse,.ef-loader--shimmer,.ef-loader__dotsspan{animation:none}.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor}}');
  });

  it('keeps its label visible in Windows High Contrast', () => {
    render(<Loader variant="shimmer">Thinking</Loader>);
    expect(css('ef-css-loader')).toContain('@media(forced-colors:active){.ef-loader--shimmer{background:none;-webkit-text-fill-color:currentColor}}');
  });
});

describe('Table loading rows', () => {
  it('rest under reduced motion', () => {
    render(<Table loading columns={[{ key: 'a', label: 'A' }]} rows={[]} />);
    expect(css('ef-css-table')).toContain('@media(prefers-reduced-motion:reduce){.ef-table__skel{animation:none}}');
  });
});
