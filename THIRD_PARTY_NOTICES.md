# Third-party notices

Meridian's own source (components, tokens, blocks, showcases, starters, docs) is licensed under the Apache License 2.0 (see [LICENSE](LICENSE)). The repository also redistributes the following third-party assets under their own licenses. Their license texts ship alongside the assets and must travel with any redistribution.

## Fonts (SIL Open Font License 1.1)

| Family | Copyright | License text |
|---|---|---|
| Bricolage Grotesque | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | [assets/fonts/OFL-BricolageGrotesque.txt](assets/fonts/OFL-BricolageGrotesque.txt) |
| Figtree | Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree) | [assets/fonts/OFL-Figtree.txt](assets/fonts/OFL-Figtree.txt) |
| JetBrains Mono | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | [assets/fonts/OFL-JetBrainsMono.txt](assets/fonts/OFL-JetBrainsMono.txt) |

Five of the variable fonts in `assets/fonts/` are upstream builds obtained via [google/fonts](https://github.com/google/fonts), losslessly repackaged from TTF to WOFF2 (same glyphs, same variation axes). The sixth, `BricolageGrotesque-Latin-Variable.woff2`, is made from `BricolageGrotesque-Variable.woff2`: its width axis set to 100 and its characters cut to Latin, its outlines and name records (copyright, licence, licence URL) unchanged. The family declares no Reserved Font Name, so the modified file keeps it. It was made with fontTools 4.55.3 and brotli 1.1.0:

```sh
fonttools varLib.instancer assets/fonts/BricolageGrotesque-Variable.woff2 wdth=100 -o bricolage-wdth100.ttf
pyftsubset bricolage-wdth100.ttf --output-file=assets/fonts/BricolageGrotesque-Latin-Variable.woff2 --flavor=woff2 \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" \
  --layout-features='*' --name-IDs='*' --name-languages='*' --notdef-outline
``` The OFL permits use, bundling, and redistribution (including commercial) provided the font files are not sold by themselves and these notices are retained.

## Icons (ISC License)

Of the SVGs in `assets/icons/`, 120 are derived from [Lucide](https://lucide.dev), licensed under the ISC License (Copyright (c) Lucide Icons and Contributors); icons that Lucide derived from the Feather project additionally carry the MIT License (Copyright (c) 2013-present Cole Bemis). Both texts: [assets/icons/LICENSE-Lucide.txt](assets/icons/LICENSE-Lucide.txt).

The three brand marks (`linkedin.svg`, `x-brand.svg`, `github-brand.svg`) are not from Lucide: they depict the LinkedIn, X and GitHub logos, which are trademarks of their respective owners, and are included solely so products can link to their official profiles. Trademark rules of those owners apply; the repository's Apache-2.0 license covers the files, not the marks.

## Brand assets

The Meridian mark (`assets/meridian.svg`) and the names "Meridian" and "Efolusi" are **not** covered by the Apache-2.0 license. See the brand usage note in [README.md](README.md).
