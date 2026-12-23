'use client';
// The Icon of the copy-in registry (scripts/build_registry.py), in place of
// components/icons/Icon.jsx. That one fetches each SVG from a base URL only the
// zero-build site has; here every glyph is in ./_svg.js, generated from
// assets/icons/ by scripts/build_registry.py, so nothing depends on where the app
// is served from. The npm package has its own Icon (scripts/npm/Icon.js), which
// brings only the glyphs a page uses. Keep the props and the output markup
// identical to the original.
import React from 'react';
import { SVGS } from './_svg.js';

const GLYPH = Symbol.for('@efolusi/meridian:glyph');

// Every name is known at build time here, so a miss is always a typo or a
// glyph that was never added. Saying so beats rendering an empty box in
// silence, which reads as a styling bug and sends you looking in the wrong
// place. Once per name, so a bad icon in a list does not flood the console.
const _warned = new Set();
function warnMissing(name) {
  if (typeof name !== 'string') name = String(name && name.name);
  if (_warned.has(name) || typeof console === 'undefined') return;
  _warned.add(name);
  console.warn('[meridian] <Icon name="' + name + '"> is not a Meridian glyph, so nothing will render. Check the name against the icon gallery, or add ' + name + '.svg to assets/icons/.');
}

const ICON_SCALE = [8, 12, 16, 20, 22, 24, 32];
// Sizes on the scale come from tokens/base.css; any other size is set through the CSSOM, never a style attribute.
const useIsoLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;
function useOffScaleSize(ref, size) {
  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node || ICON_SCALE.includes(size)) return;
    node.style.setProperty('width', `${size}px`);
    node.style.setProperty('height', `${size}px`);
  }, [size]);
}

export function Icon({ name, size = 16, strokeWidth = 1.5, title, className, style, ...rest }) {
  const ref = React.useRef(null);
  useOffScaleSize(ref, size);
  // A glyph from the npm package (@efolusi/meridian/icons/<name>.js) carries the brand, a symbol no JSON value can
  // hold; any other object draws nothing, since its markup would go into the page as HTML.
  const svg = name !== null && typeof name === 'object'
    ? (name[GLYPH] === true && typeof name.svg === 'string' ? name.svg : '')
    : (Object.hasOwn(SVGS, name) && SVGS[name]) || '';
  if (!svg) warnMissing(name);
  const html = svg
    ? svg.replace('width="24"', 'width="' + size + '"').replace('height="24"', 'height="' + size + '"').replace('stroke-width="2"', 'stroke-width="' + strokeWidth + '"')
    : '';
  return React.createElement('span', {
    ...rest,
    'data-slot': 'icon',
    'aria-hidden': title ? undefined : true,
    'aria-label': title,
    role: title ? 'img' : undefined,
    className,
    ref,
    'data-size': size,
    style,
    dangerouslySetInnerHTML: { __html: html },
  });
}
