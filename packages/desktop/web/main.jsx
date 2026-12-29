// The desktop shell: a Meridian SideNav, a content area with a theme switch, and the guarded terminal view.
// A product replaces PLACES and the input filter; see the README, "Use it in a product".
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SideNav, SegmentedControl, applyTheme } from '@efolusi/meridian';
import { terminalGlyph } from '@efolusi/meridian/icons/terminal.js';
import { settingsGlyph } from '@efolusi/meridian/icons/settings.js';
import { createTerminal } from './terminal.js';

const PLACES = [
  {
    label: 'Workspace',
    items: [
      { id: 'terminal', label: 'Terminal', icon: terminalGlyph },
      { id: 'settings', label: 'Settings', icon: settingsGlyph },
    ],
  },
];
const THEMES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

// Until a product wires a shell (next slice), typed text echoes back; control bytes other than backspace, tab, the line breaks and Enter are dropped.
const KEEP = new Set([8, 9, 10, 11, 12, 13]);
const demoFilter = (data) =>
  [...data].filter((c) => c.charCodeAt(0) >= 32 || KEEP.has(c.charCodeAt(0))).join('') || null;

function TerminalView() {
  const ref = React.useRef(null);
  React.useEffect(() => {
    // send runs only after a key press, when term is set.
    const { term, fit } = createTerminal({
      inputFilter: demoFilter,
      send: (d) => term.write(d === '\r' ? '\r\n' : d),
    });
    term.open(ref.current);
    fit.fit();
    const onResize = () => fit.fit();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      term.dispose();
    };
  }, []);
  return <div className="shell__terminal" ref={ref} aria-label="Terminal" />;
}

function Shell() {
  const [place, setPlace] = React.useState('terminal');
  const [theme, setTheme] = React.useState('system');
  React.useLayoutEffect(() => {
    applyTheme(theme === 'system' ? null : theme);
  }, [theme]);
  return (
    <div className="shell">
      <SideNav brand="Meridian" groups={PLACES} value={place} onChange={setPlace} storageKey={null} />
      <main className="shell__main">
        <header className="shell__head">
          <h1 className="shell__title">{place === 'terminal' ? 'Terminal' : 'Settings'}</h1>
          <SegmentedControl options={THEMES} value={theme} onChange={setTheme} aria-label="Theme" />
        </header>
        {place === 'terminal' ? <TerminalView /> : <p>Settings come from the product.</p>}
      </main>
    </div>
  );
}

// A script error on start is reported too, so the self test names it instead of timing out.
window.addEventListener('error', (e) => send({ error: String(e.message).slice(0, 200) }));
createRoot(document.getElementById('root')).render(<Shell />);
reportReady();

// Tells the Rust side what rendered after the first render; with MERIDIAN_DESKTOP_SELFTEST=1 the app prints it and exits (scripts/selftest.mjs).
function reportReady() {
  // A timer, not requestAnimationFrame: WebKit pauses frames in a hidden or covered window.
  setTimeout(() => {
    const css = getComputedStyle(document.documentElement);
    send({
      token: css.getPropertyValue('--surface-page').trim() !== '',
      sidenav: document.querySelector('.ef-sidenav') !== null,
      segmented: document.querySelector('.ef-seg') !== null,
      terminal: document.querySelector('.xterm') !== null,
      theme: document.documentElement.getAttribute('data-theme'),
    });
  }, 300);
}

function send(report) {
  window.__TAURI__?.core.invoke('shell_ready', { report: JSON.stringify(report) });
}
