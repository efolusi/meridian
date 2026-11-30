# Accordion

Composable disclosure list with `single` or `multiple` mode, controlled and uncontrolled state, keyboard navigation, and disabled support.

```jsx
<Accordion type="single" collapsible>
  <AccordionItem value="billing">
    <AccordionTrigger>How does billing work?</AccordionTrigger>
    <AccordionContent>Per seat, monthly.</AccordionContent>
  </AccordionItem>
</Accordion>
```

Use `type="multiple"` with `defaultValue` for an uncontrolled multi-select disclosure.
