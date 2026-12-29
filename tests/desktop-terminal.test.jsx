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

describe('desktop terminal guard', () => {
  it('needs an input filter and a send function: no pass-through default', () => {
    expect(() => createTerminal({ send: () => {} })).toThrow(/inputFilter/);
    expect(() => createTerminal({ inputFilter: (d) => d })).toThrow(/send/);
  });

  it('swallows an OSC 52 clipboard write', async () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { blocked, write } = make();
    await write(`${ESC}]52;c;${btoa('stolen')}${BEL}after`);
    expect(blocked).toEqual(['osc 52']);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('swallows OSC 8 hyperlinks and never opens a link', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { term, blocked, write } = make();
    await write(`${ESC}]8;;https://example.invalid/${BEL}click${ESC}]8;;${BEL}`);
    expect(blocked).toEqual(['osc 8', 'osc 8']);
    term.options.linkHandler.activate(new MouseEvent('click'), 'https://example.invalid/');
    expect(open).not.toHaveBeenCalled();
    expect(TERMINAL_OPTIONS.linkHandler.allowNonHttpProtocols).toBe(false);
    open.mockRestore();
  });

  it('swallows image protocols: sixel and the iTerm2 file protocol', async () => {
    const { blocked, write } = make();
    await write(`${ESC}Pq#0;2;0;0;0#0~~${ESC}\\`);
    await write(`${ESC}]1337;File=inline=1:AAAA${BEL}`);
    expect(blocked).toEqual(['dcs q', 'osc 1337']);
  });

  it('passes typed input through the filter, which may change or drop it', () => {
    const { term, sent } = make((d) => (d.includes('\x03') ? null : d.toUpperCase()));
    term.input('ls');
    term.input('\x03');
    expect(sent).toEqual(['LS']);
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
