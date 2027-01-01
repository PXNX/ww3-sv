<!--
	The update sheet: when a new deployment is detected it opens by itself as a bottom sheet,
	fetches the new app shell right away (the HTML plus the scripts and styles it names) and shows
	real byte progress and download speed, then offers a restart. It cannot be dismissed: the app
	on screen is already out of date. The mascot above the bar is a button, so tapping it makes it
	react while the download runs.
-->
<script lang="ts">
	import { updated } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import CharacterMascot from './CharacterMascot.svelte';
	import Confetti from './Confetti.svelte';
	import type { MascotPose } from '#lib/theme/character.js';
	import IconRefresh from '~icons/lucide/refresh-cw';

	type Phase = 'fetching' | 'ready' | 'error';

	// In dev there is no deployment to detect, so `?update` shows the sheet for a look
	const devFlag = import.meta.env.DEV && new URLSearchParams(location.search).has('update');
	const visible = $derived(Boolean(updated.current) || devFlag);

	let dialog: HTMLDialogElement | undefined = $state();

	// A native bottom sheet: it opens by itself and stays in the top layer until the app restarts
	$effect(() => {
		if (!dialog) return;
		if (visible && !dialog.open) dialog.showModal();
		else if (!visible && dialog.open) dialog.close();
	});

	let phase = $state<Phase>('fetching');
	let loaded = $state(0);
	let total = $state(0);
	let filesDone = $state(0);
	let filesTotal = $state(0);
	let speed = $state(0); // bytes per second, smoothed
	let attempt = $state(0);

	// Once the new files are in, take over: the character celebrates and the app reloads by
	// itself. A reload that did not clear the update is not repeated within a minute, so a stale
	// worker cannot loop the app; only when the reload cannot be scheduled does the button remain.
	const RELOAD_KEY = 'update:lastAutoReload';
	/** How long the celebration runs before the reload; the animation is timed to match */
	const CELEBRATE_MS = 2400;
	/** Whether the reload is on its way, so no button is needed */
	let autoRestart = $state(false);
	$effect(() => {
		if (phase !== 'ready') return;
		// Storage can be blocked (private mode, some webviews): then the restart button remains
		let last = 0;
		try {
			last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) || 0;
		} catch {
			autoRestart = false;
			return;
		}
		if (Date.now() - last < 60_000) {
			autoRestart = false;
			return;
		}
		autoRestart = true;
		const timer = setTimeout(
			() => {
				try {
					sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
				} catch {
					return;
				}
				location.reload();
			},
			prefersReducedMotion() ? 900 : CELEBRATE_MS
		);
		return () => clearTimeout(timer);
	});

	const progress = $derived(
		phase === 'ready'
			? 1
			: total > 0
				? Math.min(0.99, loaded / total)
				: filesTotal > 0
					? Math.min(0.99, filesDone / filesTotal)
					: 0
	);

	// The mascot: it reacts to taps and changes mood with the download
	const POSES: MascotPose[] = ['idle', 'smug', 'shocked', 'rage', 'sweating'];
	let tapPose = $state<MascotPose | null>(null);
	let taps = $state(0);
	let tapTimer: ReturnType<typeof setTimeout> | undefined;
	const pose = $derived<MascotPose>(
		tapPose ?? (phase === 'ready' ? 'smug' : phase === 'error' ? 'crying' : 'sweating')
	);
	function poke() {
		tapPose = POSES[taps % POSES.length];
		taps += 1;
		clearTimeout(tapTimer);
		tapTimer = setTimeout(() => (tapPose = null), 1400);
	}

	function formatBytes(bytes: number): string {
		if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
		if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
		return `${Math.round(bytes)} B`;
	}

	function formatSpeed(bytesPerSecond: number): string {
		if (bytesPerSecond >= 1024 * 1024) return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
		return `${Math.max(0, Math.round(bytesPerSecond / 1024))} KB/s`;
	}

	/** App assets the new HTML names: scripts, stylesheets and preloaded modules on this origin */
	function assetUrls(html: string): string[] {
		const doc = new DOMParser().parseFromString(html, 'text/html');
		const urls = new Set<string>();
		for (const element of doc.querySelectorAll(
			'script[src], link[rel="stylesheet"][href], link[rel="modulepreload"][href]'
		)) {
			const href = element.getAttribute('src') ?? element.getAttribute('href');
			if (!href) continue;
			const url = new URL(href, location.href);
			if (url.origin === location.origin) urls.add(url.href);
		}
		return [...urls];
	}

	async function download(
		url: string,
		onChunk: (bytes: number, expected?: number) => void
	): Promise<void> {
		const response = await fetch(url, { cache: 'no-store' });
		if (!response.ok) throw new Error(`${response.status} ${url}`);
		const length = Number(response.headers.get('content-length')) || 0;
		onChunk(0, length);
		if (!response.body) {
			onChunk(length, length);
			return;
		}
		const reader = response.body.getReader();
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			onChunk(value.byteLength, 0);
		}
	}

	async function start() {
		phase = 'fetching';
		loaded = 0;
		total = 0;
		filesDone = 0;
		filesTotal = 0;
		speed = 0;
		const startedAt = performance.now();
		let bytes = 0;
		const add = (count: number, expected = 0) => {
			bytes += count;
			loaded = bytes;
			if (expected > 0) total += expected;
			const seconds = (performance.now() - startedAt) / 1000;
			// Overall average, eased so the readout does not jump around
			if (seconds > 0.15)
				speed = speed === 0 ? bytes / seconds : speed * 0.8 + (bytes / seconds) * 0.2;
		};
		try {
			const htmlResponse = await fetch(location.href, { cache: 'no-store' });
			const html = await htmlResponse.text();
			add(
				new TextEncoder().encode(html).byteLength,
				Number(htmlResponse.headers.get('content-length')) || 0
			);
			const assets = assetUrls(html);
			filesTotal = assets.length + 1;
			filesDone = 1;
			for (const url of assets) {
				await download(url, add);
				filesDone += 1;
			}
			// Ask the service worker for the new build as well, so the reload really gets it
			try {
				const registration = await navigator.serviceWorker?.getRegistration();
				await registration?.update();
			} catch {
				// The fetch above already warmed the new build; a reload still picks it up
			}
			phase = 'ready';
			speed = 0;
		} catch {
			phase = 'error';
		}
	}

	$effect(() => {
		if (!visible) return;
		void attempt;
		void start();
		return () => clearTimeout(tapTimer);
	});

	function restart() {
		location.reload();
	}
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom"
	aria-labelledby="update-screen-title"
	aria-describedby="update-screen-body"
	oncancel={(event) => event.preventDefault()}
>
	<div
		class="update-screen modal-box relative mx-auto flex w-full max-w-md flex-col items-center gap-2 rounded-t-[18px_10px_16px_8px] border-3 border-ink bg-paper px-4 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center shadow-(--shadow-hard)"
	>
		{#if phase === 'ready'}
			<Confetti />
		{/if}
		<button
			type="button"
			class="update-mascot -mt-1 w-20 shrink-0"
			class:done={phase === 'ready'}
			aria-label={m.update_fetch_character()}
			onclick={poke}
		>
			{#key taps}
				<CharacterMascot {pose} class="w-full {tapPose ? 'mascot-poke' : ''}" />
			{/key}
		</button>

		<h2 id="update-screen-title" class="font-display text-lg leading-tight font-bold">
			{m.update_fetch_title()}
		</h2>
		<p id="update-screen-body" class="text-sm leading-snug opacity-80" aria-live="polite">
			{phase === 'fetching'
				? m.update_fetch_body()
				: phase === 'ready'
					? autoRestart
						? m.update_fetch_restarting()
						: m.update_fetch_ready()
					: m.update_fetch_failed()}
		</p>

		<div class="w-full">
			<div
				class="h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-ink/15"
				role="progressbar"
				aria-label={m.update_fetch_progress_label()}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(progress * 100)}
			>
				<div
					class="update-fill h-full {phase === 'error'
						? 'bg-tie-red'
						: phase === 'ready'
							? 'bg-[#8fd19e]'
							: 'bg-flag-blue'}"
					style:width="{Math.round(progress * 100)}%"
				></div>
			</div>
			<div class="mt-1 flex justify-between text-xs font-bold tabular-nums opacity-70" dir="ltr">
				<span>{Math.round(progress * 100)}%</span>
				<span>
					{#if phase === 'fetching'}
						{formatBytes(loaded)}{total > 0 ? ` / ${formatBytes(total)}` : ''} · {formatSpeed(
							speed
						)}
					{:else if phase === 'ready'}
						{m.update_fetch_done({ size: formatBytes(loaded) })}
					{:else}
						{m.update_fetch_failed_short()}
					{/if}
				</span>
			</div>
		</div>

		{#if phase === 'ready' && !autoRestart}
			<button
				type="button"
				class="btn-chunky mt-1 flex w-full items-center justify-center gap-2 bg-explosion-yellow py-2 text-base"
				onclick={restart}
			>
				<IconRefresh class="size-5" aria-hidden="true" />
				{m.update_fetch_restart()}
			</button>
		{:else if phase === 'error'}
			<button
				type="button"
				class="btn-chunky mt-1 flex w-full items-center justify-center gap-2 py-2 text-base"
				onclick={() => (attempt += 1)}
			>
				<IconRefresh class="size-5" aria-hidden="true" />
				{m.update_fetch_retry()}
			</button>
		{/if}
	</div>
</dialog>

<style>
	.update-fill {
		transition: width 200ms ease-out;
	}
	.update-screen {
		animation: update-rise 420ms cubic-bezier(0.22, 1.1, 0.36, 1);
	}
	:global(dialog.modal)::backdrop {
		animation: update-fade 250ms ease-out;
	}
	.update-mascot {
		animation: update-mascot 2.4s ease-in-out infinite;
	}
	/* The download is done: one joyful jump with a spin, timed to the reload */
	.update-mascot.done {
		animation: update-celebrate 2.2s cubic-bezier(0.3, 1.4, 0.4, 1) both;
		transform-origin: 50% 100%;
	}
	:global(.mascot-poke) {
		animation: mascot-poke 300ms var(--ease-spring);
	}
	@keyframes update-mascot {
		0%,
		100% {
			transform: translateY(0) rotate(-2deg);
		}
		50% {
			transform: translateY(-4px) rotate(2deg);
		}
	}
	@keyframes update-rise {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes update-fade {
		from {
			opacity: 0;
		}
	}
	@keyframes update-celebrate {
		0% {
			transform: translateY(0) scale(1);
		}
		/* crouch */
		8% {
			transform: translateY(0.2rem) scale(1.16, 0.8);
		}
		/* first leap */
		22% {
			transform: translateY(-1.3rem) scale(0.9, 1.14) rotate(-7deg);
		}
		/* land */
		34% {
			transform: translateY(0) scale(1.08, 0.92);
		}
		46% {
			transform: translateY(-0.6rem) scale(0.96, 1.05) rotate(6deg);
		}
		56% {
			transform: translateY(0) scale(1.05, 0.95);
		}
		/* the big spin */
		70% {
			transform: translateY(-1.5rem) rotate(180deg) scale(0.95, 1.05);
		}
		84% {
			transform: translateY(0) rotate(360deg) scale(1.1, 0.9);
		}
		93% {
			transform: translateY(-0.15rem) rotate(360deg) scale(1);
		}
		100% {
			transform: translateY(0) rotate(360deg) scale(1);
		}
	}
	@keyframes mascot-poke {
		0% {
			scale: 1;
		}
		40% {
			scale: 1.15;
		}
		100% {
			scale: 1;
		}
	}
	@keyframes mascot-poke-soft {
		40% {
			scale: 1.06;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		/* The idle wobble stops; the poke is the answer to a tap, so it still plays, shorter and smaller */
		.update-mascot,
		.update-mascot.done,
		.update-screen {
			animation: none;
		}
		.update-fill {
			transition: none;
		}
		:global(dialog.modal)::backdrop {
			animation: none;
		}
		:global(.mascot-poke) {
			animation: mascot-poke-soft 140ms ease-out;
		}
	}
</style>
