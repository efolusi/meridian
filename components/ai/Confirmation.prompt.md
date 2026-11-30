# Confirmation

Inline approval card for agent actions. Pending shows Approve/Reject, settled shows a status line. Ringed accent (or danger) border while pending.

`<Confirmation title="Send 12 refund emails?" description="Covers every failed webhook customer." onStatusChange={apply} />`
`<Confirmation tone="danger" title="Drop table archived_runs?" approveLabel="Drop it" />`

Use in the thread when the agent needs permission; use ConfirmDialog only for app-level modals. Nest a ToolCall or Diff as children to show exactly what runs.

Tombol setujui dan tolak pindah ke baris kedua bila tidak muat, dan label panjang membungkus di dalam tombolnya; tinggi tombol adalah tinggi minimum, jadi label pendek tidak berubah.
