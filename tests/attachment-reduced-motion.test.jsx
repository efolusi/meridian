import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Attachment, AttachmentTitle } from '../components/files/Attachment.jsx';

// MD201: the title of an Attachment that is uploading or processing sweeps a gradient across the text (background-position
// over 1.5 s, linear). MD122 leaves loading loops running under reduced motion, and MD172 took the sweep out of the Skeleton,
// the Table loading rows and the shimmer Loader; the Attachment had no reduce rule, so its sweep kept travelling. Under
// reduce the title is plain text in the title colour that breathes its opacity in place, down to --ef-pulse-floor only:
// nothing travels, nothing goes still, and the text keeps its contrast at the dimmest frame.
const css = () => document.getElementById('ef-css-attachment').textContent.replace(/\s+/g, '');
const reduceBlock = () => /@media\(prefers-reduced-motion:reduce\)\{((?:[^{}]*\{[^{}]*\})*)\}/.exec(css())?.[1] ?? '';

describe('Attachment title while it uploads or processes', () => {
  it('sweeps the gradient without a preference, as before', () => {
    render(
      <Attachment state="uploading">
        <AttachmentTitle>report.pdf</AttachmentTitle>
      </Attachment>,
    );
    expect(css()).toContain(
      '.ef-attachment[data-state="uploading"].ef-attachment__title,.ef-attachment[data-state="processing"].ef-attachment__title{background:linear-gradient(90deg,var(--text-muted),var(--text-primary),var(--text-muted));background-size:200%100%;background-clip:text;color:transparent;animation:ef-attachment-shimmer1.5slinearinfinite}',
    );
    expect(css()).toContain('@keyframesef-attachment-shimmer{to{background-position:-200%0}}');
  });

  it('rests under reduced motion: no sweep, the title colour back, and a slow opacity pulse in place', () => {
    render(
      <Attachment state="processing">
        <AttachmentTitle>report.pdf</AttachmentTitle>
      </Attachment>,
    );
    const block = reduceBlock();
    expect(block).toContain(
      '.ef-attachment[data-state="uploading"].ef-attachment__title,.ef-attachment[data-state="processing"].ef-attachment__title{background:none;color:var(--text-primary);animation:ef-attachment-pulsevar(--dur-loop-slow)var(--ease-standard)infinite}',
    );
    // Same weight as the base rule: the reduce block must come after it, or the sweep wins under reduce.
    expect(css().indexOf('@media(prefers-reduced-motion:reduce)')).toBeGreaterThan(
      css().indexOf('animation:ef-attachment-shimmer1.5s'),
    );
  });

  it('pulses between full opacity and --ef-pulse-floor only, so the text keeps its contrast at the dimmest frame', () => {
    render(
      <Attachment state="uploading">
        <AttachmentTitle>report.pdf</AttachmentTitle>
      </Attachment>,
    );
    expect(css()).toContain('@keyframesef-attachment-pulse{0%,100%{opacity:var(--ef-pulse-floor)}50%{opacity:1}}');
  });

  it('does not stop the loop under reduce: a frozen loader reads as a hung upload', () => {
    render(
      <Attachment state="uploading">
        <AttachmentTitle>report.pdf</AttachmentTitle>
      </Attachment>,
    );
    expect(reduceBlock()).toContain('animation:ef-attachment-pulse');
    expect(reduceBlock()).not.toMatch(/animation(-name)?:none/);
  });

  it('leaves a finished attachment alone', () => {
    render(
      <Attachment state="done">
        <AttachmentTitle>report.pdf</AttachmentTitle>
      </Attachment>,
    );
    expect(reduceBlock()).toContain('data-state="uploading"');
    expect(reduceBlock()).not.toMatch(/data-state="(done|error)"/);
  });
});
