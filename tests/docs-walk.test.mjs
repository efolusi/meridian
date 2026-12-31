// What a developer who walks the docs from the npm page needs, pinned on the page sources.
import { existsSync, readFileSync } from 'node:fs';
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

describe('the registry names its client', () => {
  it('names the Meridian CLI as the client on the docs page and in the README', () => {
    for (const text of [section('installation'), readme]) {
      expect(text).toContain('The registry client is the');
      expect(text).toContain('Meridian CLI');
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

// The sections of the docs page as its own script builds them, not as text.
const script = docs.match(/<script type="text\/x-dc" data-dc-script>([\s\S]*?)<\/script>/)[1];
const Component = new Function('DCLogic', `${script}\nreturn Component;`)(class {});
const sections = new Component().sections();

describe('a guideline the docs page names is a link under that text', () => {
  const named = sections.flatMap(({ id, blocks }) =>
    blocks.flatMap((block, i) => {
      const text = block.isP ? block.text : block.isList ? block.items.map((x) => `${x.k} ${x.v}`).join(' ') : '';
      const files = new Set(text.match(/guidelines\/[\w-]+\.md/g));
      return [...files].map((file) => ({ id, file, links: blocks[i + 1]?.isLinks ? blocks[i + 1].items : [] }));
    }),
  );
  it('finds the guidelines in the text', () => {
    for (const name of ['brand', 'breakpoints', 'bundle-size', 'migration', 'motion', 'tokens'])
      expect(named.map((n) => n.file)).toContain(`guidelines/${name}.md`);
  });
  it('links each one, to a file that exists', () => {
    const missing = named.filter((n) => !n.links.some((l) => l.text === n.file && l.href === `../${n.file}`));
    expect(missing.map((n) => `${n.id}: ${n.file}`)).toEqual([]);
    expect(named.filter((n) => !existsSync(n.file)).map((n) => n.file)).toEqual([]);
  });
});

describe('the Indonesian docs page is Indonesian', () => {
  // [section, English, Indonesian, kind] of every heading, paragraph, link label, and list title and body.
  const pairs = sections.flatMap(({ id, blocks }) =>
    blocks.flatMap((b) => {
      if (b.isList)
        return b.items.flatMap((x) => [
          [id, x.k, x.kId, 'title'],
          [id, x.v, x.vId, 'body'],
        ]);
      if (b.isLinks) return [[id, b.label, b.labelId, 'label']];
      return b.isH2 || b.isP ? [[id, b.text, b.textId, b.isP ? 'body' : 'title']] : [];
    }),
  );
  it('has an Indonesian text beside every English one', () => {
    expect(pairs.length).toBeGreaterThan(400);
    expect(pairs.filter(([, , id]) => !id?.trim()).map(([section, en]) => `${section}: ${en}`)).toEqual([]);
  });
  it('does not repeat an English sentence as the Indonesian one', () => {
    // A body that is only names (a list of icons or files) is the same in both languages.
    const same = pairs.filter(
      ([, en, id, kind]) => kind === 'body' && en === id && /\b(the|and|is|are|with)\b/.test(en),
    );
    expect(same.map(([section, en]) => `${section}: ${en}`)).toEqual([]);
  });
  it('has a title, not the body, in the place of an Indonesian list title', () => {
    const items = sections.flatMap((s) => s.blocks.filter((b) => b.isList).flatMap((b) => b.items));
    expect(items.filter((x) => x.kId?.length > 2 * x.k.length + 20).map((x) => x.k)).toEqual([]);
  });
  it('translates the title, the lede and the group of every section', () => {
    const page = new Component();
    const vals = (lang, si) => {
      globalThis.window = { EfLang: { get: () => lang } };
      page.state.si = si;
      try {
        return page.renderVals();
      } finally {
        delete globalThis.window;
      }
    };
    sections.forEach((s, si) => {
      const [en, id] = [vals('en', si), vals('id', si)];
      expect(id.activeLede, s.id).not.toBe(en.activeLede);
      id.navGroups.forEach((g, i) => expect(g.label).not.toBe(en.navGroups[i].label));
      // "AI & skills" is the same in both languages.
      if (s.id !== 'ai') expect(id.activeTitle, s.id).not.toBe(en.activeTitle);
    });
  });
  it('translates the paging and the section drawer', () => {
    for (const [id, en] of [
      ['← Sebelumnya', '← Previous'],
      ['Berikutnya →', 'Next →'],
      ['Jelajahi docs', 'Browse the docs'],
    ])
      expect(docs).toContain(`data-lang-id="${id}">${en}</span>`);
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
