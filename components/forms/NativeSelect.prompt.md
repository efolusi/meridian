# NativeSelect

Use `NativeSelect` when browser-native selection behavior, mobile pickers, and
low interaction cost matter most. Compose `NativeSelectOption` directly, or
group related choices with `NativeSelectOptGroup`. Use `aria-invalid` for an
invalid control and provide its visible label through `FieldLabel` or `Label`.

Focus draws one line: the border turns `--focus-ring-color` and `--focus-ring-field` (a flush 1px ring, no gap) thickens it; invalid uses `--status-danger-solid` and `--focus-ring-field-danger`.
