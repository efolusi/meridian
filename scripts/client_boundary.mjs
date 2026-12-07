// Does a component module need the `'use client'` directive?
//
// Under the Next.js App Router a module without the directive runs on the server when a Server Component imports
// it. It then may not use state, effects, context or browser APIs, may not call a function that lives in a client
// module, and may not hand a function to an element as a prop. A module that does none of this is safe on the
// server, and without the directive a page that only renders it ships no JavaScript for it.
//
// The rule works on the compiled syntax tree (JSX is already createElement calls) and is deliberately strict: when it
// cannot tell, the module needs the directive. It returns the reasons, so a failure says what to change.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Babel = require('@babel/standalone');

const BROWSER_GLOBALS = new Set([
  'window',
  'document',
  'navigator',
  'matchMedia',
  'localStorage',
  'sessionStorage',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'ResizeObserver',
  'IntersectionObserver',
  'MutationObserver',
  'getComputedStyle',
  'location',
  'history',
  'CSS',
  'Image',
  'FileReader',
  'screen',
  'Audio',
]);
// useId, useMemo and useCallback also exist in the server subset of React, but the rule stays strict about them: a module that uses one
// reads as interactive. useId is the one a server module may use.
const REACT_CLIENT_ONLY = /^(?:use(?!Id$)[A-Z]\w*|createContext|Component|PureComponent|startTransition|flushSync)$/;

function walk(node, visit, parent = null) {
  if (!node || typeof node.type !== 'string') return;
  visit(node, parent);
  for (const key of Object.keys(node)) {
    if (
      key === 'loc' ||
      key === 'start' ||
      key === 'end' ||
      key === 'extra' ||
      key === 'leadingComments' ||
      key === 'trailingComments'
    )
      continue;
    const value = node[key];
    if (Array.isArray(value)) for (const item of value) walk(item, visit, node);
    else if (value && typeof value.type === 'string') walk(value, visit, node);
  }
}

// Every name a declaration or a parameter pattern binds, so a parameter called `window` is not the global.
function declare(pattern, into) {
  if (!pattern) return;
  if (pattern.type === 'Identifier') into.add(pattern.name);
  else if (pattern.type === 'ObjectPattern')
    for (const p of pattern.properties) declare(p.type === 'RestElement' ? p.argument : p.value, into);
  else if (pattern.type === 'ArrayPattern') for (const e of pattern.elements) declare(e, into);
  else if (pattern.type === 'AssignmentPattern') declare(pattern.left, into);
  else if (pattern.type === 'RestElement') declare(pattern.argument, into);
}

/**
 * @param {string} source the module source (JSX allowed)
 * @returns {{ needs: boolean, reasons: string[] }}
 */
export function analyseClientBoundary(source) {
  const { ast } = Babel.transform(source, {
    ast: true,
    code: false,
    presets: [['react', { runtime: 'classic' }]],
    filename: 'module.jsx',
  });
  const reasons = new Set();
  const localImports = new Set(); // names imported from a relative module
  const bound = new Set(); // names the module declares itself (so `window` as a parameter is not the global)

  walk(ast.program, (n) => {
    if (n.type === 'ImportDeclaration') {
      const from = n.source.value;
      if (from === 'react-dom' || from.startsWith('react-dom/')) reasons.add(`imports ${from}`);
      if (from.startsWith('.')) for (const s of n.specifiers) localImports.add(s.local.name);
    }
    if (n.type === 'VariableDeclarator') declare(n.id, bound);
    if (n.type === 'FunctionDeclaration' && n.id) bound.add(n.id.name);
    if (
      (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') &&
      n.params
    ) {
      for (const p of n.params) declare(p, bound);
    }
  });

  walk(ast.program, (n, parent) => {
    if (n.type === 'ClassDeclaration' && n.superClass) reasons.add('declares a class component');
    if (n.type === 'CallExpression') {
      const c = n.callee;
      if (c.type === 'Identifier' && REACT_CLIENT_ONLY.test(c.name)) reasons.add(`calls ${c.name}()`);
      if (c.type === 'Identifier' && localImports.has(c.name))
        reasons.add(`calls ${c.name}(), a function of another module of the package`);
      if (
        c.type === 'MemberExpression' &&
        c.object.type === 'Identifier' &&
        c.object.name === 'React' &&
        c.property.type === 'Identifier' &&
        REACT_CLIENT_ONLY.test(c.property.name)
      ) {
        reasons.add(`calls React.${c.property.name}()`);
      }
      if (
        c.type === 'MemberExpression' &&
        c.property.type === 'Identifier' &&
        /^(?:addEventListener|removeEventListener|focus|blur|scrollIntoView|getBoundingClientRect|querySelector|querySelectorAll)$/.test(
          c.property.name,
        )
      ) {
        reasons.add(`calls .${c.property.name}()`);
      }
      // a function handed to an element or a component as a prop: createElement(type, { onX: () => ... })
      const isCreate =
        (c.type === 'MemberExpression' && c.property.name === 'createElement') ||
        (c.type === 'Identifier' && c.name === 'createElement');
      // props written as an object literal, or as a spread that Babel compiles to a call (_extends({}, rest, { onClick }), Object.assign)
      const propObjects = [];
      const props = n.arguments[1];
      if (isCreate && props) {
        if (props.type === 'ObjectExpression') propObjects.push(props);
        else if (props.type === 'CallExpression')
          for (const a of props.arguments) if (a.type === 'ObjectExpression') propObjects.push(a);
      }
      for (const obj of propObjects) {
        for (const p of obj.properties) {
          const v = p.type === 'ObjectProperty' ? p.value : null;
          if (v && (v.type === 'ArrowFunctionExpression' || v.type === 'FunctionExpression'))
            reasons.add('passes an inline function as a prop');
          if (
            p.type === 'ObjectProperty' &&
            p.key &&
            (p.key.name || p.key.value) &&
            /^on[A-Z]/.test(String(p.key.name || p.key.value))
          )
            reasons.add(`sets the ${p.key.name || p.key.value} prop`);
          // forwarding the ref a parent gave (an identifier) is not a reason; a callback ref written here is
          if (
            p.type === 'ObjectProperty' &&
            p.key &&
            (p.key.name === 'ref' || p.key.value === 'ref') &&
            p.value.type !== 'Identifier'
          )
            reasons.add('sets a ref');
        }
      }
    }
    if (n.type === 'Identifier' && BROWSER_GLOBALS.has(n.name) && !bound.has(n.name)) {
      // a property name (`a.window`) or an object key is not the global
      const isProp =
        parent &&
        ((parent.type === 'MemberExpression' && parent.property === n && !parent.computed) ||
          (parent.type === 'ObjectProperty' && parent.key === n && !parent.computed));
      if (!isProp) reasons.add(`uses the browser global ${n.name}`);
    }
  });
  return { needs: reasons.size > 0, reasons: [...reasons].sort() };
}
