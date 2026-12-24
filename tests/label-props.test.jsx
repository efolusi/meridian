import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { fillLabel, labelsFor, pluralLabel } from '../components/runtime/runtime.jsx';
import { checkSets, findLabels } from '../scripts/check_labels.mjs';
import { CopyField } from '../components/code/CopyField.jsx';
import { CodeBlock } from '../components/code/CodeBlock.jsx';
import { Console } from '../components/code/Console.jsx';
import { ToolCall } from '../components/ai/ToolCall.jsx';
import { DocumentCard } from '../components/ai/DocumentCard.jsx';
import { FeedbackBar } from '../components/ai/FeedbackBar.jsx';
import { Confirmation } from '../components/ai/Confirmation.jsx';
import { BarChart } from '../components/data/BarChart.jsx';
import { Pagination, PaginationContent, PaginationItem, PaginationNext } from '../components/navigation/Pagination.jsx';

// Every word a part shows or speaks is a prop: a built-in English or Indonesian set chosen by lang, with labels over it.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
});

const SETS = {
  en: { copy: 'Copy', step: '{step} of {total}', 'rows.one': '{count} row', 'rows.other': '{count} rows' },
  id: { copy: 'Salin', step: '{step} dari {total}', 'rows.other': '{count} baris' },
};

describe('labelsFor', () => {
  it('picks the set of the first subtag, English for a language with no set', () => {
    expect(labelsFor(SETS, 'id').copy).toBe('Salin');
    expect(labelsFor(SETS, 'id-ID').copy).toBe('Salin');
    expect(labelsFor(SETS, 'ID').copy).toBe('Salin');
    expect(labelsFor(SETS, 'fr').copy).toBe('Copy');
    expect(labelsFor(SETS, undefined).copy).toBe('Copy');
  });

  it('puts labels over the set; an undefined label keeps the built-in word', () => {
    expect(labelsFor(SETS, 'id', { copy: 'Kopi' }).copy).toBe('Kopi');
    expect(labelsFor(SETS, 'id', { copy: undefined }).copy).toBe('Salin');
    expect(labelsFor(SETS, 'id', { copy: '' }).copy).toBe('');
  });
});

describe('fillLabel and pluralLabel', () => {
  it('fills named placeholders, a missing one empty', () => {
    expect(fillLabel('{step} of {total}', { step: 2, total: 5 })).toBe('2 of 5');
    expect(fillLabel('Copy {name}', {})).toBe('Copy ');
  });

  it('takes the CLDR form of the language: one and other in English, other alone in Indonesian', () => {
    expect(pluralLabel(SETS.en, 'rows', 1, 'en')).toBe('1 row');
    expect(pluralLabel(SETS.en, 'rows', 2, 'en')).toBe('2 rows');
    expect(pluralLabel(SETS.en, 'rows', 1200, 'en')).toBe('1,200 rows');
    expect(pluralLabel(SETS.id, 'rows', 1, 'id')).toBe('1 baris');
    expect(pluralLabel(SETS.id, 'rows', 1200, 'id')).toBe('1.200 baris');
  });

  it('fills the other placeholders beside the count', () => {
    expect(pluralLabel({ 'x.other': '{count} bars, top {name}' }, 'x', 3, 'en', { name: 'Jul' })).toBe('3 bars, top Jul');
  });
});

describe('scripts/check_labels.mjs findLabels', () => {
  const kinds = (source) => findLabels(source).map((f) => `${f.kind}:${f.text}`);

  it('reports words written in the markup', () => {
    expect(kinds('const A = () => <button>Copy</button>;')).toEqual(['text:Copy']);
    expect(kinds('const A = () => <i aria-label="Close" />;')).toEqual(['aria-label:Close']);
    expect(kinds("const A = ({ open }) => <i title={open ? 'Hide' : 'Show'} />;")).toEqual(['title:Hide', 'title:Show']);
    expect(kinds("const A = ({ e }) => <p>{e || 'Failed'}</p>;")).toEqual(['child:Failed']);
    expect(kinds("const A = ({ n }) => <i aria-label={'Source ' + n} />;")).toEqual(['aria-label:Source']);
    expect(kinds('const A = ({ n }) => <i aria-label={`Row ${n}`} />;')).toEqual(['aria-label:Row']);
    expect(kinds("function A({ approveLabel = 'Approve', empty = 'Nothing yet.' }) { return null; }")).toEqual([
      'default approveLabel:Approve',
      'default empty:Nothing yet.',
    ]);
  });

  it('leaves words from a set, symbols and class names alone', () => {
    expect(kinds("const L = { en: { copy: 'Copy' } }; const A = ({ t }) => <button className=\"ef-x\" aria-label={t.copy}>{t.copy} ·</button>;")).toEqual([]);
  });
});

describe('scripts/check_labels.mjs checkSets', () => {
  it('passes matching sets, with Indonesian writing only the other plural form', () => {
    expect(checkSets(`const LABELS = ${JSON.stringify(SETS)};`)).toEqual([]);
  });

  it('fails a missing key, a missing set, a changed placeholder and a plural without its other form', () => {
    expect(checkSets("const LABELS = { en: { a: 'A', b: 'B' }, id: { a: 'A' } };")).toEqual(['LABELS (line 1): en has "b", id does not']);
    expect(checkSets("const LABELS = { en: { a: 'A' } };")).toEqual(['LABELS (line 1): needs an en and an id set']);
    expect(checkSets("const LABELS = { en: { a: 'Copy {name}' }, id: { a: 'Salin {nama}' } };")).toEqual([
      'LABELS (line 1): "a" has different placeholders in en and id',
    ]);
    expect(checkSets("const LABELS = { en: { 'n.one': '{count} x', 'n.other': '{count} xs' }, id: { 'n.one': '{count} x' } };")).toEqual([
      'LABELS (line 1): id "n" has no "n.other" form',
    ]);
  });
});

describe('the parts named in the brief speak Indonesian with lang="id"', () => {
  it('CopyField names its buttons in the language', () => {
    render(<CopyField value="sk-1" secret lang="id" />);
    expect(screen.getByRole('button', { name: 'Tampilkan' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salin' })).toBeTruthy();
  });

  it('CodeBlock takes the code language as language, its words by lang', () => {
    render(<CodeBlock language="bash" lang="id">npm i</CodeBlock>);
    expect(screen.getByText('bash')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Salin' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'bash' })).toBeTruthy();
    render(<CodeBlock lang="id">x</CodeBlock>);
    expect(screen.getByRole('group', { name: 'Kode' })).toBeTruthy();
  });

  it('ToolCall says its state, sections and buttons in the language; a named prop still wins', () => {
    render(
      <ToolCall name="exec" status="approval" args="uptime" error="boom" defaultOpen lang="id" approveLabel="Ya" onApprove={() => {}} onReject={() => {}} />,
    );
    expect(screen.getByText('Perlu persetujuan')).toBeTruthy();
    expect(screen.getByText('Input')).toBeTruthy();
    expect(screen.getByText('Error')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ya' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tolak' })).toBeTruthy();
  });

  it('DocumentCard and FeedbackBar name their icon buttons in the language, labels over the set', () => {
    render(<DocumentCard title="Doc" lang="id">text</DocumentCard>);
    expect(screen.getByRole('button', { name: 'Salin dokumen' })).toBeTruthy();
    render(<FeedbackBar onCopy={() => {}} onRetry={() => {}} lang="id" labels={{ regenerate: 'Jawab ulang' }} />);
    expect(screen.getByRole('button', { name: 'Respons bagus' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Jawab ulang' })).toBeTruthy();
  });

  it('English stays the default, word for word', () => {
    render(<Confirmation title="Run it?" />);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy();
  });
});

describe('counting labels and compound parts', () => {
  it('Console counts in the language', () => {
    const { container, rerender } = render(<Console entries={[{ text: 'a' }]} />);
    expect(container.textContent).toContain('1 entry');
    rerender(<Console entries={[{ text: 'a' }, { text: 'b' }]} lang="id" />);
    expect(container.textContent).toContain('2 entri');
  });

  it('BarChart takes its axis names as categories and summarises in the language', () => {
    render(<BarChart data={[1, 3]} categories={['Jan', 'Feb']} lang="id" />);
    expect(screen.getByRole('img', { name: 'Diagram batang, 2 batang, tertinggi Feb 3' })).toBeTruthy();
  });

  it('Pagination pieces read the root language', () => {
    render(
      <Pagination lang="id">
        <PaginationContent>
          <PaginationItem>
            <PaginationNext href="#2" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>,
    );
    expect(screen.getByRole('navigation', { name: 'Navigasi halaman' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ke halaman berikutnya' })).toBeTruthy();
  });
});
