# IntegrationGrid

Use `IntegrationGrid` to show the full scope of a product: every tool, service or integration it works with, built or not, each with its mark, its name, an optional one-line note and its state. An item that is not built yet keeps its place with `state: 'soon'`: it says "Coming soon" in words (in the grid's `lang`) and takes a dashed edge, and is never faded or hidden. For three to six headline features use `FeatureGrid` instead.

Items sit under a heading per group (`groups` sets the order and the names; `as` sets the heading level). Above them a filter narrows the list: a search field that matches the name, the note and the group, ignoring case and accents, and a row of group buttons (native radio buttons in a fieldset) with the count of each. The number shown is visible and is announced politely once typing settles. When nothing matches, the grid says so with the words typed and offers one button that shows everything again and puts focus back in the field.

The server renders every item. Without JavaScript the filter is hidden (`@media (scripting:none)`) and the whole list shows, so no control is dead. React draws the items once. A filter sets `hidden` on the items already in the page, only on those whose state changes, at most 200 per frame, top of the list first; a group choice hides whole groups; groups and items off screen skip their layout. `scripts/check_integration_grid_speed.mjs` holds 1000 items to no task over 50 ms on a CPU slowed six times. At 5000 items it is slower: measured on 2026-12-24 with the CPU slowed six times, showing or hiding most of the list ran one to four tasks of 53 to 82 ms in three runs, because each frame lays out again the grid of the group whose items changed. Product pages list 30 to 100 items.

A mark is a glyph or an icon name, drawn on a tinted square and hidden from screen readers, or an image `{ src, alt }`, drawn at 28 by 28 and loaded lazily. Use the product's own logo files only where you have the right to; pass `alt: ''` when the name beside the logo says the same. Give an item `href` to make the whole tile a link to its docs page.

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
