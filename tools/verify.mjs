// npm run verify: runs every automated check; exits 0 only if all pass. Steps are added as the project grows.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const steps = [
  ['svelte-check', 'npm', ['run', 'check']],
  ['vitest', 'npx', ['vitest', 'run']],
  ['build', 'npx', ['vite', 'build']],
];
// the GitHub Pages build under its base path first: the main suite's server then builds build/ again at the root
if (existsSync('tests/deploy') && existsSync('playwright.deploy.config.ts')) {
  steps.push(['playwright (base path)', 'npx', ['playwright', 'test', '-c', 'playwright.deploy.config.ts']]);
}
if (existsSync('tests/e2e') && existsSync('playwright.config.ts')) steps.push(['playwright', 'npx', ['playwright', 'test']]);
// after the main suite, whose server left a build at the root in build/
if (existsSync('lighthouserc.json')) steps.push(['lighthouse', 'node', ['tools/lighthouse.mjs']]);
for (const [name, cmd, args] of steps) {
  console.log(`\n=== verify: ${name} ===`);
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  if (r.status !== 0) { console.error(`verify FAILED at: ${name}`); process.exit(r.status || 1); }
}
console.log('\nverify OK');
