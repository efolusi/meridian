# Words and languages

Every word a Meridian part shows or speaks comes from a prop. A part never writes a label of its own in its markup, so an Indonesian page gets Indonesian buttons, names and screen-reader text without wrapping the part.

## `lang` and `labels`

Each part that has words of its own takes two props:

| Prop | What it does |
|---|---|
| `lang` | Picks the built-in set: `en` (the default) or `id`. A tag with a region reads its first part, so `id-ID` gives the Indonesian set. A language with no set gives the English words. |
| `labels` | Replaces words by key, over the set of `lang`. A key left out keeps the built-in word. Each part's keys are its `<Part>Label` type in its `.d.ts`. |

```jsx
<CopyField label="API key" value={key} secret lang="id" />
<CodeBlock language="bash" lang="id">npm install @efolusi/meridian</CodeBlock>
<FeedbackBar onCopy={copy} lang="id" labels={{ regenerate: 'Jawab ulang' }} />
```

`lang` sets only the words. It does not set the `lang` attribute of the page: the page sets `<html lang="id">` itself. `Input` is the one exception: it also passes `lang` to its `<input>`, as before.

A word that already has a prop of its own keeps that prop, and that prop's default now follows `lang`: `approveLabel` on `Confirmation` and `ToolCall`, `closeLabel` on `DialogContent`, `placeholder` on `PromptComposer`, `title` on `Console`, `label` on `Table`, and the like. Such a word is not a key in `labels`, so a word never has two props.

A compound part takes `lang` and `labels` on its root, and its pieces read them from there: `Carousel`, `Combobox`, `Questionnaire`, `MessageScrollerProvider`, `ResizablePanelGroup`, `SidebarProvider`, `Breadcrumb` and `Pagination`.

## Placeholders and counts

A label with a value in it names the value in braces: `'Copy {name}'`, `'{step} of {total}'`. Keep each placeholder when you replace the label; you may move it.

A label that counts has one key per plural form of the language, with `{count}` filled in that language's number format: English sets write `entries.one` and `entries.other`, Indonesian sets write only `entries.other`. Replacing such a label, pass every form your language uses, at least `.other`.

## Numbers and dates

`lang` picks words only. Parts that format numbers or dates keep their own `locale` prop (charts, `UsageMeter`, `Calendar`, `NumberInput`), whose default does not change with `lang`. Pass both on an Indonesian page: `lang="id" locale="id-ID"`.

## Indonesian words

The Indonesian sets follow EYD V and the Efolusi word list. They use "file", "browser", "server" and "error" as the people who read our products say them, "Salin" for copy, "Coba lagi" for retry, and the base verb on a button ("Simpan", not "Menyimpan").

## The check

`node scripts/check_labels.mjs`, a step of `npm run check`, fails when a component writes a word of its own. It reads every `components/**/*.jsx` file and reports, by file and line, a string with a letter in it when the string is:

- text between JSX tags;
- the value of `aria-label`, `aria-roledescription`, `aria-valuetext`, `aria-description`, `title`, `placeholder`, `alt` or `label`;
- a literal child in braces, also through a ternary, `??`, `||`, `&&`, a `+` join or a template literal;
- the default of a destructured prop named `label`, `title`, `placeholder`, `alt`, `note`, `message`, `heading`, `caption` or `empty`, or ending in one of those words.

It also compares each built-in set (`const ...LABELS = { en: {...}, id: {...} }`): the same keys in `en` and `id`, the same placeholders in each label, and an `.other` form for every counting label.

It cannot see a word kept in a variable or a helper and used through that name, words in CSS `content:`, words in `.d.ts` or prompt files, or files outside `components/`. A review still reads those.
