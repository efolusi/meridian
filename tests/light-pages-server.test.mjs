// @vitest-environment node
// The npm Icon on the server, where a Next.js prerender or server render runs: a name with no <IconNames> above it
// throws in production too, so the build or the request fails on the page that has the mistake, and the HTML of a page
// never depends on which other modules the server has loaded.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Icon, iconNamesContext } from '../scripts/npm/Icon.js';
import { SVGS } from '../registry/icons/_svg.js';

const h = React.createElement;

describe('the npm Icon on the server', () => {
  it('throws on a name with no IconNames above it, in production as in development', () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      expect(() => renderToString(h(Icon, { name: 'chevron-down' }))).toThrow(
        "import { chevronDownGlyph } from '@efolusi/meridian/icons/chevron-down.js'",
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('draws the name under IconNames, and a glyph anywhere', () => {
    const named = renderToString(h(iconNamesContext.Provider, { value: SVGS }, h(Icon, { name: 'chevron-down' })));
    expect(named).toContain('<svg');
    const glyph = Object.freeze({ name: 'check', svg: SVGS.check, [Symbol.for('@efolusi/meridian:glyph')]: true });
    expect(renderToString(h(Icon, { name: glyph }))).toContain('<svg');
  });
});
