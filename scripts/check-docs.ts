/*
 * Deterministic docs/script consistency check: mode counts, README script table, vercel build
 * wording and documentation of the workflow scripts. Catches drift between docs and config.
 *
 *   bun scripts/check-docs.ts
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const failures: string[] = [];

const registry = read('src/lib/modes/registry.ts');
const modeIds = [...registry.matchAll(/^\t\tid: '([a-z0-9]+)',/gmu)].map((match) => match[1]);
const routeIds = readdirSync(join(root, 'src/routes/play'), { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name)
	.sort();
const modes = modeIds.length;
if (modes === 0) failures.push('registry mode count could not be parsed');

const readme = read('README.md');
const readmeCount = readme.match(/\*\*(\d+) playable game modes\*\*/u)?.[1];
if (Number(readmeCount) !== modes)
	failures.push(`README says ${readmeCount ?? 'no'} playable game modes, registry has ${modes}`);
const missingRoutes = modeIds.filter((id) => !routeIds.includes(id));
if (missingRoutes.length > 0)
	failures.push(`Registry ids without a play route: ${missingRoutes.join(', ')}`);

const pkg = JSON.parse(read('package.json')) as { scripts?: Record<string, string> };
const scripts = pkg.scripts ?? {};
const readmeSection = readme.slice(
	readme.indexOf('## Scripts'),
	readme.indexOf('## Quality gates')
);
for (const required of [
	'verify',
	'check:docs',
	'check:scripts',
	'dev:ready',
	'dev:doctor',
	'audit:layout',
	'test:target',
	'test:deploy',
	'test:bot',
	'agent:notes',
	'check',
	'lint',
	'format',
	'test',
	'build',
	'i18n:compile'
]) {
	if (!(required in scripts)) failures.push(`package.json is missing script "${required}"`);
	if (!readmeSection.includes(`\`bun run ${required}\``))
		failures.push(`README script table does not mention "bun run ${required}"`);
}

const vercel = JSON.parse(read('vercel.json')) as { buildCommand?: string };
const buildCommand = vercel.buildCommand ?? '';
const bunCommand = '(?:bun|bunx bun@\\S+)';
if (!new RegExp(`^${bunCommand} fmt --check\\b`, 'u').test(buildCommand))
	failures.push('vercel.json buildCommand does not run bun fmt --check');
if (!new RegExp(`(?:^|&&\\s*)${bunCommand} lint\\b`, 'u').test(buildCommand))
	failures.push('vercel.json buildCommand does not run bun lint');
if (!new RegExp(`(?:^|&&\\s*)${bunCommand} run build\\b`, 'u').test(buildCommand))
	failures.push('vercel.json buildCommand does not run bun run build');
if (readme.includes('bun fmt && bun lint && bun run build'))
	failures.push('README still claims Vercel builds with `bun fmt` (fixing mode)');
if (!readme.includes(buildCommand))
	failures.push(`README does not quote the current vercel build command (${buildCommand})`);

const changelogDoc = read('docs/agents/changelog.md');
for (const flag of ['--help', '--push', '--dry-run']) {
	if (!changelogDoc.includes(flag))
		failures.push(`docs/agents/changelog.md does not mention ${flag}`);
}
if (!readme.includes('bun run verify')) failures.push('README does not mention bun run verify');
if (!existsSync(join(root, 'tsconfig.scripts.json')))
	failures.push('tsconfig.scripts.json is missing');
const testWorkflow = read('.github/workflows/test.yml');
const verifyLine = testWorkflow.match(/verify\.ts --only=([^\s"']+)/u)?.[1]?.split(',') ?? [];
for (const step of ['docs', 'scripts']) {
	if (!verifyLine.includes(step))
		failures.push(`.github/workflows/test.yml checks job does not include the ${step} step`);
}
const devDependencies = (pkg as { devDependencies?: Record<string, string> }).devDependencies ?? {};
if (
	/\*\*Playwright\*\* for the smoke test/u.test(readme) &&
	!('@playwright/test' in devDependencies)
)
	failures.push('README presents Playwright as installed without @playwright/test in package.json');

const pageLinksPath = join(root, 'docs/page-links.md');
if (existsSync(pageLinksPath)) {
	const links = read('docs/page-links.md');
	const absent = routeIds.filter((id) => !links.includes(`/play/${id}`));
	if (absent.length > 0)
		failures.push(`docs/page-links.md lacks route entries: ${absent.join(', ')}`);
}

if (failures.length > 0) {
	console.error('Docs consistency check failed:');
	for (const failure of failures) console.error(`- ${failure}`);
	process.exitCode = 1;
} else {
	console.log(`Docs consistency check passed (${modes} modes, ${routeIds.length} routes).`);
}
