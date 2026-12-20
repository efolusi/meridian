# ToolCall

A tool invocation receipt: mono tool name, live status (running/success/error), collapsible Input/Result body.

`<ToolCall name="search_flights" status="success" args={{ from: 'LIS', before: '15:00' }} result="3 nonstops found" />`

A `summary` puts one line under the name in the head, such as the arguments as typed: `<ToolCall name="post schedule" summary='launch --to mastodon --yes' status="success" />`. Long text wraps under the name, so the status stays on the first line. Without it the head is as before.

Errors open by default and show the error prop. Stack several inside a message or an AgentRun step. Use Terminal for raw logs instead.

The approve and reject buttons move to a second row when they do not fit, and a long label wraps inside its button; the button height is a minimum, so a short label does not change.
