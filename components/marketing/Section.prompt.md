# Section

Use `Section` for each full-width block of a marketing page. It sets the page rhythm from `--section-y` (link `landing.css` so it steps down on small screens) and centres its content at `--container-max`. `tone="band"` puts the block on the brand ground for one statement per page; `ruled` draws a hairline between two plain sections. `tone="band-strong"` is the warm band of a product's marketing hero: copper in light, cocoa in dark. On it a primary `Button` takes the band's own fill (ink in light, where a copper button would have no edge) and a secondary one the band's edge, so both keep 3:1 against the band.

`tone="band-dark"` is the dark panel further down a product page, for the apps or plans that build on the product: a raised card inside the container, cocoa in light and a deeper cocoa in dark. A primary `Button` takes the band's cream fill and a secondary one the copper edge. Inside it, give the cards no tone: a plain `FeatureCard` is drawn as a lighter tile of the band with its icon on a copper disc, and an outline `Badge` (such as "Coming soon") takes the band's edge. Never put a `cocoa` card on it or beside it: in light it is the cocoa fill.

Open each section with `SectionHead`: an optional `eyebrow`, the `title`, and a short `lede`. Use `as` to keep the heading order right. Pass both languages from your own dictionary; the component holds no copy.

`placement` names where the heading sits. Pick the case; there is no free alignment.

| `placement` | Where the heading sits | Use it for |
|---|---|---|
| `stacked` (default) | Above its content, on the content's left edge, no wider than the text measure | Lists, card rows, plans, tables, steps, files, questions, long text |
| `row` | A head row: the heading on the left, the `aside` (one link, action or lead line) on the right, centred on each other; the aside wraps under on a narrow screen. Without `aside`, the `lede` goes on the right | Every closing call; a section whose one link sits beside its title |
| `beside` | A text block next to the `visual`, side by side from 1024px, text first on a phone. The text is centred on the visual when it is shorter and starts at the top when it is as tall or taller | A picture, terminal or panel with real text beside it: a title, a lede and points, notes or an action as `children` |
| `beside-mirrored` | The same, with the visual on the left. The text stays first in reading and tab order | A turn in a page with several splits |
| `hero` | Centred | Only the hero, or a short statement no wider than half the content |

Never set a heading alone beside a list, cards, a table, steps or questions: stack it. A `row` with nothing for the right and a `beside` with no `visual` draw `stacked`.

```jsx
<Section ruled>
  <SectionHead eyebrow="Products" title="Tools that run on your own machine" lede="Open source, self-hosted, private by default." />
</Section>
<Section ruled>
  <SectionHead placement="row" title="Ready when your servers are" aside={<Button>Install</Button>} />
</Section>
<Section>
  <SectionHead placement="beside" title="It asks before it changes a host" lede="Nothing runs until you say yes." visual={<Terminal lines={lines} />} />
</Section>
<Section tone="band">
  <SectionHead title="Built in Indonesia, used everywhere." />
</Section>
<Section tone="band-dark">
  <SectionHead title="The same rules on every screen you use" lede="The command line is free today. The apps build on it." />
  <FeatureGrid>
    <FeatureCard icon="laptop" title="For Mac, iPhone and iPad" body="Your inventory on your own devices.">
      <Badge variant="outline">Coming soon</Badge>
    </FeatureCard>
  </FeatureGrid>
</Section>
```
