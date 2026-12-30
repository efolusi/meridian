#!/usr/bin/env node
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const TERMINAL = new Set(['completed']);

// Longer than the slowest checks.yml chain (35 minutes) plus queue time. The timeouts of the jobs that call this
// script (publish build, production deploy) must stay above this wait plus their own work: tests/checks-wait.test.mjs.
export const DEFAULT_TIMEOUT_MS = 60 * 60_000;

export function selectExactRun(runs, sha) {
  const exact = runs
    .filter(run => run?.head_sha === sha && run?.event === 'push')
    .sort((a, b) => (b.run_attempt ?? 0) - (a.run_attempt ?? 0) || (b.id ?? 0) - (a.id ?? 0));
  return exact[0] ?? null;
}

export async function requireSuccessfulChecks({
  repository,
  sha: shaInput,
  token,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  intervalMs = 10_000,
  retryBaseMs = 2_000,
  retryMaxMs = 30_000,
  fetchImpl = fetch,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
  now = Date.now,
}) {
  assert.match(repository, /^[^/]+\/[^/]+$/, 'repository must be owner/name');
  assert.match(shaInput, /^[0-9a-f]{40}$/i, 'sha must be a full commit SHA');
  // GitHub reports head_sha in lower case and selectExactRun compares with ===.
  const sha = shaInput.toLowerCase();
  assert.ok(token, 'GITHUB_TOKEN is required');
  const deadline = now() + timeoutMs;
  // head_sha keeps the lookup on this commit's runs: without it only the newest 100 main pushes are listed
  // and a deploy of an older tag would wait out the whole limit.
  const url = `https://api.github.com/repos/${repository}/actions/workflows/checks.yml/runs?branch=main&event=push&head_sha=${sha}&per_page=100`;

  // A 5xx or a network error is GitHub being briefly unavailable: retry with backoff
  // inside the same time limit. A 4xx is a real answer (token, repository, rate limit)
  // and fails at once. The limit running out still fails closed.
  let failures = 0;
  let lastTransient = '';
  while (now() < deadline) {
    let response;
    try {
      response = await fetchImpl(url, {
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'x-github-api-version': '2022-11-28',
        },
      });
    } catch (error) {
      response = { ok: false, networkError: error?.message ?? String(error) };
    }
    if (!response.ok) {
      const transient = response.networkError !== undefined || response.status >= 500;
      if (!transient) throw new Error(`checks lookup failed with HTTP ${response.status}`);
      lastTransient = response.networkError !== undefined
        ? `network error: ${response.networkError}`
        : `HTTP ${response.status}`;
      const backoff = Math.min(retryBaseMs * 2 ** failures, retryMaxMs);
      failures += 1;
      console.log(`checks lookup failed (${lastTransient}); retrying in ${backoff} ms`);
      await sleep(Math.max(0, Math.min(backoff, deadline - now())));
      continue;
    }
    failures = 0;
    const run = selectExactRun((await response.json()).workflow_runs ?? [], sha);
    if (!run) {
      console.log(`waiting for checks.yml push run at ${sha}`);
    } else if (TERMINAL.has(run.status)) {
      if (run.conclusion !== 'success') {
        throw new Error(`checks.yml run ${run.id} for ${sha} concluded ${run.conclusion}`);
      }
      console.log(`checks.yml run ${run.id} succeeded for exact SHA ${sha}`);
      return run;
    } else {
      console.log(`waiting for checks.yml run ${run.id} at ${sha}: ${run.status}`);
    }
    await sleep(intervalMs);
  }
  throw new Error(`timed out waiting for successful checks.yml at ${sha}${lastTransient ? `; last lookup error: ${lastTransient}` : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await requireSuccessfulChecks({
    repository: process.env.GITHUB_REPOSITORY ?? '',
    sha: process.env.GITHUB_SHA ?? '',
    token: process.env.GITHUB_TOKEN ?? '',
    timeoutMs: Number(process.env.CHECKS_GATE_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS),
  });
}
