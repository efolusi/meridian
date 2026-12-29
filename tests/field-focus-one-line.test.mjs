import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rulesOf } from './helpers/component-css.mjs';

// A focused field shows one line: its border turns the ring colour and a 1px flush ring thickens it. The
// page-coloured gap of --focus-ring would draw border, gap and ring: two lines around one field.
const FIELDS = [
  [
    'components/forms/Input.jsx',
    ['.ef-input__el:focus-visible', '.ef-file-input:focus-within', '.ef-input__el[aria-invalid="true"]:focus-visible'],
  ],
  ['components/forms/Textarea.jsx', ['.ef-textarea:focus', '.ef-textarea--invalid:focus']],
  ['components/forms/Select.jsx', ['.ef-select-trigger:focus-visible']],
  ['components/forms/NativeSelect.jsx', ['.ef-native-select select:focus-visible']],
  ['components/forms/InputGroup.jsx', ['.ef-input-group:has(.ef-input-group__control:focus)']],
  ['components/forms/NumberInput.jsx', ['.ef-number:focus-within', '.ef-number.ef-number--invalid:focus-within']],
  ['components/forms/Combobox.jsx', ['.ef-combobox__chips:focus-within']],
  ['components/forms/Questionnaire.jsx', ['.ef-questionnaire__input:focus-visible']],
  ['components/navigation/Sidebar.jsx', ['.ef-sidebar-input:focus-visible']],
];

describe('a focused field draws one line', () => {
  for (const [file, selectors] of FIELDS) {
    const rules = rulesOf(readFileSync(file, 'utf8'), file);
    for (const sel of selectors) {
      it(`${sel} uses the flush field ring, no gap`, () => {
        const body = rules
          .filter((r) => r.selector === sel)
          .map((r) => r.body)
          .join(';');
        expect(body, sel).toMatch(/box-shadow:var\(--focus-ring-field(-danger)?\)/);
        expect(body).not.toMatch(/var\(--focus-ring(-danger)?\)/);
        expect(body).not.toMatch(/border-color:var\(--accent-edge\)/);
      });
    }
  }

  it('the field ring has no gap and its border takes the ring colour', () => {
    const base = readFileSync('tokens/base.css', 'utf8');
    expect(base).toMatch(/--focus-ring-field:0 0 0 1px var\(--focus-ring-color\)/);
    expect(base).toMatch(/--focus-ring-field-danger:0 0 0 1px var\(--status-danger-solid\)/);
    const plain = rulesOf(readFileSync('components/forms/Input.jsx', 'utf8')).find(
      (r) => r.selector === '.ef-input__el:focus-visible',
    );
    expect(plain.body).toMatch(/border-color:var\(--focus-ring-color\)/);
  });

  it('an inner divider of a wrapped field takes the ring colour while focused', () => {
    const css =
      readFileSync('components/forms/InputGroup.jsx', 'utf8') +
      readFileSync('components/forms/NumberInput.jsx', 'utf8');
    expect(css).toMatch(
      /\.ef-input-group:focus-within \.ef-input-group__addon\{border-color:var\(--focus-ring-color\)\}/,
    );
    expect(css).toMatch(/\.ef-number:focus-within \.ef-number__steps[^{]*\{border-color:var\(--focus-ring-color\)\}/);
  });
});
