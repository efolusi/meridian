# Stage

Use `Stage` for the ground behind a large drawing at the top of a product page, usually right under the `Hero` in the same `Section`. It paints `--surface-stage` flat, with no edge, no shadow of its own and no lighter middle, rounds its corners (28px, 22px on a phone) and is the positioning box for what you lay over the drawing: a `Card`, a chip, a dialog of the product. Where each part sits is the page's choice (`position:absolute` from your own stylesheet, or normal flow on a phone).

Pass the drawing as `art`. Draw it with the `--illustration-*` tokens only (one ink for every line, three faces for a plain object, three for the accent object), so it changes theme with the page; `Stage` gives it the one drop shadow a drawing has. The drawing is hidden from screen readers, so never let it carry meaning alone: a label, a chip or the text beside it says what it shows. A card on the stage is a plain `Card` (`--surface-card`), not a tone card: in light the stage is the fill of the sand and peach tones.

```jsx
<Section>
  <Hero align="center" title="Your agent runs the command. You give the yes." actions={actions} />
  <Stage art={<WorldDrawing />} style={{ minHeight: 560 }}>
    <Card className="stage-dialog">…</Card>
  </Stage>
</Section>
```
