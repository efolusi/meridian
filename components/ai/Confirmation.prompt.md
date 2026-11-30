# Confirmation

Inline approval card for agent actions. Pending shows Approve/Reject, settled shows a status line. Ringed accent (or danger) border while pending.

`<Confirmation title="Send 12 refund emails?" description="Covers every failed webhook customer." onStatusChange={apply} />`
`<Confirmation tone="danger" title="Drop table archived_runs?" approveLabel="Drop it" />`

Use in the thread when the agent needs permission; use ConfirmDialog only for app-level modals. Nest a ToolCall or Diff as children to show exactly what runs.

The approve and reject buttons move to a second row when they do not fit, and a long label wraps inside its button; the button height is a minimum, so a short label does not change.
