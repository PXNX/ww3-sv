<!--
	Red Square playfield: the parade scene with the Kremlin wall and the tribune, the lit band in
	front of it, the column that crosses the square, the air targets that have to be shot down, the
	fixed-step loop and the overlays (start card, pause card, the verdict toast, the radio line
	about the next wave, the red flash for a lost mood point). The whole square is the cue, so
	there is no separate button to aim for. The playfield stays left to right and never scrolls.
	Reduced motion: no shake, no marching bob, the toast simply fades.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { ColumnTrait } from '#lib/game/redsquare/columns.js';
	import type { AirKind } from '#lib/game/redsquare/state.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { RedSquareGame } from '#lib/stores/redsquareGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import RedSquareColumn from './RedSquareColumn.svelte';
	import RedSquareScene from './RedSquareScene.svelte';
	import { airName, columnText } from './redsquareText.js';
	import IconPlay from '~icons/lucide/play';

	let { game }: { game: RedSquareGame } = $props();

	let field: HTMLDivElement | undefined = $state();

	const loop = createFixedLoop({
		update: (dtMs) => game.update(dtMs),
		render: () => {}
	});

	onMount(() => {
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			stopHidden();
		};
	});

	$effect(() => {
		if (game.status === 'playing') loop.start();
		else loop.pause();
	});

	// The whole square jolts when a slot is missed
	$effect(() => {
		const count = game.shakeCount;
		if (count === 0 || !field || game.reducedMotion) return;
		field.animate(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: 'translate(-6px, 3px) rotate(-0.4deg)' },
				{ transform: 'translate(6px, -3px) rotate(0.4deg)' },
				{ transform: 'translate(-3px, -2px)' },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 260, easing: 'ease-out' }
		);
	});

	// The band of the crossing in play, which a salute narrows below the wave's own band
	const window = $derived(game.cueWindow);
	const share = $derived(window.end - window.start);
	/** The marker sits in the lit band right now: the band and the marker line light up */
	const inBand = $derived(game.marker >= window.start && game.marker <= window.end);
	/** The last cue was a hit in the centre of the band, so its burst gets the brighter ring */
	const perfectHit = $derived.by(() => {
		const last = game.last;
		return last?.kind === 'hit' && last.perfect;
	});

	// The store mirrors what the HUD shows; the trait is read off the plain rules state once per
	// round, purely so the column can wear its speed lines, dust or sparkles.
	let trait = $state<ColumnTrait>('steady');
	$effect(() => {
		if (game.round > 0) trait = game.state.trait;
	});

	// A puff of flak where a target was shot down: the air is gone without a mood point lost
	let flakId = 0;
	let flak = $state<{ id: number; x: number } | null>(null);
	let lastAir: { kind: AirKind; progress: number } | null = null;
	let lastHurt = 0;
	$effect(() => {
		const air = game.air;
		const hurt = game.hurtCount;
		if (game.status !== 'playing') {
			lastAir = null;
			lastHurt = hurt;
			return;
		}
		if (lastAir && !air && hurt === lastHurt) {
			flak = { id: ++flakId, x: lastAir.progress };
		}
		lastAir = air ? { kind: air.kind, progress: air.progress } : null;
		lastHurt = hurt;
	});

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
			return;
		}
		const target = event.target;
		if (target instanceof HTMLElement && target.closest('input, select, textarea')) return;
		if (event.code === 'KeyP') {
			if (!event.repeat && !(target instanceof HTMLButtonElement)) game.togglePause();
			return;
		}
		if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
			// A focused square or target handles the key itself through its click
			if (target instanceof HTMLButtonElement) return;
			event.preventDefault();
			game.cue();
		}
	}

	// The whole square is one target: a tap anywhere on it cues the column. The target over it is a
	// sibling button, so tapping the drone never also cues.
	function onSquarePointerDown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		game.cue();
	}

	// A click with no pointer behind it (detail 0) comes from the keyboard
	function onSquareClick(event: MouseEvent) {
		if (event.detail === 0) game.cue();
	}

	function onAirPointerDown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		game.shootDown();
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	bind:this={field}
	data-playfield
	dir="ltr"
	class="relative flex w-full flex-1 touch-none flex-col gap-2 overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-sand p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:p-3"
	style:touch-action="none"
>
	<!-- What is crossing the square, and what the radio still claims is up there -->
	<div
		class="flex items-center justify-between gap-2 rounded-md border-3 border-ink bg-paper px-3 py-1.5 shadow-[2px_2px_0_var(--color-ink)]"
	>
		<p
			dir="auto"
			class="min-w-0 truncate font-display text-base leading-tight font-bold sm:text-xl"
			aria-label={m.redsquare_aria_column({ column: columnText(game.column) })}
		>
			{columnText(game.column)}
		</p>
		<p
			dir="auto"
			class="flex shrink-0 items-center gap-1.5 font-display text-xs font-bold tabular-nums sm:text-sm"
			class:text-tie-red={game.interceptors <= 4}
		>
			<span class="interceptor-pip" aria-hidden="true"></span>
			{m.redsquare_hud_interceptors({ count: game.interceptors })}
		</p>
	</div>

	<!-- The square: the band in front of the tribune is the lit target, and any tap on the square cues -->
	<div class="relative min-h-44 flex-1 sm:min-h-56">
		<button
			type="button"
			class="absolute inset-0 block w-full overflow-hidden rounded-md border-3 border-ink bg-stage focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink"
			aria-label="{m.redsquare_cue()}. {m.redsquare_aria_square()}"
			aria-keyshortcuts="Space"
			disabled={game.status !== 'playing'}
			onpointerdown={onSquarePointerDown}
			onclick={onSquareClick}
		>
			<!-- The square itself: sky, wall, tribune, general, searchlights and crowd -->
			<RedSquareScene
				mood={game.mood}
				last={game.last}
				phase={game.phase}
				interceptors={game.interceptors}
				alert={game.air !== null}
				reducedMotion={game.reducedMotion}
			/>

			<!-- The lit band: a warm pool of light on the cobbles, wider at the bottom -->
			<svg
				class="band absolute z-[2]"
				class:in-band={inBand}
				style:left="{window.start * 100}%"
				style:width="{share * 100}%"
				style:top="56%"
				style:height="34%"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
				focusable="false"
			>
				<defs>
					<linearGradient id="rs-band-glow" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#f5c83a" stop-opacity="0.7" />
						<stop offset="0.6" stop-color="#f5c83a" stop-opacity="0.24" />
						<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
					</linearGradient>
				</defs>
				<polygon points="9,0 91,0 100,100 0,100" fill="url(#rs-band-glow)" class="band-pool" />
				<line
					x1="9"
					y1="0"
					x2="0"
					y2="100"
					stroke="#f5c83a"
					stroke-width="2"
					stroke-dasharray="5 5"
					vector-effect="non-scaling-stroke"
				/>
				<line
					x1="91"
					y1="0"
					x2="100"
					y2="100"
					stroke="#f5c83a"
					stroke-width="2"
					stroke-dasharray="5 5"
					vector-effect="non-scaling-stroke"
				/>
				<line
					x1="9"
					y1="0"
					x2="91"
					y2="0"
					stroke="#fff4c9"
					stroke-width="3"
					vector-effect="non-scaling-stroke"
				/>
				<line
					x1="50"
					y1="0"
					x2="50"
					y2="64"
					stroke="#fff4c9"
					stroke-width="1"
					stroke-dasharray="3 5"
					opacity="0.55"
					vector-effect="non-scaling-stroke"
				/>
				<path
					d="M50 2 L51.4 5.4 L55 5.4 L52.2 7.6 L53.2 11 L50 8.9 L46.8 11 L47.8 7.6 L45 5.4 L48.6 5.4 Z"
					fill="#fff4c9"
					class="band-star"
				/>
			</svg>

			<!-- The marker line, so the exact position is readable -->
			<span
				class="marker absolute inset-y-0 z-[3] block w-0.5 -translate-x-1/2 bg-paper/50"
				class:in-band={inBand}
				style:left="{game.marker * 100}%"
				aria-hidden="true"
			></span>

			<!-- The column, riding the marker -->
			{#if game.status !== 'ready'}
				<span
					class="absolute bottom-[11%] z-[4] block -translate-x-1/2"
					style:left="{game.marker * 100}%"
					aria-hidden="true"
				>
					<RedSquareColumn column={game.column} {trait} reducedMotion={game.reducedMotion} />
				</span>
			{/if}

			<!-- A clean cue: a ring of light where the column met the band -->
			{#key game.hits}
				{#if game.hits > 0 && game.last?.kind === 'hit'}
					<span
						class="hit-burst absolute z-[5] block -translate-x-1/2 -translate-y-1/2"
						style:left="{game.marker * 100}%"
						style:top="70%"
						class:perfect={perfectHit}
						aria-hidden="true"
					></span>
				{/if}
			{/key}

			<!-- A firework over the wall when the radio announces the next wave -->
			{#key game.wave}
				{#if game.wave > 1}
					<span class="wave-burst absolute top-[10%] right-[16%] z-[5]" aria-hidden="true"></span>
				{/if}
			{/key}
		</button>

		<!-- Flak where a target was shot down -->
		{#if flak}
			{#key flak.id}
				<span
					class="flak pointer-events-none absolute top-[24%] z-10 block size-14 -translate-x-1/2 -translate-y-1/2"
					style:left="{flak.x * 100}%"
					aria-hidden="true"
				></span>
			{/key}
		{/if}

		<!-- A drone or a flamingo bird crossing the square: its own target, so a tap never also cues -->
		{#if game.air}
			<button
				type="button"
				class="air-target absolute top-[24%] z-10 block size-11 -translate-x-1/2 -translate-y-1/2 cursor-crosshair sm:size-14"
				style:left="{game.air.progress * 100}%"
				aria-label={m.redsquare_air_label({ kind: airName(game.air.kind) })}
				onpointerdown={onAirPointerDown}
				onclick={(event) => {
					if (event.detail === 0) game.shootDown();
				}}
			>
				<span
					class="air-ring absolute inset-1 rounded-full border-2 border-dashed border-tie-red/80"
					aria-hidden="true"
				></span>
				{#if game.air.kind === 'drone'}
					<!-- A long-range drone: straight wings, pusher propeller at the tail -->
					<svg
						viewBox="0 0 48 32"
						class="pop-in relative size-full"
						aria-hidden="true"
						focusable="false"
					>
						<g stroke="#111" stroke-width="2.5" stroke-linejoin="round" fill="#5b6f8a">
							<path d="M22 13 L28 3 L32 3 L27 13 Z" />
							<path d="M22 19 L28 29 L32 29 L27 19 Z" />
							<path d="M16 12 L24 12 L40 15 L40 17 L24 20 L16 20 L12 16 Z" />
							<path d="M16 13 L8 8 L8 11 L16 15 Z" />
						</g>
						<g stroke="#111" stroke-width="2" stroke-linecap="round">
							<path d="M4 12 L2 20" />
							<circle cx="16" cy="16" r="2" fill="#111" />
						</g>
					</svg>
				{:else}
					<!-- A real flamingo bird from the bird gamemodes -->
					<svg
						viewBox="0 0 92 90"
						class="pop-in relative size-full"
						aria-hidden="true"
						focusable="false"
					>
						<g stroke="#111111" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
							<path d="M24 66 L6 74 M24 70 L8 80" stroke-width="4" />
							<path d="M50 40 Q60 22 66 32 L66 42 Q58 46 50 46 Z" fill="#F29BB8" />
							<ellipse cx="40" cy="50" rx="25" ry="20" fill="#F29BB8" />
							<path d="M20 40 Q34 22 48 38 Q34 48 20 40 Z" fill="#D9668D" />
							<circle cx="66" cy="32" r="9" fill="#F29BB8" />
							<path d="M74 29 L88 32 L74 35 Z" fill="#FFFFFF" />
							<path d="M83 31 L88 32 L83 33 Z" fill="#111111" />
							<circle cx="68" cy="27" r="2" fill="#111111" stroke="none" />
						</g>
					</svg>
				{/if}
			</button>
		{/if}

		<!-- The radio line about the next wave (or the first air target), as a broadcast strip -->
		{#if game.waveNote && game.status === 'playing'}
			{#key game.waveNote.id}
				<div
					class="notice radio-line pointer-events-none absolute inset-x-2 top-2 z-20 flex items-center gap-2 rounded-md border-3 border-ink bg-paper px-2 py-1 shadow-[2px_2px_0_var(--color-ink)]"
				>
					<span
						class="flex h-6 w-7 shrink-0 items-center justify-center rounded-[3px_2px_3px_2px] border-2 border-ink bg-sand"
						aria-hidden="true"
					>
						<span class="flex h-3 items-end gap-[2px]">
							<span class="radio-bar"></span>
							<span class="radio-bar"></span>
							<span class="radio-bar"></span>
							<span class="radio-bar"></span>
						</span>
					</span>
					<p dir="auto" class="min-w-0 font-display text-xs leading-tight font-bold sm:text-sm">
						{game.waveNote.text}
					</p>
				</div>
			{/key}
		{/if}

		{#if game.toast && game.status === 'playing'}
			{#key game.toast.id}
				<p
					dir="auto"
					class="notice pointer-events-none absolute inset-x-2 top-[40%] z-10 text-center font-display text-2xl leading-tight font-bold [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke] sm:text-3xl"
					class:text-explosion-yellow={game.last?.kind === 'hit'}
					class:text-paper={game.last?.kind !== 'hit'}
					aria-live="polite"
				>
					{game.toast.text}
				</p>
			{/key}
		{/if}

		<!-- A red flash around the field whenever a mood point is lost -->
		{#key game.hurtCount}
			{#if game.hurtCount > 0 && game.status === 'playing'}
				<div class="hurt pointer-events-none absolute inset-0 z-10 border-8 border-tie-red"></div>
			{/if}
		{/key}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-ink/35 p-4"
			>
				<div
					class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-3 p-4 text-center"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="text-sm leading-snug font-semibold">{m.redsquare_ready_hint()}</p>
					{#if game.best !== null}
						<p class="text-sm font-semibold">{m.redsquare_best({ score: game.best })}</p>
					{/if}
					<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.redsquare_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>
</div>

<style>
	.notice {
		animation: notice 1200ms ease-out forwards;
	}

	.radio-line {
		animation: radio-in 1200ms ease-out forwards;
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	/* The target rocks as it crosses, so it reads as flying rather than sliding */
	.air-target {
		animation: air-sway 2200ms ease-in-out infinite;
	}

	.air-ring {
		animation: air-ring 1.4s ease-out infinite;
	}

	/* The small searchlight icon next to the interceptor count */
	.interceptor-pip {
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50% 50% 2px 2px;
		background: radial-gradient(circle at 50% 100%, var(--color-explosion-yellow), transparent 75%);
		box-shadow: 0 0 4px var(--color-explosion-yellow);
	}

	.marker {
		background-image: linear-gradient(
			180deg,
			transparent 0 10%,
			var(--color-paper) 10% 90%,
			transparent 90%
		);
		opacity: 0.45;
		mask-image: repeating-linear-gradient(180deg, #000 0 6px, transparent 6px 11px);
	}

	.marker.in-band {
		opacity: 0.95;
		background-image: linear-gradient(180deg, transparent 0 10%, #fff4c9 10% 90%, transparent 90%);
	}

	.band {
		pointer-events: none;
		opacity: 0.8;
		transition: opacity 120ms ease-out;
	}

	.band.in-band {
		opacity: 1;
		filter: drop-shadow(0 0 6px rgb(245 200 58 / 0.7));
	}

	.band.in-band .band-pool {
		animation: band-pulse 700ms ease-in-out infinite alternate;
	}

	.band.in-band .band-star {
		animation: band-star 500ms var(--ease-spring);
	}

	.radio-bar {
		width: 2px;
		height: 100%;
		border-radius: 1px;
		background: var(--color-ink);
		transform-origin: center bottom;
		animation: radio-bar 420ms ease-in-out infinite alternate;
	}

	.radio-bar:nth-child(2) {
		animation-delay: 90ms;
		height: 60%;
	}

	.radio-bar:nth-child(3) {
		animation-delay: 180ms;
		height: 80%;
	}

	.radio-bar:nth-child(4) {
		animation-delay: 270ms;
		height: 50%;
	}

	/* A ring and star rays where the cue landed */
	.hit-burst {
		width: 4.5rem;
		height: 4.5rem;
		border: 3px solid var(--color-explosion-yellow);
		border-radius: 50%;
		opacity: 0;
		animation: hit-burst 520ms ease-out forwards;
		box-shadow:
			0 0 0 2px rgb(17 17 17 / 0.35),
			inset 0 0 12px rgb(245 200 58 / 0.65);
	}

	.hit-burst.perfect {
		border-color: #fff4c9;
		width: 5.5rem;
		height: 5.5rem;
	}

	.hit-burst::before {
		content: '';
		position: absolute;
		inset: -0.5rem;
		border-radius: 50%;
		background: conic-gradient(
			from 0deg,
			var(--color-explosion-yellow) 0 4deg,
			transparent 4deg 45deg,
			var(--color-explosion-yellow) 45deg 49deg,
			transparent 49deg 90deg,
			var(--color-explosion-yellow) 90deg 94deg,
			transparent 94deg 135deg,
			var(--color-explosion-yellow) 135deg 139deg,
			transparent 139deg 180deg,
			var(--color-explosion-yellow) 180deg 184deg,
			transparent 184deg 225deg,
			var(--color-explosion-yellow) 225deg 229deg,
			transparent 229deg 270deg,
			var(--color-explosion-yellow) 270deg 274deg,
			transparent 274deg 315deg,
			var(--color-explosion-yellow) 315deg 319deg,
			transparent 319deg 360deg
		);
		mask-image: radial-gradient(circle, transparent 55%, #000 56%);
		animation: hit-rays 520ms ease-out forwards;
	}

	/* A firework over the wall when a wave is announced */
	.wave-burst {
		width: 5rem;
		height: 5rem;
		opacity: 0;
		border-radius: 50%;
		background:
			radial-gradient(circle, #fff4c9 0 8%, transparent 9%),
			conic-gradient(
				from 0deg,
				var(--color-explosion-yellow) 0 3deg,
				transparent 3deg 45deg,
				var(--color-tie-red) 45deg 48deg,
				transparent 48deg 90deg,
				var(--color-explosion-yellow) 90deg 93deg,
				transparent 93deg 135deg,
				var(--color-flag-blue) 135deg 138deg,
				transparent 138deg 180deg,
				var(--color-explosion-yellow) 180deg 183deg,
				transparent 183deg 225deg,
				var(--color-tie-red) 225deg 228deg,
				transparent 228deg 270deg,
				var(--color-explosion-yellow) 270deg 273deg,
				transparent 273deg 315deg,
				var(--color-flag-blue) 315deg 318deg,
				transparent 318deg 360deg
			);
		mask-image: radial-gradient(circle, transparent 18%, #000 19% 42%, transparent 43%);
		animation: wave-burst 900ms ease-out forwards;
	}

	.flak {
		border-radius: 50%;
		opacity: 0;
		background: radial-gradient(
			circle,
			#fff4c9 0 12%,
			var(--color-explosion-yellow) 13% 24%,
			transparent 25%
		);
		animation: flak 520ms ease-out forwards;
	}

	@keyframes notice {
		0% {
			opacity: 0;
			transform: scale(0.7);
		}
		12% {
			opacity: 1;
			transform: scale(1.08);
		}
		20% {
			transform: scale(1);
		}
		75% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-0.75rem);
		}
	}

	@keyframes radio-in {
		0% {
			opacity: 0;
			translate: 0 -0.4rem;
		}
		12% {
			opacity: 1;
			translate: 0 0;
		}
		80% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@keyframes hurt {
		from {
			opacity: 0.85;
		}
		to {
			opacity: 0;
		}
	}

	@keyframes air-sway {
		0%,
		100% {
			rotate: -2.5deg;
		}
		50% {
			rotate: 2.5deg;
		}
	}

	@keyframes air-ring {
		0% {
			scale: 1;
			opacity: 0.9;
		}
		100% {
			scale: 1.5;
			opacity: 0;
		}
	}

	@keyframes band-pulse {
		from {
			opacity: 0.65;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes band-star {
		0% {
			scale: 0.3;
			opacity: 0;
		}
		60% {
			scale: 1.5;
			opacity: 1;
		}
		100% {
			scale: 1;
			opacity: 1;
		}
	}

	@keyframes radio-bar {
		from {
			scale: 0.5 0.4;
		}
		to {
			scale: 1 1;
		}
	}

	@keyframes hit-burst {
		0% {
			scale: 0.35;
			opacity: 1;
		}
		100% {
			scale: 1.15;
			opacity: 0;
		}
	}

	@keyframes hit-rays {
		0% {
			scale: 0.4;
			opacity: 1;
		}
		100% {
			scale: 1.3;
			opacity: 0;
		}
	}

	@keyframes wave-burst {
		0% {
			scale: 0.2;
			opacity: 0;
		}
		15% {
			opacity: 1;
		}
		100% {
			scale: 1.6;
			opacity: 0;
		}
	}

	@keyframes flak {
		0% {
			scale: 0.5;
			opacity: 1;
		}
		100% {
			scale: 1.6;
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.notice,
		.radio-line {
			animation: none;
		}

		.hurt {
			animation-duration: 1ms;
		}

		.air-target,
		.air-ring,
		.band.in-band .band-pool,
		.band.in-band .band-star,
		.radio-bar,
		.hit-burst,
		.hit-burst::before,
		.wave-burst,
		.flak {
			animation: none;
		}
	}
</style>
