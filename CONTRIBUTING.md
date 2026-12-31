# Contributing to Meridian

Meridian is Apache-2.0 licensed and open to contributions. Pages are plain HTML, CSS and JSX: open any `.html` in a browser and you are running the real thing. Component changes need one build step, below.

## Read this first if you are changing a component

`_ds_bundle.js` is a **compiled artifact**. Every `components/**/*.jsx` file is compiled into it, and pages load the bundle rather than your `.jsx`, so **editing a component source alone changes nothing at runtime until you rebuild.** Showcases are not in the bundle: each `showcases/<app>/index.html` compiles its own `.jsx` in the browser, so a showcase edit needs no rebuild.

Rebuilding takes one command:

```bash
npm ci                           # once
node scripts/build_bundle.mjs    # recompile _ds_bundle.js from source
```

Commit the regenerated `_ds_bundle.js` alongside your source change. CI recompiles from scratch and requires the committed artifact to match byte for byte (`node scripts/build_bundle.mjs --check`), so a stale bundle cannot merge and neither can a bundle that does not correspond to its sources.

The compiler is `scripts/build_bundle.mjs` and the format it emits is documented in [ARCHITECTURE.md](ARCHITECTURE.md) § The bundle format.

## Running the checks locally

Use Node.js 26.13.1 and npm 11.20.0, matching `.nvmrc`, `package.json`, and CI. With nvm, run `nvm use` before installing dependencies.

```bash
npm ci               # install the exact package-lock.json dependency tree
npm run check        # what CI runs: every generator, then every gate
npm run check:fix    # same, but first rebuild the bundle, regenerate generated files and record the size budget
```

### Dependencies are 14 days old or more

npm takes only package versions released 14 or more days ago when it resolves a version (`npm install`, `npm update`), so a release that is pulled within days of its publication never reaches the lockfile. Our own `@efolusi` packages are exempt. The rule lives in the repository's npm config file (`min-release-age=14` and `min-release-age-exclude[]=@efolusi/*`); it holds only these two lines, and a test fails the run if it gains any other key or anything that looks like a credential, also in a comment.

What the rule does not cover: `npm ci` installs exactly what the lockfile pins, whatever its age, and a global install or an install outside this folder does not read this file. Review the dates of new lockfile entries in the pull request.

A security fix newer than 14 days is taken by hand in its own change: `npm install <package>@<fixed version> --min-release-age-exclude=<package>` (a plain install of that version fails with `ETARGET`), and the change says why the version is younger than the rule.

A green run proves that the committed bundle rebuilds byte for byte from source, that every generated file is fresh, that contrast, keyboard contracts, server rendering and types hold, that the npm packages build and import cleanly, and that the static checks pass: lint (oxlint, `.oxlintrc.json`), format (oxfmt, `.oxfmtrc.json`) and dead code.

Format and dead code are ratchets, because the code was written before they existed. A file that is not in `scripts/format_baseline.json` must be formatted (`npm run format -- <file>`); a file that is in it and becomes formatted must leave it. Unused declarations are counted per file in `scripts/dead_code_baseline.json`, and a count only goes down. A new orphan script or unused devDependency fails at once.

### Generated files without a local build

When the `gates` job fails on a pull request, the `regenerate` job runs the generators on the head of the branch. If a generated file was stale, it uploads the difference as the artifact `regenerated.patch`, kept for five days. Its job summary lists the files and warns when the patch loosens the size budget. On the branch:

```bash
gh run download <run id> -n regenerated.patch   # or download it from the run page and unzip it
git apply regenerated.patch && rm regenerated.patch
git add --all                                   # read the diff, then commit it
```

- Merge main into the branch first when it is behind: the checks test the merge with main, and the patch is built from the branch alone.
- A looser budget needs its reason in the pull request, as with a local `npm run check:fix`.
- The patch does not hold `scripts/entry_size_budget.json` or the baselines of the format and dead-code checks: `check:fix` does not write them either. The failing gate prints what to change.
- The job has a read-only token and pushes nothing, so it works the same for a fork.

One command is the whole contract: it is the same script CI executes, so a green run here means a green run there. The only thing it cannot cover locally is the browser: open `site/_smoke.html` after demo changes; it renders every demo and reports pass/fail in the page title.

For accessibility, serve the repo and run axe-core over the smoke page. It checks WCAG 2.0, 2.1 and 2.2 at levels A and AA in the light and dark themes, and fails on any serious or critical violation. It needs a Playwright browser, like the smoke script:

```bash
BASE=http://localhost:8000 npm run a11y                      # the marketing group
BASE=http://localhost:8000 A11Y_GROUPS=forms,data npm run a11y
BASE=http://localhost:8000 A11Y_GROUPS=all npm run a11y      # every group
```

## Visual baselines

A PR that changes what a component looks like on purpose refreshes the group screenshots in `tests/__shots__`, even when the change stays under the visual check's diff threshold. Run the `update-visual-baselines` workflow on the PR's branch, take the changed shots onto the PR, and have them reviewed before merge.

The workflow leaves a `visual-baselines-<run id>` branch behind. Delete it once its shots are on the PR it served (or on main) and it has no open PR. No further permission is needed to delete it. It covers only `visual-baselines-*` branches in this repository.

## Component contract

Every component ships four files in its group folder (`components/<group>/`):

1. `<Name>.jsx`: the implementation. Styles against **semantic tokens only** (`var(--surface-card)`, never raw hex), so dark theme and compact density work for free.
2. `<Name>.d.ts`: the public props interface. JSDoc every prop; mark defaults with `@default`.
3. `<Name>.prompt.md`: usage guide: when to use it, when not to, prop recipes.
4. A specimen in the group's `<group>.card.html` showing every variant and state.

## Rules

- **Conventions** (naming, props, tokens, motion, copy, accessibility) are in [STYLEGUIDE.md](STYLEGUIDE.md). Reviewers block on them.
- **When a component belongs in Meridian**, versioning and breaking changes: [guidelines/governance.md](guidelines/governance.md). A breaking change also needs a section in [guidelines/migration.md](guidelines/migration.md).
- **Showcase or starter?** A new product category gets a showcase (`showcases/`, plain JSX). A new page journey people should copy gets a starter (`starters/`, self-contained folder). If both, build the starter first and let the showcase show its richest screen. Four twin pairs exist on purpose (console/dashboard, auth, website/marketing, docs); a change to a shared screen updates both sides.

## When a new check lands on main

The checks of a pull request ran against the main of that moment. A check that lands later never saw that branch, so two green pull requests can make main red together: a format check once landed while another pull request carried two unformatted files.

- After a pull request that adds or tightens a check merges, every open pull request merges main and runs its checks again before it lands.
- Whoever lands the new check says so on the open pull requests.

## Checklist before you open a PR

- [ ] `npm run check` is green
- [ ] Works in light **and** dark (`data-theme="dark"`), comfortable **and** compact (`data-density="compact"`)
- [ ] Keyboard operable, focus visible
- [ ] `.d.ts` + `.prompt.md` updated
- [ ] Specimen card updated
- [ ] No hard-coded colors, sizes, or fonts

## License

By contributing, you agree your contributions are licensed under the Apache License 2.0.
