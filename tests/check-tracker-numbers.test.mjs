import { describe, expect, it } from 'vitest';
import { findNumbers, overKnown } from '../scripts/check_tracker_numbers.mjs';

// A number of a private work list means nothing to a reader of this repository: none in the site, the docs or a source comment.
const N = ['M', 'D', '12'].join(''); // built here, so this file does not carry one in a comment
const nums = (source, file) => findNumbers(source, file).map((f) => `${f.line}:${f.number}`);

describe('scripts/check_tracker_numbers.mjs', () => {
  it('finds a number anywhere in a site file and in a Markdown file', () => {
    expect(nums(`<p>Fixed (${N}).</p>`, 'site/Docs.dc.html')).toEqual([`1:${N}`]);
    expect(nums(`- one\n- two ${N}`, 'CHANGELOG.md')).toEqual([`2:${N}`]);
  });

  it('finds one in a source comment of each kind, and not in code or strings', () => {
    expect(nums(`const a = 1; // ${N}: why`, 'components/a.jsx')).toEqual([`1:${N}`]);
    expect(nums(`/* a\n   ${N} b */ x()`, 'scripts/a.mjs')).toEqual([`2:${N}`]);
    expect(nums(`.a{color:red} /* ${N} */`, 'tokens/base.css')).toEqual([`1:${N}`]);
    expect(nums(`x = 1  # ${N}`, 'scripts/a.py')).toEqual([`1:${N}`]);
    expect(nums(`run: x # ${N}`, '.github/workflows/a.yml')).toEqual([`1:${N}`]);
    expect(nums(`<!-- ${N} --><p>x</p>`, 'blocks/a.html')).toEqual([`1:${N}`]);
    expect(nums(`it('${N} named', () => {});`, 'tests/a.test.mjs')).toEqual([]);
    expect(nums(`const url = 'https://x.test/${N}';`, 'scripts/a.mjs')).toEqual([]);
  });

  it('leaves hex colours and the codes of outside tools alone', () => {
    expect(nums('a: #DC2626 and #FF0000', 'site/a.css')).toEqual([]);
    expect(nums('# shellcheck disable=SC2016', '.github/workflows/a.yml')).toEqual([]);
    expect(nums('// TypeScript rejects it (TS2846)', 'scripts/a.mjs')).toEqual([]);
  });

  it('fails a file above its known count, and any number in a file that has none', () => {
    const found = { 'a.md': [1, 2], 'b.md': [1], 'c.md': [1] };
    expect(overKnown(found, { 'a.md': 1, 'b.md': 1 })).toEqual(['a.md', 'c.md']);
  });
});
