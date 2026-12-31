import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as Dropdown from '../components/overlay/DropdownMenu.jsx';
import * as Context from '../components/overlay/ContextMenu.jsx';
import * as Bar from '../components/navigation/Menubar.jsx';
import { SideNav } from '../components/navigation/SideNav.jsx';

// The three menus share one behaviour, so each test runs on all of them. `P` holds the parts by their short name.
const parts = (module, prefix) =>
  Object.fromEntries(Object.entries(module).map(([name, part]) => [name.replace(prefix, '') || 'Root', part]));
const MENUS = [
  ['DropdownMenu', parts(Dropdown, 'DropdownMenu')],
  ['ContextMenu', parts(Context, 'ContextMenu')],
  [
    'Menubar',
    {
      ...parts(Bar, 'Menubar'),
      Root: ({ children }) => (
        <Bar.Menubar>
          <Bar.MenubarMenu>{children}</Bar.MenubarMenu>
        </Bar.Menubar>
      ),
    },
  ],
];
const draw = (P, rows) =>
  render(
    <P.Root>
      <P.Trigger>Open</P.Trigger>
      <P.Content>{rows}</P.Content>
    </P.Root>,
  );
const open = (name) => {
  if (name === 'ContextMenu') fireEvent.contextMenu(screen.getByText('Open'));
  else fireEvent.click(screen.getByText('Open'));
};
const focused = () => document.activeElement.textContent;

describe.each(MENUS)('%s: where focus starts', (name, P) => {
  it('opens on the selected radio item, not on the first row', () => {
    draw(
      P,
      <>
        <P.Item>Back</P.Item>
        <P.RadioGroup defaultValue="dark">
          <P.RadioItem value="light">Light</P.RadioItem>
          <P.RadioItem value="dark">Dark</P.RadioItem>
        </P.RadioGroup>
      </>,
    );
    open(name);
    expect(focused()).toBe('Dark');
    fireEvent.keyDown(document.activeElement, { key: 'Home' });
    expect(focused()).toBe('Back');
  });

  it('opens on the first checked checkbox item', () => {
    draw(
      P,
      <>
        <P.CheckboxItem>Ruler</P.CheckboxItem>
        <P.CheckboxItem defaultChecked>Grid</P.CheckboxItem>
        <P.CheckboxItem defaultChecked>Guides</P.CheckboxItem>
      </>,
    );
    open(name);
    expect(focused()).toBe('Grid');
  });

  it('opens on the first row when nothing is checked, and skips a checked row that is disabled', () => {
    draw(
      P,
      <>
        <P.Item>Back</P.Item>
        <P.CheckboxItem defaultChecked disabled>
          Grid
        </P.CheckboxItem>
      </>,
    );
    open(name);
    expect(focused()).toBe('Back');
  });

  it('opens a submenu on its checked item', () => {
    draw(
      P,
      <P.Sub>
        <P.SubTrigger>Theme</P.SubTrigger>
        <P.SubContent>
          <P.CheckboxItem>Light</P.CheckboxItem>
          <P.CheckboxItem defaultChecked>Dark</P.CheckboxItem>
        </P.SubContent>
      </P.Sub>,
    );
    open(name);
    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });
    expect(focused()).toBe('Dark');
  });
});

describe.each(MENUS)('%s: a row with an href', (name, P) => {
  const row = (text) => screen.getByRole('menuitem', { name: text });

  it('is an anchor with the menuitem role and the markup of the button row', () => {
    const ref = React.createRef();
    draw(
      P,
      <>
        <P.Item>Runs</P.Item>
        <P.Item ref={ref} href="/settings" target="_blank" inset>
          Settings
        </P.Item>
      </>,
    );
    open(name);
    const link = row('Settings');
    expect([link.tagName, link.getAttribute('href'), link.getAttribute('rel')]).toEqual(['A', '/settings', 'noopener']);
    expect(ref.current).toBe(link);
    expect(row('Runs').tagName).toBe('BUTTON');
    expect(link.className).toBe(row('Runs').className);
    expect(link.dataset.slot).toBe(row('Runs').dataset.slot);
    expect(link.dataset.inset).toBe('true');
    expect(link.hasAttribute('type')).toBe(false);
  });

  it('is walked by the arrows and followed by Space as by Enter, and the menu closes', () => {
    const onSelect = vi.fn((event) => event.preventDefault());
    draw(
      P,
      <>
        <P.Item>Runs</P.Item>
        <P.Item href="/settings" onSelect={onSelect}>
          Settings
        </P.Item>
      </>,
    );
    open(name);
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row('Settings'));
    fireEvent.keyDown(document.activeElement, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(1);
    // preventDefault() stopped the navigation, for a router; it does not keep the menu open as it does on a button row
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).toBeNull();
  });

  it.each([
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['the middle button', { button: 1 }],
  ])('leaves a press with %s to the browser, and the menu closes', (_, press) => {
    const onSelect = vi.fn((event) => event.preventDefault());
    draw(
      P,
      <P.Item href="/settings" onSelect={onSelect}>
        Settings
      </P.Item>,
    );
    open(name);
    // Read after React's handlers (they sit on the container and on body), then stopped so jsdom does not try to navigate.
    let cancelled;
    const last = (event) => {
      cancelled = event.defaultPrevented;
      event.preventDefault();
    };
    window.addEventListener('click', last, { once: true });
    fireEvent.click(row('Settings'), press);
    expect(onSelect).not.toHaveBeenCalled();
    expect(cancelled).toBe(false);
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).toBeNull();
  });

  it('keeps an aria-disabled the caller gives, as the button row does', () => {
    draw(
      P,
      <>
        <P.Item aria-disabled="true">Runs</P.Item>
        <P.Item href="/settings" aria-disabled="true">
          Settings
        </P.Item>
      </>,
    );
    open(name);
    expect(['Runs', 'Settings'].map((text) => row(text).getAttribute('aria-disabled'))).toEqual(['true', 'true']);
  });

  it.each([
    ['disabled', { href: '/settings', disabled: true }],
    ['with an address that is refused', { href: 'javascript:alert(1)' }],
  ])('%s has no address, says so, is skipped by the arrows and does nothing', (_, props) => {
    const onSelect = vi.fn();
    draw(
      P,
      <>
        <P.Item {...props} onSelect={onSelect}>
          Settings
        </P.Item>
        <P.Item>Runs</P.Item>
      </>,
    );
    open(name);
    expect(focused()).toBe('Runs');
    const link = row('Settings');
    expect([link.tagName, link.hasAttribute('href'), link.getAttribute('aria-disabled')]).toEqual(['A', false, 'true']);
    fireEvent.click(link);
    expect(onSelect).not.toHaveBeenCalled();
    expect(row('Settings')).toBe(link);
  });
});

describe('SideNav: a row with an href', () => {
  beforeEach(() => localStorage.clear());
  const groups = [
    {
      items: [
        { id: 'home', label: 'Overview', icon: 'house' },
        { id: 'runs', label: 'Runs', icon: 'play', href: '/runs', badge: 3 },
        { id: 'bad', label: 'Bad', icon: 'x', href: 'javascript:alert(1)' },
      ],
    },
  ];
  const rail = (props) => render(<SideNav groups={groups} value="runs" {...props} />);

  it('is a link with the classes and the current state of the button row', () => {
    rail();
    const link = screen.getByRole('link', { name: /Runs/ });
    expect([link.getAttribute('href'), link.getAttribute('aria-current')]).toEqual(['/runs', 'page']);
    expect(link.className).toBe('ef-sidenav__item ef-sidenav__item--on');
    expect(link.hasAttribute('type')).toBe(false);
    expect(screen.getByRole('button', { name: 'Overview' }).className).toBe('ef-sidenav__item');
    expect(screen.getByText('Bad').closest('a').hasAttribute('href')).toBe(false);
  });

  it('hands the click to onChange, so a router can take it', () => {
    const onChange = vi.fn((id, event) => event.preventDefault());
    rail({ onChange });
    // fireEvent returns false when preventDefault was called: the browser would not follow the link
    expect(fireEvent.click(screen.getByRole('link', { name: /Runs/ }))).toBe(false);
    expect(onChange.mock.calls[0][0]).toBe('runs');
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'])('leaves a press with %s to the browser', (key) => {
    const onChange = vi.fn();
    rail({ onChange });
    const link = screen.getByRole('link', { name: /Runs/ });
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link, { [key]: true });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('draws a row with a refused address disabled, and a click on it does nothing', () => {
    const onChange = vi.fn();
    rail({ onChange });
    const dead = screen.getByRole('link', { name: 'Bad' });
    expect([dead.hasAttribute('href'), dead.getAttribute('aria-disabled')]).toEqual([false, 'true']);
    fireEvent.click(dead);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('still calls onChange with the id alone from a button row', () => {
    const onChange = vi.fn();
    rail({ onChange });
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(onChange.mock.calls).toEqual([['home']]);
  });

  it('gives a product row of the account menu an address', async () => {
    rail({
      account: { name: 'Ada Obi', email: 'ada@example.com' },
      menuItems: [{ id: 'admin', label: 'Admin console', href: '/admin' }],
    });
    await userEvent.setup().click(screen.getByRole('button', { name: /Ada Obi/ }));
    expect(screen.getByRole('menuitem', { name: 'Admin console' }).getAttribute('href')).toBe('/admin');
  });
});
