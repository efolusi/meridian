import { describe, expect, it } from 'vitest';
import { analyseClientBoundary } from '../scripts/client_boundary.mjs';

// The rule that decides whether a component module needs the 'use client' directive. Each reason has a fixture that
// needs it, and the pure shapes (markup, forwardRef, children, a client component used as an element) have one that
// does not. The rule is strict: when it cannot tell, the module needs the directive.
const pure = `
import React from 'react';
import { Icon } from '../icons/Icon.js';
export const Stat = React.forwardRef(function Stat({ label, children, ...rest }, ref) {
  return <div ref={ref} {...rest}><Icon name="plus" />{label}{React.Children.toArray(children)}</div>;
});
`;

const reasons = (src) => analyseClientBoundary(src);

describe('a module with none of the client-only features is safe on the server', () => {
  it('markup, forwardRef, Children and a client component used as an element', () => {
    expect(reasons(pure)).toEqual({ needs: false, reasons: [] });
  });
  it('a callback inside the module that is not handed to an element as a prop', () => {
    const r = reasons(
      `import React from 'react';\nexport function List({ items }) { return <ul>{items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>; }`,
    );
    expect(r.needs).toBe(false);
  });
});

describe('each client-only feature needs the directive', () => {
  const cases = {
    'a hook': [
      `import React from 'react';\nexport function A() { const [x] = React.useState(0); return <i>{x}</i>; }`,
      'calls React.useState()',
    ],
    'a named hook import': [
      `import { useRef } from 'react';\nexport function A() { const r = useRef(null); return <i>{r.current}</i>; }`,
      'calls useRef()',
    ],
    createContext: [
      `import React from 'react';\nconst C = React.createContext(null);\nexport function A() { return <C.Provider value={1} />; }`,
      'calls React.createContext()',
    ],
    'a class component': [
      `import React from 'react';\nexport class A extends React.Component { render() { return <i />; } }`,
      'declares a class component',
    ],
    'a browser global': [
      `import React from 'react';\nexport function A() { return <i>{typeof window}</i>; }`,
      'uses the browser global window',
    ],
    'a function of another module of the package': [
      `import React from 'react';\nimport { mergeRefs } from '../runtime/runtime.js';\nexport function A({ r }) { return <i ref={mergeRefs(r)} />; }`,
      'calls mergeRefs(), a function of another module of the package',
    ],
    'an inline function as a prop': [
      `import React from 'react';\nexport function A({ go }) { return <b onClick={() => go()}>x</b>; }`,
      'passes an inline function as a prop',
    ],
    'an event handler prop': [
      `import React from 'react';\nexport function A({ go }) { return <b onClick={go}>x</b>; }`,
      'sets the onClick prop',
    ],
    'a callback ref': [
      `import React from 'react';\nexport function A({ go }) { return <b ref={(el) => go(el)}>x</b>; }`,
      'sets a ref',
    ],
    'react-dom': [
      `import React from 'react';\nimport { createPortal } from 'react-dom';\nexport function A() { return <i />; }`,
      'imports react-dom',
    ],
    'a DOM method': [
      `import React from 'react';\nexport function A({ el }) { el.addEventListener('x', () => {}); return <i />; }`,
      'calls .addEventListener()',
    ],
  };
  for (const [name, [src, reason]] of Object.entries(cases)) {
    it(name, () => {
      const r = reasons(src);
      expect(r.needs).toBe(true);
      expect(r.reasons).toContain(reason);
    });
  }
  it('a handler written next to a spread of props, and a forwarded ref that is not a reason', () => {
    const r = reasons(
      `import React from 'react';\nexport function A({ go, ...rest }) { return <a {...rest} onClick={go}>x</a>; }`,
    );
    expect(r.needs).toBe(true);
    expect(r.reasons).toContain('sets the onClick prop');
    expect(
      reasons(`import React from 'react';\nexport function A({ r, ...rest }) { return <a {...rest} ref={r}>x</a>; }`)
        .needs,
    ).toBe(false);
  });
  it('globals and hooks that exist on the server do not demand the directive', () => {
    const r = reasons(
      `import { useId } from 'react';\nexport function A() { const u = new URL('https://x.test'); setTimeout(() => {}, 0); return <i id={useId()}>{u.host}{typeof fetch}</i>; }`,
    );
    expect(r).toEqual({ needs: false, reasons: [] });
  });
  it('a parameter or a property that is named like a global is not the global', () => {
    const r = reasons(
      `import React from 'react';\nexport function A({ window }) { return <i>{window}</i>; }\nexport const o = { document: 1 };`,
    );
    expect(r.needs).toBe(false);
  });
});
