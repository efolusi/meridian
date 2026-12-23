'use client';
// The Icon of the npm package: scripts/build_npm.mjs writes it to icons/Icon.js. A page brings only the icons it uses.
//
// `name` takes a glyph, imported by itself (`import { checkGlyph } from '@efolusi/meridian/icons/check.js'`), or a
// name. A name is found under <IconNames> (icons/IconNames.js, every glyph), or among the glyphs the package's own
// components register for the names they draw themselves (their spinner, chevrons, close mark). Any other name draws
// nothing and says so once.
//
// The markup is the markup of components/icons/Icon.jsx (the CDN Icon) and registry/icons/Icon.jsx (the copy-in
// Icon); tests/light-pages.test.jsx compares them.
import React from 'react';

const GLYPH = Symbol.for('@efolusi/meridian:glyph');
const registered = new Map();

/** Make glyphs findable by name. The build calls it at the top of each component module that draws icons by name. */
export function registerGlyphs(...glyphs) {
  for (const glyph of glyphs) registered.set(glyph.name, glyph.svg);
}

/** The name -> markup map <IconNames> provides; null outside it. */
export const iconNamesContext = React.createContext(null);

// A glyph made by the package carries the brand, a symbol no JSON or form value can hold. Anything else that is an
// object draws nothing: its markup would go into the page as HTML.
function glyphMarkup(value) {
  return value[GLYPH] === true && typeof value.svg === 'string' ? value.svg : '';
}

const _warned = new Set();
function warnMissing(name) {
  const key = typeof name === 'string' ? name : '[object]';
  if (_warned.has(key) || typeof console === 'undefined') return;
  _warned.add(key);
  console.warn(
    typeof name === 'string'
      ? '[meridian] <Icon name="' +
          name +
          '"> draws nothing: import its glyph (import { ... } from \'@efolusi/meridian/icons/' +
          name +
          ".js') and pass that, or put <IconNames> from '@efolusi/meridian/icons/IconNames.js' around the app to use names. A name that is not in the icon gallery never draws."
      : '[meridian] <Icon> was given an object that is not a Meridian glyph, so it draws nothing. Pass a glyph imported from @efolusi/meridian/icons/<name>.js.',
  );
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
      : (names && Object.hasOwn(names, name) && names[name]) || registered.get(name) || '';
  if (!svg) warnMissing(name);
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
