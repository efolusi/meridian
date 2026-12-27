// The name a ThemeToggle has in a browser: the text of the face CSS shows for <html data-theme> (light when unset). jsdom
// applies no CSS, so a test reads the face itself.
export function themeName(button) {
  const theme = button.ownerDocument.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  return button.querySelector(`[data-theme-for="${theme}"]`)?.textContent ?? null;
}
