# Thread

Use `Thread` on a marketing page to show the work a person and an agent do together: the person asks, the agent drafts, a protected step waits for the person's yes, and the result comes back. It is a picture of the product, not a chat: nothing in it is typed or sent. Fill each `ThreadMessage` with the AI components that already exist (`Bubble`, `Confirmation`, `ToolCall`) and `PostCard` for the thing that was made. Every word comes from the product's own story, in each language it ships.

Put it on `Section tone="band-strong"` beside the hero text. The messages deal in once on load, in their order (from the stylesheet, no style attribute, so it works under `style-src 'self'`; from the twelfth message on they come in together); under reduced motion they fade in together and do not move. Show only what the product does today in the thread, or mark the rest in words.

```jsx
<Thread label="The agent asks first">
  <ThreadMessage from="person" author="You">
    <Bubble align="end"><BubbleContent>Post the release note tonight at 19:00.</BubbleContent></Bubble>
  </ThreadMessage>
  <ThreadMessage from="agent" author="Your agent">
    <Bubble variant="secondary"><BubbleContent>Here is the draft. It needs your yes.</BubbleContent></Bubble>
    <PostCard label={<code>launch</code>} meta="Example post" text="Version 0.2 is out." />
  </ThreadMessage>
  <ThreadMessage>
    <Confirmation title="Schedule launch at 19:00?" defaultStatus="approved" approvedNote="Approved by you" />
  </ThreadMessage>
  <ThreadMessage>
    <ToolCall name="post schedule" summary='launch --at "19:00" --yes' status="success" icon="terminal" />
  </ThreadMessage>
</Thread>
```

Do not use it for a real conversation: that is `Conversation` with `ChatMessage`.
