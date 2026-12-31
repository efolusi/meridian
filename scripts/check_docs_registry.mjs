#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const source = fs.readFileSync(path.join(ROOT, 'site', 'registry.js'), 'utf8')
const marker = 'GROUPS = '
const start = source.indexOf(marker)
if (start < 0) throw new Error('site/registry.js does not export GROUPS')

const groups = JSON.parse(source.slice(start + marker.length, source.lastIndexOf(';')))
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '_ds_manifest.json'), 'utf8'))
const exports = new Set(manifest.components.map((component) => component.name))
const demoNames = new Set()
for (const file of fs.readdirSync(path.join(ROOT, 'site', 'examples'))) {
  if (!file.endsWith('.jsx')) continue
  const demoSource = fs.readFileSync(path.join(ROOT, 'site', 'examples', file), 'utf8')
  for (const match of demoSource.matchAll(/^\/\/ @demo (\S+)/gm)) demoNames.add(match[1])
}
const seen = new Set()
const errors = []

for (const group of groups) {
  const card = path.resolve(ROOT, 'site', group.card)
  if (!fs.existsSync(card)) errors.push(`${group.id}: missing card ${group.card}`)
  for (const item of group.items) {
    if (seen.has(item.name)) errors.push(`${item.name}: duplicate docs entry`)
    seen.add(item.name)
    if (!exports.has(item.name)) errors.push(`${item.name}: not exported by _ds_manifest.json`)
    if (!demoNames.has(item.name)) errors.push(`${item.name}: missing matching // @demo marker`)
    if (/…$|\.\.\.$/.test(item.desc || '')) errors.push(`${item.name}: description is visibly truncated`)
    const propNames = new Set()
    for (const prop of item.props || []) {
      if (propNames.has(prop.n)) errors.push(`${item.name}: duplicate documented prop ${prop.n}`)
      propNames.add(prop.n)
    }
  }
}

// A component file with no catalogue entry is missing from the docs and from every count made from them. These two have
// none today: Chart.jsx exports only parts of a Recharts chart and no `Chart`, and Portal draws nothing of its own.
const NOT_IN_CATALOGUE = new Set(['components/data/Chart.jsx', 'components/overlay/Portal.jsx'])
const documented = new Set(manifest.components.filter((component) => seen.has(component.name)).map((component) => component.sourcePath))
for (const group of fs.readdirSync(path.join(ROOT, 'components'))) {
  if (group === 'runtime') continue
  for (const file of fs.readdirSync(path.join(ROOT, 'components', group)).filter((name) => name.endsWith('.jsx'))) {
    const source = `components/${group}/${file}`
    if (NOT_IN_CATALOGUE.has(source) === documented.has(source))
      errors.push(documented.has(source) ? `${source}: is in the catalogue now, take it out of NOT_IN_CATALOGUE` : `${source}: has no entry in the docs catalogue`)
  }
}

if (errors.length) {
  console.error(`docs registry drift:\n${errors.map((error) => `  - ${error}`).join('\n')}`)
  process.exit(1)
}

console.log(`docs registry: ${groups.length} groups, ${seen.size} exported component entries`)
