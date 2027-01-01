import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import Icons from 'unplugin-icons/vite';
import vercelAdapter from '@sveltejs/adapter-vercel';
import staticAdapter from '@sveltejs/adapter-static';
import bunAdapter from '@sveltejs/adapter-bun';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
	plugins: [
		sveltekit({
			preprocess: vitePreprocess(),

			// Also checked whenever the app regains focus; drives the update hint on the start screen
			version: { pollInterval: 5 * 60 * 1000 },

			// Absolute asset URLs, so the start page the service worker serves offline for an unknown
			// deep URL still finds its scripts and styles
			paths: { relative: false },

			// Vercel by default; Functions run on Vercel's Bun runtime, its version is set by bunVersion in
			// vercel.json. ADAPTER=static writes a plain folder (build/) for hosts
			// that serve static files only, such as Telegram Serverless
			adapter:
				process.env.ADAPTER === 'static'
					? staticAdapter({ pages: 'build', assets: 'build', strict: true })
					: process.env.VERCEL
						? vercelAdapter({ runtime: 'bun1.x' })
						: bunAdapter({ buildOptions: { compile: { aot: true } } })
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			// Physical message files on disk: the virtual modules of the default structure only
			// resolve inside the Vite plugin, and vitest imports the messages directly.
			outputStructure: 'message-modules',
			// A manual choice is remembered in local storage; otherwise the browser language decides
			strategy: ['localStorage', 'preferredLanguage', 'baseLocale']
		}),
		tailwindcss(),
		Icons({ compiler: 'svelte' })
	],
	server: {
		// A fixed port of this project's own: 3021 is not used by the sibling projects or their bots,
		// and strictPort makes a clash fail loudly instead of silently drifting to someone else's port
		port: 3021,
		strictPort: true,
		watch: {
			ignored: (path) =>
				/[\\/](node_modules|\.git|build|dist|\.vercel)[\\/]/.test(path) ||
				(path.includes('.svelte-kit') && !path.includes('paraglide'))
		}
	}
});
