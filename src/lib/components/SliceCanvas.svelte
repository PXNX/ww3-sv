<!--
	Radar Slice playfield: a crisp high-DPI canvas driven by the fixed-step loop. Swiping a finger,
	pen or mouse across it draws the trail and slices whatever it crosses. Around it sit a few
	decorative radar-frame details, a red flash when a heart is lost and the ready/pause overlays.
	The playfield never mirrors in right-to-left languages and never scrolls (touch-action: none).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { PointerDrag, clientToLocal, type Rect } from '#lib/game/pointerDrag.js';
	import { WORLD_HEIGHT, WORLD_WIDTH } from '#lib/game/slice/config.js';
	import { drawScene } from '#lib/game/slice/render.js';
	import type { SliceGame } from '#lib/stores/sliceGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import IconPlay from '~icons/lucide/play';

	let { game }: { game: SliceGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	/** CSS pixels per world unit */
	let scale = 1;
	let shakeMs = 0;
	let shakeX = 0;
	let shakeY = 0;
	let prevHurt = 0;
	let lastFrame = 0;
	/** How long the red hurt vignette has left, in milliseconds */
	let hurtMs = 0;
	const HURT_MS = 520;
	const SHAKE_MS = 260;

	function draw() {
		if (!canvas || !context) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;
		if (game.hurtCount > prevHurt) {
			shakeMs = SHAKE_MS;
			hurtMs = HURT_MS;
			prevHurt = game.hurtCount;
		} else if (game.hurtCount < prevHurt) {
			prevHurt = game.hurtCount;
			hurtMs = 0;
		}
		// While the loop is stopped the flash would freeze on screen, so drop it
		if (game.status !== 'playing') {
			shakeMs = 0;
			hurtMs = 0;
		}
		if (shakeMs > 0) {
			shakeMs -= dt;
			const magnitude = (shakeMs / SHAKE_MS) * 3;
			shakeX = (Math.random() - 0.5) * magnitude;
			shakeY = (Math.random() - 0.5) * magnitude;
		} else {
			shakeX = 0;
			shakeY = 0;
		}
		if (hurtMs > 0) hurtMs = Math.max(0, hurtMs - dt);
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		context.setTransform(
			scale * ratio,
			0,
			0,
			scale * ratio,
			shakeX * scale * ratio,
			shakeY * scale * ratio
		);
		context.clearRect(-10, -10, WORLD_WIDTH + 20, WORLD_HEIGHT + 20);
		drawScene(context, game.state, {
			...game.sceneExtras(),
			combo: game.streak,
			hurt: hurtMs / HURT_MS
		});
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
		}
		// Redraw when the state changes while the loop is stopped (pause, a new game, game over)
		void game.status;
		draw();
	});

	/** The drawn area in viewport pixels (inside the border), for mapping pointers to the world */
	function fieldRect(): Rect | null {
		if (!canvas) return null;
		const rect = canvas.getBoundingClientRect();
		return {
			left: rect.left + canvas.clientLeft,
			top: rect.top + canvas.clientTop,
			width: canvas.clientWidth,
			height: canvas.clientHeight
		};
	}

	function toWorld(client: { x: number; y: number }) {
		const rect = fieldRect();
		return rect ? clientToLocal(rect, client, { width: WORLD_WIDTH, height: WORLD_HEIGHT }) : null;
	}

	const dragger = new PointerDrag({
		onStart: (session) => {
			const point = toWorld(session.start);
			if (point) game.pointerDown(point.x, point.y);
		},
		onMove: (session) => {
			const point = toWorld(session.pointer);
			if (point) game.pointerMove(point.x, point.y);
		}
	});

	function onCanvasDown(event: PointerEvent) {
		if (game.status !== 'playing') return;
		if (dragger.begin(event, { capture: canvas })) event.preventDefault();
	}

	function onPointerMove(event: PointerEvent) {
		if (dragger.pointerMove(event)) event.preventDefault();
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
		} else if (event.code === 'KeyP' && !event.repeat && !isInteractive(event.target)) {
			game.togglePause();
		}
	}

	// Pausing mid-swipe drops the swipe
	$effect(() => {
		if (game.status !== 'playing') dragger.abort();
	});
</script>

<svelte:window
	onkeydown={onKey}
	onpointermove={onPointerMove}
	onpointerup={(event) => dragger.pointerUp(event)}
	onpointercancel={(event) => dragger.pointerCancel(event)}
/>

<!-- Capped by the height the game area leaves, so a short phone sees the whole radar -->
<div
	data-playfield
	class="mx-auto flex w-full flex-col gap-3 select-none"
	style:max-width="max(14rem, min(100%, calc((100cqh - 4rem) * 9 / 14)))"
>
	<div class="relative">
		<canvas
			bind:this={canvas}
			class="block aspect-[9/14] w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink shadow-[4px_4px_0_var(--color-ink)]"
			style:touch-action="none"
			aria-label={m.slice_playfield_label()}
			onpointerdown={onCanvasDown}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		<!-- A thin radar frame over the canvas: corner brackets and a faint scanline sheen -->
		<div class="frame pointer-events-none absolute inset-0" aria-hidden="true">
			<span class="corner top-0 left-0 border-t-2 border-l-2"></span>
			<span class="corner top-0 right-0 border-t-2 border-r-2"></span>
			<span class="corner bottom-0 left-0 border-b-2 border-l-2"></span>
			<span class="corner right-0 bottom-0 border-r-2 border-b-2"></span>
			<span class="scanlines"></span>
			{#if game.multiplier > 1}
				<span class="combo-frame" class:hot={game.multiplier > 2}></span>
			{/if}
		</div>

		<!-- A red flash around the field whenever a heart is lost -->
		{#key game.hurtCount}
			{#if game.hurtCount > 0 && game.status === 'playing'}
				<div
					class="hurt pointer-events-none absolute inset-0 rounded-[14px_8px_16px_10px]"
					aria-hidden="true"
				></div>
			{/if}
		{/key}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-[14px_8px_16px_10px] bg-ink/35 p-5"
			>
				<!-- A radar dial behind the sticker: rings, a sweep and a few contacts -->
				<div class="ready-radar" aria-hidden="true">
					<span class="r1 ring"></span>
					<span class="r2 ring"></span>
					<span class="r3 ring"></span>
					<span class="sweep"></span>
					<span class="contact c1"></span>
					<span class="contact c2"></span>
					<span class="contact c3"></span>
				</div>
				<div
					class="sticker pop-in relative flex max-w-xs flex-col items-center gap-3 p-4 text-center"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="text-sm leading-snug font-semibold">{m.slice_ready_hint()}</p>
					<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.slice_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>
</div>

<style>
	.frame {
		overflow: hidden;
		border-radius: 14px 8px 16px 10px;
	}

	.corner {
		position: absolute;
		width: 18px;
		height: 18px;
		border-color: rgba(255, 255, 255, 0.75);
	}

	.scanlines {
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(0deg, rgba(17, 17, 17, 0.045) 0 1px, transparent 1px 3px);
		opacity: 0.7;
	}

	.combo-frame {
		position: absolute;
		inset: 0;
		border: 3px solid var(--color-explosion-yellow);
		border-radius: 14px 8px 16px 10px;
		box-shadow: inset 0 0 18px rgba(245, 200, 58, 0.45);
		animation: combo-pulse 900ms ease-in-out infinite alternate;
	}

	.combo-frame.hot {
		border-color: var(--color-tie-red);
		box-shadow: inset 0 0 24px rgba(229, 72, 77, 0.55);
	}

	@keyframes combo-pulse {
		from {
			opacity: 0.35;
		}
		to {
			opacity: 0.85;
		}
	}

	.hurt {
		border: 6px solid var(--color-tie-red);
		background: radial-gradient(ellipse at center, transparent 38%, rgba(229, 72, 77, 0.4) 100%);
		animation: hurt 480ms ease-out forwards;
	}

	@keyframes hurt {
		from {
			opacity: 0.95;
		}
		to {
			opacity: 0;
		}
	}

	.ready-radar {
		position: absolute;
		inset: 0;
		opacity: 0.8;
	}

	.ready-radar .ring {
		position: absolute;
		left: 50%;
		bottom: 0;
		translate: -50% 50%;
		border: 1.5px solid rgba(255, 255, 255, 0.4);
		border-radius: 50%;
	}

	.ready-radar .r1 {
		width: 12rem;
		height: 12rem;
	}

	.ready-radar .r2 {
		width: 20rem;
		height: 20rem;
	}

	.ready-radar .r3 {
		width: 28rem;
		height: 28rem;
	}

	.ready-radar .sweep {
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 28rem;
		height: 28rem;
		translate: -50% 50%;
		transform-origin: 50% 50%;
		background: conic-gradient(
			from 180deg at 50% 50%,
			rgba(255, 255, 255, 0.35),
			transparent 45deg,
			transparent 360deg
		);
		border-radius: 50%;
		animation: radar-sweep 4.5s linear infinite;
	}

	@keyframes radar-sweep {
		to {
			rotate: 360deg;
		}
	}

	.ready-radar .contact {
		position: absolute;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color-explosion-yellow);
		box-shadow: 0 0 0 3px rgba(245, 200, 58, 0.3);
		animation: contact-blink 1.6s ease-in-out infinite;
	}

	.ready-radar .c1 {
		left: 34%;
		bottom: 22%;
	}

	.ready-radar .c2 {
		left: 62%;
		bottom: 34%;
		animation-delay: 500ms;
		background: var(--color-tie-red);
		box-shadow: 0 0 0 3px rgba(229, 72, 77, 0.3);
	}

	.ready-radar .c3 {
		left: 46%;
		bottom: 44%;
		animation-delay: 900ms;
	}

	@keyframes contact-blink {
		0%,
		100% {
			opacity: 0.2;
		}
		50% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hurt {
			animation-duration: 1ms;
		}

		.combo-frame,
		.ready-radar .sweep,
		.ready-radar .contact {
			animation: none;
		}
	}
</style>
