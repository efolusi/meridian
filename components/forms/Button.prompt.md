The action button: primary for the one main action per view, secondary/ghost for the rest.

```jsx
<Button iconRight="arrow-right">Create workspace</Button>
<Button variant="secondary" iconLeft="download">Export</Button>
<Button variant="ghost">Cancel</Button>
```

Variants: `default` and `primary` (the accent fill, copper, with its edge and `--accent-contrast` text), `secondary` (transparent, edged with `--border-control`, the form-control edge: 3:1 against every surface in light and dark, WCAG 1.4.11), `ghost`, `link`, `danger`, `brand` (cocoa, for marketing/brand moments only), `band` (for a button on a `Section tone="band"`, see below). Sizes `xs` (24px), `sm|md|lg` (28/36/44px), and `xl` (52px) for the hero call to action on a marketing page. `page` (48px) and `page-sm` (40px, 44px on a touch screen) are the two buttons of a product page: 12px and 10px corners, an 18px and a 16px icon, a primary with no edge and a secondary on the card ground with the strong edge, whose hover and press turn only that edge to the muted ink. Pressed, they scale to `--motion-press-page` (0.96); the app sizes press to `--motion-press` (0.98). A primary draws no shadow at any size or in any state: the focus ring is its only box-shadow. `icon` (the `md` height), `icon-xs`, `icon-sm` and `icon-lg` make a square icon-only button of the same heights; `default` is the `md` height. `loading` swaps in a spinner; labels are verbs in sentence case ("Save changes", never "Submit").

To make every pressable thing on the page a pill, set `data-shape="pill"` once on `<html>` or `<body>` instead of passing `shape` to each Button: the corners change for Button, IconButton, Tag and Badge, and for the text fields, with no change to padding. Without the attribute nothing changes. See `guidelines/theming.md`, section Shape.

On marketing pages, `shape="pill"` rounds the ends and widens the side padding. Use it for every pressable call to action on the page, and keep the default shape inside the product UI.

```jsx
<Button shape="pill" size="xl" iconRight="arrow-right">Start free</Button>
<Button shape="pill" variant="secondary">Read the docs</Button>
```

### Arrow bubble

`iconBubble` puts a round bubble with an arrow at the end of the button. Use it for the one hero or closing call to action of a marketing page, never on every button. The bubble is the button's label colour and the arrow is the button's own colour, so the bubble reads on the button (6.37:1 on a primary, 3:1 needed) and the arrow reads on the bubble (4.5:1 needed) in light and dark. The bubble button is always a pill, replaces `iconRight`, and draws at `md`, `lg` and `xl` (36, 44, 52px) on `primary`, `secondary`, `brand`, `danger` and `band`; on `ghost`, `link` and the smaller sizes the glyph is a plain trailing icon. On hover or keyboard focus (with a fine pointer) the arrow moves: `arrow-up-right` turns 45 degrees to point along the line, any other arrow nudges toward the end of the line by `--shift-sm`. Under reduced motion, and on a touch screen, it stays.

```jsx
<Button shape="pill" size="xl" iconBubble="arrow-right">Start free</Button>
<Button size="lg" variant="secondary" iconBubble="arrow-right">Read the docs</Button>
```

`arrow-up-right` is the one that turns, so it is the arrow for a call to action that leaves the page or opens a section:

```jsx
<Button shape="pill" size="xl" iconBubble="arrow-up-right">See what we've built</Button>
```

### As a link

A call to action that goes to another page is a link, not a button. Give `Button` an `href` and it draws an `<a>` with the same classes, bubble, spinner, focus ring, states and 45 degree turn as the button, in one markup (the same function draws both, so they cannot drift):

```jsx
<Button href="/start" shape="pill" size="xl" iconBubble="arrow-up-right">Start free</Button>
<Button href="/docs" variant="secondary" target="_blank">Read the docs</Button>
```

`href` is passed to the `<a>` as given, as on any anchor: Button does not sanitise it, so never build it from user input without checking the scheme. `target`, `rel`, `download`, `hrefLang` and `referrerPolicy` pass through, and `target="_blank"` gets `rel="noopener"` unless you set a `rel` yourself.

With a router, use `asChild` and pass your own link as the single child: a Next.js `Link` keeps its locale and prefetch, and Button gives it the classes, the state and the inner markup. The child's `href`, props and ref stay. Only `className`, `style`, `onClick` and `onAuxClick` are merged with Button's; on any other prop set on both (`onKeyDown`, `onFocus`, `aria-*`, `target`), the child's value wins and Button's is dropped without a warning. An `href` set on `Button` itself is ignored with `asChild`: set it on the child. Props set only on `Button` (`data-*`, `aria-*`, `target`) are passed to the child:

```jsx
<Button asChild shape="pill" size="xl" iconBubble="arrow-up-right">
  <Link href="/start" locale="id">Mulai gratis</Link>
</Button>
```

A link is not a button, and the difference is kept: Enter follows it, Space does not (Space scrolls the page, as on every link), and Cmd, Ctrl or middle click opens it in a new tab. A link has no `disabled` attribute, so `disabled` and `loading` set `aria-disabled="true"` and `tabindex="-1"`, keep the `href`, and swallow the click, the middle click and Enter. The blocked click also stops there, as on a native disabled button, so an `onClick` on a parent (a clickable card around the link) does not fire. `loading` also sets `aria-busy` and draws the spinner (in the bubble when there is one, so the label does not move). Use `Button` with `onClick` for an action and `Button` with `href` for a destination; never an `href="#"`.

`buttonVariants` stays for markup that is not React (a server template, a Markdown renderer): it returns the class names only, and the bubble span is yours to write, so prefer `href` or `asChild` wherever React renders the link.

### On a band

A band is the brand-colour section (`Section tone="band"`): cream in light, dark in dark. A copper `primary` still works there (its accent edge is the boundary). `variant="band"` is the cream button for it: a cream fill with dark ink in both themes. On the cream band the fill is 1.09:1 against the band, so the accent edge is the boundary (3.81:1); on the dark band the fill is 13.2:1.

```jsx
<Section tone="band">
  <Button variant="band" shape="pill" size="xl" iconBubble="arrow-right">See the products</Button>
</Section>
```

A Button stays on one line everywhere by default. A container that holds actions can set `data-wrap-buttons` on itself: a Button inside then wraps a label wider than the row, keeping its size height as the minimum, and a short label does not move. `AlertAction`, `CardFooter`, `CardAction`, `ItemActions`, `AlertDialogFooter`, `DialogFooter` (so `DrawerFooter` and `SheetFooter` too), the actions of `Hero` and the primary action in the `SiteHeader` phone menu set it; set it on your own action row for the same behaviour.
