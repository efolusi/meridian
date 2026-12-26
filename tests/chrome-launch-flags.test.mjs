import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { KEYCHAIN_ARGS, launchOptions } from '../scripts/chrome_launch.mjs';

// A browser a script starts on a developer's Mac must not ask the login Keychain for its key: macOS would show a
// Keychain window on the screen of whoever sits there. Every launch takes its options from scripts/chrome_launch.mjs.
const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'fixtures' || name === 'node_modules' ? [] : files(path);
    return /\.(mjs|js|jsx)$/.test(name) ? [path] : [];
  });

describe('scripted browser launches', () => {
  it('every launch and launchPersistentContext call in scripts/ and tests/ takes launchOptions()', () => {
    const bare = [];
    for (const file of [...files('scripts'), ...files('tests')]) {
      if (file.endsWith('chrome-launch-flags.test.mjs')) continue;
      const source = readFileSync(file, 'utf8');
      for (const m of source.matchAll(/\.(launch|launchPersistentContext)\(\s*([^\s)]*)/g)) {
        const args = m[1] === 'launch' ? m[2] : source.slice(m.index).split(',')[1]?.trim();
        if (!args?.startsWith('launchOptions(')) bare.push(`${file}: ${m[0]}`);
      }
    }
    expect(bare).toEqual([]);
  });

  it('a file that calls launchOptions() imports it among the top imports, not inside a template string', () => {
    const missing = [];
    for (const file of [...files('scripts'), ...files('tests')]) {
      if (file.endsWith('chrome_launch.mjs') || file.endsWith('chrome-launch-flags.test.mjs')) continue;
      const source = readFileSync(file, 'utf8');
      if (!source.includes('launchOptions(')) continue;
      const code = source.search(/^(const|let|var|function|class|await|export) /m);
      const head = code === -1 ? source : source.slice(0, code);
      if (!/^import \{[^}]*\blaunchOptions\b[^}]*\} from '[^']*chrome_launch\.mjs';$/m.test(head)) missing.push(file);
    }
    expect(missing).toEqual([]);
  });

  describe('launchOptions', () => {
    const saved = process.env.EXECUTABLE_PATH;
    afterEach(() => {
      if (saved === undefined) delete process.env.EXECUTABLE_PATH;
      else process.env.EXECUTABLE_PATH = saved;
    });

    it('gives Chromium the two Keychain switches, after any switches passed in', () => {
      delete process.env.EXECUTABLE_PATH;
      expect(launchOptions()).toEqual({ args: ['--use-mock-keychain', '--password-store=basic'] });
      expect(launchOptions({ args: ['--x'], ignoreDefaultArgs: ['--hide-scrollbars'] })).toEqual({
        args: ['--x', ...KEYCHAIN_ARGS],
        ignoreDefaultArgs: ['--hide-scrollbars'],
      });
    });

    it('takes EXECUTABLE_PATH, and gives Firefox and WebKit no Chromium switches', () => {
      process.env.EXECUTABLE_PATH = '/opt/chrome';
      expect(launchOptions().executablePath).toBe('/opt/chrome');
      expect(launchOptions({}, 'firefox')).toEqual({ executablePath: '/opt/chrome' });
    });
  });
});
