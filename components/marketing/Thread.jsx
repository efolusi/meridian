'use client';
import React from 'react';
import { injectEfCss } from '../runtime/runtime.jsx';
import { Icon } from '../icons/Icon.jsx';
import { botGlyph, userGlyph } from '../runtime/glyphs.jsx';

// A conversation shown on a marketing page: a person asks, an agent answers. Messages hold
// Bubble, Confirmation, ToolCall or PostCard. The entrance deals the messages in one by one,
// once on load; under reduced motion nothing moves and the messages fade in together over 120 ms.
const CSS = `
.ef-thread{min-width:0;padding:var(--space-5);border-radius:var(--radius-xl);border:1px solid var(--border-default);background:var(--surface-page);color:var(--text-primary);box-shadow:var(--shadow-xl)}
.ef-thread__list{display:grid;gap:var(--space-3);margin:0;padding:0;list-style:none}
.ef-thread__msg{display:grid;gap:var(--space-2);justify-items:start;min-width:0}
.ef-thread__msg[data-from="person"]{justify-items:end}
.ef-thread__msg>*{max-width:100%}
.ef-thread__msg>:is(.ef-confirm,.ef-toolcall,.ef-postcard){width:100%}
.ef-thread__msg>.ef-bubble{align-self:auto}
.ef-thread__who{display:inline-flex;align-items:center;gap:var(--space-2);margin:0;font-size:var(--text-sm);font-weight:var(--weight-semibold);color:var(--text-secondary)}
.ef-thread__disc{display:inline-grid;place-items:center;flex:none;width:var(--space-6);height:var(--space-6);border-radius:var(--radius-full);background:var(--surface-sunken);color:var(--text-primary)}
@media (max-width:639px){.ef-thread{padding:var(--space-3)}.ef-thread__list{gap:var(--space-2)}}
/* The deal order comes from the position, never a style attribute (a page with style-src 'self' blocks those);
   from the twelfth message on they come in together. */
.ef-thread__msg:nth-child(2){--ef-thread-i:1}.ef-thread__msg:nth-child(3){--ef-thread-i:2}.ef-thread__msg:nth-child(4){--ef-thread-i:3}.ef-thread__msg:nth-child(5){--ef-thread-i:4}.ef-thread__msg:nth-child(6){--ef-thread-i:5}.ef-thread__msg:nth-child(7){--ef-thread-i:6}.ef-thread__msg:nth-child(8){--ef-thread-i:7}.ef-thread__msg:nth-child(9){--ef-thread-i:8}.ef-thread__msg:nth-child(10){--ef-thread-i:9}.ef-thread__msg:nth-child(11){--ef-thread-i:10}.ef-thread__msg:nth-child(n+12){--ef-thread-i:11}
@keyframes ef-thread-deal{from{opacity:0;transform:translateY(var(--shift-lg))}}
.ef-thread[data-animate] .ef-thread__msg{animation:ef-thread-deal var(--dur-modal) var(--ease-enter) both;animation-delay:calc(var(--dur-slow) + var(--ef-thread-i,0) * var(--dur-modal))}
@media (prefers-reduced-motion:reduce){.ef-thread[data-animate] .ef-thread__msg{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}}
`;

const cx = (base, className) => base + (className ? ` ${className}` : '');

export const Thread = React.forwardRef(function Thread({ label, animate = true, className, children, ...rest }, ref) {
  injectEfCss('ef-css-thread', CSS);
  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-label={label}
      data-slot="thread"
      data-animate={animate ? '' : undefined}
      className={cx('ef-thread', className)}
    >
      <ol className="ef-thread__list">{children}</ol>
    </div>
  );
});

export const ThreadMessage = React.forwardRef(function ThreadMessage(
  { from = 'agent', author, icon, className, children, ...rest },
  ref,
) {
  injectEfCss('ef-css-thread', CSS);
  const who = from === 'person' ? 'person' : 'agent';
  return (
    <li {...rest} ref={ref} data-slot="thread-message" data-from={who} className={cx('ef-thread__msg', className)}>
      {author ? (
        <p className="ef-thread__who">
          <span className="ef-thread__disc" aria-hidden="true">
            <Icon name={icon || (who === 'person' ? userGlyph : botGlyph)} size={12} />
          </span>
          {author}
        </p>
      ) : null}
      {children}
    </li>
  );
});
