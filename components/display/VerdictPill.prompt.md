The verdict of a connection: an icon and a word (Allowed or Denied) on an opaque tinted ground, with a quiet caption that says why.

```jsx
<VerdictPill verdict="allow" caption="rule 3" />
<VerdictPill verdict="deny" caption="rule 1" />
<VerdictPill verdict="deny" caption="aturan 1" lang="id" />
<VerdictPill verdict="allow" />
<VerdictPill loading />
```

`verdict` takes the CLI's words, `allow` or `deny`. The pill draws a check-circle with "Allowed" or a no-entry sign
with "Denied", so the shape and the word say what the colour says. With `lang="id"` it says "Diizinkan" or "Ditolak".
The word never truncates.

`caption` is why it was decided. The app writes it in the page's language:

| `decided_by` | EN | ID |
|---|---|---|
| rule N | rule N | aturan N |
| mode | no rule | tanpa aturan |
| list | built-in: DNS | bawaan: DNS |
| fail | service was down | layanan mati |

The caption truncates at the end of one line inside a narrow cell; the whole text is in its `title` and a screen reader
reads it in full, after the word and a comma: "Denied, rule 1". Without a caption the pill stands alone, with no gap.

The ground is the status colour at `--opacity-pill` over `--surface-card` (`--opacity-increased` with more contrast),
so it is opaque: the word keeps 4.5:1 on a hovered row and on a selected row in any `--accent`. The pill is a mark, not
a control: it is never its own tab stop, it does not change on hover or selection, and it never moves. In a table the
row is the stop, and the verdict phrase is part of the row's name.

`loading` draws the skeleton: a 72×20 capsule and a 48×8 bar on `--surface-sunken`, hidden from assistive technology.
A grouped row that has no verdict shows no pill.
