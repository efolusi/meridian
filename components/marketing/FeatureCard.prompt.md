# FeatureCard

Use `FeatureGrid` with three `FeatureCard`s to say what a product is about at a glance. Give a card an `href` and the whole card is the link; `cta` adds the link label with an arrow. The `tone` fills (`peach`, `band`, `amber`) are the same for every product, from the `--tone-*` tokens; use each once per grid. Every card keeps a 1px hairline, so it reads as a shape on the page in every theme. A card is the card of the approved product pages: 22px corners, the small shadow, 32px padding (24px below 768px), 16px between its parts and the body 8px under the title, and the icon on a 48px disc in the accent tint with 14px corners (`--radius-disc`) and a 22px glyph (`--icon-disc`). A linked card lifts 2px on hover with the medium shadow and keeps its ink (a toned card its tone's text colour), and a plain one also takes the strong edge; under reduced motion it does not move.

On a product's marketing page, use the card tones `cocoa`, `copper`, `sand` and `olive`: the same colours in light and dark, so a row of cards shows as many colours in both themes. The icon sits on a round disc in the card's own tone. Give each card in a row its own tone; `cocoa` and `olive` are both dark, so a row with both gives them different icons and titles.

A `CodeBlock` or a `Terminal` inside a card of any tone keeps its own dark surface and inks, in light and dark. Such a card takes no `href`: a link around the copy button is not valid. A `Badge` in a card keeps its own width.

A card for a part that is not built yet keeps its place and says so: pass `badge={<Badge variant="soon" size="page" />}` (or `variant="soon-accent"` for the filled mark, `variant="soon-quiet"` for the dashed mark of a dense grid). The mark sits in a row with the icon, at the end, above the title, and takes the edge and ink of the card tone, or of the `Section` band that holds a plain card. Without `badge` the card draws as before.

```jsx
<FeatureCard icon="smartphone" title="Approve from your phone" body="Your phone shows the command; you allow it once." badge={<Badge variant="soon" />} />
```

```jsx
<FeatureGrid>
  <FeatureCard tone="cocoa" icon="send" title="Publish where you post" body="One post to every network at once." />
  <FeatureCard tone="copper" icon="calendar" title="Post on a schedule" body="A time you pick, or the next free slot." />
  <FeatureCard tone="sand" icon="badge-check" title="Know what went out" body="A live link for each post." />
  <FeatureCard tone="olive" icon="bot" title="Work with your AI agent" body="One command teaches your agent." />
</FeatureGrid>
```

```jsx
<FeatureGrid>
  <FeatureCard tone="peach" icon="package" title="Products" body="Seven tools, one account." cta="See the portfolio" href="#products" />
  <FeatureCard tone="band" icon="coins" title="Token" body="Buyback and burn, on chain." cta="Read more" href="/token" />
  <FeatureCard tone="amber" icon="sparkles" title="Standard" body="Open source and self-hosted." cta="About us" href="/about" />
</FeatureGrid>
```
