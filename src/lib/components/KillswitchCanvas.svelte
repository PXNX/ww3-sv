<!--
	Starlink Kill Switch playfield: a crisp high-DPI canvas inside a red console bezel, driven by
	the fixed-step loop. Tap a drone to cut its link; with the geofence armed, drag a line across
	the sky instead. Keyboard: G or Space arms the geofence, P pauses. Elon's posts arrive as a
	social card and the angry-customer toasts float over the screen. The playfield never mirrors in
	right-to-left languages.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { drawScene } from '#lib/game/killswitch/render.js';
	import {
		WAVE_COUNT,
		WORLD_HEIGHT,
		WORLD_WIDTH,
		type CivilianKind,
		type PostKind,
		type TargetKind
	} from '#lib/game/killswitch/state.js';
	import type { KillswitchGame } from '#lib/stores/killswitchGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import IconBadgeCheck from '~icons/lucide/badge-check';
	import IconHeart from '~icons/lucide/heart';
	import IconMessageCircle from '~icons/lucide/message-circle';
	import IconPlay from '~icons/lucide/play';
	import IconRepeat2 from '~icons/lucide/repeat-2';
	import IconShare from '~icons/lucide/share';
	import IconTriangleAlert from '~icons/lucide/triangle-alert';

	let { game }: { game: KillswitchGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	/** CSS pixels per world unit */
	let scale = 1;
	let dragPointer: number | null = null;
	let dragStart = { x: 0, y: 0 };

	const POST_LINES: Record<PostKind, readonly (() => string)[]> = {
		unlimited: [m.killswitch_post_unlimited_1, m.killswitch_post_unlimited_2],
		purge: [m.killswitch_post_purge_1, m.killswitch_post_purge_2],
		rush: [m.killswitch_post_rush_1, m.killswitch_post_rush_2],
		boost: [m.killswitch_post_boost_1, m.killswitch_post_boost_2]
	};
	const POST_HINTS: Record<PostKind, () => string> = {
		unlimited: m.killswitch_post_unlimited_hint,
		purge: m.killswitch_post_purge_hint,
		rush: m.killswitch_post_rush_hint,
		boost: m.killswitch_post_boost_hint
	};
	const ANGRY: Record<CivilianKind, () => string> = {
		van: m.killswitch_angry_van,
		tractor: m.killswitch_angry_tractor,
		bus: m.killswitch_angry_bus,
		boat: m.killswitch_angry_boat,
		heli: m.killswitch_angry_heli
	};
	/** The hint shown when a kind of target appears for the first time */
	const INTRO: Partial<Record<TargetKind, () => string>> = {
		van: m.killswitch_intro_van,
		fast: m.killswitch_intro_fast,
		swarm: m.killswitch_intro_swarm,
		heli: m.killswitch_intro_heli,
		hardened: m.killswitch_intro_hardened
	};

	function draw() {
		if (!canvas || !context) return;
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		context.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
		drawScene(context, game.state, game.sceneExtras());
	}

	function resize() {
		if (!canvas) return;
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const width = canvas.clientWidth;
		scale = width / WORLD_WIDTH;
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(((width * WORLD_HEIGHT) / WORLD_WIDTH) * ratio);
		draw();
	}

	const loop = createFixedLoop({ update: (dtMs) => game.update(dtMs), render: draw });

	onMount(() => {
		if (!canvas) return;
		context = canvas.getContext('2d');
		const observer = new ResizeObserver(resize);
		observer.observe(canvas);
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			observer.disconnect();
			stopHidden();
		};
	});

	$effect(() => {
		if (game.status === 'playing') {
			loop.start();
		} else {
			loop.pause();
			draw();
		}
	});

	function worldPoint(event: PointerEvent) {
		const rect = canvas!.getBoundingClientRect();
		return {
			x: ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH,
			y: ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT
		};
	}

	function onDown(event: PointerEvent) {
		if (game.status !== 'playing') return;
		const point = worldPoint(event);
		if (game.fenceArmed) {
			dragPointer = event.pointerId;
			dragStart = point;
			canvas!.setPointerCapture(event.pointerId);
			game.dragFence(point.x, point.y, point.x, point.y);
		} else {
			// Fingers are less exact than mice, so touch and pen get a wider hit area
			game.tap(point.x, point.y, event.pointerType !== 'mouse');
		}
	}

	function onMove(event: PointerEvent) {
		if (event.pointerId !== dragPointer) return;
		const point = worldPoint(event);
		game.dragFence(dragStart.x, dragStart.y, point.x, point.y);
	}

	function onUp(event: PointerEvent) {
		if (event.pointerId !== dragPointer) return;
		dragPointer = null;
		const point = worldPoint(event);
		game.dropFence(dragStart.x, dragStart.y, point.x, point.y);
	}

	function onCancel(event: PointerEvent) {
		if (event.pointerId !== dragPointer) return;
		dragPointer = null;
		game.cancelDrag();
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	function onKey(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
		switch (event.code) {
			case 'KeyG':
			case 'Space':
				// A focused button handles Space itself
				if (isInteractive(event.target) || game.status !== 'playing') return;
				game.armFence();
				break;
			case 'KeyP':
				if (game.status === 'playing' || game.status === 'paused') game.togglePause();
				else return;
				break;
			case 'Escape':
				game.pause();
				break;
			default:
				return;
		}
		if (game.status === 'playing') event.preventDefault();
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	class="relative w-full rounded-[18px_10px_20px_12px] border-3 border-ink bg-[#7a1b21] p-1.5 shadow-[4px_4px_0_var(--color-ink)] select-none"
>
	<!-- Screws in the red console bezel -->
	<span class="pointer-events-none absolute inset-0.5" aria-hidden="true">
		<span class="absolute start-0 top-0 size-1.5 rounded-full border border-ink bg-mustard"></span>
		<span class="absolute end-0 top-0 size-1.5 rounded-full border border-ink bg-mustard"></span>
		<span class="absolute start-0 bottom-0 size-1.5 rounded-full border border-ink bg-mustard"
		></span>
		<span class="absolute end-0 bottom-0 size-1.5 rounded-full border border-ink bg-mustard"></span>
	</span>
	<div
		data-playfield
		class="relative w-full overflow-hidden rounded-[12px_6px_14px_8px] border-2 border-ink bg-[#05081c]"
	>
		<canvas
			bind:this={canvas}
			class="block aspect-[640/420] w-full touch-none {game.fenceArmed
				? 'cursor-crosshair'
				: 'cursor-pointer'}"
			aria-label={m.killswitch_playfield_label()}
			onpointerdown={onDown}
			onpointermove={onMove}
			onpointerup={onUp}
			onpointercancel={onCancel}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		<!-- Elon's posts and the angry customers, also read out by screen readers -->
		<div
			class="pointer-events-none absolute inset-x-0 top-2 flex flex-col items-center gap-2 px-2"
			aria-live="polite"
		>
			{#if game.post && game.status === 'playing'}
				{#key game.post.id}
					<article
						class="pop-in w-full max-w-sm overflow-hidden rounded-[14px_10px_16px_12px] border-3 border-ink bg-paper text-ink shadow-[3px_3px_0_var(--color-ink)]"
					>
						<header class="flex items-center gap-2 border-b-2 border-ink/10 bg-sand/60 px-2 py-1">
							<img
								src="/assets/cameos/musk.svg"
								alt=""
								class="size-8 shrink-0 rounded-full border-2 border-ink bg-paper"
							/>
							<span class="flex min-w-0 flex-1 items-center gap-1 font-display text-sm font-bold">
								<span class="truncate">{m.mode_killswitch_name()}</span>
								<IconBadgeCheck class="size-3.5 shrink-0 text-flag-blue" aria-hidden="true" />
							</span>
							<svg class="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
								<path
									fill="currentColor"
									d="M18.9 2.1h3.7l-8.1 9.3 9.5 12.6h-7.4l-5.8-7.6-6.7 7.6H1.4l8.6-9.9L1 2.1h7.6l5.3 7 6-7Zm-1.3 19.6h2L7.5 4.3H5.3l12.3 17.4Z"
								/>
							</svg>
						</header>
						<div class="px-2.5 py-1.5">
							<p dir="auto" class="font-display text-[13px] leading-snug font-bold">
								{POST_LINES[game.post.kind][game.post.line - 1]()}
							</p>
							<p dir="auto" class="mt-0.5 text-[11px] font-semibold text-ink/70">
								{POST_HINTS[game.post.kind]()}
							</p>
						</div>
						<footer
							class="hidden items-center gap-5 px-2.5 pb-1.5 text-ink/55 sm:flex"
							aria-hidden="true"
						>
							<IconMessageCircle class="size-3.5" />
							<IconRepeat2 class="size-3.5" />
							<IconHeart class="size-3.5" />
							<IconShare class="size-3.5" />
						</footer>
					</article>
				{/key}
			{/if}
			{#if game.toast && game.status === 'playing'}
				{#key game.toast.id}
					<p
						class="pop-in flex items-center gap-1.5 rounded-[10px_6px_12px_8px] border-3 border-ink bg-tie-red px-3 py-1 text-center font-display text-sm font-bold text-paper shadow-[3px_3px_0_var(--color-ink)]"
					>
						<IconTriangleAlert class="size-4 shrink-0" aria-hidden="true" />
						<span dir="auto"
							>{game.toast.crash ? m.killswitch_crash() : ANGRY[game.toast.kind]()}</span
						>
					</p>
				{/key}
			{/if}
		</div>

		<!-- Wave banner: a new wave (with a hint when something new shows up) or a wave cleared -->
		{#if game.banner && game.status === 'playing'}
			{#key game.banner.id}
				<div
					class="pointer-events-none absolute inset-x-0 top-[30%] flex flex-col items-center gap-1 px-3"
					aria-live="polite"
				>
					<p
						dir="auto"
						class="pop-in rounded-[12px_8px_14px_10px] border-3 border-ink px-4 py-1 text-center font-display text-2xl font-bold shadow-[3px_3px_0_var(--color-ink)] sm:text-3xl {game
							.banner.type === 'clear'
							? 'bg-explosion-yellow'
							: 'bg-paper'}"
					>
						{game.banner.type === 'clear'
							? m.killswitch_wave_clear({ wave: game.banner.wave })
							: game.banner.wave === WAVE_COUNT
								? m.killswitch_wave_final()
								: m.killswitch_wave_start({ wave: game.banner.wave })}
					</p>
					{#if game.banner.type === 'clear'}
						<p
							class="pop-in rounded-md border-2 border-ink bg-paper px-2 py-0.5 text-sm font-bold tabular-nums"
						>
							{game.banner.flawless
								? m.killswitch_wave_flawless({ bonus: game.banner.bonus })
								: m.killswitch_wave_bonus({ bonus: game.banner.bonus })}
						</p>
					{:else if game.banner.intro}
						<p
							class="pop-in max-w-xs rounded-md border-2 border-ink bg-tie-red px-2 py-0.5 text-center text-sm font-bold text-paper"
						>
							{INTRO[game.banner.intro]?.()}
						</p>
					{/if}
				</div>
			{/key}
		{/if}

		{#if game.fenceArmed && game.status === 'playing'}
			<p
				class="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5 font-display text-sm font-bold"
			>
				{m.killswitch_fence_armed()}
			</p>
		{/if}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 flex overflow-y-auto rounded-[inherit] bg-ink/45 p-4 [@media(max-height:520px)]:p-2"
			>
				<!-- Scrolls instead of clipping when a sideways phone leaves the screen short -->
				<div
					class="sticker pop-in m-auto flex max-w-sm flex-col items-center gap-3 p-4 text-center [@media(max-height:520px)]:max-w-md [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:p-3"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="leading-snug font-semibold [@media(max-height:520px)]:text-sm">
						{m.killswitch_how_to()}
					</p>
					<p dir="auto" class="hidden text-sm sm:block [@media(max-height:520px)]:hidden">
						{m.killswitch_keyboard_hint()}
					</p>
					<button
						type="button"
						class="btn-chunky bg-tie-red text-xl text-paper [@media(max-height:520px)]:order-first"
						onclick={() => game.start()}
					>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.killswitch_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>

	<!-- Control deck under the screen: lamps and chunky keys, decoration only -->
	<div class="mt-1 flex items-center justify-between px-0.5" aria-hidden="true">
		<div class="flex items-center gap-1">
			<span class="deck-lamp" class:hot={game.energy < 0.2} style="--lamp: var(--color-tie-red)"
			></span>
			<span
				class="deck-lamp"
				class:hot={game.charge >= 1}
				style="--lamp: var(--color-explosion-yellow)"
			></span>
			<span class="deck-lamp" class:hot={game.fenceStanding} style="--lamp: #67e8f9"></span>
		</div>
		<div class="flex items-center gap-1">
			<span
				class="h-2.5 w-6 rounded-[3px_1px_3px_1px] border-2 border-ink bg-explosion-yellow shadow-[1px_1px_0_var(--color-ink)]"
			></span>
			<span
				class="h-2.5 w-6 rounded-[1px_3px_1px_3px] border-2 border-ink bg-cyan-300 shadow-[1px_1px_0_var(--color-ink)]"
			></span>
			<span
				class="size-3 rounded-full border-2 border-ink bg-paper shadow-[1px_1px_0_var(--color-ink)]"
			></span>
		</div>
	</div>
</div>

<style>
	.deck-lamp {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 999px;
		border: 1.5px solid var(--color-ink);
		background: color-mix(in srgb, var(--lamp) 24%, #1b1114);
	}

	.deck-lamp.hot {
		background: var(--lamp);
		box-shadow: 0 0 6px var(--lamp);
	}
</style>
