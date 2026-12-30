# Releasing Meridian

A release is a version bump pushed to `main`. The publish workflow notices that
the manifest carries a version the registry does not have, re-runs every gate,
publishes via npm Trusted Publishing (OIDC, no token anywhere), and then creates
the `vX.Y.Z` tag and the GitHub Release itself. Pushes whose version is already
published are a no-op for the workflow.

**The production site deploys from the tag, never from a push.**
`deploy-production.yml` runs on a `v*` tag push, or by hand (`workflow_dispatch`)
on a `v*` tag, in the `production` environment. It checks out the tagged commit,
refuses a commit that is not on `main` or whose checks did not pass, runs
`npm run check`, builds `public/` with `scripts/build_worker_assets.mjs`, deploys
the Cloudflare Worker with a pinned wrangler, and checks the live release marker.
It needs the environment secret `CLOUDFLARE_API_TOKEN` and the environment
variable `CLOUDFLARE_ACCOUNT_ID`.
A tag pushed with `GITHUB_TOKEN` starts no workflow, so `publish.yml` starts the
deploy itself: its `deploy` job, the only one with `actions: write`, runs
`deploy-production.yml` on the new tag after the release is cut.

npm can accept a publish and show the version on the registry minutes later (v2.9.6:
the mcp package took about 5 minutes). The `read-back` job of `publish.yml` polls
`npm view <name>@<version> version` for every package for up to 15 minutes in all
(`scripts/wait_for_registry.mjs`), and the tag and Release wait for it. If it fails
with "the registry may be slow", check the registry again before rerunning anything.
A version that is still missing after the wait means npm never took it (for example the
`publish` job skipped it): rerun `publish`, which is idempotent, since it skips a version
it can see and npm refuses a second publish of one. If `read-back` failed with every
version visible by now, rerun `read-back` alone. The `Publish` step skips
`@efolusi/meridian-cli` only when npm answers E404 for its name; any other error from npm
fails the step, and the rerun of `publish` tries again.

**This is a monorepo of five published lockstep packages.** One version bump
publishes all five at the same version: the `@efolusi/meridian` umbrella plus
the standalone `@efolusi/meridian-tokens`, `@efolusi/meridian-icons`,
`@efolusi/meridian-guard`, and `@efolusi/meridian-cli`. Each publish is
idempotent (a version already on the registry is skipped), so a run that fails
partway re-runs cleanly. Each package needs its own Trusted Publisher configured
on npmjs.com (all pointing at `publish.yml`); a brand-new sub-package must be
created once with a manual `npm publish ./packages/<name>/dist --access public`
before OIDC can take over, exactly as the umbrella was first published.

The MCP server `@efolusi/meridian-mcp` (`mcp/`) is a **sixth** package the same
pipeline maintains, but **versioned independently** in `mcp/package.json`: it is
a dev tool, not part of the design-system surface. Bump `mcp/package.json` and
push; the `decide` job gates it on its own version, so an mcp-only bump releases
without touching the lockstep five (and a lockstep bump leaves mcp alone unless
its version is new). It has its own Trusted Publisher; it was first published
manually, so OIDC now maintains it.

Independent does not mean forgotten: `scripts/check_mcp_release.mjs`, a
step of `npm run check`, fails when any file under `mcp/` differs from the commit
that last changed the `version` line of `mcp/package.json`. Such a change is not
on npm yet: bump the version in the same pull request or the release commit. The
gate needs full git history, so it reports "not run" in a shallow checkout. If you
bump the version and then change `mcp/` again before the release, bump once more.
The rule covers the whole folder, so a change to `mcp/smoke.mjs` alone (not in the
package's `files`) also asks for a bump: one rule that never has to copy the `files`
list, and an extra patch version costs nothing. A commit that only reformats
`mcp/package.json` does not count as a bump; the gate reads the parsed version.

## Which number moves

The rules are in [governance § Versioning](guidelines/governance.md#versioning);
the breaking-change policy there says how such a change lands.

- A breaking change, with no alias, ships as the next minor while Meridian is
  used only inside Efolusi. 1.31.0 (ThemeToggle offers light and dark only) is
  one.
- A visual language shift ships as the next major. 2.0.0 (2026-11-22, the warm
  glass design on design-tokens v0.7.0) is the only one so far.
- A breaking change ships as the next major once Meridian has outside users.

On 2026-11-19 it was decided that Meridian stays on 1.x while it is used
internally only: "Tetap 1.x minor". 2.0.0 left 1.x three days later as a visual
language shift, so that sentence no longer describes the version. No later
decision on the major number is recorded here.

## Where the version lives

The npm build reads its version from `_ds_manifest.json`. These files carry it
and must agree:

| File                  | Field                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `_ds_manifest.json`   | `version`, **the source the build reads**                                                                                                                                 |
| `package.json`        | `version` (tokens, icons, Guard, and CLI workspace versions match it; refresh `package-lock.json` with `npm install --package-lock-only` so its workspace entries follow) |
| `CITATION.cff`        | `version` (+ `date-released`)                                                                                                                                             |
| `site/DsSite.dc.html` | JSON-LD `softwareVersion`                                                                                                                                                 |
| `CHANGELOG.md`        | the release heading                                                                                                                                                       |
| `site/Docs.dc.html`   | the `X.Y.Z (Month YYYY)` changelog marker the public-facts gate checks                                                                                                    |

`npm run check` fails when the manifest and package.json disagree.

## First publish of `@efolusi/meridian-cli`

Done: the maintainer published `@efolusi/meridian-cli@1.22.0` by hand on 2026-11-18
and added its Trusted Publisher (repository `efolusi/meridian`, workflow
`publish.yml`, environment `npm-publish`). npm keeps a new Trusted Publisher
pending until one workflow publish succeeds, so 1.23.0 is the first release the
pipeline publishes the CLI with. A manual publish of any package uses the Node
version in `.nvmrc`: run `nvm use` (or install that version) before `npm ci`.

## The steps

1. Move CHANGELOG's `Unreleased` content under a `## vX.Y.Z - YYYY-MM-DD` heading.
   The workflow lifts this section verbatim into the GitHub Release notes.
2. Bump the version in the other five files in the table above (the table has
   six rows; the CHANGELOG heading is step 1). Then run `npm run check:fix`: it
   regenerates the files that carry the version, `registry/tokens/fonts.css`,
   `site/registry/meridian-base.json` and
   `packages/guard/src/generated/meridian-rules.json`.
3. Open the release pull request. All checks are green, and the summary of its `consumer`
   job has the line `consumer build PASS: ...` (see
   [A real consumer builds on the release candidate](#a-real-consumer-builds-on-the-release-candidate)).
   Put that line in the release report: it names the version every package resolved
   and how many packages were checked (`resolved 2.9.1 in 2 packages`).
   `consumer` is not a required status check, so GitHub does not stop a merge while it is red: read it.
4. Merge it. That is the release: the publish workflow sees the new
   version, re-runs the gates, publishes to npm, then pushes the tag and cuts
   the GitHub Release on its own.

Cutting a GitHub Release by hand still publishes too (with the tag-must-match
guard), and `workflow_dispatch` remains for dry-run rehearsals.

## A real consumer builds on the release candidate

`npm run check` proves the five packages import and resolve by name. It does not
prove that an application still builds on them. `scripts/check_consumer_build.mjs`
does. The `consumer` job of `checks.yml` runs it on every pull request that changes the
version in `package.json`, against the main branch of the consumer (efolusi.com, the
public `efolusi/efolusi` repository). `check_all.mjs` runs it too when
`MERIDIAN_CONSUMER_DIR` names a checkout of a consumer. The steps:

1. `npm pack` of the five lockstep packages, the same folders `publish.yml` packs.
2. A copy of the consumer in a temporary directory, without its `node_modules`,
   build output, `.env*` and `.npmrc`, with all five packages pointed at the tarballs
   in the root `package.json`. In a workspace the package manager itself lists the
   members (`pnpm ls -r`, `npm exec --workspaces`), and every member that names one of
   the five gets its own pin rewritten (sso pins Meridian in `apps/web`, not in
   its root). A member that names it as a dependency keeps it in the field where it
   names it; a member that names it only as a peer gets it as a dev dependency.
   A pnpm workspace with `sharedWorkspaceLockfile: false` is refused at this step: it
   has one lockfile per package, and the gate reads one.
   A dependency of the consumer that itself asks for Meridian gets the tarball too: npm
   `overrides` in the copy's root `package.json`, and for pnpm a `.pnpmfile.cjs` hook
   (pnpm 11 reads no overrides from `package.json`; the consumer's own `.pnpmfile.cjs`
   is kept and runs first).
3. The consumer's own package manager (pnpm or npm, by its lockfile) installs the
   copy. A consumer on yarn or bun fails with "unsupported package manager": the gate
   would otherwise install it with npm. After the install the gate fails unless:
   - every package that pins one of the five has the candidate version in its own
     `node_modules` and in the lockfile, from the packed tarball;
   - every copy of the five that the lockfile holds, nested ones too, is the packed
     tarball (source, version and the integrity of the packed file). A pnpm lockfile
     entry whose `bundledDependencies` names one of the five fails too, because that
     copy sits inside the dependency's tarball and not in the lockfile as a package;
     `bundledDependencies: true` fails, because the lockfile does not say what
     is bundled;
   - every workspace package the lockfile knows was in the list the gate pinned from.

   Then it runs the consumer's `build` script. A pass therefore means the candidate
   was built in every package, not only the root.

A build error, an install error, or a `dist/` folder that was not built fails the
gate. The consumer's own directory is only read, never written. The gate needs the
`dist/` folders `npm run check` builds, so run it after them (`check_all.mjs` does),
and it needs the network for the packages' third-party dependencies.

Run it alone with `node scripts/check_consumer_build.mjs --consumer <path>`;
`--report <file>` also writes the result as JSON and `--keep` keeps the temporary
copy for debugging. The publish workflow does not run it. When `MERIDIAN_CONSUMER_DIR`
is not set, `npm run check` says at the end that the consumer build did not run there.

What a green `consumer` job does not prove: that another consumer builds (a pnpm
workspace, or an app that imports parts efolusi.com does not use), or that the built
pages look and work right. It runs the consumer's `build` script only, not its tests.

`scripts/check_consumer_build.test.mjs` proves the gate on a small fake workspace
and consumer: it passes on a good candidate, fails when the candidate loses an
export the consumer imports, and leaves the consumer unchanged either way. It also
has a pnpm and an npm workspace, the workspace layouts a hand-written reader missed, a
second copy of Meridian under a dependency, a peer-only member, and fails when a
package resolves another version. Each check after the install has a case that
only it can fail: the lockfile scan (an npm nested override), the member cross-check (a
member pnpm does not list) and the bundled copy.

A limit of the bundled-copy check: the gate does not see a Meridian bundled one
level further down. The lockfile names what a dependency bundles, and not what the
bundled package carries inside. A dependency `A` that bundles `foo`, where `foo` carries
its own copy of Meridian, shows `A` with `bundledDependencies: [foo]` and nothing else,
so the gate passes it. The gate does not open tarballs: finding that copy would mean
reading the installed tree of each bundling dependency, whose layout differs by package
manager. When a consumer depends on a package with `bundledDependencies`, whoever cuts
the release looks at what it carries before the release report says the build used the
candidate everywhere: `npm pack --dry-run --json` in the dependency lists every file of
the tarball, bundled copies included (a plain `--dry-run` shows only `foo`), or look in
the `node_modules` of the packed tarball.

A consumer's own pnpm `overrides` entry in `pnpm-workspace.yaml` that forces another
version wins over the pin. The gate then fails, naming each package that resolved it.

A `pnpm-workspace.yaml` that is not in the consumer's root is not read by pnpm, so it is
not read by the gate either: its packages are not members, and the gate neither pins nor
checks them.

## Rules the workflow enforces

- **Only a version absent from the registry triggers the auto path.** Routine
  pushes skip publishing entirely; two racing bump pushes are serialized by a
  concurrency group, and the loser fails the already-published check.
- **Tag and package version must agree** on the manual-Release path. A release
  tagged `v1.6.0` whose manifest still says `1.5.2` fails before publish, not
  after.
- **A version already on the registry fails.** npm versions are immutable;
  bump instead.
- **Manual dispatch defaults to a dry run.** A non-dry manual publish
  additionally requires the matching `vX.Y.Z` tag to exist and point at the
  commit being built, so an untagged tree cannot reach the registry.

## When something ships broken

Fix forward first: bump the patch version and release again. `1.5.0` shipping with a broken exports map and
`1.5.1` correcting it is the precedent. npm allows unpublish only within 72 hours and it is rarely the right
call. Never move or delete a tag: `browser/<version>/` is rebuilt from the tags, and other sites pin those files.

When users are hurt before a fix can ship, roll back what they receive. `BAD` is the broken version and `GOOD` the
last good one, both without the `v`. These steps were written from the workflows and have not been rehearsed.

1. **The site.** Deploy the previous tag again:

   ```bash
   gh workflow run deploy-production.yml --repo efolusi/meridian --ref "v$GOOD"
   ```

   The run passes the same gates as a release deploy, so allow it the same time. The build publishes the
   `browser/<version>/` folder of every tag, so sites that pin `BAD` keep their files. Do not do this when the deploy
   itself failed on the versioned browser headers: the older `_headers` may be the bad one, and that message asks for
   a fix release the same day.
2. **npm: new installs.** Point `latest` back for the five lockstep packages. It needs an npm login with publish
   rights, because Trusted Publishing covers only the publish itself:

   ```bash
   for p in meridian meridian-tokens meridian-icons meridian-guard meridian-cli; do
     npm dist-tag add "@efolusi/$p@$GOOD" latest
   done
   ```
3. **npm: people who have it.** Mark the version, with what to do in the message:

   ```bash
   for p in meridian meridian-tokens meridian-icons meridian-guard meridian-cli; do
     npm deprecate "@efolusi/$p@$BAD" "Broken: <what>. Use $GOOD or the next patch."
   done
   ```

   `@efolusi/meridian-mcp` has its own version: include it only when it is the broken one.
4. **Check.** `curl -fsS https://meridian.efolusi.com/meridian-release.txt` prints the commit of `v$GOOD`
   (`git rev-parse "v$GOOD^{commit}"`), and `npm view @efolusi/meridian dist-tags.latest` prints `GOOD`.
5. **Say it, then fix forward.** Add a line at the top of the GitHub Release of `BAD` that names the problem and the
   version to use. The next patch release takes `latest` again and deploys the site; it is a new number, never `BAD`
   published a second time.
