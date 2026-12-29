// The terminal view of the desktop shell: xterm.js with the guard settings every product gets.
// What the guard holds (each one has a test in tests/desktop-terminal.test.jsx):
//   - no link opening: OSC 8 hyperlinks are swallowed and the link handler does nothing;
//   - no clipboard write from the program: OSC 52 is swallowed;
//   - no image protocols: sixel (DCS q) and the iTerm2 file protocol (OSC 1337) are swallowed, and the image
//     addon is not loaded, so kitty graphics have no handler either;
//   - no colour queries: OSC 4/10/11/12 with `?` are swallowed, so a program cannot read the theme colours;
//     setting a colour still works;
//   - every byte typed or pasted passes the product's input filter before it reaches the shell. The filter also
//     gets the replies xterm writes itself (device attributes, cursor position, DECRQSS): xterm's public API sends
//     them through the same onData event as typing and does not mark them.
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

// The only addons the shell loads. A new one is a review decision: add it here and to the README.
export const TERMINAL_ADDONS = Object.freeze(['fit']);

// OSC 8 hyperlink, OSC 52 clipboard, OSC 1337 iTerm2 file (images).
export const BLOCKED_OSC = Object.freeze([8, 52, 1337]);
// Colour queries (a `?` in place of a colour): palette, foreground, background, cursor.
export const QUERY_OSC = Object.freeze([4, 10, 11, 12]);
// DCS q: sixel images.
export const BLOCKED_DCS = Object.freeze([{ final: 'q' }]);

export const TERMINAL_OPTIONS = Object.freeze({
  allowProposedApi: false,
  // A link the program prints is text: never opened, never hovered as a link.
  linkHandler: Object.freeze({ activate() {}, allowNonHttpProtocols: false }),
  cursorBlink: false,
  scrollback: 5000,
});

/**
 * Make a guarded terminal.
 * @param {object} opts
 * @param {(data: string) => string | null} opts.inputFilter  Gets every chunk the person types or pastes, and
 *   the replies xterm writes itself to terminal queries (device attributes, cursor position, DECRQSS), which
 *   come through the same event and cannot be told apart; returns the text to send (possibly changed), or null
 *   to drop it. Required: there is no pass-through default.
 * @param {(data: string) => void} opts.send  Receives the filtered text, for the shell.
 * @param {(kind: string) => void} [opts.onBlocked]  Told the kind of every sequence the guard swallowed.
 * @param {object} [opts.theme]  xterm theme colours, from the Meridian tokens.
 */
export function createTerminal({ inputFilter, send, onBlocked = () => {}, theme } = {}) {
  if (typeof inputFilter !== 'function') throw new TypeError('createTerminal needs an inputFilter function');
  if (typeof send !== 'function') throw new TypeError('createTerminal needs a send function');
  const term = new Terminal({ ...TERMINAL_OPTIONS, theme });
  const fit = new FitAddon();
  term.loadAddon(fit);
  for (const id of BLOCKED_OSC) {
    term.parser.registerOscHandler(id, () => (onBlocked(`osc ${id}`), true));
  }
  for (const id of QUERY_OSC) {
    // true stops xterm's own handler (no reply); false lets it set the colour.
    term.parser.registerOscHandler(id, (data) => data.split(';').includes('?') && (onBlocked(`osc ${id} query`), true));
  }
  for (const id of BLOCKED_DCS) {
    term.parser.registerDcsHandler(id, () => (onBlocked(`dcs ${id.final}`), true));
  }
  term.onData((data) => {
    const out = inputFilter(data);
    if (typeof out === 'string' && out.length > 0) send(out);
  });
  return { term, fit };
}
