# Website — marketing example app

A public homepage: header, hero with live product preview, six-card product grid, brand band, pricing, footer. Original demonstration of the system (no prior site existed).

- `index.html` — full scrolling page
- `Sections.jsx` — WebsiteHeader, WebsiteHero, Products, BrandBand, Pricing, WebsiteFooter

1200px container, 96px+ between bands, solid `--surface-page` hero (no gradient as a surface or a fill), `primary` buttons for the calls to action, `brand` for the top pricing plan.

Starter twin: `starters/marketing-page/` is the copyable multi-page journey for this category; this example app shows the sections as liftable plain JSX. When a section changes in one, update the other.
