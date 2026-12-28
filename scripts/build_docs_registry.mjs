#!/usr/bin/env node
/** Keep the docs component catalogue aligned to the install registry. */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const ROOT = new URL('..', import.meta.url).pathname
const docsPath = path.join(ROOT, 'site/registry.js')
const source = fs.readFileSync(docsPath, 'utf8')
const groups = JSON.parse(source.slice(source.indexOf('['), source.lastIndexOf(';')))
const install = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'))
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '_ds_manifest.json'), 'utf8'))
const iconCount = fs.readdirSync(path.join(ROOT, 'assets/icons')).filter(name => name.endsWith('.svg')).length

// Descriptions are editorial, but these entries describe contracts that have
// changed or were truncated by the old prompt importer. Keep the corrections
// beside the generator so a rebuild cannot silently resurrect stale copy.
// These take their description from the first line of the component's own prompt file, the one place it is written.
const DESCRIPTION_FROM_PROMPT = new Set(['SegmentedControl'])

const DESCRIPTION_OVERRIDES = {
  ButtonGroup: 'Attaches adjacent buttons into one segment with shared borders and squared inner corners. Use it for tightly related actions of equal rank.',
  InputGroup: 'Composable bordered control row with explicit input, textarea, addon, text, and button parts.',
  NativeSelect: 'Browser-native select with Meridian sizing, mobile picker behavior, option, and optgroup parts.',
  Select: 'Composable custom select with controlled state, anchored content, groups, labels, separators, and keyboard navigation.',
  Avatar: 'Composable avatar with explicit image, fallback, badge, group, and group-count parts in three named sizes.',
  Badge: 'Compact status, category, or link label with eleven typed variants (including accent and warning) and explicit child composition.',
  Progress: 'Accessible 8px progress bar for usage meters and multi-step flows: determinate, complete or indeterminate.',
  LanguageSwitch: 'The language switch: one short code per language, each a link to the same page in that language with hreflang and lang; the current language is marked and is not a link. 44px targets at a coarse pointer.',
  SiteHeader: 'Marketing header: skip link, brand, primary links, the header tools from data (language, theme, GitHub, an account action, one primary action), and a phone menu at each site\'s own fold (859px by default; another live fold from site-header-folds/) that lies over the page.',
  SiteFooter: 'Marketing footer: brand and tagline, social icons, link columns, and a bottom row with the copyright (the year is computed at render), the legal links, and a language switch.',
  Card: 'Composable surface with header, title, description, action, content, and footer parts; supports compact, elevated, and interactive treatments.',
  Separator: 'Unlabelled horizontal or vertical dividing rule with optional decorative semantics and no built-in spacing.',
  Menubar: 'Desktop-style composable menu bar with controlled state, keyboard navigation, groups, choices, shortcuts, separators, and nested submenus.',
  Pagination: 'Composable semantic pager with explicit content, items, links, previous and next controls, and ellipsis.',
  Tabs: 'Controlled or uncontrolled tabs with composable list, trigger, and content parts, plus horizontal and vertical orientation.',
  Alert: 'Composable inline notice with explicit icon, title, description, and action parts; use the danger variant for failures.',
  Skeleton: 'Native div loading placeholder with ref forwarding; compose repeated placeholders and set dimensions through native attributes and styles.',
  Table: 'Sortable, selectable data table with sticky headers, loading and empty states, plus composable semantic table parts.',
  Marker: 'Composable compact status note, system event, bordered row, or labelled separator with icon and content parts.',
  Player: 'Audio player with a seekable waveform, skip, play, mute, keyboard controls, tabular timestamps, and an imperative jumpTo ref for transcripts.',
  PromptSteps: 'Keyboard-first inline question wizard with numbered choices, arrow navigation, confirmation, dismissal, back navigation, and an optional freeform choice.',
  RichComposer: 'Composer with atomic @-mention chips and /-commands, grouped filtering, keyboard selection, and structured submit output.',
  SelectionQuote: 'Select-to-quote affordance with a viewport-aware floating toolbar that flips and clamps around the selected text.',
  Transcript: 'Time-synced transcript with an active row, optional word timing, automatic centering, and timestamp controls that can drive a player.',
  WebPreview: 'Responsive browser preview with a draft address bar, reload, desktop/tablet/mobile widths, and a collapsible console.',
  Console: 'Streaming log viewer with level styling, timestamps, collapsible stack traces, live-edge following, and a jump-to-latest control.',
  Exception: 'Runtime-error card with an error type, message, collapsible frames, internal-frame treatment, and an optional source excerpt.',
  Icon: `Renders one of the ${iconCount} curated Lucide-derived icons from assets/icons/, inheriting currentColor.`,
}

const componentItems = install.items.filter(item => item.type === 'registry:ui')
// An item is found by the source file of its component. Icon ships a copy of its
// source under registry/, so the .d.ts path (components/icons/Icon.d.ts) names the
// source too: without it Icon was documented with no props at all.
const itemBySource = new Map(componentItems.flatMap(item => [
  [item.files.find(file => file.path.endsWith('.jsx'))?.path, item],
  ...item.files.filter(file => file.path.endsWith('.d.ts')).map(file => [file.path.replace(/\.d\.ts$/, '.jsx'), item]),
]))
const manifestByName = new Map(manifest.components.map(component => [component.name, component]))
const demoNames = new Set()
for (const file of fs.readdirSync(path.join(ROOT, 'site/examples')).filter(name => name.endsWith('.jsx'))) {
  const text = fs.readFileSync(path.join(ROOT, 'site/examples', file), 'utf8')
  for (const match of text.matchAll(/^\/\/ @demo\s+(\S+)/gm)) demoNames.add(match[1])
}

function propsOf(members, source, previous) {
  const oldByName = new Map((previous.props || []).map(prop => [prop.n, prop]))
  return members.flatMap(member => {
    if (!ts.isPropertySignature(member) || !member.name || !member.type) return []
    const propName = member.name.getText(source).replace(/^['"]|['"]$/g, '')
    const jsdoc = ts.getJSDocCommentsAndTags(member)
      .map(node => node.getText(source).replace(/^\/\*\*|\*\/$/g, '').replace(/^\s*\*\s?/gm, '').trim())
      .join('\n')
    const defaultMatch = jsdoc.match(/@default\s+([^\n]+)/)
    const description = jsdoc.replace(/\s*@default\s+[^\n]+/, '').trim()
    const old = oldByName.get(propName)
    return [{
      n: propName,
      t: member.type.getText(source),
      req: !member.questionToken,
      d: description || old?.d || '',
      def: defaultMatch?.[1]?.trim() || old?.def || null,
    }]
  })
}

/**
 * A component with no `<Name>Props` interface (Dialog, Sheet, InputGroup,
 * Empty, MessageScroller) is documented by the props type of its own exported
 * declaration: the parameter of `export declare function Name(props: X)` or the
 * first type argument of `ForwardRefExoticComponent<X & RefAttributes<...>>`.
 * A local interface or alias is read for its members; any other type is listed as
 * what the component extends. The docs never keep a hand-written table for it.
 */
function rootProps(source, name, previous) {
  let root
  for (const node of source.statements) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) root = node.parameters[0]?.type
    if (ts.isVariableStatement(node)) {
      for (const declared of node.declarationList.declarations) {
        if (declared.name.getText(source) === name && declared.type && ts.isTypeReferenceNode(declared.type)) root = declared.type.typeArguments?.[0]
      }
    }
  }
  if (!root) return previous
  const members = []
  const inherited = []
  const local = type => source.statements.find(node =>
    (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name.text === type)
  const collect = type => {
    if (ts.isTypeLiteralNode(type)) members.push(...type.members)
    else if (ts.isIntersectionTypeNode(type)) type.types.forEach(collect)
    else if (ts.isParenthesizedTypeNode(type)) collect(type.type)
    else if (/RefAttributes\b/.test(type.getText(source))) return
    else if (ts.isTypeReferenceNode(type) && local(type.typeName.getText(source))) {
      const declaration = local(type.typeName.getText(source))
      if (ts.isInterfaceDeclaration(declaration)) {
        members.push(...declaration.members)
        for (const clause of declaration.heritageClauses || []) inherited.push(...clause.types.map(entry => entry.getText(source)))
      } else collect(declaration.type)
    } else inherited.push(type.getText(source))
  }
  collect(root)
  return { ext: inherited.join(' & ') || null, props: propsOf(members, source, previous) }
}

function interfaceProps(file, name, previous = { ext: null, props: [] }) {
  if (!file || !fs.existsSync(file)) return { ext: null, props: [] }
  const text = fs.readFileSync(file, 'utf8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const propsName = `${name}Props`
  const declaration = source.statements.find(node =>
    (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name.text === propsName)
  if (!declaration) return rootProps(source, name, previous)

  const members = []
  const inherited = []
  if (ts.isInterfaceDeclaration(declaration)) {
    members.push(...declaration.members)
    for (const clause of declaration.heritageClauses || []) {
      inherited.push(...clause.types.map(type => type.getText(source)))
    }
  } else if (ts.isTypeLiteralNode(declaration.type)) {
    members.push(...declaration.type.members)
  } else if (ts.isIntersectionTypeNode(declaration.type)) {
    for (const type of declaration.type.types) {
      if (ts.isTypeLiteralNode(type)) members.push(...type.members)
      else inherited.push(type.getText(source))
    }
  } else {
    inherited.push(declaration.type.getText(source))
  }

  const props = propsOf(members, source, previous)
  return { ext: inherited.join(' & ') || null, props }
}

for (const group of groups) {
  group.items = group.items.filter(item => !manifestByName.has(item.name) || demoNames.has(item.name))
  for (const doc of group.items) {
    const component = manifestByName.get(doc.name)
    const item = component && itemBySource.get(component.sourcePath)
    const dtsEntry = item?.files?.find(file => file.path.endsWith('.d.ts'))
    const typed = interfaceProps(dtsEntry && path.join(ROOT, dtsEntry.path), doc.name, doc)
    doc.ext = typed.ext
    doc.props = typed.props
    if (DESCRIPTION_OVERRIDES[doc.name]) doc.desc = DESCRIPTION_OVERRIDES[doc.name]
    if (DESCRIPTION_FROM_PROMPT.has(doc.name)) {
      const promptFile = path.join(ROOT, component.sourcePath.replace(/\.jsx$/, '.prompt.md'))
      doc.desc = fs.readFileSync(promptFile, 'utf8').split('\n')[0].trim()
    }
  }
}

const existing = new Set(groups.flatMap(group => group.items.map(item => item.name)))
for (const name of [...demoNames].sort()) {
  const component = manifestByName.get(name)
  if (!component) continue
  if (existing.has(name)) continue
  const item = itemBySource.get(component.sourcePath)
  if (!item) throw new Error(`No install registry item for ${name} (${component.sourcePath})`)
  const groupId = item.categories?.[0]
  const group = groups.find(candidate => candidate.id === groupId)
  if (!group) throw new Error(`No docs group for registry category ${groupId}`)
  const dtsEntry = item.files?.find(file => file.path.endsWith('.d.ts'))
  const typed = interfaceProps(dtsEntry && path.join(ROOT, dtsEntry.path), name)
  group.items.push({ name, desc: item.description, ext: typed.ext, props: typed.props })
  group.items.sort((a, b) => a.name.localeCompare(b.name))
}

fs.writeFileSync(docsPath, `export const GROUPS = ${JSON.stringify(groups)};\n`)
process.stdout.write(`site/registry.js: ${existing.size + [...demoNames].filter(name => manifestByName.has(name) && !existing.has(name)).length} documented components across ${groups.length} groups\n`)
