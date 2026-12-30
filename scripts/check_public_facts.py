#!/usr/bin/env python3
"""Keep authored public counts and version metadata aligned with inventories."""

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
# The folder of shared helpers: not components, so counts and docs skip it.
SHARED_HELPERS_FOLDER = "components/runtime/"
manifest = json.loads((ROOT / "_ds_manifest.json").read_text())

facts = {
    "components": len([p for p in (ROOT / "components").glob("*/*.jsx") if not str(p.relative_to(ROOT)).startswith(SHARED_HELPERS_FOLDER)]),
    "groups": len([p for p in (ROOT / "components").iterdir() if p.is_dir() and f"components/{p.name}/" != SHARED_HELPERS_FOLDER]),
    "icons": len(list((ROOT / "assets/icons").glob("*.svg"))),
    "blocks": len(list((ROOT / "blocks").glob("*.html"))),
    "starters": len([t for t in manifest.get("templates", []) if t["folder"].startswith("starters/")]),
    "tokens": len({token["name"] for token in manifest.get("tokens", [])}),
    "version": manifest["version"],
}

checks = [
    (ROOT / "README.md", f"components-{facts['components']}-", "component badge"),
    (ROOT / "README.md", f"{facts['components']} accessible React components", "README component count"),
    (ROOT / "README.md", f"{facts['tokens']} design tokens", "README token count"),
    (ROOT / "index.html", f"{facts['components']} accessible React components", "root redirect SEO count"),
    (ROOT / "llms.txt", f"{facts['tokens']} design tokens", "llms token count"),
    (ROOT / "site/Docs.dc.html", f"{facts['tokens']} tokens", "docs token count"),
    (ROOT / "site/DsSite.dc.html", f"{facts['tokens']} tokens", "homepage token count"),
    (ROOT / "site/Components.dc.html", f"{facts['components']} accessible React components", "components SEO count"),
    (ROOT / "site/Docs.dc.html", f"{facts['components']} accessible components", "docs SEO count"),
    (ROOT / "site/DsSite.dc.html", f"{facts['components']} accessible React components", "homepage SEO count"),
    (ROOT / "site/DsSite.dc.html", f'"softwareVersion":"{facts["version"]}"', "JSON-LD version"),
    (ROOT / "site/Docs.dc.html", f"{facts['version']} (", "docs changelog version"),
    (ROOT / "CITATION.cff", f"version: {facts['version']}", "citation version"),
]

failures = []
for path, needle, label in checks:
    if needle not in path.read_text():
        failures.append(f"{label}: expected {needle!r} in {path.relative_to(ROOT)}")

# Exact SEO needles are not enough: visible copy and translations can retain a
# stale count while another correct occurrence lets the page pass. Check every
# authored component-count claim on the public surfaces in both languages.
public_surfaces = (
    ROOT / "index.html",
    ROOT / "README.md",
    ROOT / "site/Components.dc.html",
    ROOT / "site/Docs.dc.html",
    ROOT / "site/DsSite.dc.html",
    ROOT / "site/Examples.dc.html",
    ROOT / "llms.txt",
    ROOT / "skills/SKILL.md",
)
def current_text(path):
    """A page's text without its changelog history, whose counts are true for their release.

    The history block is blanked line for line, so reported line numbers stay right.
    """
    source = path.read_text()
    start = source.find("id: 'changelog'")
    if start < 0:
        return source
    end = source.find("\n      ] },", start)
    if end < 0:
        # Fail closed: blanking to the end of the file would hide every count after it.
        raise ValueError(f"{path}: changelog section has no closing '      ] }},' line")
    return source[:start] + re.sub(r"[^\n]", " ", source[start:end]) + source[end:]


component_claim_patterns = (
    re.compile(r"\b(\d+)\s+accessible\s+(?:React\s+)?components\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+komponen\s+aksesibel\b", re.IGNORECASE),
    re.compile(r"\bthe\s+(\d+)\s+components\b", re.IGNORECASE),
    re.compile(r"\bsame\s+(\d+)\s+components\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+components\s+in\s+\d+\s+groups\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+components\s+in\s+/components/<group>/\s+across\s+\d+\s+groups\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+(?:components|primitives)\s+across\s+\d+\s+groups\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+komponen\s+dalam\s+\d+\s+grup\b", re.IGNORECASE),
    re.compile(r"\b(?:all|seluruh)\s+(\d+)\s+(?:components|komponen)\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+(?:components|komponen)\s+·", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+components\s+\(source\b", re.IGNORECASE),
)
for path in public_surfaces:
    source = current_text(path)
    for pattern in component_claim_patterns:
        for match in pattern.finditer(source):
            if int(match.group(1)) != facts["components"]:
                line = source[: match.start()].count("\n") + 1
                failures.append(
                    f"{path.relative_to(ROOT)}:{line}: stale public component count "
                    f"{match.group(1)} (expected {facts['components']})"
                )

token_claim_patterns = (
    re.compile(r"\b(\d+)\s+(?:unique\s+)?design\s+tokens?\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+unique\s+tokens?(?:\s+names?)?\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+token\s+unik\b", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+(?:tokens|token)\s+·", re.IGNORECASE),
    re.compile(r"\b(\d+)\s+(?:tokens|token),", re.IGNORECASE),
)
for path in public_surfaces:
    source = current_text(path)
    for pattern in token_claim_patterns:
        for match in pattern.finditer(source):
            if int(match.group(1)) != facts["tokens"]:
                line = source[: match.start()].count("\n") + 1
                failures.append(
                    f"{path.relative_to(ROOT)}:{line}: stale public token count "
                    f"{match.group(1)} (expected {facts['tokens']})"
                )

# Group and icon counts, in both languages. A count of groups means the
# component folders; a count of icons means the SVG files the package ships.
count_claims = (
    ("group", "groups", re.compile(r"\b(\d+)\s+(?:groups|grup)\b", re.IGNORECASE)),
    ("icon", "icons", re.compile(r"\b(\d+)\s+(?:curated\s+)?(?:icons|ikon|glyphs)\b", re.IGNORECASE)),
)
for path in public_surfaces:
    source = current_text(path)
    for label, fact, pattern in count_claims:
        for match in pattern.finditer(source):
            if int(match.group(1)) != facts[fact]:
                line = source[: match.start()].count("\n") + 1
                failures.append(
                    f"{path.relative_to(ROOT)}:{line}: stale public {label} count "
                    f"{match.group(1)} (expected {facts[fact]})"
                )

# Catch the common partial-update failure even when the expected string appears
# elsewhere on the same page.
for path in (ROOT / "site/Components.dc.html", ROOT / "site/Docs.dc.html", ROOT / "site/DsSite.dc.html"):
    for stale in re.findall(r"(\d+) accessible React? ?components", path.read_text()):
        if int(stale) != facts["components"]:
            failures.append(f"{path.relative_to(ROOT)}: stale public component count {stale}")

if failures:
    print("\n".join(failures))
    sys.exit(1)

print(
    "public facts synchronized "
    f"({facts['components']} components in {facts['groups']} groups, {facts['icons']} icons, "
    f"{facts['tokens']} tokens, {facts['blocks']} blocks, "
    f"{facts['starters']} starters, v{facts['version']})"
)
