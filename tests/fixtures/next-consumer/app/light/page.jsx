// A Server Component page that ships only what it uses: the base stylesheet, the CSS file of each of its two
// components, and its two icons as glyphs (no icon map, no CSS of other components). check_next_fixture.mjs reads
// its HTML and its stylesheets.
import '@efolusi/meridian/base.css';
import '@efolusi/meridian/navigation/SkipLink.css';
import '@efolusi/meridian/forms/Button.css';
import { SkipLink } from '@efolusi/meridian/navigation/SkipLink.js';
import { Button } from '@efolusi/meridian/forms/Button.js';
import { checkGlyph } from '@efolusi/meridian/icons/check.js';
import { arrowRightGlyph } from '@efolusi/meridian/icons/arrow-right.js';

export default function Page() {
  return (
    <main id="main">
      <SkipLink href="#main" />
      <Button variant="primary" iconLeft={checkGlyph} iconRight={arrowRightGlyph}>
        Save
      </Button>
    </main>
  );
}
