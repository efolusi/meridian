import { readFileSync } from 'node:fs';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SideNav } from '../components/navigation/SideNav.jsx';
import { DirectionProvider } from '../components/display/Direction.jsx';
import { moonGlyph, sunGlyph } from '../components/runtime/glyphs.jsx';

// The account menu of the rail foot can show, in this order, a quiet first line
// (the email), a Theme row and a Language row (a label on the left, two pills on the right), link rows (Help, Terms,
// Privacy), a divider, the product's own action rows and Sign out. A product declares them as data: `account.items`.
// A product that passes today's props gets today's menu.
const cssOf = (file) => /const CSS = `([\s\S]*?)`;/.exec(readFileSync(file, 'utf8'))[1];
const sideCss = cssOf('components/navigation/SideNav.jsx');
const rules = (css, selector) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|\n|\}|,)([^{}@]*?)\{([^}]*)\}/g)]
    .filter(([, sel]) =>
      sel
        .split(',')
        .map((s) => s.trim())
        .includes(selector),
    )
    .map(([, , body]) => body);
const rule = (selector) => rules(sideCss, selector).join(';');

const groups = [
  {
    items: [
      { id: 'home', label: 'Overview', icon: 'house' },
      { id: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
];
const email = 'ada.lovelace@example.com';
const account = (items) => ({ name: 'Ada Obi', email, items });
const rows = (over = {}) => [
  { kind: 'text', label: email },
  { kind: 'theme' },
  {
    kind: 'choice',
    id: 'lang',
    label: 'Language',
    icon: 'globe',
    value: 'en',
    options: [
      { value: 'id', label: 'Indonesia', lang: 'id' },
      { value: 'en', label: 'English', lang: 'en' },
    ],
    onChange: over.onLang,
  },
  { kind: 'divider' },
  { kind: 'link', id: 'help', label: 'Help', icon: 'life-buoy', href: 'mailto:hi@example.com' },
  { kind: 'link', id: 'terms', label: 'Terms', icon: 'file-text', href: 'https://example.com/terms', external: true },
  { kind: 'divider' },
];
const rail = (props = {}) =>
  render(
    <SideNav
      groups={groups}
      value="home"
      account={account(rows(props))}
      menuItems={[{ id: 'admin', label: 'Admin console', icon: 'layout-dashboard', onSelect: props.onAdmin }]}
      onSignOut={props.onSignOut || (() => {})}
      {...props}
    />,
  );
const card = () => screen.getByRole('button', { name: /Ada Obi/ });
const open = () => {
  fireEvent.click(card());
  return screen.getByRole('menu');
};

beforeEach(() => {
  localStorage.clear();
  document.cookie = 'efolusi_theme=; Path=/; Max-Age=0';
  document.documentElement.removeAttribute('data-theme');
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  delete window.matchMedia;
});

describe('the rows, in the order they are declared', () => {
  it('draws the email, Theme, Language, the links, a divider, the product rows and Sign out last', () => {
    rail();
    const menu = open();
    const order = [...menu.children].map(
      (el) =>
        el.getAttribute('data-slot') +
        ':' +
        (el.getAttribute('role') || '') +
        ':' +
        (el.textContent || '').trim().slice(0, 14),
    );
    expect(order[0]).toBe('sidenav-menu-text::' + email.slice(0, 14));
    expect(order[1]).toMatch(/^sidenav-menu-choice::Theme/);
    expect(order[2]).toMatch(/^sidenav-menu-choice::Language/);
    expect(order[3]).toMatch(/^dropdown-menu-separator:separator:/);
    expect(order[4]).toMatch(/^sidenav-menu-link:menuitem:Help/);
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((i) => i.textContent.replace(/,.*$/, '')),
    ).toEqual(['Help', 'Terms', 'Admin console', 'Sign out']);
    expect(menu.querySelectorAll('.ef-dropdown-menu__separator')).toHaveLength(2);
    expect(menu.lastElementChild.textContent).toBe('Sign out');
  });

  it('adds no divider of its own: the product places each one (the picture has none before Sign out)', () => {
    rail();
    const menu = open();
    const out = within(menu).getByRole('menuitem', { name: 'Sign out' });
    expect(out.previousElementSibling.textContent).toBe('Admin console');
  });

  it('takes the place of the built-in Theme group, so Theme is not drawn twice', () => {
    rail();
    const menu = open();
    expect(within(menu).getAllByText('Theme')).toHaveLength(1);
    expect(within(menu).getAllByRole('menuitemradio')).toHaveLength(4);
  });

  it('leaves today’s menu exactly as it was when `account` has no items', () => {
    render(<SideNav groups={groups} value="home" account={{ name: 'Ada Obi', email }} onSignOut={() => {}} />);
    const menu = open();
    expect(within(menu).getByText('Theme').className).toContain('ef-dropdown-menu__label');
    expect(
      within(menu)
        .getAllByRole('menuitemradio')
        .map((r) => r.textContent),
    ).toEqual(['Light', 'Dark']);
    expect(within(menu).queryByRole('group', { name: 'Theme' })).toBeNull();
  });
});

describe('the first line', () => {
  it('is quiet text: not a row to press, cut with an ellipsis, with the whole address as its title', () => {
    rail();
    const menu = open();
    const line = within(menu).getByText(email);
    expect(line.getAttribute('role')).toBeNull();
    expect(line.getAttribute('title')).toBe(email);
    expect(line.className).toContain('ef-sidenav__menu-text');
    const css = rule('.ef-dropdown-menu__label.ef-sidenav__menu-text');
    expect(css).toMatch(/color:var\(--text-muted\)/);
    expect(css).toMatch(/text-overflow:ellipsis/);
    expect(within(menu).queryByRole('menuitem', { name: email })).toBeNull();
  });
});

describe('a choice row (Theme, Language)', () => {
  it('is a label on the left and a labelled group of menuitemradio pills on the right', () => {
    rail();
    const menu = open();
    const group = within(menu).getByRole('group', { name: 'Language' });
    const pills = within(group).getAllByRole('menuitemradio');
    expect(pills.map((p) => [p.textContent, p.getAttribute('aria-checked')])).toEqual([
      ['Indonesia', 'false'],
      ['English', 'true'],
    ]);
    expect(pills[0].getAttribute('lang')).toBe('id');
    expect(group.parentElement.firstElementChild.textContent).toBe('Language');
  });

  it('is not a menu item itself: no role and none of the item class, so no ground at hover, focus or press', () => {
    rail();
    const row = within(open()).getByRole('group', { name: 'Theme' }).parentElement;
    expect(row.getAttribute('role')).toBeNull();
    expect(row.className).not.toContain('ef-dropdown-menu__item');
    for (const state of [':hover', ':active', ':focus', ':focus-within'])
      expect(rule('.ef-sidenav__choice' + state)).toBe('');
    const css = sideCss.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '');
    expect(css).not.toMatch(/\.ef-sidenav__choice[^{,]*:hover[^{]*\{[^}]*background:var\(--surface-sunken\)/);
  });

  it('takes the arrow keys in order, through the pills of both rows, then the links', () => {
    rail();
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    const menu = screen.getByRole('menu');
    const names = [];
    for (let i = 0; i < 7; i += 1) {
      names.push(document.activeElement.textContent.replace(/,.*$/, ''));
      fireEvent.keyDown(menu, { key: 'ArrowDown' });
    }
    expect(names).toEqual(['Light', 'Dark', 'Indonesia', 'English', 'Help', 'Terms', 'Admin console']);
  });

  // Radio-group practice. ArrowLeft and ArrowRight move between the pills of ONE row; ArrowUp and ArrowDown keep walking the whole menu.
  // Focus moves, nothing is picked (a pick is Space or Enter), and the menu stays open.
  const openAt = (name) => {
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    screen.getByRole('menuitemradio', { name }).focus();
    return screen.getByRole('menu');
  };
  const press = (key, init = {}) => fireEvent.keyDown(document.activeElement, { key, ...init });
  const at = () => document.activeElement.textContent;

  it('a press on the card while the menu is open does not pull the next focus to the first row', () => {
    rail();
    openAt('Light');
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    const other = screen.getByRole('menuitemradio', { name: 'English' });
    other.focus();
    expect(document.activeElement).toBe(other);
  });

  it('ArrowRight and ArrowLeft move between the pills of one choice row, and the menu stays open', () => {
    rail();
    openAt('Light');
    press('ArrowRight');
    expect(at()).toBe('Dark');
    press('ArrowLeft');
    expect(at()).toBe('Light');
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('wraps inside the row and never leaves it for the next row, a link or the trigger', () => {
    rail();
    openAt('Dark');
    press('ArrowRight');
    expect(at()).toBe('Light');
    press('ArrowLeft');
    expect(at()).toBe('Dark');
    openAt('English');
    press('ArrowRight');
    expect(at()).toBe('Indonesia');
    expect(
      within(screen.getByRole('menu')).getByRole('group', { name: 'Language' }).contains(document.activeElement),
    ).toBe(true);
  });

  it('only moves focus: nothing is picked and onChange is not called', () => {
    const onLang = vi.fn();
    rail({ onLang });
    openAt('English');
    press('ArrowLeft');
    expect(at()).toBe('Indonesia');
    expect(onLang).not.toHaveBeenCalled();
    expect(screen.getByRole('menuitemradio', { name: 'English' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('menuitemradio', { name: 'Indonesia' }).getAttribute('aria-checked')).toBe('false');
  });

  it('swaps under dir=rtl: ArrowLeft goes to the next pill in the row, ArrowRight to the previous one', () => {
    render(
      <DirectionProvider dir="rtl">
        <SideNav groups={groups} value="home" account={account(rows())} onSignOut={() => {}} />
      </DirectionProvider>,
    );
    openAt('Light');
    press('ArrowLeft');
    expect(at()).toBe('Dark');
    press('ArrowRight');
    expect(at()).toBe('Light');
    press('ArrowLeft');
    expect(at()).toBe('Dark');
  });

  // A row of three: in a row of two, +1 and -1 land on the same pill, so the direction (and the RTL swap) can only be seen with three.
  const sizeRow = [
    {
      kind: 'choice',
      id: 'size',
      label: 'Density',
      value: 'b',
      options: [
        { value: 'a', label: 'Roomy' },
        { value: 'b', label: 'Normal' },
        { value: 'c', label: 'Tight' },
      ],
    },
  ];
  it('a row of three, left to right: ArrowRight goes to the next pill, ArrowLeft to the previous one, both wrap', () => {
    rail({ account: account(sizeRow) });
    openAt('Roomy');
    press('ArrowRight');
    expect(at()).toBe('Normal');
    press('ArrowRight');
    expect(at()).toBe('Tight');
    press('ArrowRight');
    expect(at()).toBe('Roomy');
    press('ArrowLeft');
    expect(at()).toBe('Tight');
    press('ArrowLeft');
    expect(at()).toBe('Normal');
  });

  it('a row of three under dir=rtl: ArrowLeft goes to the next pill, ArrowRight to the previous one, both wrap', () => {
    render(
      <DirectionProvider dir="rtl">
        <SideNav groups={groups} value="home" account={account(sizeRow)} onSignOut={() => {}} />
      </DirectionProvider>,
    );
    openAt('Roomy');
    press('ArrowLeft');
    expect(at()).toBe('Normal');
    press('ArrowLeft');
    expect(at()).toBe('Tight');
    press('ArrowLeft');
    expect(at()).toBe('Roomy');
    press('ArrowRight');
    expect(at()).toBe('Tight');
    press('ArrowRight');
    expect(at()).toBe('Normal');
  });

  it('leaves an arrow with Ctrl, Meta, Shift or Alt to the browser: focus stays on the pill', () => {
    rail({ account: account(sizeRow) });
    openAt('Normal');
    for (const mod of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
      press('ArrowRight', { [mod]: true });
      expect(at()).toBe('Normal');
      press('ArrowLeft', { [mod]: true });
      expect(at()).toBe('Normal');
    }
  });

  it('leaves ArrowUp, ArrowDown, Home, End and typeahead as they were, and ignores a modified arrow', () => {
    rail();
    openAt('Light');
    press('ArrowLeft', { altKey: true });
    expect(at()).toBe('Light');
    press('ArrowDown');
    expect(at()).toBe('Dark');
    press('ArrowDown');
    expect(at()).toBe('Indonesia');
    press('ArrowUp');
    expect(at()).toBe('Dark');
    press('End');
    expect(at()).toBe('Sign out');
    press('Home');
    expect(at()).toBe('Light');
    press('h');
    expect(at().replace(/,.*$/, '')).toBe('Help');
  });

  it('does nothing on ArrowLeft or ArrowRight from a link row', () => {
    rail();
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    const help = screen.getByRole('menuitem', { name: 'Help' });
    help.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(help);
  });

  // Radio-group practice: a menu that opens on a choice row puts focus on the CHOSEN pill, so the ring never reads as "Light is on" while Dark is.
  it('opens with focus on the CHOSEN pill of the first choice row (Dark chosen: Dark, not Light)', () => {
    localStorage.setItem('efolusi-theme', 'dark');
    rail();
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    expect(document.activeElement.textContent).toBe('Dark');
    expect(document.activeElement.getAttribute('aria-checked')).toBe('true');
    // the arrow order is unchanged: on from the chosen pill
    const menu = screen.getByRole('menu');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toBe('Indonesia');
  });

  it('opens on the chosen pill of a first choice row that is not Theme (Language: English)', () => {
    rail({
      account: account([
        {
          kind: 'choice',
          id: 'lang',
          label: 'Language',
          value: 'en',
          onChange() {},
          options: [
            { value: 'id', label: 'Indonesia' },
            { value: 'en', label: 'English' },
          ],
        },
        { kind: 'theme' },
      ]),
    });
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    expect(document.activeElement.textContent).toBe('English');
  });

  it('opens on the first row when it is not a choice row, and on the first pill when none is chosen', () => {
    localStorage.setItem('efolusi-theme', 'dark');
    rail({
      account: account([{ kind: 'link', id: 'help', label: 'Help', href: 'mailto:hi@example.com' }, { kind: 'theme' }]),
    });
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    expect(document.activeElement.textContent.replace(/,.*$/, '')).toBe('Help');
  });

  it('picks with a press, with Space and with Enter, and the menu STAYS OPEN each time', async () => {
    const onLang = vi.fn();
    const user = userEvent.setup();
    rail({ onLang });
    open();
    await user.click(screen.getByRole('menuitemradio', { name: 'Indonesia' }));
    expect(onLang).toHaveBeenLastCalledWith('id');
    screen.getByRole('menuitemradio', { name: 'Indonesia' }).focus();
    await user.keyboard(' ');
    expect(onLang).toHaveBeenCalledTimes(2);
    await user.keyboard('{Enter}');
    expect(onLang).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('does not call onChange for the choice that is already checked', async () => {
    const onLang = vi.fn();
    rail({ onLang });
    open();
    await userEvent.setup().click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(onLang).not.toHaveBeenCalled();
  });

  it('marks the chosen pill by weight and a lifted surface, not by colour alone', () => {
    const checked = rule('.ef-sidenav__choice .ef-sidenav__option[aria-checked=true]');
    expect(checked).toMatch(/font-weight:var\(--weight-semibold\)/);
    expect(checked).toMatch(/background:var\(--surface-card\)/);
    expect(checked).toMatch(/box-shadow:var\(--shadow-sm\)/);
    expect(checked).toMatch(/border-color:var\(--border-strong\)/);
  });

  it('keeps a visible focus ring on a pill and drops the start-gutter mark of the radio item', () => {
    expect(rules(sideCss, '.ef-sidenav__choice .ef-sidenav__option:focus-visible').join(';')).toMatch(/--focus-ring/);
    expect(rule('.ef-sidenav__option .ef-dropdown-menu__indicator')).toMatch(/display:none/);
  });

  it('stops the pill transition under reduced motion', () => {
    expect(sideCss).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[^@]*\.ef-sidenav__option\{transition:none\}/);
  });
});

describe('the Theme row on Meridian’s own theme contract', () => {
  it('shows Light and Dark only (no System), starts from the theme in use, and writes the one stored choice', async () => {
    const onChange = vi.fn();
    rail({ account: account([{ kind: 'theme', onChange }]) });
    const menu = open();
    const pills = within(within(menu).getByRole('group', { name: 'Theme' })).getAllByRole('menuitemradio');
    expect(pills.map((p) => [p.textContent, p.getAttribute('aria-checked')])).toEqual([
      ['Light', 'true'],
      ['Dark', 'false'],
    ]);
    await userEvent.setup().click(pills[1]);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('efolusi-theme')).toBe('dark');
    expect(onChange).toHaveBeenCalledWith('dark');
    expect(screen.getByRole('menu')).toBeTruthy();
    expect(
      within(screen.getByRole('menu')).getByRole('menuitemradio', { name: 'Dark' }).getAttribute('aria-checked'),
    ).toBe('true');
  });

  it('announces the new theme politely and speaks Indonesian with lang="id"', async () => {
    const { container } = rail({ lang: 'id', account: account([{ kind: 'theme' }]) });
    const menu = open();
    expect(within(menu).getByRole('group', { name: 'Tema' })).toBeTruthy();
    await userEvent.setup().click(within(menu).getByRole('menuitemradio', { name: 'Gelap' }));
    expect(container.querySelector('[role="status"]').textContent).toBe('Tema: Gelap');
  });

  it('swaps the row icon with the theme (sun for light, moon for dark)', async () => {
    // SideNav passes the glyphs; the shapes inside the drawn <svg> say which one it is.
    const shapes = (glyph) => glyph.svg.slice(glyph.svg.indexOf('>') + 1);
    rail({ account: account([{ kind: 'theme' }]) });
    const menu = open();
    const drawn = () => menu.querySelector('.ef-sidenav__choice-label [data-slot="icon"]')?.innerHTML ?? '';
    await vi.waitFor(() => expect(drawn()).toContain(shapes(sunGlyph)));
    await userEvent.setup().click(within(menu).getByRole('menuitemradio', { name: 'Dark' }));
    await vi.waitFor(() => expect(drawn()).toContain(shapes(moonGlyph)));
    expect(drawn()).not.toContain(shapes(sunGlyph));
  });

  it('overrides its words through labels', () => {
    rail({ labels: { theme: 'Appearance', light: 'Day', dark: 'Night' }, account: account([{ kind: 'theme' }]) });
    expect(
      within(within(open()).getByRole('group', { name: 'Appearance' }))
        .getAllByRole('menuitemradio')
        .map((p) => p.textContent),
    ).toEqual(['Day', 'Night']);
  });
});

describe('link rows', () => {
  it('are real anchors with an address, so a middle press and copy address work', () => {
    rail();
    const help = within(open()).getByRole('menuitem', { name: 'Help' });
    expect(help.tagName).toBe('A');
    expect(help.getAttribute('href')).toBe('mailto:hi@example.com');
    expect(help.hasAttribute('target')).toBe(false);
    expect(help.className).toContain('ef-dropdown-menu__item');
  });

  it('open in a new tab without the opener, draw the external-link icon and say so for a screen reader', () => {
    rail();
    const terms = within(open()).getByRole('menuitem', { name: /Terms/ });
    expect(terms.getAttribute('target')).toBe('_blank');
    expect(terms.getAttribute('rel')).toBe('noopener noreferrer');
    expect(terms.querySelector('[data-slot="icon"]')).not.toBeNull();
    expect(terms.querySelectorAll('[data-slot="icon"]')).toHaveLength(2);
    expect(terms.querySelector('.ef-sidenav__sr').textContent).toBe(', opens in a new tab');
    expect(terms.getAttribute('aria-label')).toBeNull();
  });

  it('take the screen-reader words from `labels.newTab`, in Indonesian with lang="id"', () => {
    const { unmount } = rail({ lang: 'id' });
    expect(within(open()).getByRole('menuitem', { name: /Terms/ }).querySelector('.ef-sidenav__sr').textContent).toBe(
      ', membuka di tab baru',
    );
    unmount();
    rail({ labels: { newTab: 'new window' } });
    expect(within(open()).getByRole('menuitem', { name: /Terms/ }).querySelector('.ef-sidenav__sr').textContent).toBe(
      ', new window',
    );
  });

  it('close the menu when pressed, and Space presses one like Enter does', () => {
    rail();
    const menu = open();
    const help = within(menu).getByRole('menuitem', { name: 'Help' });
    const click = vi.fn((e) => e.preventDefault());
    help.addEventListener('click', click);
    fireEvent.keyDown(help, { key: ' ' });
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('the action rows, Sign out and leaving', () => {
  it('call the product row and Sign out once each, and close', () => {
    const onAdmin = vi.fn();
    const onSignOut = vi.fn();
    rail({ onAdmin, onSignOut });
    fireEvent.click(within(open()).getByRole('menuitem', { name: 'Admin console' }));
    expect(onAdmin).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.click(within(open()).getByRole('menuitem', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and returns focus to the card', () => {
    rail();
    card().focus();
    fireEvent.keyDown(card(), { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(card());
  });

  it('opens from the avatar of the collapsed rail with the same rows', () => {
    rail({ collapsed: true });
    const menu = open();
    expect(within(menu).getByRole('group', { name: 'Language' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeTruthy();
  });
});

describe('the width', () => {
  const menuRule = () => rules(sideCss, '.ef-dropdown-menu__content.ef-sidenav__menu').join(';');

  it('wins over the panel’s own min-width: the old one-class rule lost to it, so the menu measured 128px', () => {
    expect(sideCss).not.toMatch(/(^|\n)\.ef-sidenav__menu\{/);
    expect(menuRule()).toMatch(/min-width:/);
  });

  it('fits its longest row, is never wider than the viewport minus 16px, and is at least the card’s width', () => {
    const css = menuRule();
    expect(css).toMatch(/width:max-content/);
    expect(css).toMatch(/max-width:calc\(100vw - 16px\)/);
    expect(css).toMatch(/min-width:max\(208px,var\(--ef-sidenav-menu-min,0px\)\)/);
    expect(css).toMatch(/box-sizing:border-box/);
  });

  it('measures the card when the menu opens and hands its width to the rule', () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      return this.getAttribute('data-slot') === 'account-card'
        ? { width: 216, height: 52, top: 0, left: 0, right: 216, bottom: 52, x: 0, y: 0, toJSON() {} }
        : { width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} };
    });
    rail();
    expect(open().style.getPropertyValue('--ef-sidenav-menu-min')).toBe('216px');
    spy.mockRestore();
  });

  it('also widens today’s menu (the same rule), which is the fix for everyone', () => {
    render(<SideNav groups={groups} value="home" account={{ name: 'Ada Obi', email }} onSignOut={() => {}} />);
    expect(open().className).toContain('ef-sidenav__menu');
  });

  it('lets a long label cut with an ellipsis and keeps the pills whole', () => {
    expect(rule('.ef-sidenav__choice-label')).toMatch(/white-space:nowrap/);
    expect(rule('.ef-sidenav__row-text')).toMatch(/text-overflow:ellipsis/);
    expect(rule('.ef-sidenav__choice .ef-sidenav__option')).toMatch(/white-space:nowrap/);
  });
});

describe('the new rules use tokens only', () => {
  it('has no colour literal and no px outside the 1px hairline, the 208px floor and the 16px viewport margin', () => {
    const block = sideCss
      .split('\n')
      .filter((l) => /ef-sidenav__(menu|choice|option|row-text|sr)|ef-sidenav__menu/.test(l))
      .join('\n');
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|rgba\(|hsl\(/i);
    const px = [...block.matchAll(/(\d+)px/g)].map((m) => m[1]).filter((n) => !['0', '1', '16', '208'].includes(n));
    expect(px).toEqual([]);
  });

  it('uses logical properties for the inline edges', () => {
    const block = sideCss
      .split('\n')
      .filter((l) => /ef-sidenav__(menu|choice|option)/.test(l))
      .join('\n');
    expect(block).not.toMatch(/(margin|padding)-(left|right)|\b(left|right):/);
  });
});

describe('the browser check', () => {
  it('runs in the smoke job of checks.yml (jsdom cannot measure the width)', () => {
    expect(readFileSync('.github/workflows/checks.yml', 'utf8')).toContain('scripts/check_sidenav_menu.mjs');
  });
});
