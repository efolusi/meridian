// MD259: follow-ups of the MD252 and MD230 reads. The browser checks themselves need Chromium, so these tests read what they can
// read without it: the exact form of the row-wrap assertion, the widths it runs at, the CI step name, the DonutChart wording, and
// (against real git) the release rule for the MCP package.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { mcpReleaseProblem } from '../scripts/check_mcp_release.mjs';

const script = readFileSync('scripts/check_actions_wrap.mjs', 'utf8');
const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');
const site320 = readFileSync('scripts/check_site_320.mjs', 'utf8');

// The row-wrap block of the script: from the `rowWrap` condition to the end of the `rows === 1` assertion.
const rowWrapBlock = (src) => {
  const start = src.indexOf('if (spec.rowWrap && width >= spec.rowWrap)');
  const end = src.indexOf('if (spec.parts)', start);
  return start < 0 || end < 0 ? '' : src.slice(start, end);
};
// What the block must say, in the form a mutant cannot keep: the first argument of each `check` is exactly the comparison.
const rowWrapPinned = (src) => {
  const block = rowWrapBlock(src);
  return /check\(\s*rows > 1,/.test(block) && /check\(\s*rows === 1,/.test(block);
};

describe('the docs-site width sweep covers the band that scrolled on Charts (MD250, pinned in MD259)', () => {
  // MD250 was fixed in 2.9.5 and the sweep went in with it: this pins the band so a later edit of the list cannot drop it.
  const widths = (() => {
    const m = site320.match(/const SWEEP_WIDTHS = \[([^\]]*)\]/);
    return m ? m[1].split(',').map((n) => Number(n.trim())) : [];
  })();

  it('runs the edges of the band, 901 and 977, and 978 above it', () => {
    for (const w of [901, 977, 978]) expect(widths).toContain(w);
  });

  it('runs at least three widths inside the band', () => {
    expect(widths.filter((w) => w > 901 && w < 977).length).toBeGreaterThanOrEqual(3);
  });

  it('sweeps the Charts page', () => {
    expect(site320).toMatch(/PAGES = \[[^\]]*'Charts'/);
  });
});

describe('the row-wrap assertion of the browser check cannot be mutated quietly (MD259)', () => {
  it('asks for more than one row when the buttons do not fit, and exactly one row when they do', () => {
    expect(rowWrapPinned(script)).toBe(true);
  });

  it.each([
    ['rows > 0', 'rows > 1,'],
    ['rows >= 1', 'rows > 1,'],
    ['rows >= 1', 'rows === 1,'],
    ['rows > 0', 'rows === 1,'],
  ])('the pin rejects the mutant %s in place of %s', (mutant, original) => {
    const block = rowWrapBlock(script);
    expect(block).toContain(original);
    const mutated = script.replace(block, block.replace(original, `${mutant},`));
    expect(mutated).not.toBe(script);
    expect(rowWrapPinned(mutated)).toBe(false);
  });
});

describe('the row-wrap assertion runs between 480 and 559px as well (MD259)', () => {
  const widths = (() => {
    const m = script.match(/const ROW_WRAP_WIDTHS = \[([^\]]*)\]/);
    return m ? m[1].split(',').map((n) => Number(n.trim())) : [];
  })();

  it('has a width list of its own for the scenes that set rowWrap', () => {
    expect(widths.length).toBeGreaterThan(0);
  });

  it('holds a width from 480 up to 559, the band the 320, 560 and 1280 runs skip', () => {
    expect(widths.some((w) => w >= 480 && w <= 559)).toBe(true);
  });

  it('keeps 320, 560 and 1280', () => {
    for (const w of [320, 560, 1280]) expect(widths).toContain(w);
  });

  it('is the list that the Dialog footer and the panel footers run at', () => {
    expect(script).toMatch(/dialog: \{[^}]*widths: ROW_WRAP_WIDTHS/);
    expect(script).toMatch(/const panelFooter = [^;]*widths: ROW_WRAP_WIDTHS/);
  });
});

describe('the smoke step that runs the actions-wrap check has a short name (MD259)', () => {
  const lines = workflow.split('\n');
  // The step by its run line, then up past its own keys (if, id) to its name, so a new key cannot shift what is read.
  const run = lines.findIndex((line) => line.includes('scripts/check_actions_wrap.mjs'));
  let at = run;
  while (!lines[at - 1].trim().startsWith('- name:')) at -= 1;
  const name = lines[at - 1].replace(/^\s*- name:\s*/, '');

  it('is under 130 characters (it was 272)', () => {
    expect(name.length).toBeLessThan(130);
  });

  it('keeps the list of containers in a comment right above the step, so the list is still read', () => {
    const comment = [];
    for (let i = at - 2; lines[i].trim().startsWith('#'); i -= 1) comment.unshift(lines[i]);
    const text = comment.join(' ');
    for (const word of [
      'Confirmation',
      'ToolCall',
      'Item',
      'AlertDialog',
      'Questionnaire',
      'Hero',
      'Dialog',
      'Drawer',
      'Sheet',
      'Card',
      'SiteHeader',
      'Banner',
      'Toast',
      'FeatureCard',
      'DonutChart',
    ])
      expect(text).toContain(word);
  });
});

describe('the DonutChart prompt says where the legend wraps (MD259)', () => {
  const prompt = readFileSync('components/data/DonutChart.prompt.md', 'utf8');

  it('does not say 40 characters: measured in Chromium, a 400px column wraps the legend from about 29 characters', () => {
    expect(prompt).not.toContain('about 40 characters');
    expect(prompt).toMatch(/about 2\d to 3\d characters/);
  });

  it('is the same sentence in llms-full.txt (generated)', () => {
    const full = readFileSync('llms-full.txt', 'utf8');
    expect(full).not.toContain('about 40 characters');
    expect(full).toContain(prompt.match(/a label of about [^.]*\./)[0]);
  });
});

describe('the MCP release rule sees edits that are not committed yet (MD259)', () => {
  const roots = [];
  afterAll(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
  const run = (cwd, ...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim();
  const released = () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'mcp-uncommitted-'));
    roots.push(dir);
    run(dir, 'init', '-q', '-b', 'main');
    mkdirSync(path.join(dir, 'mcp'));
    writeFileSync(path.join(dir, 'mcp/package.json'), JSON.stringify({ version: '0.1.5' }, null, 2) + '\n');
    writeFileSync(path.join(dir, 'mcp/server.mjs'), 'one\n');
    run(dir, 'add', '-A');
    run(dir, 'commit', '-q', '-m', 'mcp 0.1.5');
    return dir;
  };
  const check = (dir) => mcpReleaseProblem((...args) => run(dir, ...args));

  it('passes a clean tree', () => {
    expect(check(released()).ok).toBe(true);
  });

  it('fails an edit to a tracked file under mcp/ that is not committed, and names the file', () => {
    const dir = released();
    writeFileSync(path.join(dir, 'mcp/server.mjs'), 'two\n');
    const result = check(dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/server.mjs');
  });

  it('fails a new file under mcp/ that is not committed', () => {
    const dir = released();
    writeFileSync(path.join(dir, 'mcp/extra.mjs'), 'new\n');
    const result = check(dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/extra.mjs');
  });

  it('ignores an untracked file that .gitignore covers (mcp/node_modules)', () => {
    const dir = released();
    writeFileSync(path.join(dir, '.gitignore'), 'mcp/node_modules/\n');
    run(dir, 'add', '-A');
    run(dir, 'commit', '-q', '-m', 'ignore');
    mkdirSync(path.join(dir, 'mcp/node_modules'));
    writeFileSync(path.join(dir, 'mcp/node_modules/x.js'), 'dep\n');
    expect(check(dir).ok).toBe(true);
  });
});
