import React from 'react';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge, badgeVariants } from '../components/display/Badge.jsx';
import { Button, buttonVariants } from '../components/forms/Button.jsx';
import { Card, CardContent } from '../components/display/Card.jsx';
import { FeatureCard } from '../components/marketing/FeatureCard.jsx';
import { Stage } from '../components/marketing/Stage.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// The values of the approved product pages (efolusi.com, komando, cops; notes research/2026-12-22-approved-values).
// Badge, Button and Card draw every app screen as well, so the page values come with size="page"; FeatureCard and
// Stage exist for product pages only, so their defaults take the values all three pages agree on.
const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
// The declarations of every rule whose selector list holds `selector` exactly; inside @media too.
const bodyOf = (file, selector) =>
  rulesOf(cssOf(file))
    .filter((r) =>
      r.selector
        .replace(/^@media[^{]*\{/, '')
        .split(/,(?![^(]*\))/)
        .map((s) => s.trim())
        .includes(selector),
    )
    .map((r) => r.body)
    .join(';');
const has = (body, decl) =>
  body
    .split(';')
    .map((d) => d.trim())
    .includes(decl);
const BADGE = 'components/display/Badge.jsx';
const BUTTON = 'components/forms/Button.jsx';
const CARD = 'components/display/Card.jsx';
const FEATURE = 'components/marketing/FeatureCard.jsx';
const STAGE = 'components/marketing/Stage.jsx';

describe('Badge size="page"', () => {
  it('sets data-size="page", on its own span and on an asChild element, and keeps the default size as it was', () => {
    expect(badgeVariants({ variant: 'success' })).toBe('ef-badge ef-badge--success');
    render(<Badge size="page">Free</Badge>);
    expect(screen.getByText('Free').getAttribute('data-size')).toBe('page');
    render(
      <Badge asChild size="page" variant="link">
        <a href="/notes">Notes</a>
      </Badge>,
    );
    expect(screen.getByText('Notes').getAttribute('data-size')).toBe('page');
    render(<Badge>App</Badge>);
    expect(screen.getByText('App').hasAttribute('data-size')).toBe(false);
    // An app badge keeps 20px and the medium weight.
    const base = bodyOf(BADGE, '.ef-badge');
    expect(has(base, 'height:20px')).toBe(true);
    expect(has(base, 'font-weight:var(--weight-medium)')).toBe(true);
  });

  it('is 24px tall, semibold, 12px words on one line', () => {
    const body = bodyOf(BADGE, '.ef-badge[data-size="page"]');
    expect(has(body, 'height:var(--space-6)')).toBe(true);
    expect(has(body, 'font-size:var(--text-xs)')).toBe(true);
    expect(has(body, 'font-weight:var(--weight-semibold)')).toBe(true);
    expect(has(body, 'line-height:1')).toBe(true);
  });

  it('a link badge at page size keeps its own height and padding', () => {
    expect(has(bodyOf(BADGE, '.ef-badge--link[data-size="page"]'), 'height:auto')).toBe(true);
  });
});

describe('Badge variant="soon-accent"', () => {
  it('is the filled Coming soon mark: the accent tint, its edge and its ink, semibold', () => {
    const body = bodyOf(BADGE, '.ef-badge--soon-accent');
    expect(has(body, 'background:var(--accent-subtle)')).toBe(true);
    expect(has(body, 'border-color:var(--accent-subtle-border)')).toBe(true);
    expect(has(body, 'color:var(--accent-subtle-fg)')).toBe(true);
    expect(has(body, 'font-weight:var(--weight-semibold)')).toBe(true);
  });

  it('writes its own words in English and Indonesian, as soon does', () => {
    render(<Badge variant="soon-accent" />);
    expect(screen.getByText('Coming soon').className).toBe('ef-badge ef-badge--soon-accent');
    render(<Badge variant="soon-accent" lang="id" size="page" />);
    expect(screen.getByText('Segera hadir').className).toBe('ef-badge ef-badge--soon-accent');
  });

  it('keeps its own ground and ink on a toned card or band: no tone rule repaints it', () => {
    for (const file of [FEATURE, 'components/marketing/PostCard.jsx', 'components/marketing/Section.jsx']) {
      expect(
        rulesOf(cssOf(file)).filter((r) => r.selector.includes('soon-accent')),
        file,
      ).toEqual([]);
    }
  });
});

describe('Badge variant="sample"', () => {
  it('is a dashed outline in the muted ink, with no ground', () => {
    const body = bodyOf(BADGE, '.ef-badge--sample');
    expect(has(body, 'background:transparent')).toBe(true);
    expect(has(body, 'border-style:dashed')).toBe(true);
    expect(has(body, 'border-color:var(--text-muted)')).toBe(true);
    expect(has(body, 'color:var(--text-muted)')).toBe(true);
  });

  it('writes no words of its own', () => {
    const { container } = render(<Badge variant="sample" />);
    expect(container.textContent).toBe('');
  });
});

describe('Button size="page" and "page-sm"', () => {
  it('maps to their own classes and leaves md and sm as they were', () => {
    expect(buttonVariants({ size: 'page' })).toBe('ef-btn ef-btn--primary ef-btn--page');
    expect(buttonVariants({ variant: 'secondary', size: 'page-sm' })).toBe('ef-btn ef-btn--secondary ef-btn--page-sm');
    expect(has(bodyOf(BUTTON, '.ef-btn--md'), 'height:var(--control-h-md)')).toBe(true);
    expect(has(bodyOf(BUTTON, '.ef-btn--sm'), 'height:var(--control-h-sm)')).toBe(true);
  });

  it('page: 48px tall, 24px sides, 12px corners, 16px words', () => {
    const body = bodyOf(BUTTON, '.ef-btn--page');
    for (const decl of [
      'height:var(--space-12)',
      'padding:0 var(--space-6)',
      'border-radius:var(--radius-md-minus)',
      'font-size:var(--text-lg)',
      'line-height:1',
    ]) {
      expect(has(body, decl), decl).toBe(true);
    }
  });

  it('page-sm: 40px tall (44px on touch, through the control token), 16px sides, 10px corners, 14px words', () => {
    const body = bodyOf(BUTTON, '.ef-btn--page-sm');
    for (const decl of [
      'height:var(--control-h-md-plus)',
      'padding:0 var(--space-4)',
      'border-radius:var(--radius-sm)',
      'font-size:var(--text-md)',
      'line-height:1',
    ]) {
      expect(has(body, decl), decl).toBe(true);
    }
  });

  it('draws an 18px icon at page and a 16px icon at page-sm', () => {
    const { container, rerender } = render(
      <Button size="page" iconLeft="mail">
        Contact us
      </Button>,
    );
    expect(container.querySelector('[data-slot="icon"]').getAttribute('data-size')).toBe('18');
    rerender(
      <Button size="page-sm" iconLeft="mail">
        Contact us
      </Button>,
    );
    expect(container.querySelector('[data-slot="icon"]').getAttribute('data-size')).toBe('16');
  });

  it('primary at page sizes has no edge, and keeps the accent edge when more contrast is asked for', () => {
    const sel = '.ef-btn--primary:is(.ef-btn--page,.ef-btn--page-sm)';
    expect(has(bodyOf(BUTTON, sel), 'border-color:transparent')).toBe(true);
    const css = cssOf(BUTTON);
    expect(css).toMatch(
      /@media \(prefers-contrast:more\)\{\.ef-btn--primary:is\(\.ef-btn--page,\.ef-btn--page-sm\)\{border-color:var\(--accent-edge\)\}\}/,
    );
  });

  it('primary at page sizes keeps the hover ground while pressed, as two of the three pages do', () => {
    expect(cssOf(BUTTON)).toContain(
      '.ef-btn--primary:is(.ef-btn--page,.ef-btn--page-sm):not([data-loading]):active{background:var(--accent-hover)}',
    );
  });

  it('secondary at page sizes sits on the card ground with the strong edge; hover and press turn only the edge', () => {
    const sel = '.ef-btn--secondary:is(.ef-btn--page,.ef-btn--page-sm)';
    const rest = bodyOf(BUTTON, sel);
    expect(has(rest, 'background:var(--surface-card)')).toBe(true);
    expect(has(rest, 'border-color:var(--border-strong)')).toBe(true);
    const css = cssOf(BUTTON);
    expect(css).toContain(
      `@media (hover:hover){${sel}:hover{background:var(--surface-card);border-color:var(--text-muted)}}`,
    );
    expect(css).toContain(`${sel}:active{background:var(--surface-card);border-color:var(--text-muted)}`);
    expect(css).toContain(`@media (prefers-contrast:more){${sel}{border-color:var(--border-control)}}`);
  });

  it('a page button in a wrapping container keeps its height as the minimum, and a wrapped label gets room between its lines', () => {
    expect(
      has(bodyOf(BUTTON, '[data-wrap-buttons] .ef-btn--page:not(.ef-btn--link)'), 'line-height:var(--leading-snug)'),
    ).toBe(true);
    expect(
      has(bodyOf(BUTTON, '[data-wrap-buttons] .ef-btn--page:not(.ef-btn--link)'), 'min-height:var(--space-12)'),
    ).toBe(true);
    expect(
      has(
        bodyOf(BUTTON, '[data-wrap-buttons] .ef-btn--page-sm:not(.ef-btn--link)'),
        'min-height:var(--control-h-md-plus)',
      ),
    ).toBe(true);
  });
});

describe('Card size="page"', () => {
  it('sets data-size="page" and leaves the default card as it was', () => {
    render(
      <Card data-testid="c" size="page">
        <CardContent>Body</CardContent>
      </Card>,
    );
    expect(screen.getByTestId('c').getAttribute('data-size')).toBe('page');
    expect(has(bodyOf(CARD, '.ef-card'), 'border-radius:var(--radius-md)')).toBe(true);
  });

  it('is the product page card: 32px padding (24px below 768px), 16px between parts, 22px corners, the small shadow', () => {
    const body = bodyOf(CARD, '.ef-card--composed[data-size="page"]');
    for (const decl of [
      '--card-spacing:var(--space-8)',
      'gap:var(--space-4)',
      'border-radius:var(--radius-lg)',
      'box-shadow:var(--shadow-sm)',
    ]) {
      expect(has(body, decl), decl).toBe(true);
    }
    expect(cssOf(CARD)).toContain(
      '@media (max-width:767px){.ef-card--composed[data-size="page"]{--card-spacing:var(--space-6)}}',
    );
  });

  it('a linked page card lifts 2px with the medium shadow and the strong edge; under reduced motion it does not move', () => {
    const css = cssOf(CARD);
    expect(css).toContain(
      '@media (hover:hover){.ef-card--interactive[data-size="page"]:hover{transform:translateY(calc(-1 * var(--space-0-5)));box-shadow:var(--shadow-md);border-color:var(--border-strong)}}',
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:reduce\)\{\.ef-card--interactive\[data-size="page"\]\{transition:box-shadow [^}]*\}@media \(hover:hover\)\{\.ef-card--interactive\[data-size="page"\]:hover\{transform:none\}\}\}/,
    );
  });

  it('rounds its picture and footer corners with its own radius', () => {
    expect(
      has(
        bodyOf(CARD, '.ef-card--composed[data-size="page"]>img:first-child'),
        'border-start-start-radius:var(--radius-lg)',
      ),
    ).toBe(true);
    expect(
      has(
        bodyOf(CARD, '.ef-card--composed[data-size="page"]>.ef-card__footer'),
        'border-end-start-radius:var(--radius-lg)',
      ),
    ).toBe(true);
  });
});

describe('FeatureCard takes the approved card', () => {
  it('22px corners, the small shadow at rest, 32px padding (24px below 768px), 16px between parts', () => {
    const body = bodyOf(FEATURE, '.ef-feature-card');
    for (const decl of [
      'border-radius:var(--radius-lg)',
      'box-shadow:var(--shadow-sm)',
      'padding:var(--space-8)',
      'gap:var(--space-4)',
    ]) {
      expect(has(body, decl), decl).toBe(true);
    }
    expect(cssOf(FEATURE)).toContain('@media (max-width:767px){.ef-feature-card{padding:var(--space-6)}}');
  });

  it('a linked card lifts 2px with the medium shadow; a plain one also takes the strong edge', () => {
    const css = cssOf(FEATURE);
    expect(css).toContain(
      '@media (hover:hover){a.ef-feature-card:hover{transform:translateY(calc(-1 * var(--space-0-5)));box-shadow:var(--shadow-md);color:inherit}}',
    );
    expect(css).toContain(
      '@media (hover:hover){a.ef-feature-card:not([data-tone]):hover{border-color:var(--border-strong)}}',
    );
  });

  it('the icon is a 48px disc in the accent tint, 14px corners (--radius-disc) and a 22px glyph (--icon-disc)', () => {
    const body = bodyOf(FEATURE, '.ef-feature-card__icon');
    for (const decl of [
      'width:var(--space-12)',
      'height:var(--space-12)',
      'border-radius:var(--radius-disc)',
      'background:var(--accent-subtle)',
      'color:var(--accent-subtle-fg)',
    ]) {
      expect(has(body, decl), decl).toBe(true);
    }
    const { container } = render(<FeatureCard icon="laptop" title="Apps" />);
    const glyph = container.querySelector('.ef-feature-card__icon [data-slot="icon"]');
    expect(glyph.getAttribute('data-size')).toBe('22');
    // 22 is on the icon scale now, so its box comes from tokens/base.css and not from a style the CSSOM sets.
    expect(glyph.getAttribute('style')).toBe(null);
    expect(readFileSync('tokens/base.css', 'utf8')).toContain(
      '[data-slot="icon"][data-size="22"]{width:var(--icon-disc);height:var(--icon-disc)}',
    );
  });

  it('the title has the display tracking and no extra top margin; the body is 14px at 1.5 in the secondary ink', () => {
    const title = bodyOf(FEATURE, '.ef-feature-card__title');
    expect(has(title, 'margin:0')).toBe(true);
    expect(has(title, 'letter-spacing:var(--tracking-tight)')).toBe(true);
    expect(has(bodyOf(FEATURE, '.ef-feature-card__body'), 'line-height:var(--leading-normal)')).toBe(true);
    expect(
      has(bodyOf(FEATURE, '.ef-feature-card:not([data-tone]) .ef-feature-card__body'), 'color:var(--text-secondary)'),
    ).toBe(true);
  });
  it('on the dark band a plain card is a band tile: its body takes the tile ink, not the secondary ink', () => {
    const body = bodyOf(
      'components/marketing/Section.jsx',
      '.ef-section[data-tone="band-dark"] .ef-feature-card:not([data-tone]) .ef-feature-card__body',
    );
    expect(has(body, 'color:inherit')).toBe(true);
  });
});

describe('Stage takes the approved ground', () => {
  it('is a flat ground: no glow in the middle', () => {
    expect(rulesOf(cssOf(STAGE)).filter((r) => r.selector.includes('::before'))).toEqual([]);
    const { container } = render(<Stage art={<svg />} />);
    expect(container.querySelector('.ef-stage').className).toBe('ef-stage');
  });
});

describe('the contrast gate', () => {
  it('measures the soon-accent and sample words in all four modes', () => {
    const report = spawnSync('python3', ['scripts/check_contrast.py'], { encoding: 'utf8' }).stdout;
    for (const mode of ['light', 'dark', 'increased', 'increased-dark']) {
      expect(report, mode).toMatch(
        new RegExp(
          `ok\\s+${mode}\\s+--accent-subtle-fg\\s+on --accent-subtle\\s+[\\d.]+:1\\s+\\(min 4\\.5, Badge soon-accent`,
        ),
      );
      expect(report, mode).toMatch(
        new RegExp(`ok\\s+${mode}\\s+--text-muted\\s+on --surface-page\\s+[\\d.]+:1\\s+\\(min 4\\.5, Badge sample`),
      );
    }
  });
});

describe('design-tokens v0.17.0: the page values that had no token', () => {
  it('a page badge pads 10px (--space-2-5) and sets an icon 6px (--space-1-5) from its words; an app badge keeps 8px and 4px', () => {
    const body = bodyOf(BADGE, '.ef-badge[data-size="page"]');
    expect(has(body, 'padding:0 var(--space-2-5)')).toBe(true);
    expect(has(body, 'gap:var(--space-1-5)')).toBe(true);
    const base = bodyOf(BADGE, '.ef-badge');
    expect(has(base, 'padding:0 var(--space-2)')).toBe(true);
    expect(has(base, 'gap:var(--gap-label-icon-sm)')).toBe(true);
  });

  it('a pressed page button scales to --motion-press-page (0.96); a loading one does not move; app sizes keep --motion-press', () => {
    const css = cssOf(BUTTON);
    expect(css).toContain(
      '.ef-btn:is(.ef-btn--page,.ef-btn--page-sm):not([data-loading]):active{transform:scale(var(--motion-press-page))}',
    );
    expect(has(bodyOf(BUTTON, '.ef-btn:active'), 'transform:scale(var(--motion-press))')).toBe(true);
  });

  it('the vendored tokens carry the five values', () => {
    const spacing = readFileSync('tokens/spacing.css', 'utf8');
    for (const decl of ['--space-1-5: 6px;', '--space-2-5: 10px;', '--radius-disc: 14px;', '--icon-disc: 22px;']) {
      expect(spacing, decl).toContain(decl);
    }
    expect(readFileSync('tokens/effects.css', 'utf8')).toContain('--motion-press-page: 0.96;');
  });
});

describe('a filled page badge takes no room for an edge', () => {
  // efolusi.com and komando draw a filled badge (ready, version, accent) with no border, so it is 2px narrower than a
  // badge with a 1px transparent edge. Forced colours drop the ground, and the edge is what keeps the pill's shape there:
  // at page size the edge of a filled badge is a 1px transparent outline drawn inside the box instead of a border.
  const FILLED = ['secondary', 'ghost', 'accent', 'success', 'warning', 'danger', 'brand'];
  it('has no border width, and an inset transparent outline in its place', () => {
    for (const v of FILLED) {
      const body = bodyOf(BADGE, `.ef-badge--${v}[data-size="page"]`);
      for (const decl of ['border-width:0', 'outline:1px solid transparent', 'outline-offset:-1px']) {
        expect(has(body, decl), `${v} ${decl}`).toBe(true);
      }
    }
  });
  it('a page badge with a visible edge keeps its border', () => {
    for (const v of ['default', 'outline', 'soon', 'soon-accent', 'sample', 'solid']) {
      expect(bodyOf(BADGE, `.ef-badge--${v}[data-size="page"]`), v).toBe('');
    }
    expect(bodyOf(BADGE, '.ef-badge')).toContain('border:1px solid transparent');
  });
});

describe('the text inside a page card', () => {
  // All three approved pages set a card's text 8px under its title; the parts above it keep 16px.
  it('a FeatureCard body sits 8px under its title, the other parts 16px apart', () => {
    expect(
      has(
        bodyOf(FEATURE, '.ef-feature-card__title+.ef-feature-card__body'),
        'margin-top:calc(var(--space-2) - var(--space-4))',
      ),
    ).toBe(true);
    expect(has(bodyOf(FEATURE, '.ef-feature-card'), 'gap:var(--space-4)')).toBe(true);
  });

  it('a page Card header sets its description 8px under an 18px display title, in 14px secondary words', () => {
    expect(has(bodyOf(CARD, '.ef-card--composed[data-size="page"] .ef-card__header'), 'gap:var(--space-2)')).toBe(true);
    const title = bodyOf(CARD, '.ef-card--composed[data-size="page"] .ef-card__title:not(.ef-card__title--display)');
    for (const decl of [
      'font-family:var(--font-display)',
      'font-size:var(--text-xl)',
      'line-height:var(--leading-snug)',
      'letter-spacing:var(--tracking-tight)',
    ]) {
      expect(has(title, decl), decl).toBe(true);
    }
    const text = bodyOf(CARD, '.ef-card--composed[data-size="page"] .ef-card__description');
    for (const decl of [
      'font-size:var(--text-md)',
      'line-height:var(--leading-normal)',
      'color:var(--text-secondary)',
    ]) {
      expect(has(text, decl), decl).toBe(true);
    }
    // An app card keeps its 4px header and its own title and description.
    expect(has(bodyOf(CARD, '.ef-card__header'), 'gap:var(--space-1)')).toBe(true);
  });
});
