'use client';
import React from 'react';
import { Icon } from '../icons/Icon.jsx';
import { holdMs, injectEfCss, mergeRefs, useBusyHold } from '../runtime/runtime.jsx';
import { loaderCircleGlyph } from '../runtime/glyphs.jsx';
const CSS = `
.ef-btn{display:inline-flex;align-items:center;justify-content:center;gap:var(--gap-label-icon);text-decoration:none;border:1px solid transparent;border-radius:var(--press-radius,var(--radius-sm));font-family:var(--font-sans);font-weight:var(--weight-semibold);cursor:pointer;white-space:nowrap;user-select:none;transition:background var(--dur-fast) var(--ease-enter),border-color var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter),box-shadow var(--dur-fast) var(--ease-enter),transform var(--dur-fast) var(--ease-enter),filter var(--dur-fast) var(--ease-enter)}
.ef-btn{line-height:var(--leading-normal)}
.ef-btn--pill{border-radius:var(--radius-full)}
.ef-btn--pill.ef-btn--xs{padding-inline:var(--space-3)}
.ef-btn--pill.ef-btn--sm{padding-inline:var(--space-4)}
.ef-btn--pill.ef-btn--md{padding-inline:var(--space-5)}
.ef-btn--pill.ef-btn--lg{padding-inline:var(--space-6)}
.ef-btn--pill.ef-btn--xl{padding-inline:var(--space-8)}
.ef-btn:focus,.ef-btn:visited{text-decoration:none}@media (hover:hover){.ef-btn:hover{text-decoration:none}}
.ef-btn:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-btn:active{transform:scale(var(--motion-press))}
.ef-btn:is(:disabled,[aria-disabled="true"],[data-disabled]){opacity:.45;cursor:not-allowed;pointer-events:none}
/* A disabled primary is flat and neutral, not faded copper: the copper fill and ink label at .45 opacity are 1.9:1 apart
   in light. A loading primary is disabled too, but the spinner is its only busy cue, so it keeps full strength (ink on
   copper 6.37:1, aria-busy is set) and a progress cursor; hover and press leave it alone. */
.ef-btn--primary:is(:disabled,[aria-disabled="true"],[data-disabled]):not([data-loading]){opacity:1;background:var(--surface-track);border-color:transparent;color:var(--text-muted);--ef-btn-ink:var(--text-muted);--ef-btn-fill:var(--surface-track)}
.ef-btn[data-loading]:disabled{opacity:1}
.ef-btn--primary[data-loading]{opacity:1;cursor:progress;pointer-events:auto}
.ef-btn--primary[data-loading]:is(:hover,:active){background:var(--accent);border-color:var(--accent-edge);transform:none}
.ef-btn--primary[data-loading]:is(.ef-btn--page,.ef-btn--page-sm):is(:hover,:active){border-color:transparent}
.ef-btn--sm{height:var(--control-h-sm);padding:0 var(--space-3);font-size:var(--text-sm)}
.ef-btn--md{height:var(--control-h-md);padding:0 var(--space-4);font-size:var(--text-md)}
.ef-btn--lg{height:var(--control-h-lg);padding:0 var(--space-5);font-size:var(--text-lg)}
.ef-btn--xl{height:var(--control-h-xl);padding:0 var(--space-6);font-size:var(--text-lg)}
.ef-btn--xs{height:var(--control-h-xs);padding:0 9px;font-size:var(--text-xs);gap:var(--gap-label-icon-sm)}
/* The two buttons of the approved product pages: 48px and 40px, 12px and 10px corners. page-sm reads the
   40px control height, so it is 44px on a touch screen. A primary has no edge there (the accent edge returns when more
   contrast is asked for); a secondary sits on the card ground with the strong edge, and hover and press turn only that
   edge to the muted ink. A pressed primary keeps the hover ground. A pressed page button scales to --motion-press-page (0.96);
   the app sizes keep --motion-press. A primary draws no shadow in any state: the focus ring is its only box-shadow. */
.ef-btn--page{height:var(--space-12);padding:0 var(--space-6);border-radius:var(--radius-md-minus);font-size:var(--text-lg);line-height:1}
.ef-btn--page-sm{height:var(--control-h-md-plus);padding:0 var(--space-4);border-radius:var(--radius-sm);font-size:var(--text-md);line-height:1}
.ef-btn--primary:is(.ef-btn--page,.ef-btn--page-sm){border-color:transparent}
@media (prefers-contrast:more){.ef-btn--primary:is(.ef-btn--page,.ef-btn--page-sm){border-color:var(--accent-edge)}}
.ef-btn--primary:is(.ef-btn--page,.ef-btn--page-sm):not([data-loading]):active{background:var(--accent-hover)}
.ef-btn:is(.ef-btn--page,.ef-btn--page-sm):not([data-loading]):active{transform:scale(var(--motion-press-page))}
.ef-btn--secondary:is(.ef-btn--page,.ef-btn--page-sm){background:var(--surface-card);border-color:var(--border-strong)}
@media (hover:hover){.ef-btn--secondary:is(.ef-btn--page,.ef-btn--page-sm):hover{background:var(--surface-card);border-color:var(--text-muted)}}
.ef-btn--secondary:is(.ef-btn--page,.ef-btn--page-sm):active{background:var(--surface-card);border-color:var(--text-muted)}
@media (prefers-contrast:more){.ef-btn--secondary:is(.ef-btn--page,.ef-btn--page-sm){border-color:var(--border-control)}}
/* A container that sets data-wrap-buttons lets a long label wrap inside its Button instead of leaving the container
   (long labels in Item, Hero, dialogs and headers). The Button is nowrap with a fixed height, so a label wider than the row stuck out of it. Inside the container it may wrap,
   with its size's height as the minimum, so a short label looks as it always did. The sm padding is 1px: at compact density sm is 24px
   high and 2px would make a short label 25.5px. Button stays unwrapped everywhere else. */
[data-wrap-buttons] .ef-btn{max-width:100%;white-space:normal}
[data-wrap-buttons] .ef-btn--xs:not(.ef-btn--link){height:auto;min-height:var(--control-h-xs);text-align:center}
[data-wrap-buttons] .ef-btn--sm:not(.ef-btn--link){height:auto;min-height:var(--control-h-sm);padding-block:1px;text-align:center}
[data-wrap-buttons] .ef-btn--md:not(.ef-btn--link){height:auto;min-height:var(--control-h-md);padding-block:var(--space-0-5);text-align:center}
[data-wrap-buttons] .ef-btn--lg:not(.ef-btn--link){height:auto;min-height:var(--control-h-lg);padding-block:var(--space-0-5);text-align:center}
[data-wrap-buttons] .ef-btn--xl:not(.ef-btn--link){height:auto;min-height:var(--control-h-xl);padding-block:var(--space-0-5);text-align:center}
[data-wrap-buttons] .ef-btn--page:not(.ef-btn--link){height:auto;min-height:var(--space-12);padding-block:var(--space-0-5);line-height:var(--leading-snug);text-align:center}
[data-wrap-buttons] .ef-btn--page-sm:not(.ef-btn--link){height:auto;min-height:var(--control-h-md-plus);padding-block:var(--space-0-5);line-height:var(--leading-snug);text-align:center}
.ef-btn--icon,.ef-btn--icon-md{width:var(--control-h-md);height:var(--control-h-md);padding:0}
.ef-btn--icon-xs{width:var(--control-h-xs);height:var(--control-h-xs);padding:0}
.ef-btn--icon-sm{width:var(--control-h-sm);height:var(--control-h-sm);padding:0}
.ef-btn--icon-lg{width:var(--control-h-lg);height:var(--control-h-lg);padding:0}
.ef-btn--primary{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast);--ef-btn-ink:var(--accent-contrast);--ef-btn-fill:var(--accent)}
@media (hover:hover){.ef-btn--primary:hover{background:var(--accent-hover);--ef-btn-fill:var(--accent-hover)}}
.ef-btn--primary:active{background:var(--accent-active);--ef-btn-fill:var(--accent-active)}
.ef-btn--secondary{background:transparent;color:var(--text-primary);border-color:var(--border-control);--ef-btn-ink:var(--text-primary);--ef-btn-fill:var(--surface-page)}
@media (hover:hover){.ef-btn--secondary:hover{background:var(--surface-sunken)}}
.ef-btn--secondary:active{background:var(--state-pressed)}
.ef-btn--ghost{background:transparent;color:var(--text-secondary)}
@media (hover:hover){.ef-btn--ghost:hover{background:var(--surface-sunken);color:var(--text-primary)}}
.ef-btn--ghost:active{background:var(--state-pressed);color:var(--text-primary)}
.ef-btn--danger{background:var(--status-danger-solid);color:var(--status-danger-on-solid);--ef-btn-ink:var(--status-danger-on-solid);--ef-btn-fill:var(--status-danger-solid)}
@media (hover:hover){.ef-btn--danger:hover{background:var(--danger-700);--ef-btn-fill:var(--danger-700)}}
.ef-btn--danger:active{filter:brightness(var(--ef-press-brightness))}
.ef-btn--brand{background:var(--surface-brand);color:var(--text-on-brand);--ef-btn-ink:var(--text-on-brand);--ef-btn-fill:var(--surface-brand)}
@media (hover:hover){.ef-btn--brand:hover{background:var(--surface-brand-hover);--ef-btn-fill:var(--surface-brand-hover)}}
.ef-btn--brand:active{filter:brightness(var(--ef-press-brightness))}
.ef-btn--link{height:auto;padding:0;background:transparent;color:var(--text-link);text-underline-offset:4px}
@media (hover:hover){.ef-btn--link:hover{color:var(--text-link-hover);text-decoration:none}}
.ef-btn--link:active{color:var(--text-link-hover)}
@keyframes ef-spin{to{transform:rotate(360deg)}}
@keyframes ef-busy-in{from{opacity:0}}
.ef-btn__spin{display:inline-flex;animation:ef-spin var(--dur-spin) linear infinite}
.ef-btn__spin [data-slot="icon"]{animation:ef-busy-in var(--dur-fast) var(--ease-enter)}
/* A button with no icon of its own takes the spinner's place from the moment it is busy: this slot is the spinner's size, hidden, until the spinner shows. */
.ef-btn__slot{display:inline-flex;visibility:hidden}
@media (prefers-reduced-motion:reduce){.ef-btn__spin [data-slot="icon"]{--ef-motion-guard:var(--dur-fast)}}
/* The trailing arrow bubble (iconBubble). The bubble takes the button's label colour (--ef-btn-ink) and the arrow takes
   the button's own fill (--ef-btn-fill), so the bubble reads on the button and the arrow reads on the bubble in light and
   dark (primary: ink on copper 6.37:1 both ways; copper on copper was 1.10:1). A bubble button is always a pill, and the circle
   sits concentric with the pill end: the inset is the same on the end and the top, and it grows with the size (md 5, lg 6,
   xl 8). Sizes md, lg and xl only. The pair is set on each variant above and on .ef-btn--band below. */
.ef-btn--bubble.ef-btn--md{--ef-btn-inset:5px;padding-inline-end:var(--ef-btn-inset)}
.ef-btn--bubble.ef-btn--lg{--ef-btn-inset:6px;padding-inline-end:var(--ef-btn-inset)}
.ef-btn--bubble.ef-btn--xl{--ef-btn-inset:8px;padding-inline-end:var(--ef-btn-inset)}
.ef-btn__bubble{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;border-radius:var(--radius-full);background:var(--ef-btn-ink);color:var(--ef-btn-fill);transition:background var(--dur-fast) var(--ease-enter),color var(--dur-fast) var(--ease-enter)}
.ef-btn--md .ef-btn__bubble{width:calc(var(--control-h-md) - 2 * var(--ef-btn-inset));height:calc(var(--control-h-md) - 2 * var(--ef-btn-inset))}
.ef-btn--lg .ef-btn__bubble{width:calc(var(--control-h-lg) - 2 * var(--ef-btn-inset));height:calc(var(--control-h-lg) - 2 * var(--ef-btn-inset))}
.ef-btn--xl .ef-btn__bubble{width:calc(var(--control-h-xl) - 2 * var(--ef-btn-inset));height:calc(var(--control-h-xl) - 2 * var(--ef-btn-inset))}
.ef-btn__bubble:dir(rtl) [data-slot="icon"]{transform:scaleX(-1)}
.ef-btn--primary[data-loading]:is(:hover,:active){--ef-btn-fill:var(--accent)}
/* On a band (Section tone="band": the cream band in light, the dark band in dark): a cream fill with dark ink, the same in
   both themes. On the light band the fill is 1.09:1 against it, so the accent edge is the boundary (3.81:1, WCAG 1.4.11); on
   the dark band the fill is 13.2:1. Hover and press go one cream step deeper. */
.ef-btn--band{background:var(--cream-50);border-color:var(--accent-edge);color:var(--brand-950);--ef-btn-ink:var(--brand-950);--ef-btn-fill:var(--cream-50)}
@media (hover:hover){.ef-btn--band:hover{background:var(--brand-200);--ef-btn-fill:var(--brand-200)}}
.ef-btn--band:active{background:var(--brand-300);--ef-btn-fill:var(--brand-300)}
/* The arrow moves on hover and keyboard focus, only with a fine pointer and only when motion is welcome: the diagonal arrow
   (arrow-up-right, marked data-turn) turns 45 degrees to point along the line, any other arrow nudges toward the end of the
   line by the shift token. Both transitions use the duration and curve tokens and are declared inside the query, so reduced
   motion has none and nothing moves (the shift token is 0 there as well). In right-to-left the glyph is mirrored, so it turns
   and nudges the other way. */
@media (hover:hover){@media (prefers-reduced-motion:no-preference){.ef-btn--bubble:is(:hover,:focus-visible) .ef-btn__bubble:not([data-turn]) [data-slot="icon"]{translate:var(--shift-sm) 0}.ef-btn--bubble:is(:hover,:focus-visible) .ef-btn__bubble:not([data-turn]):dir(rtl) [data-slot="icon"]{translate:calc(-1 * var(--shift-sm)) 0}.ef-btn--bubble:is(:hover,:focus-visible) .ef-btn__bubble[data-turn] [data-slot="icon"]{rotate:45deg}.ef-btn--bubble:is(:hover,:focus-visible) .ef-btn__bubble[data-turn]:dir(rtl) [data-slot="icon"]{rotate:-45deg}.ef-btn__bubble [data-slot="icon"]{transition:translate var(--dur-base) var(--ease-enter),rotate var(--dur-base) var(--ease-enter)}}}
/* Touch: fixed-size targets grow to --tap-min; small glyph buttons keep their look and get a centred --tap-min hit area instead. */
@media (pointer:coarse){.ef-btn--xs{height:var(--tap-min)}.ef-btn--icon-xs{width:var(--tap-min);height:var(--tap-min)}}
.ef-btn--full{width:100%}
`;
// The bubble needs a filled or outlined surface to sit on and room for a circle: md, lg and xl, and not ghost, link or an icon size.
const BUBBLE_SIZES = ['md', 'lg', 'xl'];
const bubbleFits = (variant, size) => !['ghost', 'link'].includes(variant) && BUBBLE_SIZES.includes(size === 'default' ? 'md' : size);
// The Button CSS, for a component that borrows the Button's classes without rendering a Button (AlertDialogAction, AlertDialogCancel).
export function injectButtonCss() {
  injectEfCss('ef-css-btn', CSS);
}
export function buttonVariants({ variant = 'default', size = 'default', shape = 'default', bubble = false, fullWidth = false, className = '' } = {}) {
  const mappedVariant = variant === 'default' ? 'primary' : variant;
  const mappedSize = size === 'default' ? 'md' : size;
  const withBubble = bubble && bubbleFits(mappedVariant, mappedSize);
  return `ef-btn ef-btn--${mappedVariant} ef-btn--${mappedSize}${shape === 'pill' || withBubble ? ' ef-btn--pill' : ''}${withBubble ? ' ef-btn--bubble' : ''}${fullWidth ? ' ef-btn--full' : ''}${className ? ' ' + className : ''}`;
}
// The inner markup of a Button: the leading icon or spinner, the label, the trailing icon, the arrow bubble. ONE function draws it for the
// <button>, the <a> (href) and the consumer's own link (asChild), so a link can never drift from the button in the bubble, its data-turn
// turn, the spinner or the icon size.
function renderButtonInner({ size, iconLeft, iconRight, iconBubble, bubble, loading, waiting }, label) {
  const isz = size === 'xs' || size === 'icon-xs' ? 12 : size === 'sm' || size === 'icon-sm' ? 14 : size === 'lg' || size === 'xl' || size === 'icon-lg' || size === 'page' ? 18 : 16;
  // A bubble draws its own spinner, so the label does not jump when the button loads; where the bubble does not fit, the glyph is a plain trailing icon.
  const trailing = bubble ? null : iconRight || iconBubble;
  const bubbleIcon = size === 'lg' || size === 'xl' ? 20 : 16;
  // The spinner takes the place of the leading icon. A button with none holds that place from the moment it is busy, so the label moves once, at the click (as before the 300 ms wait), and not again when the spinner shows.
  const slot = waiting && !bubble && !iconLeft;
  return (
    <>
      {loading && !bubble ? <span className="ef-btn__spin" aria-hidden="true"><Icon name={loaderCircleGlyph} size={isz} /></span> : slot ? <span className="ef-btn__slot" aria-hidden="true"><Icon name={loaderCircleGlyph} size={isz} /></span> : iconLeft ? <Icon name={iconLeft} size={isz} /> : null}
      {label}
      {trailing ? <Icon name={trailing} size={isz} /> : null}
      {bubble ? <span className="ef-btn__bubble" data-turn={(iconBubble && typeof iconBubble === 'object' ? iconBubble.name : iconBubble) === 'arrow-up-right' ? '' : undefined} aria-hidden="true">{loading ? <span className="ef-btn__spin"><Icon name={loaderCircleGlyph} size={bubbleIcon} /></span> : <Icon name={iconBubble} size={bubbleIcon} />}</span> : null}
    </>
  );
}
const joinClass = (...names) => names.filter(Boolean).join(' ');
// A link has no disabled attribute. A disabled or loading link keeps its href (a router link needs one), says aria-disabled, leaves the
// tab order and swallows the click, the middle click and the Enter key (Enter on a focused link is a click). It also stops the event, as a
// native disabled button does, so a parent's onClick does not fire for a click on a blocked link.
const swallow = (handler, blocked) => (event) => { if (blocked) { event.preventDefault(); event.stopPropagation(); return; } handler?.(event); };
// A link that opens a new tab gets rel="noopener" unless the caller set a rel (an empty one counts as set).
const defaultRel = ({ target, rel }) => (target === '_blank' && rel === undefined ? { rel: 'noopener' } : null);
export const Button = React.forwardRef(function Button({ variant = 'default', size = 'default', shape = 'default', iconLeft, iconRight, iconBubble, fullWidth, loading, disabled, asChild = false, href, children, style, className, onClick, onAuxClick, ...rest }, ref) {
  injectButtonCss();
  // A button that declares `loading` (true or false) follows the wait contract of design-tokens docs/motion.md: busy at once
  // (clicks ignored, aria-busy), a spinner only after --hold-spinner-delay, kept at least --hold-spinner-min, and a second click within
  // --guard-click of the first is ignored. A button with no `loading` prop is unchanged: a counter button may be clicked twice at once.
  const { busy, spinner } = useBusyHold(Boolean(loading));
  const guarded = typeof loading === 'boolean';
  const lastClick = React.useRef(0);
  const gate = (handler) => (event) => {
    if (guarded) {
      const now = Date.now();
      if (now - lastClick.current < holdMs('--guard-click', 300)) { event.preventDefault(); event.stopPropagation(); return; }
      lastClick.current = now;
    }
    handler?.(event);
  };
  const bubble = Boolean(iconBubble) && bubbleFits(variant === 'default' ? 'primary' : variant, size);
  const classes = buttonVariants({ variant, size, shape, bubble, fullWidth, className });
  const inner = (label) => renderButtonInner({ size, iconLeft, iconRight, iconBubble, bubble, loading: spinner, waiting: busy && !spinner }, label);
  if (asChild || href !== undefined) {
    const blocked = Boolean(disabled || busy);
    // Only the keys that are set, so an unset key never overwrites the consumer's own aria-busy, tabIndex or data-loading.
    const linkState = { ...(busy ? { 'aria-busy': true, 'data-loading': '' } : null), ...(blocked ? { 'aria-disabled': 'true', tabIndex: -1 } : null) };
    if (asChild) {
      // The consumer's link (a Next.js Link with its locale, a router Link) is the element; Button gives it the classes, the state and the inner markup.
      const child = React.Children.only(children);
      return React.cloneElement(child, {
        ...rest, ...child.props, ...defaultRel({ ...rest, ...child.props }), ...linkState,
        ref: mergeRefs(ref, child.ref),
        className: joinClass(classes, child.props.className),
        style: style || child.props.style ? { ...style, ...child.props.style } : undefined,
        onClick: swallow(gate((event) => { child.props.onClick?.(event); onClick?.(event); }), blocked),
        onAuxClick: swallow((event) => { child.props.onAuxClick?.(event); onAuxClick?.(event); }, blocked),
        children: inner(child.props.children),
      });
    }
    return <a {...rest} {...defaultRel(rest)} {...linkState} ref={ref} href={href} className={classes} style={style} onClick={swallow(gate(onClick), blocked)} onAuxClick={swallow(onAuxClick, blocked)}>{inner(children)}</a>;
  }
  return (
    <button ref={ref} className={classes} disabled={disabled || busy} aria-busy={busy || undefined} data-loading={busy ? '' : undefined} style={style} onClick={gate(onClick)} onAuxClick={onAuxClick} {...rest}>
      {inner(children)}
    </button>
  );
});
