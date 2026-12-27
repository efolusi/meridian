Line-oriented console output: $ prompts, tinted ok/err/info lines, a question that waits for an answer, optional live caret.

```jsx
<Terminal host="deploy@efolusi-prod" live lines={[
  { type: 'cmd', text: 'efolusi infra connect aws' },
  { type: 'info', text: 'Handshake with eu-west-1…', time: '09:41:02' },
  { type: 'success', text: '✓ Connected · 14 resources found', time: '09:41:04' },
]} />
```

A line of `type: 'question'` is a prompt waiting for an answer, such as `Continue? [y/N]`: no `$` sign, the brightest ink, semibold. When it is the last line of a `live` terminal, the caret waits on that line, after the question. The caret blinks once a second, five times, and then rests visible (WCAG 2.2.2); under reduced motion it does not blink.

```jsx
<Terminal host="web1" live lines={[
  { type: 'cmd', text: 'tool host exec web1 -- systemctl restart nginx' },
  { type: 'question', text: 'web1 is protected: about to restart nginx. Continue? [y/N]' },
]} />
```

`variant="quiet"` is a command line on the page itself, such as the install line under a hero: no window head (a `host` still names the terminal for screen readers), the sunken page ground and the page inks, so it follows the theme. `size="display"` is the larger body of a terminal that is the picture of a section: more padding, and 14 px text from 768 px. The two combine. Lines never wrap: a long line scrolls sideways inside the body. Without `live` the body is static output, a named group with no live region, and it takes focus only while it scrolls, so a keyboard can read the rest; with `live` it is a polite log, always in the tab order.

```jsx
<Terminal variant="quiet" lines={[{ type: 'cmd', text: 'curl -fsSL https://example.com/install.sh | sh' }]} />
<Terminal size="display" host="Session" maxHeight={420} lines={lines} />
```

Every ink of both variants is in the contrast gate (`scripts/check_contrast.py`): on the code surface in light and dark, and for `quiet` on the sunken surface in light, dark and both increased-contrast tables.
