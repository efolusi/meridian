# Exception

Runtime-error card: mono type chip + message, collapsible stack frames (active frame flagged, internal frames dimmed) and an optional source excerpt with the failing line highlighted. The excerpt scrolls sideways, so while the trace is open it takes focus (named by `source.title`, or "Source") and draws an inset outline in the focus ring colour.

```jsx
<Exception type="TypeError" message="Cannot read properties of undefined (reading 'id')" frames={[
  { fn: 'getUser', loc: 'api/users.ts:32:11', active: true },
  { fn: 'renderApp', loc: 'react-dom.js:118', internal: true },
]} />
```
