# SiteFooter

The footer of every Efolusi product page: the brand and a one-line tagline, social icon links, as many link columns as the site really has, and a bottom row: the copyright, the legal links and the language switch. Each column is a small `nav` named by its heading. A link to another site opens a new tab and says so to screen readers (`lang="id"` for the Indonesian wording); the address decides, as [Link](../display/Link.prompt.md) says, and `external` on a link overrules it.

The bottom row is `© {year} {name}`, then the `legal` links (terms, privacy notice and others, a `nav` named "Legal"), then the `languageSwitch` slot (a `LanguageSwitch`), then `bottom` for anything else. Never type the year: `year` is read from `new Date().getFullYear()` at render. Pass `year` only to pin it (tests, a server render that must match the browser across New Year). `since` makes a range, `{since} to {year}` (`{since} sampai {year}` with `lang="id"`), when it is before the year. A legal link is 24px tall at least at a fine pointer and 44px at a coarse pointer.

A client-routed site passes its router's link as `linkComponent` (`import Link from 'next/link'`): the brand link, the column links and the legal links then keep client navigation. A link that opens a new tab stays a plain `<a>` element. Without the prop every link is a plain `<a>`, as before.

```jsx
<SiteFooter
  brand="Komando"
  tagline="Manage servers safely, from the terminal or your agent."
  columns={[{ heading: 'Product', links: [{ label: 'Docs', href: '/en/docs' }, { label: 'Pricing', href: '/en/pricing' }] }]}
  socials={[{ label: 'GitHub', href: 'https://github.com/efolusi', icon: <Icon name="github" size={20} aria-hidden="true" /> }]}
  name="PT Efolusi Dunia Teknologi"
  since={FOUNDED_YEAR}
  legal={[{ label: 'Platform terms', href: '/en/terms' }, { label: 'Privacy notice', href: '/en/privacy' }]}
  languageSwitch={<LanguageSwitch size="sm" current="en" languages={languages} />}
/>
```
