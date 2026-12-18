<!--
	Shahed Shootdown playfield: a crisp high-DPI canvas driven by the fixed-step loop, plus the
	touch controls (drag on the ground band to steer, tap the sky to fire) and keyboard controls
	(arrow keys or A and D, Space, P). The playfield never mirrors in right-to-left languages.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { LAUNCHER_TOP, WORLD_HEIGHT, WORLD_WIDTH } from '#lib/game/shootdown/shootdownStep.js';
	import { drawScene, loadSceneSprites } from '#lib/game/shootdown/render.js';
	import type { ShootdownGame } from '#lib/stores/shootdownGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import IconPlay from '~icons/lucide/play';

	let { game, showTutorial = false }: { game: ShootdownGame; showTutorial?: boolean } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	/** CSS pixels per world unit */
	let scale = 1;
	let dragPointer: number | null = null;

	const HAZARD_STRIPES =
		'repeating-linear-gradient(135deg, var(--color-mustard) 0 6px, var(--color-ink) 6px 12px)';

	function draw() {
		if (!canvas || !context) return;
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		context.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
		drawScene(context, game.state, { ...game.sceneExtras(), reducedMotion: game.reducedMotion });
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
		void loadSceneSprites().then(draw);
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

	function onCanvasDown(event: PointerEvent) {
		if (game.status !== 'playing') return;
		const point = worldPoint(event);
		if (point.y >= LAUNCHER_TOP - 20) {
			// The ground band (and the launcher on it) is the drag area
			dragPointer = event.pointerId;
			canvas!.setPointerCapture(event.pointerId);
			game.dragTo(point.x);
		} else {
			game.pressFire();
		}
	}

	function onCanvasMove(event: PointerEvent) {
		if (event.pointerId === dragPointer) game.dragTo(worldPoint(event).x);
	}

	function onCanvasUp(event: PointerEvent) {
		if (event.pointerId !== dragPointer) return;
		dragPointer = null;
		game.dragTo(null);
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	function onKey(event: KeyboardEvent, pressed: boolean) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		// Physical keys, so the controls work with any keyboard layout
		switch (event.code) {
			case 'ArrowLeft':
			case 'KeyA':
				game.steer(-1, pressed);
				break;
			case 'ArrowRight':
			case 'KeyD':
				game.steer(1, pressed);
				break;
			case 'Space':
				// A focused button handles Space itself
				if (isInteractive(event.target) || game.status !== 'playing') return;
				game.holdFire(pressed);
				break;
			case 'KeyP':
			case 'Escape':
				if (pressed && !event.repeat) {
					if (event.code === 'Escape') game.pause();
					else game.togglePause();
				}
				break;
			default:
				return;
		}
		if (game.status === 'playing') event.preventDefault();
	}
</script>

<svelte:window onkeydown={(event) => onKey(event, true)} onkeyup={(event) => onKey(event, false)} />

<div
	data-playfield
	class="flex w-full flex-col gap-3 select-none"
	style:max-width="max(14rem, min(100%, calc((100cqh - 4rem) * 0.6)))"
>
	<div class="relative">
		<canvas
			bind:this={canvas}
			class="block aspect-[3/5] w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink shadow-[4px_4px_0_var(--color-ink)]"
			aria-label={m.shootdown_playfield_label()}
			onpointerdown={onCanvasDown}
			onpointermove={onCanvasMove}
			onpointerup={onCanvasUp}
			onpointercancel={onCanvasUp}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		<!-- Cockpit corner brackets around the playfield, purely decorative -->
		<div class="pointer-events-none absolute -inset-1.5" aria-hidden="true">
			<span
				class="absolute top-0 left-0 size-4 rounded-tl-[7px] border-t-[3px] border-l-[3px] border-explosion-yellow"
			></span>
			<span
				class="absolute top-0 right-0 size-4 rounded-tr-[7px] border-t-[3px] border-r-[3px] border-explosion-yellow"
			></span>
			<span
				class="absolute bottom-0 left-0 size-4 rounded-bl-[7px] border-b-[3px] border-l-[3px] border-explosion-yellow"
			></span>
			<span
				class="absolute right-0 bottom-0 size-4 rounded-br-[7px] border-r-[3px] border-b-[3px] border-explosion-yellow"
			></span>
		</div>

		<!-- Wave and hit announcements, also read out by screen readers -->
		<div
			class="pointer-events-none absolute inset-x-0 top-[38%] flex justify-center px-4"
			aria-live="polite"
		>
			{#if game.banner && game.status === 'playing'}
				{#key game.banner}
					<p
						class="pop-in rounded-[10px_6px_12px_8px] border-3 border-ink px-3 py-1 text-center font-display text-xl font-bold shadow-[3px_3px_0_var(--color-ink)] {game
							.banner.kind === 'hit'
							? 'bg-tie-red'
							: 'bg-paper'}"
						style:rotate="-2deg"
						dir="auto"
					>
						{#if game.banner.kind === 'incoming'}
							{game.banner.boss
								? m.shootdown_boss_incoming({ wave: game.banner.wave })
								: m.shootdown_wave_incoming({ wave: game.banner.wave })}
						{:else if game.banner.kind === 'cleared'}
							{m.shootdown_wave_cleared({ bonus: game.banner.bonus })}
						{:else}
							{m.shootdown_launcher_hit()}
						{/if}
					</p>
				{/key}
			{/if}
		</div>

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[14px_8px_16px_10px] bg-ink/35 p-5"
			>
				<div
					class="sticker pop-in relative flex max-w-xs flex-col items-center gap-3 overflow-hidden px-4 pt-5 pb-4 text-center"
					style:--tilt="-1.5deg"
				>
					<div
						class="pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						style:background={HAZARD_STRIPES}
						aria-hidden="true"
					></div>
					<div
						class="pointer-events-none absolute -top-2 -right-6 size-16 rounded-full border-2 border-ink/10"
						aria-hidden="true"
					></div>
					<div
						class="pointer-events-none absolute -bottom-6 -left-4 size-12 rounded-full border-2 border-ink/10"
						aria-hidden="true"
					></div>
					{#if showTutorial}
						<p class="relative leading-snug font-semibold">{m.shootdown_how_to()}</p>
						<p class="relative hidden text-sm sm:block">{m.shootdown_keyboard_hint()}</p>
					{/if}
					<button
						type="button"
						class="btn-chunky relative bg-tie-red text-xl"
						onclick={() => game.start()}
					>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.shootdown_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>
</div>
