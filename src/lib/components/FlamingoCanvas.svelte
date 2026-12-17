<!--
	Flamingo Flight playing field: a crisp high-DPI canvas driven by the fixed-timestep loop, with
	tap, Space and Up arrow input and small overlays for the start hint, progress and pause. The
	canvas fills the whole page: the field is always all on screen, and whatever space is left over
	shows more sky, ground and scenery around it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { textDirection } from '#lib/i18n.js';
	import { createFixedLoop, prefersReducedMotion, type FixedLoop } from '#lib/game/loop.js';
	import { suppliedFlamingoAssets } from '#lib/game/flamingo/assets.js';
	import type { SiteKind } from '#lib/game/flamingo/refinery.js';
	import {
		FIELD_VIEW,
		FlamingoEffects,
		drawScene,
		fitView,
		type RenderAssets,
		type RenderLabels,
		type View
	} from '#lib/game/flamingo/render.js';
	import { explosionFrames, loadImage } from '#lib/theme/sprites.js';
	import type { FlamingoGame } from '#lib/stores/flamingoGame.svelte.js';
	import IconChevronUp from '~icons/lucide/chevron-up';
	import PauseOverlay from './PauseOverlay.svelte';

	let { game, showTutorial = false }: { game: FlamingoGame; showTutorial?: boolean } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	let loop: FixedLoop | undefined;
	let reducedMotion = false;
	let effects = new FlamingoEffects(false);
	let view: View = FIELD_VIEW;
	const assets: RenderAssets = { explosion: [], supplied: {} };
	let shakeMs = 0;
	let shakeX = 0;
	let shakeY = 0;
	let prevCrashed = false;
	let lastFrame = 0;

	const approachText: Record<SiteKind, () => string> = {
		refinery: m.flamingo_approach,
		warehouse: m.flamingo_approach_warehouse,
		datacenter: m.flamingo_approach_datacenter
	};

	// One pip per column of the current segment, filled once it is behind the bird. Purely
	// decorative: the text pill beside it carries the real count. It re-reads the simulation
	// whenever the reactive gaps-left count changes.
	const gapPips = $derived.by(() => {
		const left = game.gapsLeft;
		const segment = game.sim.segments[game.sim.segments.length - 1];
		const passed = segment.columns.length - left;
		return segment.columns.map((_, index) => index < passed);
	});

	const labels: RenderLabels = {
		refineryNames: [
			m.flamingo_refinery_0(),
			m.flamingo_refinery_1(),
			m.flamingo_refinery_2(),
			m.flamingo_refinery_3(),
			m.flamingo_refinery_4(),
			m.flamingo_refinery_5()
		],
		siteNames: {
			warehouse: m.flamingo_site_warehouse(),
			datacenter: m.flamingo_site_datacenter()
		},
		biggest: m.flamingo_biggest_label(),
		strikeBiggest: m.flamingo_strike_biggest(),
		strikeTanks: (count) => m.flamingo_strike_tanks({ count }),
		strikeBiggestSite: m.flamingo_strike_biggest_site(),
		strikeBuildings: (count) => m.flamingo_strike_buildings({ count }),
		slogan: m.flamingo_strike_slogan(),
		bridge: m.flamingo_bridge_label(),
		strikeBridge: m.flamingo_strike_bridge(),
		direction: textDirection(getLocale())
	};

	function render() {
		if (!canvas || !context) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;
		const crashed = !!game.sim.crash;
		if (crashed && !prevCrashed) shakeMs = 280;
		prevCrashed = crashed;
		if (shakeMs > 0) {
			shakeMs -= dt;
			const m = (shakeMs / 280) * 4;
			shakeX = (Math.random() - 0.5) * m;
			shakeY = (Math.random() - 0.5) * m;
		} else {
			shakeX = 0;
			shakeY = 0;
		}
		const fit = fitView(canvas.width, canvas.height);
		view = fit.view;
		const { scale } = fit;
		context.setTransform(
			scale,
			0,
			0,
			scale,
			(-view.left + shakeX) * scale,
			(-view.top + shakeY) * scale
		);
		context.clearRect(
			view.left - 20,
			view.top - 20,
			view.right - view.left + 40,
			view.bottom - view.top + 40
		);
		drawScene(context, game.sim, effects, assets, labels, view);
	}

	function update(stepMs: number) {
		const dt = stepMs / 1000;
		if (!game.update(dt)) return;
		effects.handle(game.sim.events, game.sim, labels);
		effects.update(dt, game.sim, view);
	}

	function resize() {
		if (!canvas) return;
		const rect = canvas.getBoundingClientRect();
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		canvas.width = Math.max(1, Math.round(rect.width * ratio));
		canvas.height = Math.max(1, Math.round(rect.height * ratio));
		render();
	}

	onMount(() => {
		if (!canvas) return;
		context = canvas.getContext('2d');
		reducedMotion = prefersReducedMotion();
		effects = new FlamingoEffects(reducedMotion, game.sim.seed);
		loop = createFixedLoop({ update, render });

		Promise.all(explosionFrames().map(loadImage)).then((frames) => {
			assets.explosion = frames.filter((frame): frame is HTMLImageElement => frame !== null);
		});
		for (const [id, src] of suppliedFlamingoAssets()) {
			loadImage(src).then((image) => {
				if (image) assets.supplied[id] = image;
			});
		}

		const observer = new ResizeObserver(resize);
		observer.observe(canvas);
		resize();
		return () => {
			observer.disconnect();
			loop?.pause();
		};
	});

	// A new round starts with fresh effects
	$effect(() => {
		void game.round;
		effects = new FlamingoEffects(reducedMotion, game.sim.seed);
		render();
	});

	// The loop only runs while there is something to animate
	$effect(() => {
		const active = game.status === 'ready' || game.status === 'playing';
		if (!loop) return;
		if (active) loop.start();
		else {
			loop.pause();
			render();
		}
	});

	function onPointerDown(event: PointerEvent) {
		if (game.status !== 'ready' && game.status !== 'playing') return;
		if (event.button !== 0) return;
		event.preventDefault();
		game.flap();
	}

	function onKeyDown(event: KeyboardEvent) {
		if (event.code !== 'Space' && event.key !== 'ArrowUp') return;
		const target = event.target as HTMLElement | null;
		if (target?.closest('button, a, input, select, textarea, dialog')) return;
		if (game.status !== 'ready' && game.status !== 'playing') return;
		event.preventDefault();
		if (!event.repeat) game.flap();
	}
</script>

<svelte:window onkeydown={onKeyDown} />

<!-- The whole page takes taps -->
<div
	data-playfield
	class="relative min-h-0 flex-1 touch-none overflow-hidden bg-sky select-none"
	role="application"
	aria-label={m.flamingo_playfield_label()}
	onpointerdown={onPointerDown}
>
	<canvas bind:this={canvas} class="absolute inset-0 block size-full" aria-hidden="true"></canvas>

	{#if game.status === 'playing' || game.status === 'paused'}
		<!-- Clear of the floating page controls -->
		<div
			class="pointer-events-none absolute inset-x-0 top-[max(0.5rem,var(--hud-top))] flex justify-center px-2"
		>
			{#if game.stage === 'approach'}
				<p
					dir="auto"
					class="pop-in rounded-md border-3 border-ink bg-explosion-yellow px-2 py-0.5 text-sm font-bold"
					aria-live="polite"
				>
					{approachText[game.site]()}
				</p>
			{:else}
				<div class="flex flex-col items-center gap-1">
					<p
						dir="auto"
						class="rounded-md border-2 border-ink bg-paper px-2 py-0.5 text-sm font-bold"
					>
						{m.flamingo_gaps_left({ count: game.gapsLeft })}
					</p>
					<div class="flex items-center gap-1" aria-hidden="true">
						{#each gapPips as passed, index (index)}
							<span
								class="h-1.5 w-3 rounded-full border border-ink {passed ? 'bg-ink' : 'bg-paper/80'}"
							></span>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}

	{#if game.status === 'ready'}
		<div
			class="pointer-events-none absolute inset-x-3 bottom-[calc(6rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-2 text-center"
		>
			<IconChevronUp
				class="size-7 animate-bounce text-ink drop-shadow-[0_2px_0_rgba(255,255,255,0.5)] motion-reduce:animate-none"
				aria-hidden="true"
			/>
			<p
				dir="auto"
				class="pop-in sticker px-4 py-1 font-display text-2xl font-bold"
				style:--tilt="-2deg"
			>
				{m.flamingo_tap_to_start()}
			</p>
			{#if showTutorial}
				<p
					dir="auto"
					class="rounded-md border-2 border-ink bg-paper px-2 py-1 text-sm leading-snug"
				>
					{m.flamingo_controls_hint()}
				</p>
			{/if}
		</div>
	{/if}

	{#if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()} />
	{/if}
</div>
