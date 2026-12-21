# PostCard

Use `PostCard` to show a thing the product made: a post with its text and picture, or the file a tool wrote. It is the picture of the result on a marketing page, inside a `Thread` or in a row of cards, one per place it lands. Give it a card `tone` (`cocoa`, `copper`, `sand`, `olive`) when several sit side by side, one tone per place; leave it plain inside a thread.

`media` is drawn only with `mediaAlt`, which names it for a screen reader; the ALT chip shows that the post carries alt text. A `file` card shows the text in a block that keeps its line breaks, and its `fileName` in the head when it has no `label`. A `CodeBlock` or a `Terminal` passed as a child keeps its own dark surface and inks in every tone.

```jsx
<PostCard tone="cocoa" icon="message-square" label="Mastodon" meta="@you"
  text="Version 0.2 is out." media={<img src="/post.png" alt="" width="640" height="280" />} mediaAlt="The megaphone mark on sand" />
<PostCard variant="file" tone="olive" icon="folder" fileName="20261219T114828Z_launch.md" text={'---\npost: launch\n---\nVersion 0.2 is out.'} footer="One Markdown file" />
```

`facts` adds short terms under a hairline at the end, such as what each destination needs. `size="compact"` is the small card for a grid of destinations beside a draft: the text is clamped to two lines, the picture becomes a thumbnail in one row with its ALT chip and the footer line, and a `file` card shows its file name instead of its text.

```jsx
<PostCard size="compact" tone="cocoa" icon="message-square" label="Mastodon" text="Version 0.2 is out."
  media={<img src="/thumb.png" alt="" width="32" height="24" />} mediaAlt="The megaphone mark" footer="Image with alt text" />
<PostCard tone="copper" icon="send" label="Telegram" meta="Channel" text="Version 0.2 is out." footer="Image listed as a file path"
  facts={[{ label: 'Needs', value: 'A bot token' }, { label: 'Images', value: 'Listed as file paths' }]} />
```

It is not a link and holds no controls of its own. For a document the agent wrote, use `DocumentCard`; for a link to a source, `SourceCard`.
