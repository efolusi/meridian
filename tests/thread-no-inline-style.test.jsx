import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Thread, ThreadMessage } from '../components/marketing/Thread.jsx';

// A page served with style-src 'self' blocks every style attribute: the deal order lives in the stylesheet.
describe('Thread under a strict style-src', () => {
  it('writes no style attribute', () => {
    const html = renderToString(
      <Thread label="Demo">
        {Array.from({ length: 14 }, (_, i) => (
          <ThreadMessage key={i} from={i % 2 ? 'agent' : 'person'}>
            m{i}
          </ThreadMessage>
        ))}
      </Thread>,
    );
    expect(html).toContain('ef-thread__msg');
    expect(html).not.toMatch(/style=/);
  });

  it('deals the messages in order from the stylesheet', () => {
    const src = readFileSync('components/marketing/Thread.jsx', 'utf8');
    expect(src).toMatch(/\.ef-thread__msg:nth-child\(2\)\{--ef-thread-i:1\}/);
    expect(src).toMatch(/\.ef-thread__msg:nth-child\(n\+12\)\{--ef-thread-i:11\}/);
  });
});
