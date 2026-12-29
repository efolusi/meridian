// The guard settings of the desktop shell's terminal view (packages/desktop/web/terminal.js).
import { readFileSync } from 'node:fs';

// jsdom has no canvas; xterm probes one when it loads, to measure text. No drawing is asserted here.
vi.hoisted(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});
import { createTerminal, TERMINAL_ADDONS, TERMINAL_OPTIONS } from '../packages/desktop/web/terminal.js';

const ESC = '\x1b';
const BEL = '\x07';

function make(filter = (d) => d) {
  const sent = [];
  const blocked = [];
  const { term } = createTerminal({
    inputFilter: filter,
    send: (d) => sent.push(d),
    onBlocked: (k) => blocked.push(k),
  });
  const write = (s) => new Promise((resolve) => term.write(s, resolve));
  return { term, sent, blocked, write };
}

// Private xterm state, read only to prove xterm's own handling did not run.
const urlIdAt = (term, x) =>
  term._core.buffer.lines.get(0).loadCell(x, term._core.buffer.getNullCell().clone()).extended?.urlId ?? 0;
const rowText = (term) => term.buffer.active.getLine(0).translateToString(true);

describe('desktop terminal guard', () => {
  it('needs an input filter and a send function: no pass-through default', () => {
    expect(() => createTerminal({ send: () => {} })).toThrow(/inputFilter/);
    expect(() => createTerminal({ inputFilter: (d) => d })).toThrow(/send/);
  });

  it('swallows an OSC 52 clipboard write', async () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { term, blocked, write } = make();
    await write(`${ESC}]52;c;${btoa('stolen')}${BEL}after`);
    expect(blocked).toEqual(['osc 52']);
    expect(rowText(term)).toBe('after');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('swallows OSC 8 hyperlinks and never opens a link', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { term, blocked, write } = make();
    await write(`${ESC}]8;;https://example.invalid/${BEL}click${ESC}]8;;${BEL}`);
    expect(blocked).toEqual(['osc 8', 'osc 8']);
    expect(rowText(term)).toBe('click');
    expect(urlIdAt(term, 0)).toBe(0);
    term.options.linkHandler.activate(new MouseEvent('click'), 'https://example.invalid/');
    expect(open).not.toHaveBeenCalled();
    expect(TERMINAL_OPTIONS.linkHandler.allowNonHttpProtocols).toBe(false);
    open.mockRestore();
  });

  it('swallows an OSC 8 link split across two writes', async () => {
    const { term, blocked, write } = make();
    await write(`${ESC}]8;;https://exa`);
    await write(`mple.invalid/${BEL}ab`);
    expect(blocked).toEqual(['osc 8']);
    expect(rowText(term)).toBe('ab');
    expect(urlIdAt(term, 0)).toBe(0);
  });

  it('swallows colour queries and still lets a program set a colour', async () => {
    const { term, sent, blocked, write } = make();
    const colourEvents = [];
    term._core._inputHandler.onColor((e) => colourEvents.push(...e));
    await write(`${ESC}]11;?${BEL}${ESC}]10;?${BEL}${ESC}]4;1;?${BEL}${ESC}]12;?${BEL}`);
    expect(blocked).toEqual(['osc 11 query', 'osc 10 query', 'osc 4 query', 'osc 12 query']);
    expect(sent).toEqual([]);
    expect(colourEvents).toEqual([]);
    await write(`${ESC}]11;#102030${BEL}`);
    expect(blocked).toHaveLength(4);
    expect(colourEvents).toHaveLength(1);
  });

  it('swallows image protocols: sixel and the iTerm2 file protocol', async () => {
    const { term, blocked, write } = make();
    await write(`${ESC}Pq#0;2;0;0;0#0~~${ESC}\\`);
    await write(`${ESC}]1337;File=inline=1:AAAA${BEL}`);
    expect(blocked).toEqual(['dcs q', 'osc 1337']);
    expect(rowText(term)).toBe('');
  });

  it('passes typed input through the filter, which may change or drop it', () => {
    const { term, sent } = make((d) => (d.includes('\x03') ? null : d.toUpperCase()));
    term.input('ls');
    term.input('\x03');
    expect(sent).toEqual(['LS']);
  });

  it('passes the replies xterm writes itself through the filter too, as the docs say', async () => {
    const seen = [];
    const { sent, write } = make((d) => (seen.push(d), null));
    await write(`${ESC}[c${ESC}[6n`);
    expect(seen).toEqual([`${ESC}[?1;2c`, `${ESC}[1;1R`]);
    expect(sent).toEqual([]);
  });

  it('loads only the fit addon and never the image, web-links or clipboard addons', () => {
    expect(TERMINAL_ADDONS).toEqual(['fit']);
    const pkg = JSON.parse(readFileSync('packages/desktop/package.json', 'utf8'));
    expect(Object.keys(pkg.devDependencies).filter((n) => n.startsWith('@xterm/'))).toEqual([
      '@xterm/addon-fit',
      '@xterm/xterm',
    ]);
  });
});
