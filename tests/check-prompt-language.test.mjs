import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  GUIDANCE_FILE,
  guidanceViolations,
  indonesianLines,
  promptViolations,
  trackedPromptFiles,
} from '../scripts/check_prompt_language.mjs';

// A prompt file is English. The Indonesian text of a component lives in
// site/guidance.id.json (guidance) and site/descriptions.id.json (description),
// never in components/**/*.prompt.md (MD223). Fixtures here are written as the
// shipped files were written, so the rule is pinned against the real shape.

const MIXED = [
  '# Card',
  '',
  'Compose Card from header, title and footer parts.',
  '',
  'Tombol di `CardFooter` pindah ke baris kedua bila tidak muat, dan label panjang turun ke baris berikutnya.',
].join('\n');

describe('indonesianLines: finds Indonesian prose in an English file', () => {
  it('flags an Indonesian paragraph after English text, with its line and the words that matched', () => {
    const hits = indonesianLines(MIXED);
    expect(hits).toHaveLength(1);
    expect(hits[0].line).toBe(5);
    expect(hits[0].words).toEqual(expect.arrayContaining(['bila', 'tidak', 'dan']));
  });

  it('flags a whole Indonesian description line (the shape of the 2.9.2 Accordion file)', () => {
    const text =
      '# Accordion\n\nDisclosure list composable dengan mode `single` atau `multiple`, dan dukungan disabled.\n';
    expect(indonesianLines(text).map((h) => h.line)).toEqual([3]);
  });

  it('does not flag English prose', () => {
    expect(indonesianLines('# Card\n\nCardTitle is a heading and the footer wraps its buttons.\n')).toEqual([]);
  });

  it('does not flag an Indonesian string inside a code fence, an inline code span or a quoted example', () => {
    const text = [
      '# LanguageSwitch',
      '',
      'The name spells the language in itself: `Bahasa Indonesia (ID)` and "Saya sudah membaca dan menyetujui" stay as typed.',
      '',
      '```jsx',
      '<Button>Saya sudah membaca dan menyetujui, tidak keluar dari kartu</Button>',
      '```',
    ].join('\n');
    expect(indonesianLines(text)).toEqual([]);
  });

  it('needs two different Indonesian words on one line, so a single stray word is not a verdict', () => {
    expect(indonesianLines('A line with the name Dan in it and the word dan once.')).toEqual([]);
    expect(indonesianLines('Repeating dan and dan and dan is still one word.')).toEqual([]);
  });
});

describe('guidanceViolations: site/guidance.id.json holds Indonesian only', () => {
  it('passes a component with Indonesian paragraphs', () => {
    const guidance = { Accordion: ['Gunakan `type="multiple"` untuk disclosure yang tidak dikontrol.'] };
    expect(guidanceViolations(guidance, new Set(['Accordion']))).toEqual([]);
  });

  it('flags an English paragraph, a key that is not a component and an empty list', () => {
    const guidance = {
      Accordion: ['Use `type="multiple"` for an uncontrolled multi-select disclosure.'],
      Gone: ['Gunakan ini untuk yang lain.'],
      Alert: [],
    };
    const out = guidanceViolations(guidance, new Set(['Accordion', 'Alert']));
    expect(out.join('\n')).toMatch(/Accordion.*not Indonesian/);
    expect(out.join('\n')).toMatch(/Gone.*not a component/);
    expect(out.join('\n')).toMatch(/Alert.*empty/);
  });
});

describe('the tree', () => {
  it('has no Indonesian prose in any components/**/*.prompt.md', () => {
    const files = trackedPromptFiles();
    expect(files.length).toBeGreaterThan(100);
    expect(promptViolations(files)).toEqual([]);
  });

  it('keeps the Indonesian guidance of the five MD223 components in site/guidance.id.json', () => {
    const guidance = JSON.parse(readFileSync(GUIDANCE_FILE, 'utf8'));
    expect(Object.keys(guidance).sort()).toEqual(['Accordion', 'Alert', 'Breadcrumb', 'Card', 'Collapsible']);
  });
});
