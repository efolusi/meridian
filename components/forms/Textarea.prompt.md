Native multiline input. It accepts textarea attributes and forwards its ref.

```jsx
<Textarea placeholder="Type your message here." rows={4} />
```

Meridian's `label`, `hint`, `error`, and `invalid` props remain additive field helpers.

Focus draws one line: the border turns `--focus-ring-color` and `--focus-ring-field` (a flush 1px ring, no gap) thickens it; invalid uses `--status-danger-solid` and `--focus-ring-field-danger`.
