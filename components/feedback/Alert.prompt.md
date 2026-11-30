# Alert

Composable inline notification with `default`, `success`, `warning`, and `danger` variants. Compose `AlertTitle`, `AlertDescription`, and `AlertAction` as children.

Every variant has a built-in icon (`info`, `circle-check`, `triangle-alert`, `circle-alert`) so status is not carried by colour alone; pass `icon="name"` for another icon, `icon={false}` for no icon, or write an `<Icon>` as a child to replace it. Without an icon the text starts at the left edge with no gap. An icon from a third party, or one that is wrapped, is not recognised as your icon, so Alert adds its own: give your icon `data-slot="icon"`, or use `icon={false}`.

```jsx
<Alert variant="danger">
  <AlertTitle>Deploy failed</AlertTitle>
  <AlertDescription>Image digest mismatch.</AlertDescription>
</Alert>
```

For a custom status colour, give the root a `className` and write the icon as an explicit child.

A long `AlertAction` label (for example "Saya sudah membaca dan menyetujui") wraps onto the next line inside the card: it does not leave the card or widen the page; a short label stays on one line at the normal Button size.
