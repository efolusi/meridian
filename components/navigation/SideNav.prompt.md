The product sidebar: head (brand, optionally a link to the product's home, and one collapse button), grouped nav with icons and badges, and the foot (the account card and its menu). 240px on `--surface-subtle`, 72px when collapsed.

```jsx
<SideNav logoSrc="assets/meridian.svg" brandHref="/" value={nav} onChange={setNav}
  groups={[
    { items: [{ id: 'overview', label: 'Overview', icon: 'layout-dashboard' }, { id: 'customers', label: 'Customers', icon: 'users', badge: 128 }] },
    { label: 'Products', items: [{ id: 'agent', label: 'AI agents', icon: 'bot' }] },
  ]}
  account={{ name: 'Ada Obi', email: 'ada@example.com' }}
  menuItems={[{ id: 'account', label: 'Account settings', icon: 'settings', onSelect: openAccount }]}
  onSignOut={signOut} />
```

**A row that is a page is a link.** Give the item an `href` and it is a real `<a>` with the same look, states and focus ring (middle press, open in a new tab and copy address work). `onChange` then also gets the click event: with a router, call `event.preventDefault()` and navigate; without one, do nothing and the browser follows the link. A press with Cmd, Ctrl, Shift or Alt opens the address elsewhere and does not call `onChange`. An address with a refused scheme, such as `javascript:`, draws the row disabled, and pressing it does nothing. Leave `href` out for a row that only switches a view.

```jsx
<SideNav value={page} onChange={(id, event) => { event?.preventDefault(); navigate(`/${id}`); }}
  groups={[{ items: [{ id: 'runs', label: 'Runs', icon: 'play', href: '/runs' }] }]} />
```

**The foot is the same on every front** and no product builds its own. At rest it is ONE bordered `AccountCard` (avatar, name, email, a small chevron) and nothing else: no theme row, no sign-out row, no icon-only circles. The card is a button (`aria-haspopup="menu"`, `aria-expanded`). Pressing it, or Enter or Space on it, opens the account menu above it, built on `DropdownMenu` (arrows move, Escape closes and returns focus to the card):

1. **Theme**: a group heading with two radios, "Light" and "Dark", the current one checked. There is no "System" radio: the theme contract offers light and dark only (MD47, 1.31.0), and the device decides only until the person first chooses. Choosing one switches the page and closes the menu. The foot and the header `ThemeToggle` read and write the one theme contract, so they stay in step.
2. **Your items**: `menuItems={[{ id, label, icon, onSelect, href }]}` for what a product adds (Language, Account settings). They sit after the Theme group.
3. **Sign out**: last, set apart by a separator. It shows when `onSignOut` is given.

The foot shows when `account` is given.

**A fuller account menu: `account.items`.** A product that needs the email line, Theme and Language rows, links and its own actions declares them as data. Do not build your own foot. The rows draw in the order given; `menuItems` and `onSignOut` follow them, Sign out last.

```jsx
<SideNav {...rail} account={{
  name: 'Ada Obi', email: 'ada@example.com',
  items: [
    { kind: 'text', label: 'ada@example.com' },
    { kind: 'theme' },
    { kind: 'choice', id: 'lang', label: 'Language', icon: 'globe', value: lang, onChange: setLang,
      options: [{ value: 'id', label: 'Indonesia', lang: 'id' }, { value: 'en', label: 'English', lang: 'en' }] },
    { kind: 'divider' },
    { kind: 'link', id: 'help', label: 'Help', icon: 'life-buoy', href: 'mailto:hi@example.com' },
    { kind: 'link', id: 'terms', label: 'Terms', icon: 'file-text', href: 'https://example.com/terms', external: true },
    { kind: 'divider' },
  ],
}} menuItems={[{ id: 'admin', label: 'Admin console', icon: 'layout-dashboard', onSelect: openAdmin }]} onSignOut={signOut} />
```

- `text`: a quiet line, not a row to press (no role, no hover ground), cut with an ellipsis.
- `theme`: a label and two pills, Light and Dark, on Meridian's theme contract (it reads, writes and applies the one stored choice, so the header `ThemeToggle` stays in step). No System pill. `onChange` is told the new theme afterwards.
- `choice`: a label (with an optional icon) on the left and the pills on the right. You own the value: pass the current `value` and change it in `onChange`. Put `lang` on an option whose label is in another language.
- `link`: a real `<a href>` (middle press and copy address work). `external` adds `target="_blank"`, `rel="noopener noreferrer"`, the external-link icon and the screen-reader words `labels.newTab` ("opens in a new tab", "membuka di tab baru" with `lang="id"`).
- `divider`: a line. Meridian adds none of its own in this mode; put one where a group ends.
- **A choice row is not a button.** The row has no role and no hover, focus or pressed ground; only its pills take focus. Each pill is a `menuitemradio` with `aria-checked` in a group named by the row label, so the menu's Up and Down arrows walk through the pills in order, Left and Right move between the pills of the row (they swap under `dir=rtl`; focus moves, nothing is picked), and Space or Enter picks. When the menu opens on a choice row, focus starts on its chosen pill (radio-group practice), so the ring does not point at the pill that is off; the arrow order stays the same. The chosen pill is lifted (card surface, border, small shadow) and semibold, so it is not marked by colour alone. A pick keeps the menu open, so the person sees the choice take effect; Escape closes it and returns focus to the card.
- **Width (every menu, with or without `items`).** The menu is as wide as its longest row, at least as wide as the account card it opens from (and never under 208px), and never wider than the viewport minus 16px; a longer label is cut with an ellipsis. Before 2.9.0 the declared 208px never applied and the menu was 128px wide.

- `lang="id"` writes the menu in Indonesian ("Tema", "Terang", "Gelap", "Keluar"). `labels` overrides any word.
- **The brand link: `brandHref`.** Give it and the logo, the mark and the name become one real `<a href>` (middle press and copy address work; same tab, no `target`). Leave it out and the brand is plain text, as before. Use it so the brand goes home: `<SideNav brand="Efolusi" brandHref="https://efolusi.com" ... />`. The link's name (an `aria-label`) is the brand, then ", to the home page" ("Efolusi, ke beranda" with `lang="id"`; `labels.home` overrides the words), so it starts with the visible name. It takes the focus ring of the other controls, does not change the head's size or the brand's place, and the badge and the collapse button stay outside it. Collapsed, the logo (or the first letter) stays the link, the name stays as its accessible name, and the link shows the same tooltip as the rows (its name). Only https, http, mailto and a relative path are drawn (any letter case, spaces around are trimmed); any other scheme (`javascript:`, `data:`) draws no link, as if the prop were left out. `SiteHeader` and `SiteFooter` use the same rule for their `brandHref`, and fall back to `/` instead.
- **The head** holds the brand and ONE icon button that collapses and expands the rail (`aria-expanded`, `aria-controls` the rail, label "Collapse sidebar" or "Expand sidebar", "Ciutkan sidebar" or "Perluas sidebar" with `lang="id"`; it also has a tooltip). There is no section tag by default: `brandBadge` stays an option for a product with a real need, and it is hidden while collapsed.
- **Collapsed** is the icon rail: nav rows show the icon only, each with a Meridian tooltip on hover and on keyboard focus, the card shows the avatar alone inside the same border and opens the same menu. Every label, the name and the email stay in the DOM as accessible names. A nav item with a `badge` shows a dot. The width animates by the `--dur-slow` and `--ease-standard` tokens and does not animate under reduced motion.
- **State.** Leave `collapsed` out and the rail keeps its own state: `defaultCollapsed` is the first state, and the choice is stored per viewer on this origin (`storageKey`, default `efolusi-sidenav-collapsed`; `null` stores nothing). The stored choice is read before the first paint and the width starts animating only after that frame, so a returning viewer never sees the rail slide into place. Server HTML shows `defaultCollapsed`; pass it from your own cookie if the first paint before scripts must match too. `collapsed` with `onCollapsedChange` is the controlled form (the product stores it); `collapsed` alone draws no button; `collapsible={false}` draws none either.
- **Phone.** Below 768px the rail is in a drawer at full width: the button is not drawn and an uncontrolled rail is never collapsed there.
- A polite status announces the new theme after a choice.
- On a phone put the same `SideNav` in a drawer at its full width, so the foot is the same there.
