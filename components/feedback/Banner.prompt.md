Full-width strip above the app chrome for trials, incidents, and announcements. One per view, max.

```jsx
<Banner tone="warning" icon="triangle-alert" action={<button className="ef-banner__action" onClick={billing}>Add card</button>} onDismiss={hide}>
  <strong>Trial ends in 3 days.</strong> Your workspace pauses after that.
</Banner>
```

`action` takes a node and renders it as-is, so the caller owns its interaction.

A long action label wraps inside its own button: the action takes at most 60% of the banner, so the text keeps the rest.
