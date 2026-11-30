# Alert Dialog

Use Alert Dialog for an important decision that must be acknowledged before work continues. Compose the trigger, content, header, title, description, footer, cancel, and action parts. Add media only when it helps explain the decision.

```jsx
<AlertDialog>
  <AlertDialogTrigger asChild><Button variant="secondary">Archive project</Button></AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Archive this project?</AlertDialogTitle>
      <AlertDialogDescription>Scheduled runs pause until the project is restored.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction>Archive project</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

A long label on `AlertDialogAction` or `AlertDialogCancel` wraps inside its button; the dialog card stays inside a 320px screen, and a short label does not change.
