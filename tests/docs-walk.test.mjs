// What a developer who walks the docs from the npm page needs, pinned on the page sources.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const docs = readFileSync('site/Docs.dc.html', 'utf8');
const components = readFileSync('site/Components.dc.html', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const frameworks = readFileSync('guidelines/frameworks.md', 'utf8');

// The source of one docs section, from its object to the next section's.
function section(id) {
  const start = docs.indexOf(`id: '${id}', title:`);
  expect(start, id).toBeGreaterThan(-1);
  const end = docs.indexOf("{ group: '", start + 1);
  return docs.slice(start, end > start ? end : undefined);
}

describe('Installation starts with npm and ends with something on the screen', () => {
  const install = section('installation');
  it('puts npm before the bundle, in the lede and the order of sections', () => {
    expect(install.indexOf("h2('npm'")).toBeGreaterThan(-1);
    expect(install.indexOf("h2('npm'")).toBeLessThan(install.indexOf("h2('bundle'"));
    expect(install).not.toContain('That is the whole install.');
    expect(docs).not.toContain('Itu saja seluruh instalasinya.');
  });
  it('shows a whole first page with its mount code and what to see', () => {
    for (const text of [install, frameworks]) {
      expect(text).toContain("import { createRoot } from 'react-dom/client';");
      expect(text).toContain("createRoot(document.getElementById('root')).render(<App />);");
      expect(text).toContain('You should see');
    }
    expect(install).toContain('Anda akan melihat');
  });
});

describe('the registry names its format and a client', () => {
  it('names the shadcn format and command on the docs page and in the README', () => {
    for (const text of [section('installation'), readme]) {
      expect(text).toContain('shadcn registry format');
      expect(text).toContain('npx shadcn@latest add https://meridian.efolusi.com/site/registry/button.json');
      expect(text).not.toContain('Compatible registry clients');
    }
  });
});

describe('a file a docs paragraph names is a link', () => {
  // [file named in a paragraph, the address its link must have]
  for (const [file, href] of [
    ['guidelines/frameworks.md', '../guidelines/frameworks.md'],
    ['guidelines/theming.md', '../guidelines/theming.md'],
    ['guidelines/governance.md', '../guidelines/governance.md'],
    ['CONTRIBUTING.md', '../CONTRIBUTING.md'],
    ['CHANGELOG.md', '../CHANGELOG.md'],
    ['packages/cli/README.md', 'https://github.com/efolusi/meridian/blob/main/packages/cli/README.md'],
  ]) {
    it(file, () => {
      expect(docs).toContain(`['${file}', '${href}']`);
    });
  }
  it('renders the link block', () => {
    expect(docs).toContain('<sc-if value="{{ b.isLinks }}"');
    expect(docs).toContain('<a href="{{ l.href }}"');
    expect(docs).toMatch(/if \(b\.isLinks\) return/);
  });
});

describe('the Indonesian changelog is Indonesian', () => {
  // September and November are spelled the same in both languages, and so is April.
  const MONTHS = 'January|February|March|May|June|July|August|October|December';
  it('names each release month in Indonesian', () => {
    const heads = [...section('changelog').matchAll(/h2\('v\d+', '[^']*', '([^']*)'\)/g)].map((m) => m[1]);
    expect(heads.length).toBeGreaterThan(10);
    for (const head of heads) expect(head, head).not.toMatch(new RegExp(`\\((${MONTHS}) \\d{4}\\)`));
  });
  it('does not say the block bodies stay English', () => {
    expect(docs).not.toContain('English until later');
  });
});

describe('a component page shows the npm import', () => {
  it('has an npm block with the install command, the stylesheet and the import by name', () => {
    expect(components).toContain('{{ npmCode }}');
    expect(components).toContain(
      "npmCode: a ? \"npm install @efolusi/meridian\\n\\nimport '@efolusi/meridian/styles.css';",
    );
    expect(components).toContain('import { " + a.name + " } from \'@efolusi/meridian\';"');
  });
});

describe('the README says what an upgrade can break and what its counts are of', () => {
  it('names the rule, the changelog, the migration guide and the five packages', () => {
    expect(readme).toContain('a patch never does');
    expect(readme).toContain('Pin an exact version');
    for (const p of ['meridian', 'meridian-tokens', 'meridian-icons', 'meridian-guard', 'meridian-cli'])
      expect(readme).toContain(`\`@efolusi/${p}\``);
  });
  it('says its counts are of main and points at the npm page for the installed version', () => {
    expect(readme).toContain('The counts on this page are of `main`');
    expect(readme).toContain('https://www.npmjs.com/package/@efolusi/meridian');
  });
});
