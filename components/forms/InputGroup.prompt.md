# Input Group

Compose `InputGroup`, `InputGroupInput` or `InputGroupTextarea`, `InputGroupAddon`, `InputGroupButton`, and `InputGroupText` inside one bordered focus surface.

`<InputGroup><InputGroupInput placeholder="Search…" /><InputGroupAddon align="inline-end"><InputGroupText>12 results</InputGroupText></InputGroupAddon></InputGroup>`

Compose labels, descriptions, and validation messages with the `Field` family. Use plain `Input` when there are no addons.

Focus draws one line: the border turns `--focus-ring-color` and `--focus-ring-field` (a flush 1px ring, no gap) thickens it; invalid uses `--status-danger-solid` and `--focus-ring-field-danger`.
