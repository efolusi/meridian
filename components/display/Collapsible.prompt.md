# Collapsible

Composable disclosure panel with controlled and uncontrolled state, native keyboard support, a disabled state, and content that can be forced to stay mounted.

```jsx
<Collapsible defaultOpen>
  <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>
  <CollapsibleContent>…</CollapsibleContent>
</Collapsible>
```

Always compose the trigger and content explicitly so the interaction structure stays visible in the source.
