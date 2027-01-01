# Context Menu

Composable right-click menu with items, checkbox and radio choices, groups, labels, shortcuts, separators, and nested submenus.

```jsx
<ContextMenu>
  <ContextMenuTrigger asChild><FileTile /></ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem>Rename<ContextMenuShortcut>F2</ContextMenuShortcut></ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem variant="danger">Delete</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>
```

Every action must also exist somewhere visible. Right-click is a shortcut, never the only path.

A `ContextMenuCheckboxItem` or `ContextMenuRadioItem` draws its mark in the start gutter (`--space-8`), so the text never sits under it. The selected radio mark is filled, and a checked item (`aria-checked="true"`) is semibold: the highlighted item is a fill, a ring from the keyboard, and the checked one is told apart from it by weight as well as by the mark. When it opens, the menu takes focus on its checked item when it has one, else on its first item, from the pointer or the keys the browser opens a context menu with; ArrowDown, ArrowUp, Home, End and Escape work from there, and Escape returns focus to the trigger.

## A row that goes somewhere

Give a row an `href` and it is a link, `<a role="menuitem">`, with the look, the keys and the focus ring of the button row. It opens in a new tab and its address can be copied. Enter and Space follow it.

```jsx
<ContextMenuItem href="/settings">Settings</ContextMenuItem>
<ContextMenuItem href="/runs" onSelect={(event) => { event.preventDefault(); navigate('/runs'); }}>Runs</ContextMenuItem>
```

`event.preventDefault()` in `onSelect` cancels the navigation, so a router can take it, and the menu still closes (on a button row it keeps the menu open). A press with Cmd, Ctrl, Shift or Alt, or the middle button, opens the address elsewhere and does not call `onSelect`. Only https, http, mailto, tel and a relative path are used; a row with any other scheme, such as `javascript:`, is drawn disabled, without an address. `target="_blank"` gets `rel="noopener"` unless you set a `rel`. Use `onSelect` alone for an action.
