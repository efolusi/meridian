// One name per component. The docs list a component by an exported name
// (Radio, Toaster, FeatureCard); the registry item is named by the build
// (radio-group, toast, featuregrid), and that name is an install contract.
// The registry carries both: the item name, and `meta.docsName`. Both spellings
// find the item, in any case, and what a person sees is the docs name.
//
// Pure functions over registry index items, shared by the CLI and the MCP
// server. mcp/names.mjs is a generated copy of this file
// (scripts/build_pkg_cli.mjs): edit this one.

const TITLE_SEPARATOR = ' + ';

/** A UI component: a registry:ui item that has a docs name. The shared runtime item has none. */
export function isComponent(item) {
  return item.type === 'registry:ui' && typeof item.meta?.docsName === 'string';
}

/** The name people see: the docs name of a component, the registry name of anything else. */
export function docsName(item) {
  return isComponent(item) ? item.meta.docsName : item.name;
}

/**
 * Every spelling that finds a component: its registry name, its docs name and
 * each name the item exports (the registry title lists them joined by " + ").
 */
export function componentKeys(item) {
  return [item.name, item.meta.docsName, ...String(item.title ?? '').split(TITLE_SEPARATOR)].filter(Boolean);
}

/**
 * The item an input names, or undefined. A registry name wins; then the other
 * spellings of a component. Case does not matter.
 */
export function findItem(items, input) {
  const wanted = String(input).toLowerCase();
  return (
    items.find((item) => item.name === wanted) ??
    items.find((item) => isComponent(item) && componentKeys(item).some((key) => key.toLowerCase() === wanted))
  );
}
