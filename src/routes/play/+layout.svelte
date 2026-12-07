<!--
	Tracks time spent in play/learn modes for local statistics.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { playStats } from '#lib/services/playStats.js';
	import { call } from '#lib/services/telegram.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';

	let { children } = $props();
	const account = telegram();

	function modeFromPath(pathname: string): string | null {
		const m = pathname.match(/^\/play\/([^/]+)/);
		return m?.[1] ?? null;
	}

	const mode = $derived(modeFromPath(page.url.pathname));

	async function report() {
		if (account.status !== 'verified') return;
		const modes = playStats.modes().map((m) => ({
			mode: m.mode,
			sessions: m.sessions,
			total_ms: m.totalMs,
			last_at: m.lastAt
		}));
		if (modes.length === 0) return;
		try {
			await call('telemetry_report', { modes });
		} catch {
			// best-effort; local stats remain the source of truth for the player
		}
	}

	$effect(() => {
		if (!mode) return;
		const stop = playStats.start(mode);
		return () => {
			stop();
			void report();
		};
	});
</script>

{@render children()}
