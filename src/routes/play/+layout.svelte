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
			// The bot stores and compares seconds; the local stats keep milliseconds
			last_at: Math.floor(m.lastAt / 1000)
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
		const current = mode;
		let stop: (() => void) | null = playStats.start(current);
		// A closed tab or a Mini App sent to the background never unmounts the page: book the
		// session when the page is hidden and start a new one when it comes back, so neither the
		// time is lost nor the hours in the background are counted
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') {
				stop?.();
				stop = null;
				void report();
			} else if (!stop) {
				stop = playStats.start(current);
			}
		};
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			document.removeEventListener('visibilitychange', onVisibility);
			stop?.();
			void report();
		};
	});
</script>

{@render children()}
