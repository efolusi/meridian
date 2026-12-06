import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../components/forms/Button.jsx';
import { readFileSync } from 'node:fs';
import { holdMs } from '../components/runtime/runtime.jsx';

// MD299 (MD-M3, 2026-12-06 motion and feel audit): a Button that declares `loading` follows the wait contract of
// design-tokens docs/motion.md. Busy at once (clicks ignored, aria-busy); the spinner only after --hold-spinner-delay
// (300 ms); once shown, at least --hold-spinner-min (500 ms); a second click within --guard-click (300 ms) of the
// first is ignored. The values are the tokens' own: jsdom has no CSS, so holdMs falls back to them.
const spin = (root) => root.querySelector('.ef-btn__spin');
const tick = (ms) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the spinner waits 300 ms and stays 500 ms', () => {
  it('shows no spinner before 300 ms, the spinner at 300 ms', () => {
    const { container } = render(<Button loading>Save</Button>);
    expect(spin(container)).toBeNull();
    tick(299);
    expect(spin(container)).toBeNull();
    tick(1);
    expect(spin(container)).not.toBeNull();
  });

  it('is busy at once: disabled, aria-busy, data-loading, before any spinner', () => {
    const { container } = render(<Button loading>Save</Button>);
    const button = container.querySelector('button');
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.hasAttribute('data-loading')).toBe(true);
  });

  it('never flashes a spinner for a request that answers within 300 ms', () => {
    const { container, rerender } = render(<Button loading>Save</Button>);
    tick(200);
    rerender(<Button loading={false}>Save</Button>);
    expect(spin(container)).toBeNull();
    tick(1000);
    expect(spin(container)).toBeNull();
    const button = container.querySelector('button');
    expect(button.disabled).toBe(false);
    expect(button.hasAttribute('aria-busy')).toBe(false);
  });

  it('keeps a shown spinner at least 500 ms, then lets go', () => {
    const { container, rerender } = render(<Button loading>Save</Button>);
    tick(300); // shown at 300
    tick(100); // the work ends at 400: the spinner has been shown for 100 ms
    rerender(<Button loading={false}>Save</Button>);
    expect(spin(container)).not.toBeNull();
    expect(container.querySelector('button').getAttribute('aria-busy')).toBe('true');
    tick(399);
    expect(spin(container)).not.toBeNull();
    tick(1);
    expect(spin(container)).toBeNull();
    expect(container.querySelector('button').hasAttribute('aria-busy')).toBe(false);
  });

  it('lets go at once when the spinner has already been shown for 500 ms', () => {
    const { container, rerender } = render(<Button loading>Save</Button>);
    tick(300);
    tick(600);
    rerender(<Button loading={false}>Save</Button>);
    expect(spin(container)).toBeNull();
  });

  it('stays busy through a second request that starts during the hold', () => {
    const { container, rerender } = render(<Button loading>Save</Button>);
    tick(400);
    rerender(<Button loading={false}>Save</Button>);
    tick(100);
    rerender(<Button loading>Save</Button>);
    tick(1000);
    expect(spin(container)).not.toBeNull();
    expect(container.querySelector('button').getAttribute('aria-busy')).toBe('true');
  });

  it('clears its timers on unmount', () => {
    const { unmount } = render(<Button loading>Save</Button>);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('draws the spinner inside the bubble of a bubble button, after the same delay', () => {
    const { container } = render(
      <Button iconBubble="arrow-right" loading>
        Go
      </Button>,
    );
    expect(container.querySelector('.ef-btn__bubble .ef-btn__spin')).toBeNull();
    tick(300);
    expect(container.querySelector('.ef-btn__bubble .ef-btn__spin')).not.toBeNull();
  });

  it('does the same for a link and a router link: busy at once, spinner after the delay', () => {
    const { container } = render(
      <Button href="/x" loading>
        Go
      </Button>,
    );
    const a = container.querySelector('a');
    expect(a.getAttribute('aria-busy')).toBe('true');
    expect(spin(a)).toBeNull();
    tick(300);
    expect(spin(a)).not.toBeNull();
  });
});

describe('clicks', () => {
  it('ignores clicks while loading', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    fireEvent.click(container.querySelector('button'));
    tick(1000);
    fireEvent.click(container.querySelector('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores a second click within 300 ms of the first on a button that declares loading', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Button loading={false} onClick={onClick}>
        Save
      </Button>,
    );
    const button = container.querySelector('button');
    fireEvent.click(button);
    tick(100);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    tick(300);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('stops a double submit: the second click does not submit the form', () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    const { container } = render(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading={false}>
          Save
        </Button>
      </form>,
    );
    const button = container.querySelector('button');
    fireEvent.click(button);
    tick(50);
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('leaves a button with no loading prop alone: two quick clicks both count', () => {
    const onClick = vi.fn();
    const { container } = render(<Button onClick={onClick}>+</Button>);
    const button = container.querySelector('button');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('guards a link that declares loading, and still follows the first click', () => {
    const onClick = vi.fn();
    const { container } = render(
      <Button href="/x" loading={false} onClick={onClick}>
        Go
      </Button>,
    );
    const a = container.querySelector('a');
    expect(fireEvent.click(a)).toBe(true);
    expect(fireEvent.click(a)).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('the holds are the tokens', () => {
  it('reads the durations from the document and falls back to the token values', () => {
    expect(holdMs('--hold-spinner-delay', 300)).toBe(300);
    document.documentElement.style.setProperty('--hold-spinner-delay', '0.4s');
    document.documentElement.style.setProperty('--hold-spinner-min', '700ms');
    expect(holdMs('--hold-spinner-delay', 300)).toBe(400);
    expect(holdMs('--hold-spinner-min', 500)).toBe(700);
    document.documentElement.style.removeProperty('--hold-spinner-delay');
    document.documentElement.style.removeProperty('--hold-spinner-min');
    expect(holdMs('--hold-spinner-min', 500)).toBe(500);
  });
});

describe('reduced motion', () => {
  // The spinner turns on (the guard of tokens/base.css leaves .ef-btn__spin running), and its icon fades in over --dur-fast. The guard
  // gives every other element .01 ms, so the icon names its own duration under reduce, as an overlay entrance does (found by
  // scripts/check_reduced_motion.mjs in a headless browser: the fade ran 0.00001 s).
  const source = readFileSync('components/forms/Button.jsx', 'utf8');
  const css = /const CSS = `([\s\S]*?)`;/.exec(source)[1].replace(/\s/g, '');

  it('the spinner icon fades in over --dur-fast, opacity only', () => {
    expect(css).toContain('.ef-btn__spin[data-slot="icon"]{animation:ef-busy-invar(--dur-fast)var(--ease-enter)}');
    expect(css).toContain('@keyframesef-busy-in{from{opacity:0}}');
  });

  it('and keeps that fade under reduce: the guard value is --dur-fast for the icon', () => {
    expect(css).toContain(
      '@media(prefers-reduced-motion:reduce){.ef-btn__spin[data-slot="icon"]{--ef-motion-guard:var(--dur-fast)}}',
    );
  });
});
