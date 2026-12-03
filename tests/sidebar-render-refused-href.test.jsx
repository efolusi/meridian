// A Sidebar button draws its address through an optional `render` element. When safeHref refuses the address, a plain element still gets no href
// (tests/link-href-safety.test.jsx), but a component such as a router's Link has nothing to draw: Next's Link throws without an href, and that
// throw would take the whole sidebar down for one hostile string. Such an item is the plain button it would be with no address.
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SidebarMenuButton, SidebarMenuSubButton, SidebarProvider } from '../components/navigation/Sidebar.jsx';

// A stand-in for a strict router Link: no string href, no element.
const StrictLink = React.forwardRef(function StrictLink({ href, children, ...rest }, ref) {
  if (typeof href !== 'string') throw new Error('Failed prop type: The prop `href` expects a `string` in `<Link>`');
  return (
    <a ref={ref} data-router="" href={href} {...rest}>
      {children}
    </a>
  );
});

const DANGEROUS = [
  'javascript:alert(1)',
  '  JavaScript:alert(1)',
  'jav\tascript:alert(1)',
  'data:text/html,x',
  'vbscript:msgbox(1)',
  'foo:bar',
];
const menu = (href, extra = {}) =>
  render(
    <SidebarProvider>
      <SidebarMenuButton href={href} render={<StrictLink />} {...extra}>
        Runs
      </SidebarMenuButton>
      <SidebarMenuSubButton href={href} render={<StrictLink />} {...extra}>
        Logs
      </SidebarMenuSubButton>
    </SidebarProvider>,
  );

describe('Sidebar buttons with a component in `render`', () => {
  it.each(DANGEROUS)('draw buttons for %j, not the component, with no address', (href) => {
    const { container } = menu(href);
    expect(screen.queryByRole('link')).toBeNull();
    for (const name of ['Runs', 'Logs']) {
      const el = screen.getByRole('button', { name });
      expect(el.hasAttribute('href')).toBe(false);
      expect(el.getAttribute('type')).toBe('button');
      expect(el.hasAttribute('data-router')).toBe(false);
    }
    expect(container.querySelectorAll('[data-slot^="sidebar-menu"]')).toHaveLength(2);
  });

  it('keep the component for an address that was kept', () => {
    menu('/runs');
    for (const name of ['Runs', 'Logs']) {
      const el = screen.getByRole('link', { name });
      expect([el.hasAttribute('data-router'), el.getAttribute('href')]).toEqual([true, '/runs']);
    }
  });

  it('keep the component when no address was given at all (it carries its own)', () => {
    render(
      <SidebarProvider>
        <SidebarMenuButton render={<StrictLink href="/own" />}>Runs</SidebarMenuButton>
      </SidebarProvider>,
    );
    expect(screen.getByRole('link', { name: 'Runs' }).getAttribute('href')).toBe('/own');
  });

  it('keep a plain element and give it no address', () => {
    const { container } = render(
      <SidebarProvider>
        <SidebarMenuButton href="javascript:alert(1)" render={<a data-x="1" />}>
          Runs
        </SidebarMenuButton>
      </SidebarProvider>,
    );
    const el = container.querySelector('[data-x="1"]');
    expect(el.hasAttribute('href')).toBe(false);
  });
});
