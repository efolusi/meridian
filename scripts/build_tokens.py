#!/usr/bin/env python3
"""Generate the Tailwind preset from the vendored CSS tokens.

tokens.json and tokens/{colors,typography,spacing,effects}.css are vendored
from efolusi/design-tokens (scripts/sync_tokens.mjs). This script only maps
the :root custom properties to tailwind.preset.js.

Usage: python3 scripts/build_tokens.py
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["colors.css", "typography.css", "spacing.css", "effects.css"]

def declarations(body):
    body = re.sub(r"/\*.*?\*/", "", body, flags=re.S)  # strip comments
    return {name[2:]: val.strip() for name, val in re.findall(r"(--[\w-]+)\s*:\s*([^;]+);", body)}

def parse_root(css):
    m = re.search(r':root(?:,\s*\[data-theme="light"\])?\s*\{(.*?)\}', css, re.S)
    return declarations(m.group(1)) if m else {}

# The type scale shares the text- prefix with the text colours, so it has to be
# recognised before the colour tokens or every size lands under `colors`.
FONT_SIZE = re.compile(r"^text-(\d?xs|sm|md|lg|\d?xl)$")
COLOR_VALUE = re.compile(
    r"^(#[0-9a-f]{3,8}|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(.*\)|transparent|currentcolor)$",
    re.I)

def resolves_to_color(name, tokens, seen=()):
    """True when the custom property's value, following var() references, is a colour."""
    value = tokens.get(name, "")
    ref = re.fullmatch(r"var\(--([\w-]+)\)", value)
    if ref and ref.group(1) not in seen:
        return resolves_to_color(ref.group(1), tokens, seen + (name,))
    return bool(COLOR_VALUE.match(value))

def color_tokens(tokens, color_names):
    """The colour tokens of tokens/colors.css, in file order.

    Every family comes from that file: a token whose value is a colour (shadows
    such as focus-ring and plain numbers such as field-strength are not) is a
    colour, whatever its first dash-separated segment is. A new family needs no
    edit here.
    """
    return [n for n in color_names if resolves_to_color(n, tokens)]

def tailwind_preset(tokens, color_names):
    colors, space, radius, shadow, fontsize, z = {}, {}, {}, {}, {}, {}
    for name in color_tokens(tokens, color_names):
        colors[name] = f"var(--{name})"
    for name, value in tokens.items():
        ref = f"var(--{name})"
        if name in colors:
            continue
        if FONT_SIZE.match(name):
            fontsize[name[5:]] = ref
        elif name.startswith("space-"):
            space[name[6:]] = ref
        elif name.startswith("radius-"):
            radius[name[7:]] = ref
        elif name.startswith("shadow-"):
            shadow[name[7:]] = ref
        elif name.startswith("z-"):
            z[name[2:]] = ref
    theme = {"colors": colors, "spacing": space, "borderRadius": radius,
             "boxShadow": shadow, "fontSize": fontsize, "zIndex": z}
    body = json.dumps(theme, indent=2)
    return ("// Meridian Tailwind preset — maps Meridian's CSS custom properties to\n"
            "// Tailwind utilities. Load tokens (styles.css) alongside this preset.\n"
            "// tailwind.config.js: module.exports = { presets: [require('./tailwind.preset.js')] }\n"
            f"module.exports = {{ theme: {{ extend: {body} }} }};\n")

def main():
    tokens, color_names = {}, []
    for f in FILES:
        declared = parse_root((ROOT / "tokens" / f).read_text())
        tokens.update(declared)
        if f == "colors.css":
            color_names = list(declared)
    (ROOT / "tailwind.preset.js").write_text(tailwind_preset(tokens, color_names))
    print(f"tailwind.preset.js: {len(tokens)} tokens")

if __name__ == "__main__":
    main()
