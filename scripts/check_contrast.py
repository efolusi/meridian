#!/usr/bin/env python3
"""Verify the WCAG contrast pairs the token layer guarantees.

Parses tokens/colors.css (light :root and [data-theme="dark"] blocks) and asserts:
  - text/surface and status pairs hold >= 4.5:1 (WCAG 1.4.3 AA)
  - non-text UI pairs (the focus indicator) hold >= 3:1 (WCAG 1.4.11)

Alpha colours are composited over their background before measuring, so a
semi-transparent token can no longer slip through unmeasured. A pair whose
tokens cannot be resolved to a colour is a hard failure, not a silent skip.

Exit 1 with a report if any pair fails.

Usage: python3 scripts/check_contrast.py
"""
import os, pathlib, re, sys

# CONTRAST_CSS lets the gate's own test point it at a deliberately broken copy.
CSS = pathlib.Path(os.environ.get("CONTRAST_CSS") or
                   pathlib.Path(__file__).resolve().parent.parent / "tokens" / "colors.css").read_text()


def block(name):
    if name == "light":
        m = re.search(r':root(?:,\s*\[data-theme="light"\])?\s*\{(.*?)\n\}', CSS, re.S)
    else:
        m = re.search(r'\[data-theme="dark"\]\s*\{(.*?)\n\}', CSS, re.S)
    if not m:
        sys.exit(f"could not locate the {name} token block in tokens/colors.css")
    return m.group(1)


def tokens(name):
    return {tok: val.strip() for tok, val in re.findall(r"(--[\w-]+):([^;]+);", block(name))}


def increased(name):
    """The prefers-contrast: more overrides of one theme, as a token table (a missing block is a hard failure)."""
    selector = r':root,\s*\[data-theme="light"\]' if name == "light" else r'\[data-theme="dark"\]'
    m = re.search(r'@media \(prefers-contrast:\s*more\)\s*\{\s*' + selector + r'\s*\{([^{}]*)\}', CSS)
    if not m:
        sys.exit(f"could not locate the {name} prefers-contrast: more block in tokens/colors.css")
    return {tok: val.strip() for tok, val in re.findall(r"(--[\w-]+):([^;]+);", m.group(1))}


def resolve(tok, table, fallback=None):
    """Follow a var() chain, re-checking the active theme table at every hop.

    Per-hop lookup matters: --focus-ring-offset is declared once in :root as
    var(--surface-card), but --surface-card is remapped in dark. Resolving the
    whole chain in one table would report the light surface for the dark theme.
    """
    seen = set()
    cur = tok
    while cur not in seen:
        seen.add(cur)
        val = table.get(cur)
        if val is None and fallback is not None:
            val = fallback.get(cur)
        if val is None:
            return None
        val = val.split("/*")[0].strip()
        m = re.match(r"var\((--[\w-]+)\)", val)
        if not m:
            return val
        cur = m.group(1)
    return None


def to_hex(val, over=None):
    """Return an opaque #RRGGBB for a hex or rgb()/rgba() value.

    A translucent colour is composited over `over` (an opaque hex). Returns None
    if the value is not a colour, or is translucent with no background given.
    """
    if val is None:
        return None
    val = val.strip()
    if val.startswith("#"):
        h = val.lstrip("#")
        if len(h) == 3:
            h = "".join(c * 2 for c in h)
        return "#" + h.upper() if len(h) == 6 else None
    m = re.match(r"rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*(?:[,/]\s*([\d.]+)\s*)?\)", val)
    if not m:
        return None
    r, g, b = (int(float(m.group(i))) for i in (1, 2, 3))
    a = float(m.group(4)) if m.group(4) else 1.0
    if a >= 1:
        return "#%02X%02X%02X" % (r, g, b)
    if over is None:
        return None
    o = over.lstrip("#")
    br, bg, bb = (int(o[i:i + 2], 16) for i in (0, 2, 4))
    return "#%02X%02X%02X" % (
        round(a * r + (1 - a) * br),
        round(a * g + (1 - a) * bg),
        round(a * b + (1 - a) * bb),
    )


def lum(hexstr):
    h = hexstr.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def ratio(fg, bg):
    l1, l2 = sorted((lum(fg), lum(bg)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


SURFACES = ["--surface-page", "--surface-card", "--surface-elevated", "--surface-sunken", "--surface-subtle"]

# (foreground, [backgrounds], minimum ratio, what the pair guarantees)
# Every pair here is one a component actually paints; the comment names it.
PAIRS = [
    ("--text-primary", SURFACES, 4.5, "body text"),
    ("--text-secondary", SURFACES, 4.5, "secondary text"),
    ("--text-muted", SURFACES, 4.5, "muted text"),
    ("--text-link", SURFACES, 4.5, "links, Marker, Badge link"),
    ("--success-600", ["--success-100", "--surface-card"], 4.5, "status text"),
    ("--warning-600", ["--warning-100", "--surface-card"], 4.5, "status text"),
    ("--danger-600", ["--danger-100", "--surface-card"], 4.5, "status text"),
    ("--accent-contrast", ["--accent"], 4.5, "text on accent, and the spinner and label of a loading primary Button"),
    ("--text-muted", ["--surface-track"], 4.5, "label of a disabled primary Button and solid IconButton (WCAG exempts it, the label stays legible)"),
    ("--accent-subtle-fg", ["--accent-subtle"], 4.5, "text and icons on the accent tint"),
    ("--danger-contrast", ["--danger-600", "--danger-700"], 4.5, "danger button normal and hover text"),
    ("--success-contrast", ["--success-600"], 4.5, "FileTypeIcon label on the green fill"),
    ("--warning-contrast", ["--warning-600"], 4.5, "FileTypeIcon label on the amber fill"),
    ("--text-on-brand", ["--surface-brand", "--surface-brand-hover"], 4.5,
     "brand Button (rest, hover) and the band Section, on the warm band"),
    ("--text-on-media", ["--brand-700", "--brand-800", "--sand-600", "--sand-800"], 4.5,
     "FileTypeIcon labels on fixed dark fills"),
    ("--brand-950", ["--brand-500", "--sand-500"], 4.5, "FileTypeIcon ink label on fixed light fills"),
    ("--text-inverse", ["--surface-inverse"], 4.5, "Toast text"),
    # --surface-brand only: it is a light band in light, so this ink is dark there. A ground that is dark in both themes takes the media inks.
    ("--text-on-brand-muted", ["--surface-brand"], 4.5, "muted text on the brand surface"),
    ("--text-on-media", ["--brand-950"], 4.5, "text on the fixed dark brand panel"),
    ("--text-on-media-muted", ["--brand-950"], 4.5, "muted text on the fixed dark brand panel: the auth and marketing starters"),
    ("--brand-50", ["--brand-950"], 4.5, "PaymentCard, and the headline of the auth and marketing starters"),
    # The code surface is fixed dark in both themes, so are these inks.
    ("--text-code", ["--surface-code"], 4.5, "code text"),
    ("--code-ink", ["--surface-code"], 4.5, "terminal output"),
    ("--code-ink-strong", ["--surface-code"], 4.5, "control labels on code, and the focus outline of a scrolling code region"),
    ("--code-ink-muted", ["--surface-code"], 4.5, "resting copy button"),
    ("--code-ink-subtle", ["--surface-code"], 4.5, "language and host labels, Terminal timestamps"),
    ("--code-ink-bright", ["--surface-code"], 4.5, "copy and Show all buttons on hover, Terminal question lines"),
    ("--cream-50", ["--surface-code"], 4.5, "Terminal command lines and caret"),
    ("--caramel-500", ["--surface-code"], 4.5, "Terminal prompt sign"),
    # Terminal timestamps moved to --code-ink-subtle (5.97:1); --code-ink-faint paints no text.
    ("--success-on-dark", ["--surface-code"], 4.5, "Terminal ok lines"),
    ("--danger-on-dark", ["--surface-code"], 4.5, "Terminal error lines"),
    ("--text-on-media", ["--media-backdrop"], 4.5, "GeneratedImage prompt"),
    ("--text-on-media-muted", ["--media-backdrop"], 4.5, "GeneratedImage status line"),
    # WCAG 1.4.11 — a form control's edge is its only boundary, so it needs 3:1
    # on every surface a field can sit on.
    ("--border-control", SURFACES, 3.0, "form-control edge and the secondary Button edge"),
    ("--border-control-hover", SURFACES, 3.0, "form-control edge on hover"),
    # BarChart base bars paint --border-control: data marks need 3:1 against the page and the card too.
    ("--border-control", ["--surface-page", "--surface-card"], 3.0, "BarChart base bars"),
    # WCAG 1.4.11 — the focus indicator must be distinguishable from whatever it
    # sits on. The inner offset ring is surface-coloured, so the outer ring only
    # ever borders a surface, never a control fill.
    ("--focus-ring-color", SURFACES + ["--focus-ring-offset"], 3.0, "focus indicator"),
    # Toast status icons (non-text, 3:1). Light uses these on the dark inverse
    # surface; in dark Toast swaps to the strong status tokens on a light one.
    # Dark success and warning icons are color-mix(in srgb, <tone> 60%, --text-inverse).
    ("mix(--success-600 60%, --text-inverse)", ["--surface-inverse"], 3.0, "Toast success icon (dark theme)"),
    ("mix(--danger-600 60%, --text-inverse)", ["--surface-inverse"], 3.0, "Toast danger icon (dark theme)"),
    ("mix(--warning-600 60%, --text-inverse)", ["--surface-inverse"], 3.0, "Toast warning icon (dark theme)"),
    ("--success-on-dark", ["--surface-inverse"], 3.0, "Toast success icon (light theme)"),
    ("--danger-on-dark", ["--surface-inverse"], 3.0, "Toast danger icon (light theme)"),
    ("--warning-on-dark", ["--surface-inverse"], 3.0, "Toast warning icon (light theme)"),
    # Chart series marks (non-text, 3:1) on the surfaces a chart sits on.
    ("--chart-1", ["--surface-card", "--surface-page"], 3.0, "chart series 1"),
    ("--chart-2", ["--surface-card", "--surface-page"], 3.0, "chart series 2"),
    ("--chart-3", ["--surface-card", "--surface-page"], 3.0, "chart series 3"),
    ("--chart-4", ["--surface-card", "--surface-page"], 3.0, "chart series 4"),
    ("--chart-5", ["--surface-card", "--surface-page"], 3.0, "chart series 5"),
]

# In light the accent fill (copper) is 2.47 to 2.72:1 on the surfaces, under the 3:1 a shape needs
# (WCAG 1.4.11), so every shape a component draws with the accent paints --accent-edge instead: the 1px edge of
# a fill, the colour of a mark, a line or a thin fill. In dark the edge is the fill itself. Each entry is one
# group of components with the grounds that group sits on; the gate measures all four modes (light, dark and
# the two prefers-contrast: more tables). --surface-track is the ground of a progress fill, --border-default
# of a line. A slider rail and the unplayed Player bars are --surface-track too.
EDGE_PAIRS = [
    ("--accent-edge", SURFACES, 3.0,
     "edge of an accent fill: Button primary, IconButton solid, Toolbar active, TabBar current, Calendar selected day, Badge solid, ToolCall and Confirmation accept, Questionnaire primary, send buttons, Player play, file-input button"),
    ("--accent-edge", SURFACES, 3.0,
     "state marks: Checkbox, Switch on, Radio, Steps, Todo, AgentRun, ButtonTile, Slider thumb, TimePicker and Combobox check"),
    ("--accent-edge", SURFACES, 3.0,
     "selected and focused borders: ButtonTile, Questionnaire choice, FileDrop, Item, Input, Textarea, NumberInput, InputGroup, InputOTP, PromptComposer, Combobox chips"),
    # The highlighted BarChart bars sit beside the base bars (--border-control). 3:1 between the two is out of reach with any
    # one colour: the base must be 3:1 from the page, the highlight is itself 4.43:1 (light) and 6.49:1 (dark) from it,
    # and the only colours 3:1 from both are near-black in light and none in dark. See LABELLED_MARKS.
    ("--accent-edge", ["--border-control"], 3.0, "BarChart highlight outline against the base bars"),
    ("--accent-edge", SURFACES + ["--surface-track", "--border-default"], 3.0,
     "thin indicators on a track or line: Progress, UsageMeter, Slider range on its rail, played Player bars among the unplayed, Tabs underline and ink, PageControl, Steps line, Sandbox tab, Resizable handle, BarChart highlight, LineChart"),
]

# The Badge `success` and `brand` variants (and the classes sso wrote by hand before them) paint these pairs.
# Measured in all four modes, like EDGE_PAIRS. `brand` is cocoa ink on cream in light; in dark and the dark
# increased table it swaps to the accent tint (the [data-theme="dark"] .ef-badge--brand rule), so the cream pair is
# not painted there. --accent-subtle-fg on --accent-subtle is the Badge accent pair as well; the light and dark tables
# already measure it in PAIRS, the two increased tables measure it here.
BADGE_PAIRS = [
    ("--status-success-text", ["--status-success-bg"], 4.5, "Badge success"),
    ("--cocoa-700", ["--cream-50"], 4.5, "Badge brand (light)"),
    ("--accent-subtle-fg", ["--accent-subtle"], 4.5, "Badge soon-accent, Badge accent and Badge brand (dark)"),
    # Badge soon is an outline: its words are the ink of whatever holds it, measured on each of those grounds.
    ("--text-primary", SURFACES, 4.5, "Badge soon"),
    # Badge soon-quiet is the dashed mark of dense cards and grids: the secondary ink on a plain surface. On a toned card
    # or band it takes the same ink as Badge soon, measured below.
    ("--text-secondary", SURFACES, 4.5, "Badge soon-quiet"),
    *[(f"--tone-{t}-on-fill", [f"--tone-{t}-fill"], 4.5, f"Badge soon and soon-quiet on a {t} card")
      for t in ("cocoa", "copper", "sand", "olive", "peach", "band", "amber")],
    ("--tone-band-strong-on-fill", ["--tone-band-strong-fill"], 4.5, "Badge soon and soon-quiet on the strong band"),
    ("--tone-band-dark-on-fill", ["--tone-band-dark-fill"], 4.5, "Badge soon and soon-quiet on the dark band"),
    ("--text-on-brand", ["--surface-brand"], 4.5, "Badge soon and soon-quiet on the band"),
]

# IntegrationGrid (groupStyle="card", tint): the description and code line of a toned card in its muted ink, the note and
# the code of a tinted available tile in the secondary ink on the success ground, and a badge glyph pill on the sunken
# ground. Measured in all four modes; the label starts "IntegrationGrid" (tests/integration-grid.test.jsx).
INTEGRATION_PAIRS = [
    *[(f"--tone-{t}-muted", [f"--tone-{t}-fill"], 4.5, f"IntegrationGrid {t} card line and code") for t in ("cocoa", "copper", "sand", "olive")],
    *[(f"--tone-{t}-on-fill", [f"--tone-{t}-fill"], 4.5, f"IntegrationGrid {t} card words") for t in ("cocoa", "copper", "sand", "olive")],
    ("--text-secondary", ["--status-success-bg"], 4.5, "IntegrationGrid tinted tile note"),
    ("--text-primary", ["--status-success-bg"], 4.5, "IntegrationGrid tinted tile name"),
    ("--status-success-text", ["--status-success-bg", "--surface-card"], 4.5, "IntegrationGrid Available badge"),
    ("--text-secondary", ["--surface-sunken"], 4.5, "IntegrationGrid Coming soon glyph badge"),
]

# Terminal variant="quiet" is a command line on the page: the sunken page ground and the page inks, so it follows the
# theme. Measured in all four modes, like BADGE_PAIRS; the label starts "Terminal quiet" (tests/terminal-quiet-display.test.jsx).
TERMINAL_QUIET_PAIRS = [
    ("--text-primary", ["--surface-sunken"], 4.5, "Terminal quiet command lines, question lines and caret"),
    ("--text-secondary", ["--surface-sunken"], 4.5, "Terminal quiet output"),
    ("--text-muted", ["--surface-sunken"], 4.5, "Terminal quiet prompt sign, info lines and timestamps"),
    ("--status-success-text", ["--surface-sunken"], 4.5, "Terminal quiet ok lines"),
    ("--status-danger-text", ["--surface-sunken"], 4.5, "Terminal quiet error lines"),
    ("--focus-ring-color", ["--surface-sunken"], 3.0, "Terminal quiet focus outline"),
]

# A word in the accent colour: the accent word of a heading, a current entry of a table of contents. Measured in all four modes.
ACCENT_TEXT_PAIRS = [
    ("--accent-text", SURFACES, 4.5, "accent-coloured words"),
]

# Light chart slots 3 (green) and 5 (pink) sit near 2.7:1. Darkening them would
# break the palette's lightness band and colour-blind separation, so these marks
# never carry identity alone: DonutChart always renders a text legend with values
# and a hidden data table, and Chart.prompt.md tells callers to render
# ChartLegendContent (or direct labels) for these slots.
# Measured and printed; a pair that reaches 3:1 fails the gate until removed here.
LABELLED_MARKS = {
    ("light", f"--chart-{n}", bg) for n in (3, 5) for bg in ("--surface-card", "--surface-page")
}
# BarChart highlight against its base bars: 1.34:1 in light, 1.75:1 in dark (it was 1.32 and 1.03 against the old
# --text-muted base). The highlight is carried by its 1px outline (the base bars have none) and the bars have a hidden data
# table, so it never depends on tone (WCAG 1.4.1).
LABELLED_MARKS |= {(theme, "--accent-edge", "--border-control") for theme in ("light", "dark")}

# Pairs that fail today and need a visual decision before the
# token moves (see the 2026-11-12 review). They are reported, not hidden: a pair
# listed here that starts passing fails the gate until it is removed, so the
# list can only shrink. Anything not listed fails as usual.
KNOWN_FAILURES = {
}

# Toast paints the -on-dark icon tokens only in light (on the dark inverse
# surface) and the -600 tokens only in dark (on the light one). The other
# combinations never reach a screen, so they are not measured.
NOT_PAINTED = {("dark", f"--{tone}-on-dark", "--surface-inverse") for tone in ("success", "danger", "warning")}
NOT_PAINTED |= {(theme, "--cocoa-700", "--cream-50") for theme in ("dark", "increased-dark")}
NOT_PAINTED |= {("light", f"--{tone}-600", "--surface-inverse") for tone in ("success", "danger", "warning")}
NOT_PAINTED |= {("light", f"mix(--{tone}-600 60%, --text-inverse)", "--surface-inverse") for tone in ("success", "warning")}

MIX = re.compile(r"mix\((--[\w-]+) (\d+)%, (--[\w-]+)\)")


def mix_hex(spec, table, fallback, bg):
    """color-mix(in srgb, A p%, B): per-channel interpolation of sRGB values."""
    a_tok, pct, b_tok = MIX.fullmatch(spec).groups()
    a, b = to_hex(resolve(a_tok, table, fallback), over=bg), to_hex(resolve(b_tok, table, fallback), over=bg)
    if a is None or b is None:
        return None
    w = int(pct) / 100
    ch = lambda h, i: int(h[1 + 2 * i:3 + 2 * i], 16)
    return "#" + "".join(f"{round(ch(a, i) * w + ch(b, i) * (1 - w)):02x}" for i in range(3))

light = tokens("light")
dark = tokens("dark")
failures, unresolved, stale, tolerated, checked = [], [], [], [], 0

increased_light = {**light, **increased("light")}
increased_dark = {**dark, **increased("dark")}
for theme, table, fallback, pairs in (
    ("light", light, None, PAIRS + EDGE_PAIRS + BADGE_PAIRS + TERMINAL_QUIET_PAIRS + INTEGRATION_PAIRS + ACCENT_TEXT_PAIRS),
    ("dark", dark, light, PAIRS + EDGE_PAIRS + BADGE_PAIRS + TERMINAL_QUIET_PAIRS + INTEGRATION_PAIRS + ACCENT_TEXT_PAIRS),
    ("increased", increased_light, None, EDGE_PAIRS + BADGE_PAIRS + TERMINAL_QUIET_PAIRS + INTEGRATION_PAIRS + ACCENT_TEXT_PAIRS),
    ("increased-dark", increased_dark, light, EDGE_PAIRS + BADGE_PAIRS + TERMINAL_QUIET_PAIRS + INTEGRATION_PAIRS + ACCENT_TEXT_PAIRS),
):
    for fg_tok, bg_toks, minimum, label in pairs:
        fg_raw = resolve(fg_tok, table, fallback)
        for bg_tok in bg_toks:
            key = (theme, fg_tok, bg_tok)
            if key in NOT_PAINTED:
                continue
            bg = to_hex(resolve(bg_tok, table, fallback))
            if bg is None:
                unresolved.append((theme, bg_tok, "background is not an opaque colour"))
                continue
            fg = mix_hex(fg_tok, table, fallback, bg) if fg_tok.startswith("mix(") else to_hex(fg_raw, over=bg)
            if fg is None:
                unresolved.append((theme, fg_tok, "foreground did not resolve to a colour"))
                continue
            r = ratio(fg, bg)
            checked += 1
            ok = r >= minimum
            labelled = key in LABELLED_MARKS
            known = key in KNOWN_FAILURES or labelled
            status = "ok  " if ok else ("LABEL" if labelled else "KNOWN" if known else "FAIL")
            print(f"{status:5s} {theme:5s} {fg_tok:22s} on {bg_tok:20s} "
                  f"{r:5.2f}:1  (min {minimum}, {label})")
            if ok and known:
                stale.append(key)
            elif not ok and known:
                tolerated.append(key)
            elif not ok:
                failures.append((theme, fg_tok, bg_tok, r, minimum))

# ---- Glass (design-tokens docs/glass.md) ----
# What Meridian paints on glass, against the worst backdrop that can sit under it. Glass is
# alpha * tint + (1 - alpha) * backdrop; a blur only averages the backdrop, so a large solid area of
# the brightest or darkest content is the worst case. Material values live in effects.css as live
# calc() over --glass-strength; they are evaluated here with a parser that only knows numbers, px,
# + - * /, parentheses, calc, min and max.
EFFECTS = (pathlib.Path(os.environ["CONTRAST_EFFECTS"]).read_text() if os.environ.get("CONTRAST_EFFECTS") else
           (pathlib.Path(__file__).resolve().parent.parent / "tokens" / "effects.css").read_text())


def effect_tokens(name):
    pat = r':root(?:,\s*\[data-theme="light"\])?\s*\{(.*?)\n\}' if name == "light" else r'\[data-theme="dark"\]\s*\{(.*?)\n\}'
    m = re.search(pat, EFFECTS, re.S)
    if not m:
        sys.exit(f"could not locate the {name} block in tokens/effects.css")
    return {tok: val.strip() for tok, val in re.findall(r"(--[\w-]+):([^;]+);", m.group(1))}


def evaluate(expr):
    toks = re.findall(r"\d*\.?\d+(?:px)?|calc|min|max|[-+*/(),]|\S", expr)
    pos = [0]

    def peek():
        return toks[pos[0]] if pos[0] < len(toks) else None

    def take(want=None):
        t = peek()
        if t is None or (want is not None and t != want):
            raise ValueError(f"bad expression {expr!r}")
        pos[0] += 1
        return t

    def args():
        take("(")
        out = [total()]
        while peek() == ",":
            take(",")
            out.append(total())
        take(")")
        return out

    def atom():
        t = peek()
        if t == "-":
            take()
            return -atom()
        if t == "(":
            take()
            v = total()
            take(")")
            return v
        if t == "calc":
            take()
            (v,) = args()
            return v
        if t in ("min", "max"):
            take()
            return (min if t == "min" else max)(args())
        if t is not None and re.fullmatch(r"\d*\.?\d+(px)?", t):
            take()
            return float(t.replace("px", ""))
        raise ValueError(f"bad expression {expr!r}")

    def product():
        v = atom()
        while peek() in ("*", "/"):
            v = v * atom() if take() == "*" else v / atom()
        return v

    def total():
        v = product()
        while peek() in ("+", "-"):
            v = v + product() if take() == "+" else v - product()
        return v

    v = total()
    if pos[0] != len(toks):
        raise ValueError(f"bad expression {expr!r}")
    return v


def material(name, table, fallback):
    raw = table.get(name, fallback.get(name) if fallback else None)
    strength = table.get("--glass-strength", fallback.get("--glass-strength") if fallback else None)
    return evaluate(raw.replace("var(--glass-strength)", strength))


def mix(top, bottom, alpha):
    ch = lambda h, i: int(h[1 + 2 * i:3 + 2 * i], 16)
    return "#" + "".join(f"{round(alpha * ch(top, i) + (1 - alpha) * ch(bottom, i)):02x}" for i in range(3))


fx_light = effect_tokens("light")
fx_dark = effect_tokens("dark")
for theme, table, fallback, fx, fxfb in (("light", light, None, fx_light, None), ("dark", dark, light, fx_dark, fx_light)):
    col = lambda tok: to_hex(resolve(tok, table, fallback))
    tint = to_hex(fx.get("--material-tint", (fxfb or {}).get("--material-tint")))
    clear, chrome, thick = (material(f"--material-{k}", fx, fxfb) for k in ("clear", "chrome", "thick"))
    strength = float(resolve("--field-strength", table, fallback) or fx.get("--glass-strength") or (fxfb or {}).get("--glass-strength"))
    f0 = col("--field-0")
    under = [("field-0", f0)] + [(f"field-{i}", mix(col(f"--field-{i}"), f0, strength)) for i in (1, 2, 3)]
    under += [("accent", col("--accent")), ("code block", col("--surface-code")), ("card", col("--surface-card")),
              ("band", col("--surface-brand")), ("black", "#000000"), ("white", "#ffffff")]
    for bname, b in under:
        bar = mix(tint, b, chrome)
        cleared = mix(tint, bar, clear)
        sheet = mix(tint, b, thick)
        for fg_tok, surface, bg, minimum, label in (
            ("--text-primary", "chrome", bar, 4.5, "TopNav title, TabBar items"),
            ("--text-secondary", "chrome", bar, 4.5, "TopNav actions"),
            ("--focus-ring-color", "chrome", bar, 3.0, "focus ring on the bar"),
            ("--text-primary", "clear in chrome", cleared, 4.5, "search text, ThemeToggle icon"),
            ("--text-muted", "clear in chrome", cleared, 4.5, "search placeholder"),
            ("--text-secondary", "clear in chrome", cleared, 4.5, "segmented control option"),
            ("--text-primary", "thick", sheet, 4.5, "sheet and menu text"),
            ("--text-secondary", "thick", sheet, 4.5, "sheet descriptions"),
            ("--text-muted", "thick", sheet, 4.5, "menu shortcuts and hints"),
        ):
            fg = col(fg_tok)
            r = ratio(fg, bg)
            checked += 1
            ok = r >= minimum
            print(f"{'ok  ' if ok else 'FAIL':5s} {theme:5s} glass {fg_tok} on {surface} over {bname:10s} {r:5.2f}:1  (min {minimum}, {label})")
            if not ok:
                failures.append((theme, fg_tok, f"{surface} over {bname}", r, minimum))

# ---- Raised surfaces ----
# A raised card carries depth in dark as a lighter step (--surface-elevated) plus a ring (--shadow-elevated); light
# carries it by the soft shadow, so light has no ring to measure. Increased contrast replaces the ring with a 3:1 colour.
# The well edge is the --border-default a well gets inside an elevated card (a --surface-sunken fill is 1.01:1 from
# the dark elevated surface, so the fill alone vanishes). Floors are the measured values rounded down.
def effect_increased(name):
    selector = r':root,\s*\[data-theme="light"\]' if name == "light" else r'\[data-theme="dark"\]'
    m = re.search(r'@media \(prefers-contrast:\s*more\)\s*\{\s*' + selector + r'\s*\{([^{}]*)\}', EFFECTS)
    if not m:
        sys.exit(f"could not locate the {name} prefers-contrast: more block in tokens/effects.css")
    return {tok: val.strip() for tok, val in re.findall(r"(--[\w-]+):([^;]+);", m.group(1))}


RING = re.compile(r"0 0 0 1px (#[0-9A-Fa-f]{6})")
fx_inc_light = {**fx_light, **effect_increased("light")}
fx_inc_dark = {**fx_dark, **effect_increased("dark")}
RAISED = (
    # theme, colour table, fallback, effects table, [(label, foreground token or "ring", background token, floor)]
    ("light", light, None, fx_light, [
        ("well edge --border-default on the elevated surface", "--border-default", "--surface-elevated", 1.2),
        ("elevated card on the page (the soft shadow carries depth)", "--surface-elevated", "--surface-page", 1.02),
    ]),
    ("dark", dark, light, fx_dark, [
        ("elevated card on the page", "--surface-elevated", "--surface-page", 1.2),
        ("ring on the page", "ring", "--surface-page", 1.6),
        ("ring on the elevated card", "ring", "--surface-elevated", 1.3),
        ("well edge --border-default on the elevated surface", "--border-default", "--surface-elevated", 1.15),
    ]),
    ("increased", increased_light, None, fx_inc_light, [
        ("ring on the page", "ring", "--surface-page", 3.0),
        ("well edge --border-default on the elevated surface", "--border-default", "--surface-elevated", 3.0),
    ]),
    ("increased-dark", increased_dark, light, fx_inc_dark, [
        ("ring on the page", "ring", "--surface-page", 3.0),
        ("well edge --border-default on the elevated surface", "--border-default", "--surface-elevated", 3.0),
    ]),
)
for theme, table, fallback, fx, pairs in RAISED:
    for label, fg_tok, bg_tok, minimum in pairs:
        bg = to_hex(resolve(bg_tok, table, fallback))
        if fg_tok == "ring":
            m = RING.search(fx.get("--shadow-elevated", ""))
            fg = m.group(1).upper() if m else None
        else:
            fg = to_hex(resolve(fg_tok, table, fallback), over=bg)
        if fg is None or bg is None:
            unresolved.append((theme, f"{fg_tok} on {bg_tok}", "raised-surface pair did not resolve to a colour"))
            continue
        r = ratio(fg, bg)
        checked += 1
        ok = r >= minimum
        print(f"{'ok  ' if ok else 'FAIL':5s} {theme:5s} raised {label} {r:5.2f}:1  (min {minimum})")
        if not ok:
            failures.append((theme, fg_tok, bg_tok, r, minimum))

if unresolved:
    print("\nunresolved tokens (a pair that cannot be measured is a failure, not a pass):")
    for theme, tok, why in unresolved:
        print(f"  {theme:5s} {tok}: {why}")

if stale:
    print("\nnow passing, remove from KNOWN_FAILURES or LABELLED_MARKS:")
    for key in stale:
        print(f"  {key}")

if failures or unresolved or stale:
    if failures:
        print(f"\n{len(failures)} pair(s) under their minimum ratio")
    sys.exit(1)

labelled = sum(1 for key in tolerated if key in LABELLED_MARKS)
print(f"\nall {checked - len(tolerated)} pairs pass (4.5:1 text, 3:1 non-text); "
      f"{len(tolerated) - labelled} known failure(s) await a design decision; "
      f"{labelled} chart mark(s) under 3:1 rely on their text legend")
