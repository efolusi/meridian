# Style guide

The conventions that keep many hands producing one system. CONTRIBUTING.md says what to ship; this says how it must look. Reviewers block on violations; none of this is advisory.

## Files and naming

- Components: `PascalCase.jsx` + `PascalCase.d.ts` + `PascalCase.prompt.md` in `components/<group>/` (groups are lowercase). Every component appears in its group's `<group>.card.html`.
- Blocks, showcases, starters: `kebab-case` directories and files.
- Never name a local helper after a DS export (`Stat`, `Card`, `Divider`, …): the runtime namespace wins and silently replaces your local. Prefix locals: `KpiCard`, `AuthDivider`, `SectionRow`.
- One component per file. Compound parts live with their parent (`Toggle` + `ToggleGroup` in `Toggle.jsx`) and are exported from it.

## Props

- Variant axes: `variant` (visual style), `size` (scale), `tone` (semantic color). The values a component takes are the unions in its own `.d.ts`; this file holds no per-component list of them. Never `color` for a visual axis. A prop that names what the data is keeps that name: Toast `type`, Terminal line `type`, FileTile `kind`.
- Uncontrolled defaults: `defaultOpen`, `defaultValue`. Events: `onChange`, `onOpenChange`, `onX`. Booleans are bare (`open`, `disabled`), never `isOpen`.
- A numeric `size` is a documented exception: it means pixels; Spinner has no `size`. Do not add new dual-meaning props.
- Every prop appears in the `.d.ts` with JSDoc and `@default` where applicable. The registry generates docs from it; an undocumented prop is unfinished work.

## Styling

- Semantic tokens only: `var(--surface-card)`, never raw hex, never raw ramp values (`--sand-300`) in components. New values go into `tokens/` first.
- Type sizes from `--text-*`; spacing from `--space-*`; motion from `--dur-fast/base/slow` (a looping animation: `--dur-loop`, `--dur-loop-slow`) and the `--ease-*` curves (`standard`, `enter`, `exit`, `emphasised`), never a literal duration or curve (`scripts/check_motion.mjs`); nothing in product UI animates longer than 250ms.
- Radius follows the component role, not a fleet-wide forced shape: controls use `--radius-sm`, containers use `--radius-md/lg`, and pills/avatars may use `--radius-full`. A product may deliberately compose a different exported radius token; raw radii are not an exception.
- Semantic state colors come from success/warning/danger roles. Categorical data visualization may keep a reviewed categorical palette when color distinguishes series rather than status; document that exception beside the palette and never reuse it for state or action meaning.
- One `CSS` template string per component, injected via `injectEfCss(id, css)`, imported from `../runtime/runtime.jsx` with the other shared helpers (`mergeRefs`, `styleRef`, `cssPct`, `useIsoLayoutEffect`, `prefersReducedMotion`, `isElementOfType`, `safeHref` for a brand address). Class prefix `ef-<component>`.
- States: hover, press (scale 0.98, `--motion-press`), focus-visible ring, disabled (.45 opacity), and loading where the action is async.
- No new dependencies. React and the DS namespace are the entire import surface; icons come from the curated Lucide set in `assets/icons/`.

## Copy

Sentence case everywhere. Buttons are verbs ("Save changes", never "Submit"). Voice is we/you, warm and direct. No emoji in product UI. Errors say what happened and how to fix it.

## Accessibility

Keyboard path, visible `--focus-ring`, and correct ARIA per `guidelines/accessibility.md` are entry criteria, not polish. A component with a `role` must implement that role's full keyboard contract.

## Process

- API changes and new components start as an RFC issue (template in `.github/ISSUE_TEMPLATE/rfc.md`) before code.
- Component `.jsx` changes ship with a bundle recompile (see ARCHITECTURE.md § invariants).
- Before pushing: `npm run check` is green, and `site/_smoke.html` renders clean after demo changes.
- No legacy code: rename cleanly, with no alias. See [governance § Breaking changes](guidelines/governance.md#breaking-changes) and the [migration guide](guidelines/migration.md).
