'use client';
// The Icon of the npm package: scripts/build_npm.mjs writes it to icons/Icon.js. A page brings only the icons it uses.
//
// `name` takes a glyph, imported by itself (`import { checkGlyph } from '@efolusi/meridian/icons/check.js'`); the
// package's own components pass theirs the same way. A name draws only under <IconNames> (icons/IconNames.js, every
// glyph), so what a page draws never depends on which other modules happen to be loaded.
//
// A name with no <IconNames> above it, or an object that is not a glyph, is a mistake in the page: it throws while
// rendering on the server and in development, so a prerender, a server render or `next dev` names the glyph to
// import. A production browser draws nothing and says so once.
//
// The markup is the markup of components/icons/Icon.jsx (the CDN Icon) and registry/icons/Icon.jsx (the copy-in
// Icon); tests/light-pages.test.jsx compares them.
import React from 'react';

const GLYPH = Symbol.for('@efolusi/meridian:glyph');

/** The name -> markup map <IconNames> provides; null outside it. */
export const iconNamesContext = React.createContext(null);

// A glyph made by the package carries the brand, a symbol no JSON or form value can hold. Anything else that is an
// object is refused: its markup would go into the page as HTML.
function glyphMarkup(value) {
  return value[GLYPH] === true && typeof value.svg === 'string' ? value.svg : '';
}

function problem(name) {
  return typeof name === 'string'
    ? '[meridian] <Icon name="' +
        name +
        '"> has no glyph: no <IconNames> is above it. Import the glyph and pass it (import { ' +
        name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()) +
        "Glyph } from '@efolusi/meridian/icons/" +
        name +
        ".js'), or put <IconNames> from '@efolusi/meridian/icons/IconNames.js' around the app."
    : '[meridian] <Icon> was given ' +
        (name === undefined || name === null ? 'no icon' : 'an object that is not a Meridian glyph') +
        '. Pass a glyph imported from @efolusi/meridian/icons/<name>.js.';
}

// Server render and development throw; a bundler sets NODE_ENV, and with no bundler (no `process`) it is production.
const strict = () =>
  typeof window === 'undefined' ||
  (typeof process !== 'undefined' && process.env && process.env.NODE_ENV !== 'production');

const _warned = new Set();
function refuse(name) {
  const message = problem(name);
  if (strict()) throw new Error(message);
  if (_warned.has(message) || typeof console === 'undefined') return;
  _warned.add(message);
  console.warn(message);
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
  const names = React.useContext(iconNamesContext);
  const svg =
    name !== null && typeof name === 'object'
      ? glyphMarkup(name)
      : (typeof name === 'string' && names && Object.hasOwn(names, name) && names[name]) || '';
  if (!svg) refuse(name);
  const html = svg
    ? svg
        .replace('width="24"', 'width="' + size + '"')
        .replace('height="24"', 'height="' + size + '"')
        .replace('stroke-width="2"', 'stroke-width="' + strokeWidth + '"')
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
