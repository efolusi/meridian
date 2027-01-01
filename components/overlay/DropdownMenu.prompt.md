# Dropdown Menu

Composable action menu for a button or other trigger. Supports items, checkbox and radio choices, labels, groups, separators, shortcuts, and nested submenus.

```jsx
<DropdownMenu>
  <DropdownMenuTrigger asChild><Button>Actions</Button></DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem>Duplicate<DropdownMenuShortcut>⌘D</DropdownMenuShortcut></DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="danger">Delete</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

The menu takes focus when it opens: on its checked item when it has one (the first checked `DropdownMenuCheckboxItem` or `DropdownMenuRadioItem`), else on its first item. A submenu does the same.

## A row that goes somewhere

Give a row an `href` and it is a link, `<a role="menuitem">`, with the look, the keys and the focus ring of the button row. It opens in a new tab and its address can be copied. Enter and Space follow it.

```jsx
<DropdownMenuItem href="/settings">Settings</DropdownMenuItem>
<DropdownMenuItem href="/runs" onSelect={(event) => { event.preventDefault(); navigate('/runs'); }}>Runs</DropdownMenuItem>
```

`event.preventDefault()` in `onSelect` cancels the navigation, so a router can take it, and the menu still closes (on a button row it keeps the menu open). A press with Cmd, Ctrl, Shift or Alt, or the middle button, opens the address elsewhere and does not call `onSelect`. Only https, http, mailto, tel and a relative path are used; a row with any other scheme, such as `javascript:`, is drawn disabled, without an address. `target="_blank"` gets `rel="noopener"` unless you set a `rel`. Use `onSelect` alone for an action.
