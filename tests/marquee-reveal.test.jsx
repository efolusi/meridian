import { afterEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { Marquee } from '../components/marketing/Marquee.jsx';
import { Reveal } from '../components/marketing/Reveal.jsx';

const css = (id) => document.getElementById(id).textContent.replace(/\s+/g, '');

describe('Marquee', () => {
  it('lists the items once for screen readers and hides the moving copy', () => {
    const { container, getByRole } = render(<Marquee label="What we build" items={['Open', 'Private']} />);
    expect(getByRole('list', { name: 'What we build' }).querySelectorAll('li')).toHaveLength(2);
    expect(container.querySelector('.ef-marquee__viewport').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.ef-marquee__item')).toHaveLength(4);
  });

  // Nothing on a page moves longer than 5 seconds, so no pause button is needed: the track runs once and rests.
  it('runs once with a duration of 5 seconds at most, on two swapped keyframes, and has no pause button', () => {
    const { container, queryByRole } = render(<Marquee items={['a']} duration={36} />);
    expect(queryByRole('button')).toBeNull();
    const root = container.firstChild;
    expect(root.dataset.duration).toBe('5');
    expect(root.style.getPropertyValue('--ef-marquee-duration')).toBe('5s');
    const rules = css('ef-css-marquee');
    expect(rules).toMatch(/\.ef-marquee\[data-run="a"\]\.ef-marquee__track\{animation:ef-marquee-avar\(--ef-marquee-duration,4\.5s\)var\(--ease-exit\)both\}/);
    expect(rules).toMatch(/\.ef-marquee\[data-run="b"\]\.ef-marquee__track\{animation:ef-marquee-b/);
    expect(rules).not.toMatch(/infinite/);
  });

  it('rests on its finished frame before it runs, and with reduced motion', () => {
    render(<Marquee items={['a']} />);
    const rules = css('ef-css-marquee');
    expect(rules).toMatch(/\.ef-marquee__track\{display:flex;width:max-content;transform:translateX\(calc\(var\(--ef-marquee-sign\)\*25%\)\)\}/);
    expect(rules).toMatch(/@media\(prefers-reduced-motion:reduce\)\{\.ef-marquee\[data-run\]\.ef-marquee__track\{animation:none\}\}/);
  });

  it('runs again when the pointer comes onto it and when focus leaves its list, not with reduced motion', () => {
    const items = [<a key="a" href="#a">A</a>];
    const { container, getByRole } = render(<Marquee items={items} />);
    const root = container.firstChild;
    const before = root.getAttribute('data-run');
    fireEvent.mouseEnter(root);
    const first = root.getAttribute('data-run');
    expect(first).not.toBe(before);
    act(() => getByRole('link').focus());
    act(() => getByRole('link').blur());
    expect(root.getAttribute('data-run')).not.toBe(first);
    const saved = window.matchMedia;
    window.matchMedia = (q) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
    const now = root.getAttribute('data-run');
    fireEvent.mouseEnter(root);
    expect(root.getAttribute('data-run')).toBe(now);
    window.matchMedia = saved;
  });
});

describe('Reveal', () => {
  afterEach(() => { delete window.matchMedia; delete window.IntersectionObserver; });

  it('shows content at once with reduced motion', () => {
    window.matchMedia = (q) => ({ matches: q.includes('reduce') });
    const { container } = render(<Reveal>Hello</Reveal>);
    expect(container.firstChild.getAttribute('data-reveal')).toBe('shown');
  });

  it('waits for the element to scroll into view, then shows it', () => {
    window.matchMedia = () => ({ matches: false });
    let callback;
    window.IntersectionObserver = class { constructor(cb) { callback = cb; } observe() {} unobserve() {} };
    const { container } = render(<Reveal>Hello</Reveal>);
    const node = container.firstChild;
    expect(node.getAttribute('data-reveal')).toBe('pending');
    act(() => callback([{ isIntersecting: true, target: node }]));
    expect(node.getAttribute('data-reveal')).toBe('shown');
  });

  it('keeps content visible before the script runs', () => {
    render(<Reveal>Hello</Reveal>);
    expect(css('ef-css-reveal')).not.toMatch(/^\[data-reveal\]\{opacity:0/);
  });
});
