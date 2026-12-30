import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// CI security contract for .github/workflows. The repository is public, so
// every job runs on GitHub-hosted runners; what may run where is a security
// boundary, so no workflow may name a self-hosted host.

const WORKFLOW_DIR = '.github/workflows'
const workflows = Object.fromEntries(
  readdirSync(WORKFLOW_DIR)
    .filter((name) => name.endsWith('.yml'))
    .map((name) => [name, readFileSync(`${WORKFLOW_DIR}/${name}`, 'utf8')]),
)

// Top-level `on:` block triggers, by name.
function triggers(src) {
  const block = src.match(/^on:\n((?: {2}.*\n|\n)+)/m)?.[1] ?? ''
  return [...block.matchAll(/^ {2}([a-z_]+):/gm)].map(([, name]) => name)
}

// Every job's runs-on value, keyed by job id.
function runsOn(src) {
  const jobs = src.slice(src.search(/^jobs:\n/m))
  const out = {}
  let job = null
  for (const line of jobs.split('\n')) {
    const id = line.match(/^ {2}([A-Za-z0-9_-]+):\s*$/)
    if (id) job = id[1]
    const ro = line.match(/^ {4}runs-on:\s*(.+)$/)
    if (ro && job) out[job] = ro[1].trim()
  }
  return out
}

// Evaluate a GitHub Actions `${{ }}` runs-on expression for one event context.
// Covers the operators the workflow uses: && || == != fromJSON and string
// literals, with the Actions rule that a missing property is null.
function evaluate(expr, github) {
  const inner = expr.match(/^\$\{\{\s*([\s\S]*?)\s*\}\}$/)?.[1]
  if (!inner) {
    // A string with embedded expressions: interpolate each one.
    return expr.replace(/\$\{\{[\s\S]*?\}\}/g, (part) => String(evaluate(part, github)))
  }
  const js = inner
    .replace(/fromJSON\(/g, 'JSON.parse(')
    .replace(/\bgithub((?:\.[A-Za-z_]+)+)/g, (_, chain) => `ctx.github${chain.replace(/\./g, '?.')}`)
    .replace(/==/g, '===')
    .replace(/!===/g, '!==')
  const format = (template, ...args) => template.replace(/\{(\d+)\}/g, (_, n) => String(args[n] ?? ''))
  return new Function('ctx', 'format', `return (${js}) ?? null`)(
    { github: { repository: 'efolusi/meridian', run_id: 1, ...github } },
    format,
  )
}

const SELF_HOSTED = /self-hosted|efolusi-(dev|prod)/

function isSelfHosted(value) {
  return SELF_HOSTED.test(Array.isArray(value) ? value.join(',') : String(value))
}

const PR_CONTEXTS = {
  fork: {
    event_name: 'pull_request',
    event: { pull_request: { number: 1, head: { repo: { full_name: 'stranger/meridian', fork: true } } } },
  },
  deletedForkHead: {
    event_name: 'pull_request',
    event: { pull_request: { number: 2, head: { repo: null } } },
  },
  sameRepo: {
    event_name: 'pull_request',
    event: { pull_request: { number: 3, head: { repo: { full_name: 'efolusi/meridian', fork: false } } } },
  },
  push: { event_name: 'push', event: {} },
}

describe('CI runner isolation', () => {
  it('no workflow uses pull_request_target or workflow_run', () => {
    for (const [name, src] of Object.entries(workflows)) {
      expect(triggers(src), name).not.toContain('pull_request_target')
      expect(triggers(src), name).not.toContain('workflow_run')
    }
  })

  it('routes fork pull requests to GitHub-hosted runners, never a self-hosted host', () => {
    for (const [name, src] of Object.entries(workflows)) {
      if (!triggers(src).includes('pull_request')) continue
      const jobs = runsOn(src)
      expect(Object.keys(jobs).length, name).toBeGreaterThan(0)
      for (const [job, expr] of Object.entries(jobs)) {
        for (const ctx of ['fork', 'deletedForkHead']) {
          const runner = evaluate(expr, PR_CONTEXTS[ctx])
          expect(isSelfHosted(runner), `${name} ${job} on ${ctx}: ${runner}`).toBe(false)
          expect(runner, `${name} ${job} on ${ctx}`).toMatch(/^ubuntu-/)
        }
      }
    }
  })

  it('runs checks on GitHub-hosted runners for every event', () => {
    const jobs = runsOn(workflows['checks.yml'])
    expect(Object.keys(jobs).sort()).toEqual(['audit', 'consumer', 'gates', 'next-fixture', 'regenerate', 'smoke', 'smoke-part'])
    for (const expr of Object.values(jobs)) {
      for (const ctx of ['sameRepo', 'push', 'fork']) {
        expect(evaluate(expr, PR_CONTEXTS[ctx])).toBe('ubuntu-24.04')
      }
    }
  })

  it('runs every job on GitHub-hosted runners', () => {
    const selfHosted = []
    for (const [name, src] of Object.entries(workflows)) {
      for (const [job, expr] of Object.entries(runsOn(src))) {
        if (isSelfHosted(expr)) selfHosted.push(`${name} ${job}`)
      }
    }
    expect(selfHosted).toEqual([])
    expect(Object.keys(workflows).sort()).toEqual(['checks.yml', 'deploy-production.yml', 'publish.yml', 'update-visual-baselines.yml'])
  })

  it('runs the docs site check in a smoke part of its own, with room for the width sweep', () => {
    const parts = jobOf(workflows['checks.yml'], 'smoke-part')
    const site = parts.split('\n      - ').filter((step) => step.includes("matrix.part == 'site'"))
    expect(site).toHaveLength(1)
    expect(site[0]).toContain('scripts/check_site_320.mjs')
    // The check takes about 7 minutes: twice that and more is left for a slow runner.
    expect(Number(parts.match(/timeout-minutes:\s*(\d+)/)[1])).toBeGreaterThanOrEqual(20)
  })

  it('does not leave a checkout token in .git/config for PR code to read', () => {
    const src = workflows['checks.yml']
    const checkouts = src.match(/uses: actions\/checkout@.*\n(?: {8}.*\n)*/g) ?? []
    expect(checkouts.length).toBe(7)
    for (const step of checkouts) expect(step).toContain('persist-credentials: false')
  })
})

describe('CI supply chain pinning', () => {
  it('pins every third-party action to a full commit SHA', () => {
    for (const [name, src] of Object.entries(workflows)) {
      for (const [, ref] of src.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) {
        if (ref.startsWith('./')) continue
        expect(ref, `${name}: ${ref}`).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/)
      }
    }
  })

  it('pins the Playwright container image by digest, matching the npm package', () => {
    const images = Object.entries(workflows).flatMap(([name, src]) =>
      [...src.matchAll(/PW_IMAGE:\s*(\S+)/g)].map(([, image]) => [name, image]),
    )
    expect(images.length).toBeGreaterThan(0)
    for (const [name, image] of images) {
      expect(image, name).toMatch(/^mcr\.microsoft\.com\/playwright:v([\d.]+)-noble@sha256:[0-9a-f]{64}$/)
      const version = image.match(/:v([\d.]+)-/)[1]
      expect(workflows[name], name).toContain(`playwright@${version}`)
    }
  })
})

// Every `run:` script body, with the workflow it came from.
function runScripts(src) {
  const out = []
  const lines = src.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(\s*)(?:- )?run:\s*(.*)$/)
    if (!m) continue
    if (m[2] && m[2] !== '|') { out.push(m[2]); continue }
    const body = []
    for (i++; i < lines.length && (lines[i].trim() === '' || lines[i].search(/\S/) > m[1].length); i++) {
      body.push(lines[i])
    }
    i--
    out.push(body.join('\n'))
  }
  return out
}

describe('publish workflow hardening', () => {
  const publish = workflows['publish.yml']

  it('never interpolates event or input data into shell scripts', () => {
    for (const [name, src] of Object.entries(workflows)) {
      for (const script of runScripts(src)) {
        expect(script, name).not.toMatch(/\$\{\{\s*(github\.event|inputs)\./)
        expect(script, name).not.toMatch(/\$\{\{\s*github\.(head_ref|event_name)/)
      }
    }
  })

  it('publishes with the one pinned npm, new enough for trusted publishing', () => {
    expect(publish).not.toMatch(/npm install -g npm@/)
    expect(publish).toContain('[[ "$actual" == "$expected" ]]')
    expect(publish).toContain(`expected="${JSON.parse(readFileSync('package.json', 'utf8')).packageManager.split('@')[1]}"`)
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
    const pinned = pkg.packageManager.split('@')[1]
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/)
    expect(pkg.engines.npm).toBe(pinned)
    const [major, minor, patch] = pinned.split('.').map(Number)
    // Trusted publishing (OIDC) needs npm 11.5.1 or newer.
    expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(11_005_001)
  })
})

// Body of one job in a workflow, up to the next job.
function jobOf(src, job) {
  const jobs = src.slice(src.search(/^jobs:\n/m))
  const start = jobs.indexOf(`\n  ${job}:\n`)
  if (start === -1) return null
  const body = jobs.slice(start)
  const next = body.slice(1).search(/\n {2}[A-Za-z0-9_-]+:\n/)
  return next === -1 ? body : body.slice(0, next + 1)
}

const withoutComments = (block) => (block ?? '').replace(/^\s*#.*\n/gm, '')

// A job's `permissions:` map; null when the job declares none. Every line under the key, up to the next key of the
// job, is read (comment and blank lines skipped, quotes dropped); a line that is not `scope: value` throws.
function jobPermissions(block) {
  const code = withoutComments(block)
  if (/\n {4}permissions: *\S/.test(code)) throw new Error('permissions is not a map')
  const key = '\n    permissions:\n'
  const start = code.indexOf(key)
  if (start === -1) return null
  const permissions = {}
  for (const line of code.slice(start + key.length).split('\n')) {
    if (line.trim() === '') continue
    if (/^ {0,4}\S/.test(line)) break
    const m = line.match(/^ {6}([a-z-]+): (["']?)([a-z]+)\2(?: +#.*)?$/)
    if (!m) throw new Error(`cannot read the permission line: ${line}`)
    permissions[m[1]] = m[3]
  }
  return permissions
}

describe('the jobs that only a pull request runs', () => {
  const checks = workflows['checks.yml']

  it('regenerate offers a patch after a red gates job, with the read-only token and no way to write back', () => {
    const job = jobOf(checks, 'regenerate')
    const code = withoutComments(job)
    expect(code).toMatch(/\n {4}needs: gates\n/)
    expect(code).toContain("if: ${{ failure() && github.event_name == 'pull_request' }}")
    // No permissions of its own: the workflow's contents: read holds.
    expect(jobPermissions(job)).toBeNull()
    expect(code).not.toMatch(/\bsecrets\b|github\.token|GITHUB_TOKEN|git (push|commit)|\bgh /)
    expect(code).toContain('node scripts/check_all.mjs --generate')
    expect(code).toContain('name: regenerated.patch')
    expect(Number(code.match(/retention-days: (\d+)/)[1])).toBeLessThanOrEqual(7)
  })

  it('consumer builds the public consumer on a version change, with the read-only token and no secret', () => {
    const job = jobOf(checks, 'consumer')
    const code = withoutComments(job)
    expect(jobPermissions(job)).toBeNull()
    expect(code).not.toMatch(/\bsecrets\b|github\.token|GITHUB_TOKEN/)
    expect(code).toContain('repository: efolusi/efolusi')
    expect(code).toContain('node scripts/check_consumer_build.mjs --consumer consumer')
  })
})

describe('publish keeps third-party code and publish rights in separate jobs', () => {
  const publish = workflows['publish.yml']
  const build = jobOf(publish, 'build')
  const pub = jobOf(publish, 'publish')
  const release = jobOf(publish, 'release')
  const deploy = jobOf(publish, 'deploy')

  it('has decide, build, publish, read-back, release and deploy jobs chained by needs', () => {
    expect(Object.keys(runsOn(publish))).toEqual(['decide', 'build', 'publish', 'read-back', 'release', 'deploy'])
    expect(build).toMatch(/\n {4}needs: decide\n/)
    expect(pub).toMatch(/\n {4}needs: build\n/)
    expect(jobOf(publish, 'read-back')).toMatch(/\n {4}needs: publish\n/)
    expect(release).toMatch(/\n {4}needs: \[build, publish, read-back\]\n/)
    expect(deploy).toMatch(/\n {4}needs: \[build, release\]\n/)
  })

  it('starts the production deploy from a job that can only start workflows', () => {
    expect(jobPermissions(deploy)).toEqual({ actions: 'write' })
    expect(withoutComments(deploy)).not.toMatch(/actions\/checkout|npm /)
  })

  it('builds and verifies with read-only rights and no publish identity', () => {
    expect(jobPermissions(build)).toEqual({ contents: 'read', actions: 'read' })
    expect(build).not.toMatch(/\n {4}environment:/)
    const code = withoutComments(build)
    expect(code).toContain('npm ci --no-audit --no-fund')
    expect(code).toContain('npm run check')
    expect(code).toMatch(/npm pack "\.\/\$d" --pack-destination/)
    expect(code).toContain('sha256sum')
    expect(code).toMatch(/uses: actions\/upload-artifact@[0-9a-f]{40}/)
    expect(build.match(/uses: actions\/checkout@.*\n(?: {8}.*\n)*/)?.[0]).toContain('persist-credentials: false')
  })

  it('publishes only the verified tarballs, holding id-token and nothing else', () => {
    expect(jobPermissions(pub)).toEqual({ 'id-token': 'write' })
    expect(pub).toMatch(/\n {4}environment: npm-publish\n/)
    const code = withoutComments(pub)
    // No repository or dependency code runs where the OIDC token can be minted.
    expect(code).not.toMatch(/actions\/checkout@/)
    expect(code).not.toMatch(/\bnpm (ci|run)\b/)
    expect(code).not.toMatch(/\bnode scripts\//)
    expect(code).toMatch(/uses: actions\/download-artifact@[0-9a-f]{40}/)
    expect(code).toContain('sha256sum --check --strict')
    expect(code).toContain('npm publish "./$file" --access public --provenance')
    // A dry-run dispatch never enters the npm-publish environment.
    expect(pub).toContain("if: github.event_name != 'workflow_dispatch' || inputs.dry_run == false")
  })

  // What the read-back job must not hold. It reads the registry with no credential, so a later edit that gives it
  // a secret, an environment, a token scope or dependency code would sit beside the publish identity's trust level.
  const readBackViolations = (block) => {
    const code = withoutComments(block)
    const found = []
    try {
      if (JSON.stringify(jobPermissions(block)) !== JSON.stringify({ contents: 'read' })) found.push('permissions')
    } catch {
      found.push('permissions')
    }
    if (/\n {4}environment:/.test(code)) found.push('environment')
    if (/\bsecrets\b/.test(code)) found.push('secrets')
    if (/\b(npm (ci|install|i|run|exec)|npx)\b/.test(code)) found.push('npm ci/run')
    if (/id-token/.test(code)) found.push('id-token')
    return found
  }

  it('read-back reads the registry with contents: read, no environment, no secret, no dependency code and no id-token', () => {
    const readBack = jobOf(publish, 'read-back')
    expect(jobPermissions(readBack)).toEqual({ contents: 'read' })
    expect(readBack).not.toMatch(/\n {4}environment:/)
    expect(readBackViolations(readBack)).toEqual([])
  })

  it('read-back rules go red against a mutant of the workflow text', () => {
    const readBack = jobOf(publish, 'read-back')
    const mutate = (from, to) => {
      expect(readBack).toContain(from)
      return readBack.replace(from, to)
    }
    const perms = '    permissions:\n      contents: read\n'
    const step = '        run: node scripts/wait_for_registry.mjs'
    const mutants = {
      'an environment': [mutate(perms, `    environment: npm-publish\n${perms}`), 'environment'],
      'a second permission': [mutate(perms, `${perms}      actions: write\n`), 'permissions'],
      'a permission after a comment': [mutate(perms, `${perms}      # note\n      actions: write\n`), 'permissions'],
      'a permission after a blank line': [mutate(perms, `${perms}\n      actions: write\n`), 'permissions'],
      'a quoted permission': [mutate(perms, `${perms}      actions: "write"\n`), 'permissions'],
      'write instead of read': [mutate(perms, '    permissions:\n      contents: write\n'), 'permissions'],
      'no permissions map': [mutate(perms, ''), 'permissions'],
      'write-all on one line': [mutate(perms, '    permissions: write-all\n'), 'permissions'],
      'id-token': [mutate(perms, `${perms}      id-token: write\n`), 'id-token'],
      'a secret': [mutate(step, `        env:\n          T: \${{ secrets.NPM_TOKEN }}\n${step}`), 'secrets'],
      'a secret by index': [mutate(step, `        env:\n          T: \${{ secrets['X'] }}\n${step}`), 'secrets'],
      'all secrets': [mutate(step, `        env:\n          T: \${{ toJSON(secrets) }}\n${step}`), 'secrets'],
      'npm ci': [mutate(step, `        run: npm ci\n      - name: x\n${step}`), 'npm ci/run'],
      'npm install': [mutate(step, `        run: npm install\n      - name: x\n${step}`), 'npm ci/run'],
      'npm run': [mutate(step, `        run: npm run build\n      - name: x\n${step}`), 'npm ci/run'],
      'npm exec': [mutate(step, `        run: npm exec foo\n      - name: x\n${step}`), 'npm ci/run'],
      npx: [mutate(step, `        run: npx foo\n      - name: x\n${step}`), 'npm ci/run'],
    }
    for (const [name, [text, rule]] of Object.entries(mutants)) {
      expect(readBackViolations(text), name).toContain(rule)
    }
  })

  it('tags and cuts the Release in its own job, the only one with a write token', () => {
    expect(jobPermissions(release)).toEqual({ contents: 'write' })
    const code = withoutComments(release)
    expect(code).not.toMatch(/\bnpm (ci|run|publish)\b/)
    expect(code).not.toMatch(/\bgit push\b/)
    expect(code).toContain('gh release create "v$PKG" --target "$GITHUB_SHA"')
    expect(release.match(/uses: actions\/checkout@.*\n(?: {8}.*\n)*/)?.[0]).toContain('persist-credentials: false')
  })

  it('grants id-token: write to that one job only, never workflow-wide', () => {
    for (const [name, src] of Object.entries(workflows)) {
      for (const job of Object.keys(runsOn(src))) {
        if (jobPermissions(jobOf(src, job))?.['id-token'] === 'write') {
          expect(`${name} ${job}`).toBe('publish.yml publish')
        }
      }
      const top = src.match(/^permissions:\n((?: {2}.*\n)+)/m)?.[1] ?? ''
      expect(top, name).not.toMatch(/id-token|: write/)
    }
  })
})

describe('CI queue hygiene on the shared runner', () => {
  const checks = workflows['checks.yml']
  const group = checks.match(/^concurrency:\n {2}group: (.+)\n {2}cancel-in-progress: (.+)$/m)

  it('cancels superseded runs of the same pull request only', () => {
    expect(group).not.toBeNull()
    const [, groupExpr, cancelExpr] = group
    const g = (ctx) => evaluate(groupExpr, ctx)
    const pushA = { ...PR_CONTEXTS.push, run_id: 101 }
    const pushB = { ...PR_CONTEXTS.push, run_id: 102 }
    expect(g(PR_CONTEXTS.fork)).toBe('checks-pr-1')
    expect(g(PR_CONTEXTS.sameRepo)).toBe('checks-pr-3')
    // A queued push run must never be replaced: prod deploy and publish wait
    // for the checks run at their exact SHA.
    expect(g(pushA)).not.toBe(g(pushB))
    expect(evaluate(cancelExpr, PR_CONTEXTS.sameRepo)).toBe(true)
    expect(evaluate(cancelExpr, pushA)).toBe(false)
  })

  it('bounds every job with a timeout', () => {
    for (const [name, src] of Object.entries(workflows)) {
      for (const job of Object.keys(runsOn(src))) {
        expect(jobOf(src, job), `${name} ${job}`).toMatch(/\n {4}timeout-minutes: \d+\n/)
      }
    }
  })
})

describe('one gate list', () => {
  // Body of one job in a workflow, up to the next job.
  function jobBlock(src, job) {
    const body = src.slice(src.indexOf(`\n  ${job}:\n`))
    const next = body.slice(1).search(/\n {2}[A-Za-z0-9_-]+:\n/)
    return next === -1 ? body : body.slice(0, next + 1)
  }

  it('PR checks run the same npm run check that publish and the deploys run', () => {
    const gates = jobBlock(workflows['checks.yml'], 'gates')
    expect(gates).toMatch(/\n\s+run: npm run check\n/)
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.check).toBe('node scripts/check_all.mjs')
    for (const name of ['publish.yml', 'deploy-production.yml']) {
      expect(workflows[name], name).toMatch(/\bnpm run check\b/)
    }
  })

  it('does not hand-pick gates beside it, where the two lists would drift', () => {
    const gates = jobBlock(workflows['checks.yml'], 'gates').replace(/^\s*#.*\n/gm, '')
    expect(gates).not.toMatch(/scripts\/(check_|build_|sync_)/)
    expect(gates).not.toMatch(/git diff --exit-code/)
  })
})

// zizmor cache-poisoning and artipacked (2026-11-23): setup-node v5 turns the npm cache
// on by itself because package.json names a packageManager. A release or deploy job must
// not restore a cache another run wrote, and a checkout keeps its token only when a later
// step pushes with it.
describe('release and deploy jobs use no package cache and keep no token they do not need', () => {
  const steps = (src, action) => src.split(/\n(?= {6}- )/).filter((s) => s.includes(`uses: ${action}@`))

  for (const name of ['publish.yml', 'deploy-production.yml']) {
    it(`${name}: every setup-node turns the package cache off`, () => {
      const found = steps(workflows[name], 'actions/setup-node')
      expect(found.length).toBeGreaterThan(0)
      for (const s of found) expect(s, s).toMatch(/package-manager-cache: false/)
    })

    it(`${name}: every checkout drops its token`, () => {
      for (const s of steps(workflows[name], 'actions/checkout')) expect(s, s).toMatch(/persist-credentials: false/)
    })
  }

  it('update-visual-baselines.yml keeps the token only because it pushes the baseline branch', () => {
    const src = workflows['update-visual-baselines.yml']
    expect(src).toMatch(/git push origin "\$BRANCH"/)
    expect(src).toMatch(/zizmor: ignore\[artipacked\]/)
  })
})
