import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';
import { Skeleton } from '../components/data/Skeleton.jsx';

describe('Skeleton shimmer', () => {
  it('pulses by default and sweeps a band with shimmer', () => {
    const { container } = render(<><Skeleton /><Skeleton shimmer /></>);
    const [pulse, shimmer] = container.querySelectorAll('[data-slot="skeleton"]');
    expect(pulse.hasAttribute('data-shimmer')).toBe(false);
    expect(shimmer.hasAttribute('data-shimmer')).toBe(true);
  });

  it('pulses in place under reduced motion: no sweep, never fully still (MD122 kept loading loops moving; MD172 replaces the sweep)', () => {
    render(<Skeleton shimmer />);
    const rules = document.getElementById('ef-css-skel').textContent.replace(/\s+/g, '');
    expect(rules).toContain('@keyframesef-skel-calm{0%,100%{opacity:1}50%{opacity:.6}}');
    expect(rules).toContain('@media(prefers-reduced-motion:reduce){.ef-skel,.ef-skel[data-shimmer]{background:var(--border-default);animation:ef-skel-calmvar(--dur-loop-slow)var(--ease-standard)infinite}}');
  });

  it('is hidden from assistive technology unless the caller says otherwise', () => {
    const { container } = render(<><Skeleton /><Skeleton aria-hidden="false" /></>);
    const [a, b] = container.querySelectorAll('[data-slot="skeleton"]');
    expect(a.getAttribute('aria-hidden')).toBe('true');
    expect(b.getAttribute('aria-hidden')).toBe('false');
  });

  it('renders the same markup on the server', () => {
    const html = renderToString(<Skeleton shimmer />);
    expect(html).toContain('data-shimmer=""');
    expect(html).toContain('aria-hidden="true"');
  });

  it('stays visible in Windows High Contrast, where backgrounds are dropped', () => {
    render(<Skeleton />);
    const rules = document.getElementById('ef-css-skel').textContent.replace(/\s+/g, '');
    expect(rules).toContain('@media(forced-colors:active){.ef-skel,.ef-skel[data-shimmer]{forced-color-adjust:none;background:GrayText}}');
  });
});
