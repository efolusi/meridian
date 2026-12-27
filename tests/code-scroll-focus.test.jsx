import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { CodeBlock } from '../components/code/CodeBlock.jsx';
import { Terminal } from '../components/code/Terminal.jsx';
import { Exception } from '../components/code/Exception.jsx';

// A region that scrolls sideways must be reachable by keyboard (WCAG 2.1.1, axe "scrollable-region-focusable"):
// a long line in a narrow card scrolls, and a keyboard user can only read the rest if the region takes focus.
describe('scrolling code regions take focus', () => {
  it('CodeBlock: the pre is in the tab order, named, and draws a focus outline', () => {
    const { container } = render(
      <CodeBlock lang="bash" title="Install">
        curl -fsSL https://example.com/install.sh | sh
      </CodeBlock>,
    );
    const pre = container.querySelector('pre');
    expect(pre.getAttribute('tabindex')).toBe('0');
    expect(pre.getAttribute('role')).toBe('group');
    expect(pre.getAttribute('aria-label')).toBe('Install');
    expect(document.head.innerHTML).toContain('.ef-code pre:focus-visible{outline:2px solid var(--code-ink-strong)');
  });

  afterEach(() => vi.unstubAllGlobals());

  it('CodeBlock: without a title the name is the language, and a clipped block keeps it', () => {
    // jsdom has no ResizeObserver; the clipped block measures its height with one.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    const { container } = render(
      <CodeBlock lang="bash" clip>
        echo hi
      </CodeBlock>,
    );
    const pre = container.querySelector('pre');
    expect(pre.getAttribute('tabindex')).toBe('0');
    expect(pre.getAttribute('role')).toBe('group');
    expect(pre.getAttribute('aria-label')).toBe('bash');
  });

  it('Terminal: a live body is a log in the tab order, named by its host', () => {
    const { container } = render(<Terminal live host="build-01" lines={['$ make', 'ok']} />);
    const body = container.querySelector('.ef-term__body');
    expect(body.getAttribute('tabindex')).toBe('0');
    expect(body.getAttribute('role')).toBe('log');
    expect(body.getAttribute('aria-label')).toBe('build-01');
    expect(document.head.innerHTML).toContain('.ef-term__body:focus-visible{outline:2px solid var(--code-ink-strong)');
  });

  it('Terminal: without a host the body is named "Terminal"', () => {
    const { container } = render(<Terminal lines={['$ ls']} />);
    expect(container.querySelector('.ef-term__body').getAttribute('aria-label')).toBe('Terminal');
  });
});

describe('Exception: the source pre scrolls sideways, so it takes focus while it is shown', () => {
  const source = {
    title: 'webhooks.ts',
    lines: [{ no: 88, text: 'const wait = policy.retries * base * jitterFactorForThisVeryLongLine;', active: true }],
  };

  it('open: the pre is in the tab order, named by the file, and draws the focus ring colour as an inset outline', () => {
    const { container } = render(<Exception type="TypeError" message="boom" defaultOpen source={source} />);
    const pre = container.querySelector('pre');
    expect(pre.getAttribute('tabindex')).toBe('0');
    expect(pre.getAttribute('role')).toBe('group');
    expect(pre.getAttribute('aria-label')).toBe('webhooks.ts');
    expect(document.head.innerHTML).toContain(
      '.ef-exception__code:focus-visible{outline:2px solid var(--focus-ring-color);outline-offset:-2px}',
    );
  });

  it('closed: the clipped pre leaves the tab order, and comes back when the trace opens', async () => {
    const { container } = render(<Exception type="TypeError" message="boom" source={source} />);
    expect(container.querySelector('pre').getAttribute('tabindex')).toBe('-1');
    fireEvent.click(container.querySelector('.ef-exception__toggle'));
    expect(container.querySelector('pre').getAttribute('tabindex')).toBe('0');
  });

  it('without a title the pre is named "Source"', () => {
    const { container } = render(<Exception message="boom" defaultOpen source={{ lines: source.lines }} />);
    expect(container.querySelector('pre').getAttribute('aria-label')).toBe('Source');
  });
});
