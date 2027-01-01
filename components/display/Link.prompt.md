Styled anchor, underlined so a link in running text is not marked by colour alone (the link colour is 2.43:1 against body ink in light, 1.88:1 in dark). `external` opens a new tab and adds ↗; `standalone` makes a semibold CTA with → and drops the underline, because it sits alone. `variant="quiet"` is for navigation and footers, never running text: it is plain at rest and underlined on hover and keyboard focus.

```jsx
<Link href="/docs">the docs</Link>
<Link external href="https://status.acme.example">API status</Link>
<Link standalone href="#">Explore AI agents</Link>
<Link variant="quiet" href="/terms">Terms</Link>
```

## Links that leave the site

Leave `external` out and the address decides. SiteHeader, SiteHeaderTools, SiteFooter, LegalDocument, FeatureCard and IntegrationGrid decide the same way, in one shared function.

| Address | What happens |
|---|---|
| http or https on another host: GitHub, another company, another product's site | A new tab, with `rel="noopener"` and "(opens in a new tab)" after the name, for a screen reader only ("(membuka di tab baru)" on an Indonesian page) |
| The same host, a relative path, `#anchor`, `mailto:`, `tel:` | Stays in the tab |
| A `download` link | Stays in the tab |
| `my.efolusi.com`, the account | Stays in the tab: its sign-in flow returns |

- `external={false}` keeps a link in the tab, such as a sign-in elsewhere that returns. `external` opens a new tab and draws the ↗ mark.
- Write links inside the site as relative addresses. The server does not know the site's host, so in static HTML a full address on your own host counts as another site.
- The words follow `lang` on the link, then `lang` on `<html>`. The server does not know `<html lang>` either: on a page that stays static HTML, give the part its `lang`.
- A router's link goes in `linkComponent`; a link that opens a new tab stays a plain `<a>`.
- `Button href` does not decide. For a button to another site, give it a `Link` with `variant="plain"`, which has no look of its own:

```jsx
<Button asChild variant="secondary"><Link variant="plain" href="https://github.com/efolusi/meridian">View on GitHub</Link></Button>
```

### Check a site's links

`scripts/check_outside_links.mjs` opens a site's pages, follows the links inside it, and fails on an outside link without the new tab, `rel="noopener"` or the spoken words, and on an inside link that opens a new tab. Run it in the site's own CI with a copy pinned to a Meridian tag:

```sh
git clone --depth 1 --branch v<tag> https://github.com/efolusi/meridian && cp meridian/scripts/check_outside_links.mjs meridian/scripts/chrome_launch.mjs .
node check_outside_links.mjs http://localhost:3000/en http://localhost:3000/id --site site.example
```

It needs `playwright` with Chromium installed. `--site` names the hosts that are the site itself, for a run against a local or preview address; `--same-tab` names other hosts that stay in the tab, next to `my.efolusi.com`; `--max` changes how many pages it opens (200). The exit code is 0 on a pass, 1 on a failure and 2 on a usage error.

- An address that ends like a file (`/files/app.zip`, and also `/docs/node.js`) is not opened. The result names those addresses; give a page among them as a start address.
- A link with `external` set to true inside the site fails: the check holds the rule, and an inside link stays in the tab.
- In a local run the page's host is `localhost`, so a part draws a full address on your production host with a new tab, and the check, which knows that host from `--site`, fails it. Write it as a relative address.
