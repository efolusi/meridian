# IntegrationGrid

Use `IntegrationGrid` to show the full scope of a product: every tool, service or integration it works with, built or not, each with its mark, its name, an optional one-line note and its state. An item that is not built yet keeps its place with `state: 'soon'`: it says "Coming soon" in words (in the grid's `lang`), and is never faded or hidden. Give an item `edge: 'dashed'` when its tile stands for more than one thing, such as "More job boards". For three to six headline features use `FeatureGrid` instead.

Items sit under a heading per group (`groups` sets the order and the names; `as` sets the heading level). Above them a filter narrows the list: a search field that matches the name, the note and the group, ignoring case and accents, and a row of group buttons (native radio buttons in a fieldset) with the count of each. The number shown is visible and is announced politely once typing settles. When nothing matches, the grid says so with the words typed and offers one button that shows everything again and puts focus back in the field.

The server renders every item. Without JavaScript the filter is hidden (`@media (scripting:none)`) and the whole list shows, so no control is dead. React draws the items once. A filter sets `hidden` on the items already in the page, only on those whose state changes, top of the list first, one batch per frame sized by how fast the last frame drew; a group choice hides whole groups and keeps their drawn state, so showing them again is quick; groups and items off screen skip their layout. `scripts/check_integration_grid_speed.mjs` holds 1000 items to no task over 50 ms on a quiet machine with the CPU slowed six times; on a busy machine it raises the limit by how much slower a fixed calibration runs. At 5000 items, one run on a quiet machine on 2026-12-24 with the CPU slowed six times ran no task over 50 ms either; it is measured by hand (`SIZES=5000`), not held in CI. Product pages list 30 to 100 items.

A mark is a glyph or an icon name, drawn plain in the ink of the text on a neutral square (a brand glyph such as `x-brand` keeps no product tint) and hidden from screen readers, or an image `{ src, alt }`, drawn at 28 by 28 and loaded lazily. Use the product's own logo files only where you have the right to; Meridian ships no LinkedIn mark, because its brand terms do not allow one in a shared set, so give such an item a neutral glyph such as `briefcase`; pass `alt: ''` when the name beside the logo says the same. Give an item `href` to make the whole tile a link to its docs page.

```jsx
<IntegrationGrid
  label="Integrations"
  groups={[{ id: 'db', label: 'Databases' }, { id: 'queue', label: 'Message queues' }]}
  items={[
    { name: 'PostgreSQL', note: 'Query, back up and restore', group: 'db', mark: databaseGlyph, href: '/docs/postgres' },
    { name: 'Kafka', note: 'Peek at topics', group: 'queue', mark: 'server', state: 'soon' },
  ]}
/>
```

```jsx
<IntegrationGrid label="Integrasi" lang="id" items={items} groups={groups} />
```

Pass `filter={false}` for a short list that needs no filter, and `labels` to change any of the built-in words (`shown` takes `{shown}` and `{total}`, `none` takes `{query}`).

## Layouts

Four props set the look; the defaults are the look above.

| Prop | Values |
|---|---|
| `columns` | Tracks across from 64rem of width (1 to 12). Narrower, items flow at their least width. |
| `arrange` | `stack` (each group under the last) or `side`: groups share the `columns` grid, each taking its `span`, and each item its `itemSpan`. |
| `groupStyle` | `heading`, `label` (a small label with the group's `icon`) or `card` (its icon on a disc, its `description`, its `tone`, and with `groupCount` "13 available"). |
| `tile` | `row` (mark beside the words), `stack` (mark on top, then name, badge and note) or `list` (no box: the state glyph, the name, the item's `code` line in mono, the badge at the end). |

`states="both"` gives an available item an "Available" badge, `badgeIcons` draws a clock or a check in each badge, and `tint` gives an available tile the success ground. A group with `more: true` ends with an "And many more" row marked Coming soon. `filter` takes an object to pick the parts of the bar: `states: true` adds "Available now" and "Coming soon" after All, in the same row of choices as the groups; `tallies`, `count` and `legend` hide the numbers, the visible count and the visible legend (the announcement and the legend for screen readers stay).

A short list on eight tracks, groups side by side, vertical tiles, no filter:

```jsx
<IntegrationGrid
  label="Where your posts go" filter={false} columns={8} arrange="side" groupStyle="label" tile="stack"
  states="both" tint badgeIcons
  groups={[
    { id: 'social', label: 'Social networks', icon: messageSquareGlyph, span: 8 },
    { id: 'jobs', label: 'Job boards', icon: listTodoGlyph, span: 6, itemSpan: 2 },
    { id: 'files', label: 'Files', icon: folderGlyph, span: 2, itemSpan: 2 },
  ]}
  items={items}
/>
```

Group cards on three tracks, one spanning two, with list rows and a state filter:

```jsx
<IntegrationGrid
  label="Find a tool" columns={3} arrange="side" groupStyle="card" tile="list" groupCount
  filter={{ states: true, tallies: false, count: false, legend: false }}
  labels={{ search: 'Find a tool', placeholder: 'merge, resize, qr, dns' }}
  groups={[{ id: 'pdf', label: 'Documents and PDFs', icon: fileTextGlyph, description: 'Merge, split and lock PDFs.', tone: 'cocoa', span: 2, more: true }]}
  items={[{ name: 'Merge PDFs into one', code: 'document pdf merge', group: 'pdf' }]}
/>
```

A card `tone` is one of the marketing card tones (`cocoa`, `copper`, `sand`, `olive`); a product that wants its own colours sets those tone tokens in its theme.

