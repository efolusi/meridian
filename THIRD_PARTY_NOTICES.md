# Third-party notices

Meridian's own source (components, tokens, blocks, showcases, starters, docs) is licensed under the Apache License 2.0 (see [LICENSE](LICENSE)). The repository also redistributes the following third-party assets under their own licenses. Their license texts ship alongside the assets and must travel with any redistribution.

## Fonts (SIL Open Font License 1.1)

| Family | Copyright | License text |
|---|---|---|
| Bricolage Grotesque | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | [assets/fonts/OFL-BricolageGrotesque.txt](assets/fonts/OFL-BricolageGrotesque.txt) |
| Figtree | Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree) | [assets/fonts/OFL-Figtree.txt](assets/fonts/OFL-Figtree.txt) |
| JetBrains Mono | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | [assets/fonts/OFL-JetBrainsMono.txt](assets/fonts/OFL-JetBrainsMono.txt) |

The five variable fonts in `assets/fonts/` are upstream builds obtained via [google/fonts](https://github.com/google/fonts), losslessly repackaged from TTF to WOFF2 (same glyphs, same variation axes). The OFL permits use, bundling, and redistribution (including commercial) provided the font files are not sold by themselves and these notices are retained.

## Icons (ISC License)

Of the SVGs in `assets/icons/`, 120 are derived from [Lucide](https://lucide.dev), licensed under the ISC License (Copyright (c) Lucide Icons and Contributors); icons that Lucide derived from the Feather project additionally carry the MIT License (Copyright (c) 2013-present Cole Bemis). Both texts: [assets/icons/LICENSE-Lucide.txt](assets/icons/LICENSE-Lucide.txt).

The two brand marks (`x-brand.svg`, `github-brand.svg`) are not from Lucide: they depict the X and GitHub logos, which are trademarks of their respective owners, and are included solely so products can link to their official profiles. Trademark rules of those owners apply; the repository's Apache-2.0 license covers the files, not the marks.

## Scripts for the docs site (MIT License)

The showcases, the component cards and the smoke page load React, ReactDOM and Babel from copies in `site/vendor/`, so those pages never wait on a public CDN; the docs pages still load them from unpkg through `site/support.js`. Each file is the unchanged upstream build from the npm package named below; its sha384 is the one pinned in `site/support.js` and `scripts/check_cdn_sri.mjs`.

| Package | Files | Copyright | License text |
|---|---|---|---|
| react 18.3.1 | `react.production.min.js`, `react.development.js` | Copyright (c) Facebook, Inc. and its affiliates | [site/vendor/react-18.3.1/LICENSE](site/vendor/react-18.3.1/LICENSE) |
| react-dom 18.3.1 | `react-dom.production.min.js`, `react-dom.development.js` | Copyright (c) Facebook, Inc. and its affiliates | [site/vendor/react-dom-18.3.1/LICENSE](site/vendor/react-dom-18.3.1/LICENSE) |
| @babel/standalone 7.29.0 | `babel.min.js` | Copyright (c) 2014-present Sebastian McKenzie and other contributors | [site/vendor/babel-standalone-7.29.0/LICENSE](site/vendor/babel-standalone-7.29.0/LICENSE) |

## Brand assets

The Meridian mark (`assets/meridian.svg`) and the names "Meridian" and "Efolusi" are **not** covered by the Apache-2.0 license. See the brand usage note in [README.md](README.md).
