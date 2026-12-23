'use client';
// Every icon by name, for a page that passes names (`iconLeft="check"`) instead of glyphs: scripts/build_npm.mjs
// writes it to icons/IconNames.js. Put it once around the app, in the root layout. It brings all of icons/_svg.js
// into the page, which is what the package did for every page before 2.18.0.
import React from 'react';
import { SVGS } from './_svg.js';
import { iconNamesContext } from './Icon.js';

export function IconNames({ children }) {
  return React.createElement(iconNamesContext.Provider, { value: SVGS }, children);
}
