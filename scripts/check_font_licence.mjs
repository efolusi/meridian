#!/usr/bin/env node
/**
 * Gate: every font Meridian ships carries its SIL Open Font License, inside and beside it.
 *
 * The OFL lets anyone subset and redistribute a font, on condition that the copyright and the licence travel with
 * it. A subsetting tool can drop the name records that hold them, and nothing else would notice. For each
 * assets/fonts/*.woff2 this script reads the font's name table (WOFF2 keeps it whole, inside one Brotli stream) and
 * fails unless it holds, for Windows English:
 *   - name ID 0, the copyright notice;
 *   - name ID 13, the licence description, naming the SIL Open Font License;
 *   - name ID 14, the licence URL;
 * and unless the family's licence text, assets/fonts/OFL-<Family>.txt, ships beside it (the family is the file name
 * before its first dash).
 *
 *   node scripts/check_font_licence.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = path.join(ROOT, 'assets', 'fonts');

// The WOFF2 known-table tags, by the index a table directory entry's flags may give instead of a tag.
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/** One table of a WOFF2 file, as stored (a transformed glyf, loca or hmtx is returned transformed). */
export function woff2Table(buf, want) {
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a WOFF2 file');
  const count = buf.readUInt16BE(12);
  const compressed = buf.readUInt32BE(20);
  let at = 48;
  const base128 = () => {
    let value = 0;
    for (let i = 0; i < 5; i += 1) {
      const byte = buf[at];
      at += 1;
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error('bad UIntBase128');
  };
  const tables = [];
  for (let i = 0; i < count; i += 1) {
    const flags = buf[at];
    at += 1;
    let tag = KNOWN[flags & 0x3f];
    if ((flags & 0x3f) === 63) {
      tag = buf.toString('latin1', at, at + 4);
      at += 4;
    }
    const version = flags >> 6;
    const length = base128();
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    tables.push({ tag, length: transformed ? base128() : length });
  }
  if (buf.toString('latin1', 4, 8) === 'ttcf') throw new Error('a font collection is not read here');
  const data = zlib.brotliDecompressSync(buf.subarray(at, at + compressed));
  let offset = 0;
  for (const t of tables) {
    if (t.tag === want) return data.subarray(offset, offset + t.length);
    offset += t.length;
  }
  return null;
}

/** The Windows (platform 3, encoding 1) English (0x409) records of a name table, by name ID. */
export function nameRecords(table) {
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);
  const out = {};
  for (let i = 0; i < count; i += 1) {
    const r = 6 + i * 12;
    const [platform, encoding, language, id, length, offset] = [0, 2, 4, 6, 8, 10].map((o) => table.readUInt16BE(r + o));
    if (platform !== 3 || encoding !== 1 || language !== 0x409) continue;
    const bytes = Buffer.from(table.subarray(strings + offset, strings + offset + length));
    out[id] = bytes.swap16().toString('utf16le');
  }
  return out;
}

/** What is missing from one font file for its licence, as messages; empty when it is complete. */
export function licenceFaults(file, buf, files) {
  const faults = [];
  const table = woff2Table(buf, 'name');
  if (!table) return [`${file}: no name table`];
  const names = nameRecords(table);
  if (!names[0]) faults.push(`${file}: no copyright notice (name ID 0)`);
  if (!/SIL Open Font License/.test(names[13] ?? '')) faults.push(`${file}: no OFL licence description (name ID 13)`);
  if (!names[14]) faults.push(`${file}: no licence URL (name ID 14)`);
  const family = file.split('-')[0];
  if (!files.includes(`OFL-${family}.txt`)) faults.push(`${file}: no OFL-${family}.txt beside it`);
  return faults;
}

function main() {
  const files = fs.readdirSync(FONTS);
  const fonts = files.filter((f) => f.endsWith('.woff2')).sort();
  const faults = fonts.flatMap((f) => licenceFaults(f, fs.readFileSync(path.join(FONTS, f)), files));
  if (faults.length) {
    for (const f of faults) console.error(f);
    process.exit(1);
  }
  console.log(`${fonts.length} fonts carry their copyright, OFL description and URL, each with its OFL text beside it`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
