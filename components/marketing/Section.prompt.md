# Section

Use `Section` for each full-width block of a marketing page. It sets the page rhythm from `--section-y` (link `landing.css` so it steps down on small screens) and centres its content at `--container-max`. `tone="band"` puts the block on the brand ground for one statement per page; `ruled` draws a hairline between two plain sections. `tone="band-strong"` is the warm band of a product's marketing hero: copper in light, cocoa in dark. On it a primary `Button` takes the band's own fill (ink in light, where a copper button would have no edge) and a secondary one the band's edge, so both keep 3:1 against the band.

`tone="band-dark"` is the dark panel further down a product page, for the apps or plans that build on the product: a raised card inside the container, cocoa in light and a deeper cocoa in dark. A primary `Button` takes the band's cream fill and a secondary one the copper edge. Inside it, give the cards no tone: a plain `FeatureCard` is drawn as a lighter tile of the band with its icon on a copper disc, and an outline `Badge` (such as "Coming soon") takes the band's edge. Never put a `cocoa` card on it or beside it: in light it is the cocoa fill.

Open each section with `SectionHead`: an optional `eyebrow`, the `title`, and a short `lede`. Use `align="center"` for a centred page, and `as` to keep the heading order right. Pass both languages from your own dictionary; the component holds no copy.

```jsx
<Section ruled>
  <SectionHead eyebrow="Products" title="Tools that run on your own machine" lede="Open source, self-hosted, private by default." align="center" />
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
