'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { injectEfCss, renderLink, useLinkSite } from '../runtime/runtime.jsx';
import { arrowRightGlyph, arrowUpRightGlyph } from '../runtime/glyphs.jsx';
// A link in running text is underlined, always: the link colour is 2.43:1 against the body ink in light and
// 1.88:1 in dark, under the 3:1 that lets colour alone mark it (WCAG 1.4.1). Hover deepens the hue and keeps
// the underline. The standalone call to action (alone, with an arrow) and the quiet variant (navigation and footers,
// never running text) go without at rest; quiet is underlined on hover and keyboard focus.
const CSS = `
.ef-link{display:inline-flex;align-items:center;gap:var(--gap-label-icon-sm);color:var(--text-link);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.2em;font-weight:var(--weight-medium);cursor:pointer;border-radius:var(--radius-sm);transition:color var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-link:hover{color:var(--text-link-hover);text-decoration-thickness:2px}}
.ef-link:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-link--quiet{color:var(--text-secondary);text-decoration:none}
.ef-link--quiet:focus-visible{color:var(--text-primary);text-decoration:underline}@media (hover:hover){.ef-link--quiet:hover{color:var(--text-primary);text-decoration:underline}}
.ef-link--standalone{font-weight:var(--weight-semibold);text-decoration:none}
@media (hover:hover){.ef-link--standalone:hover{text-decoration:none}}
.ef-link:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){color:var(--text-link-hover)}
`;
// The link component of a site. renderLink decides from `href` whether it opens a new tab; `plain` is that decision with no look of its
// own, for a link another part styles (a Button with asChild). The arrow mark is drawn only when `external` is written out.
export const Link = React.forwardRef(function Link({ href = '#', external, icon, variant = 'default', standalone, linkComponent, children, className, ...rest }, ref) {
  injectEfCss('ef-css-link', CSS);
  const site = useLinkSite(rest.lang);
  const look = variant === 'plain' ? '' : `ef-link${variant === 'quiet' ? ' ef-link--quiet' : ''}${standalone ? ' ef-link--standalone' : ''}`;
  return renderLink(
    linkComponent,
    { ...rest, ref, site, external, href, className: [look, className].filter(Boolean).join(' ') || undefined },
    icon ? <Icon name={icon} size={16} /> : null,
    children,
    external ? <Icon name={arrowUpRightGlyph} size={12} /> : standalone ? <Icon name={arrowRightGlyph} size={16} /> : null,
  );
});
