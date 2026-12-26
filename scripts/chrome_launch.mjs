/**
 * The launch options of every scripted browser in scripts/ and tests/.
 *
 * On a developer's Mac a Chromium started by a script can ask the login Keychain for the browser's safe-storage key,
 * and macOS then shows a Keychain window on the screen of whoever sits there. `--use-mock-keychain` and
 * `--password-store=basic` keep the browser off the Keychain. CI runs in a container with no Keychain, where the two
 * switches change nothing. `EXECUTABLE_PATH` picks a browser other than Playwright's own, as before.
 *
 * tests/chrome-launch-flags.test.mjs fails on a launch call that does not take its options from here.
 */
export const KEYCHAIN_ARGS = ['--use-mock-keychain', '--password-store=basic'];

/**
 * @param {object} [extra] more launch options, such as `ignoreDefaultArgs`
 * @param {string} [engine] the Playwright engine; the switches are Chromium's, so Firefox and WebKit get none
 */
export function launchOptions(extra = {}, engine = 'chromium') {
  const options = { ...extra };
  if (process.env.EXECUTABLE_PATH) options.executablePath = process.env.EXECUTABLE_PATH;
  if (engine === 'chromium') options.args = [...(extra.args ?? []), ...KEYCHAIN_ARGS];
  return options;
}
