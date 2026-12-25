# Marquee

Use `Marquee` once per page, under the hero, for a strip of short labels (product names, what you stand for). It moves once, for 5 seconds at most, and comes to rest on its finished frame, so nothing on the page moves longer than 5 seconds and it needs no pause button. It runs again when the pointer comes onto it, when keyboard focus leaves its list, and each time it comes back into view. With reduced motion it stands on its finished frame. Screen readers get the items once, as a list named by `label`; the moving copy is hidden from them.

Pass the items in the page's language. `duration` is the length of one run in seconds, 5 at most.

```jsx
<Marquee label="What we build" items={['Open source', 'Self-hosted', 'Private', 'Secure']} />
```

On a site without React, render the same markup with `data-duration` and load `browser/marketing.js`, which runs it in view and again on hover and when focus leaves; see [theming § Plain HTML sites](../../guidelines/theming.md#plain-html-sites).
