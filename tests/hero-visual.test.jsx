import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Hero } from '../components/marketing/Hero.jsx';

const source = readFileSync('components/marketing/Hero.jsx', 'utf8');
const css = /const CSS = `([\s\S]*?)`;/.exec(source)[1];
const parts = (section) => [...section.querySelector('.ef-hero__inner').children].map((e) => e.className.split(' ')[0]);
const actions = <button type="button">Install</button>;

describe('Hero without a visual stays as it was', () => {
  it('keeps the order title, sub, actions, proof and adds no new attribute', () => {
    render(<Hero data-testid="h" title="T" sub="S" actions={actions} proof="P" />);
    const h = screen.getByTestId('h');
    expect(parts(h)).toEqual(['ef-hero__title', 'ef-hero__sub', 'ef-hero__actions', 'ef-hero__proof']);
    expect(h.hasAttribute('data-visual')).toBe(false);
    expect(h.querySelector('.ef-hero__actions').hasAttribute('data-width')).toBe(false);
  });
});

describe('Hero with a visual', () => {
  it('keeps the reading order in the DOM, so Tab reaches the actions before the visual on every width', () => {
    render(
      <Hero
        data-testid="h"
        align="start"
        title="T"
        sub="S"
        actions={actions}
        proof="P"
        visual={<button type="button">Toggle</button>}
      />,
    );
    const h = screen.getByTestId('h');
    expect(h.hasAttribute('data-visual')).toBe(true);
    expect(parts(h)).toEqual([
      'ef-hero__title',
      'ef-hero__sub',
      'ef-hero__actions',
      'ef-hero__proof',
      'ef-hero__visual',
    ]);
    const buttons = [...h.querySelectorAll('button')].map((x) => x.textContent);
    expect(buttons).toEqual(['Install', 'Toggle']);
  });

  it('shows the phone order title, visual, actions, sub, proof with order only on a phone', () => {
    const start = css.lastIndexOf('@media (max-width:640px){');
    const phone = css.slice(start, css.indexOf('}}', start) + 2);
    expect(phone).toContain(
      '.ef-hero[data-visual] .ef-hero__visual{order:1;margin-top:0}.ef-hero[data-visual] .ef-hero__actions{order:2}.ef-hero[data-visual] .ef-hero__sub{order:3}.ef-hero[data-visual] .ef-hero__proof{order:4}',
    );
  });

  it('sets the visual beside the text from 1024 px and under the text between phone and 1024 px', () => {
    expect(css).toMatch(
      /@media \(min-width:1024px\)\{\.ef-hero\[data-visual\] \.ef-hero__inner\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/,
    );
    expect(css).toMatch(/\.ef-hero\[data-visual\] \.ef-hero__visual\{grid-column:2;grid-row:1 \/ -1/);
    // Between a phone and 1024px the visual goes under the text (the base rule); the phone block, the existing 640px edge, resets it.
    expect(css).not.toContain('641px');
    expect(css).toMatch(/\.ef-hero\[data-visual\] \.ef-hero__visual\{margin-top:var\(--space-5\)\}/);
  });
});

describe('Hero actions at full width', () => {
  it('marks the group when asked, and only then', () => {
    render(<Hero data-testid="h" title="T" actions={actions} actionsWidth="full" />);
    expect(screen.getByTestId('h').querySelector('.ef-hero__actions').getAttribute('data-width')).toBe('full');
  });

  it('fills the column on a phone, where the pair stacks', () => {
    const start = css.indexOf('@media (max-width:640px){');
    const block = css.slice(start, css.indexOf('}}', start) + 2);
    expect(block).toMatch(/\.ef-hero__actions\[data-width="full"\]\{grid-template-columns:minmax\(0,1fr\)/);
  });
});
