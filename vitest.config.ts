import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// Unit tests cover pure logic only, colocated next to the code as *.test.ts.
// The SvelteKit plugin provides the $lib alias; run `bun run i18n:compile` first (the test script does).
export default defineConfig({
	plugins: [sveltekit()],
	resolve: {
		alias: [
			{
				find: /^~icons\/.+/,
				replacement: fileURLToPath(new URL('./src/lib/testing/iconStub.ts', import.meta.url))
			}
		]
	},
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node',
		// The files of one worker share their modules instead of loading them again for each of the
		// 397 files, which is most of the run otherwise. A test that depends on module state (such
		// as the shared local store) resets it itself with vi.resetModules().
		isolate: false,
		// More workers are not faster here, they only cost memory (one worker per core by default)
		maxWorkers: 4,
		// Heavy suites (chess AI, maze generation) exceed the 5 s default when the machine is busy
		testTimeout: 30000
	}
});
