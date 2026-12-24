# IntegrationGrid

Use `IntegrationGrid` to show the full scope of a product: every tool, service or integration it works with, built or not, each with its mark, its name, an optional one-line note and its state. An item that is not built yet keeps its place with `state: 'soon'`: it says "Coming soon" in words (in the grid's `lang`) and takes a dashed edge, and is never faded or hidden. For three to six headline features use `FeatureGrid` instead.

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
