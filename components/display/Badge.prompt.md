Compact status or category label.

```jsx
<Badge>Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="danger">Danger</Badge>
<Badge variant="outline">Outline</Badge>
<Badge variant="ghost">Ghost</Badge>
<Badge variant="solid">Solid</Badge>
<Badge variant="success"><Icon name="circle-check" size={12} data-icon="inline-start" />Verified</Badge>
<Badge variant="brand">Efolusi</Badge>
<Badge variant="accent">New</Badge>
<Badge variant="warning">Degraded</Badge>
<Badge variant="soon" />
<Badge variant="soon-accent" size="page" />
<Badge variant="soon-quiet" />
<Badge variant="success" size="page">Free</Badge>
<Badge asChild variant="link"><a href="/updates">Updates</a></Badge>
```

`default` is neutral: a sunken surface with a strong border and ink text, so a
normal status reads quieter than the primary button. Use `solid` for the filled
accent badge (the copper fill of the primary button, with its 1px accent edge) when one badge in a view
must stand out; keep it to one per view. A status that is good news (Verified,
Live) takes `variant="success"`; a label that belongs to the brand takes
`variant="brand"`. A status that needs attention (Degraded) takes
`variant="warning"`, the amber status tint; a soft copper label (New) takes
`variant="accent"`. They hold 4.5:1 for their text in light, dark and both
increased-contrast tables. A part of a product that is not built yet keeps its
place with `variant="soon"`: it says "Coming soon" when it has no children and
"Segera hadir" with `lang="id"`; a page writes neither itself, and on a toned `FeatureCard`,
`PostCard` or `Section` band it takes the edge and ink of that tone. `soon-accent` is the same mark filled: the accent tint (`--accent-subtle`), its
edge and its ink; it keeps that ground and ink on any card or band. `soon-quiet` is the same mark for dense cards and
grids, where many marks sit in one view: a dashed edge, the secondary ink and medium weight, also at `size="page"`; on a
toned card or band it takes the edge and ink of that tone, as `soon` does. Its words hold 4.5:1 on every surface in
light, dark and both increased-contrast tables. Beside a card title, pass any of the three as the `badge` of a `FeatureCard`.

On a product page, pass `size="page"` to every badge: 24px tall with semibold words, 10px at the sides
(`--space-2-5`) and an icon 6px from the words (`--space-1-5`), the badge of the approved product pages. A filled
one (`success`, `accent`, `secondary` and the other variants with no visible edge) takes no room for an edge, as the
pages draw it; its forced-colours edge is an inset outline. It sets `data-size="page"` on the root; write that attribute yourself on markup made with
`badgeVariants`. Without it a badge is the 20px app badge, as before. Do not write `ef-badge--success`, `ef-badge--brand`,
`ef-badge--accent` or `ef-badge--warning` on a default Badge by hand.

`badgeVariants` returns the root class names for semantic custom elements.
Compose icons as children with `data-icon="inline-start"` or
`data-icon="inline-end"`. Custom color classes can be supplied through
`className` without expanding the variant contract.
