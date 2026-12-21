import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { CodeBlock } from '../components/code/CodeBlock.jsx';
import { Terminal } from '../components/code/Terminal.jsx';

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

  it('Terminal: the body is in the tab order and named by its host', () => {
    const { container } = render(<Terminal host="build-01" lines={['$ make', 'ok']} />);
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
