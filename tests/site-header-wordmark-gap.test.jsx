import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';

// The wordmark stands 32px (--space-8) clear of the navigation beside it: the bar's 24px gap plus 8px after the brand.
const cssText = () => document.getElementById('ef-css-site-header').textContent.replace(/\s+/g, '');

describe('SiteHeader wordmark gap', () => {
  it('adds the difference between --space-8 and the bar gap after the brand', () => {
    render(<SiteHeader brand="Meridian" links={[{ label: 'Docs', href: '/docs' }]} />);
    const css = cssText();
    expect(css).toContain('.ef-site-header__inner{display:flex;align-items:center;gap:var(--space-6)');
    expect(css).toContain(
      '.ef-site-header__inner>.ef-site-header__brand{margin-inline-end:calc(var(--space-8)-var(--space-6))}',
    );
  });

  it('the brand is a direct child of the bar, so the rule reaches it', () => {
    const { container } = render(<SiteHeader brand="Meridian" links={[{ label: 'Docs', href: '/docs' }]} />);
    expect(container.querySelector('.ef-site-header__inner > .ef-site-header__brand')).not.toBeNull();
  });
});
