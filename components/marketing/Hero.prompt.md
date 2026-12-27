# Hero

Use `Hero` once, at the top of a marketing page: the `title`, a short `sub`, the `actions` (pill buttons, the main one `size="xl"`) and an optional `proof` line. It is centred by default; use `align="start"` beside an image. Link `landing.css` so the top and bottom spacing steps down on small screens.

`actions` stack at 640px and below (every set of actions, a short pair that fitted on one row included), and a stacked pair has one width, the widest button's: pass the buttons as they are and delete your own pair CSS (`width`, `min-width`, `flex: 1` or `align-self` on the hero buttons). From 641px up they sit in one row that wraps. A child of `actions` that is not a button (a text link, a wrapper) is stretched to the widest button when stacked.

Wrap one word of the title in `HeroAccent` for the hand-drawn underline. It draws once and stays still with reduced motion. Pass every word from your own dictionary, in Indonesian and English.

```jsx
<Hero
  title={<>Tools that run on <HeroAccent>your own</HeroAccent> machine</>}
  sub="Open source, self-hosted and private by default."
  actions={<><Button shape="pill" size="xl" iconRight="arrow-right">Start free</Button><Button shape="pill" size="xl" variant="secondary">Read the docs</Button></>}
/>
```

A long label on a button in `actions` (for example "Saya sudah membaca dan menyetujui") wraps inside its button on a narrow screen and does not leave it; a short label does not change.

Give `visual` a picture of the product, such as a `Thread` of the product's own story, for a hero with the picture beside the title. From 1024px the picture sits beside the text; on a phone it comes right after the title, the actions follow, and the `sub` moves below the actions, so the first screen shows the title, the picture and the action. The markup keeps the reading order (title, sub, actions, proof, picture), so Tab reaches the actions before a control inside the picture, such as a ToolCall toggle, on every width. Use it with `align="start"` and, for a product page, with `actionsWidth="full"` so the stacked actions fill the column on a phone.

```jsx
<Section tone="band-strong">
  <Hero align="start" title="Post from your own computer." sub="Today the command line drafts and schedules."
    visual={<Thread label="The agent asks first">…</Thread>}
    actionsWidth="full"
    actions={<><Button shape="pill" size="lg">Install</Button><Button shape="pill" size="lg" variant="secondary">Read the source</Button></>} />
</Section>
```
