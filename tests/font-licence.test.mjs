import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { licenceFaults, nameRecords, woff2Table } from '../scripts/check_font_licence.mjs';

// The OFL lets a font be subset and shared only with its copyright and licence; a subset that drops them fails here.
const files = readdirSync('assets/fonts');
const font = (f) => readFileSync(`assets/fonts/${f}`);

/** A name table with Windows English records, built by hand. */
function nameTable(records) {
  const strings = records.map(([, text]) => Buffer.from(text, 'utf16le').swap16());
  const head = Buffer.alloc(6 + records.length * 12);
  head.writeUInt16BE(0, 0);
  head.writeUInt16BE(records.length, 2);
  head.writeUInt16BE(head.length, 4);
  let offset = 0;
  records.forEach(([id], i) => {
    const r = 6 + i * 12;
    [3, 1, 0x409, id, strings[i].length, offset].forEach((v, k) => head.writeUInt16BE(v, r + k * 2));
    offset += strings[i].length;
  });
  return Buffer.concat([head, ...strings]);
}

describe('scripts/check_font_licence.mjs', () => {
  it('reads the Windows English records of a name table', () => {
    const table = nameTable([[0, 'Copyright 2022 X'], [13, 'Licensed under the SIL Open Font License'], [14, 'https://openfontlicense.org']]);
    expect(nameRecords(table)).toEqual({ 0: 'Copyright 2022 X', 13: 'Licensed under the SIL Open Font License', 14: 'https://openfontlicense.org' });
  });

  it('every shipped font has its copyright, OFL description and URL, and its OFL text beside it', () => {
    const fonts = files.filter((f) => f.endsWith('.woff2'));
    expect(fonts).toContain('BricolageGrotesque-Latin-Variable.woff2');
    for (const f of fonts) expect(licenceFaults(f, font(f), files), f).toEqual([]);
  });

  it('the Latin subset keeps the same name records as the full file', () => {
    const records = (f) => nameRecords(woff2Table(font(f), 'name'));
    const full = records('BricolageGrotesque-Variable.woff2');
    const latin = records('BricolageGrotesque-Latin-Variable.woff2');
    for (const id of [0, 13, 14]) expect(latin[id], `name ID ${id}`).toBe(full[id]);
  });

  it('names a font without its licence text beside it', () => {
    expect(licenceFaults('Other-Variable.woff2', font('Figtree-Variable.woff2'), files)).toEqual([
      'Other-Variable.woff2: no OFL-Other.txt beside it',
    ]);
  });
});

describe('the heading face', () => {
  const css = readFileSync('tokens/fonts.css', 'utf8');
  const faces = css.match(/@font-face\{font-family:'Bricolage Grotesque';[^}]*\}/g);

  it('declares the full file first and the Latin subset after it with a Latin unicode-range, so Latin text loads the subset', () => {
    expect(faces).toHaveLength(2);
    expect(faces[0]).toContain('BricolageGrotesque-Variable.woff2');
    expect(faces[0]).not.toContain('unicode-range');
    expect(faces[1]).toContain('BricolageGrotesque-Latin-Variable.woff2');
    expect(faces[1]).toMatch(/unicode-range:U\+0000-00FF,/);
  });

  it('the subset is under half the size of the full file', () => {
    expect(font('BricolageGrotesque-Latin-Variable.woff2').length).toBeLessThan(font('BricolageGrotesque-Variable.woff2').length / 2);
  });
});
