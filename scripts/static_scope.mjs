// The files the static checks (lint, format, dead code) look at: hand-written code that git tracks.
//
// Generated output follows its generator, so it is never linted or formatted by hand. This list is the one
// place that says which files those are; check_lint, check_format and check_dead_code all read it.
import { execFileSync } from 'node:child_process';

export const ROOT = new URL('..', import.meta.url).pathname;

const CODE = /\.(?:js|jsx|mjs|cjs|ts)$/;

// Written by a script in check_all.mjs (GENERATED_PATHS) or by the bundler.
const GENERATED = [
  /^_ds_bundle\.js$/,
  /^components\/runtime\/glyphs\.jsx$/,
  /^registry\//,
  /^site\/registry(?:\/|\.js$)/,
  /^tailwind\.preset\.js$/,
  /^browser\/theme(?:-init)?\.(?:js|d\.ts)$/,
  /^packages\/guard\/src\/generated\//,
  /^packages\/[^/]+\/dist\//,
];

// Upstream builds copied unchanged (site/vendor/, THIRD_PARTY_NOTICES.md). Not ours to lint or format;
// scripts/check_cdn_sri.mjs checks them byte for byte against their pins.
const VENDORED = [/^site\/vendor\//];

export function isSource(file) {
  return CODE.test(file) && ![...GENERATED, ...VENDORED].some((pattern) => pattern.test(file));
}

export function trackedFiles() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return out.split('\0').filter(Boolean);
}

export function sourceFiles() {
  return trackedFiles().filter(isSource);
}
