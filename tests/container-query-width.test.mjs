import { describe, expect, it } from 'vitest';
import { componentRules } from './helpers/component-css.mjs';

// An element that is a size container (container-type or container with inline-size) takes no width from its content.
// Inside a parent that sizes its children to their content, such as a centred flex row, it shrinks to 0 px and the
// component inside it disappears. So every such rule gives the element a width of its own.
const isSizeContainer = (body) =>
  /(?:^|;)\s*container-type:\s*(?:inline-size|size)\b/.test(body) ||
  /(?:^|;)\s*container:\s*[^;]*\/\s*(?:inline-size|size)\b/.test(body);
const hasOwnWidth = (body) =>
  /(?:^|;)\s*(?:inline-size|width):\s*(?!auto|fit-content|min-content|max-content)[^;]+/.test(body);

describe('size containers have a width of their own', () => {
  const containers = componentRules().filter((r) => isSizeContainer(r.body));

  it('finds the container rules (the scan sees them)', () => {
    expect(containers.map((r) => r.selector)).toContain('.ef-matrix');
  });

  it.each(containers.map((r) => [`${r.file} ${r.selector}`, r.body]))('%s sets its width', (_, body) => {
    expect(hasOwnWidth(body)).toBe(true);
  });

  it('catches a container without one (the scan itself, on a bad rule)', () => {
    expect(hasOwnWidth('container:x / inline-size;display:flex')).toBe(false);
    expect(hasOwnWidth('container:x / inline-size;inline-size:100%')).toBe(true);
    expect(hasOwnWidth('container-type:inline-size;width:auto')).toBe(false);
  });
});
