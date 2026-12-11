<!--
	Run Comrade playfield: a crisp high-DPI canvas driven by the fixed-step loop. A swipe sideways
	changes lane, a swipe up jumps and a swipe down ducks; a tap above the runner's feet jumps and a
	tap on or below them ducks (the shared PointerDrag helper tracks the finger). Arrow keys, WASD
	and Space do the same from a keyboard. The playfield never mirrors in right-to-left languages and
	never scrolls (touch-action: none).

	The canvas also keeps a small, purely cosmetic particle system: it watches the reactive counts
	(pickups, hearts, boost, shield) and throws sparks, dust and shock rings at the runner when
	something happens. The particles never feed back into the game, and are skipped entirely under
	reduced motion.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { PointerDrag, type Rect } from '#lib/game/pointerDrag.js';
	import { STARTING_LIVES, WORLD_HEIGHT, WORLD_WIDTH } from '#lib/game/runcomrade/config.js';
	import { createGesture, type Gesture } from '#lib/game/runcomrade/input.js';
	import {
		PARTICLE_COLORS,
		spawnBurst,
		spawnDust,
		spawnRing,
		stepParticles,
		type Particle
	} from '#lib/game/runcomrade/particles.js';
	import { RUNNER_Y, laneX } from '#lib/game/runcomrade/projection.js';
	import { drawScene } from '#lib/game/runcomrade/render.js';
	import type { Command } from '#lib/game/runcomrade/step.js';
	import type { RunComradeGame } from '#lib/stores/runcomradeGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import IconPlay from '~icons/lucide/play';

	let { game }: { game: RunComradeGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	/** CSS pixels per world unit */
	let scale = 1;
	let shakeMs = 0;
	let shakeX = 0;
	let shakeY = 0;
	let prevHurt = 0;
	let lastFrame = 0;

	/** Cosmetic particles, in world units; they never touch the simulation */
	let particles: Particle[] = [];
	/** The last seen chrome values, so an increase can throw a burst once */
	let seen = {
		helmets: 0,
		bowls: 0,
		coins: 0,
		lives: STARTING_LIVES,
		boost: 0,
		shield: false,
		airborne: false
	};

	function detectFeedback() {
		if (game.reducedMotion) return;
		// A fresh run starts at distance 0: forget the last run's counts instead of firing on them
		if (game.distance === 0) {
			seen = {
				helmets: 0,
				bowls: 0,
				coins: 0,
				lives: STARTING_LIVES,
				boost: 0,
				shield: false,
				airborne: false
			};
			return;
		}
		const x = laneX(game.state.runner.x, 0);
		const y = RUNNER_Y;
		const now = {
			helmets: game.helmets,
			bowls: game.bowls,
			coins: game.coins,
			lives: game.lives,
			boost: game.boostLeft,
			shield: game.shield,
			airborne: game.state.runner.jumpMs >= 0
		};
		if (now.helmets > seen.helmets) {
			spawnBurst(particles, x, y - 64, 'spark', {
				count: 16,
				speed: 180,
				size: 4.5,
				color: PARTICLE_COLORS.helmet,
				lifeMs: 720,
				gravity: 140
			});
			spawnRing(particles, x, y - 46, '#f5c83a', 14);
		}
		if (now.bowls > seen.bowls) {
			spawnBurst(particles, x, y - 60, 'spark', {
				count: 14,
				speed: 150,
				size: 4,
				color: PARTICLE_COLORS.shield,
				lifeMs: 760,
				gravity: 80
			});
			spawnRing(particles, x, y - 46, '#8fd0ff', 16);
		}
		if (now.coins > seen.coins) {
			spawnBurst(particles, x, y - 52, 'star', {
				count: 10,
				speed: 190,
				size: 5,
				color: PARTICLE_COLORS.coin,
				lifeMs: 620,
				gravity: 320
			});
		}
		if (now.lives < seen.lives) {
			spawnBurst(particles, x, y - 54, 'star', {
				count: 12,
				speed: 200,
				size: 5.5,
				color: PARTICLE_COLORS.hurt,
				lifeMs: 560,
				gravity: 380,
				spread: Math.PI
			});
			spawnDust(particles, x, y - 2, 8, 4);
			spawnRing(particles, x, y - 40, '#e5484d', 10);
		}
		if (now.shield && !seen.shield) {
			spawnRing(particles, x, y - 44, '#8fd0ff', 20);
			spawnBurst(particles, x, y - 44, 'spark', {
				count: 12,
				speed: 130,
				size: 3.5,
				color: PARTICLE_COLORS.shield,
				lifeMs: 640,
				gravity: 40
			});
		}
		if (!now.shield && seen.shield) {
			// The shield soaked a hit: a blue ring where it broke
			spawnRing(particles, x, y - 44, '#8fd0ff', 16);
		}
		if (now.airborne !== seen.airborne) {
			// Take-off and landing kick up a little dust at the boots
			spawnDust(particles, x, y, now.airborne ? 5 : 8, now.airborne ? 3 : 6);
		}
		if (now.boost > seen.boost + 0.2) {
			spawnBurst(particles, x, y - 30, 'chip', {
				count: 10,
				speed: 220,
				size: 5,
				color: PARTICLE_COLORS.boost,
				lifeMs: 480,
				gravity: 260,
				angle: Math.PI / 2,
				spread: Math.PI / 3
			});
		}
		seen = now;
		if (particles.length > 160) particles.splice(0, particles.length - 160);
	}

	function draw() {
		if (!canvas || !context) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;
		if (game.hurtCount > prevHurt) {
			shakeMs = 260;
			prevHurt = game.hurtCount;
		} else if (game.hurtCount < prevHurt) prevHurt = game.hurtCount;
		if (shakeMs > 0) {
			shakeMs -= dt;
			const amount = (shakeMs / 260) * 3;
			shakeX = (Math.random() - 0.5) * amount;
			shakeY = (Math.random() - 0.5) * amount;
		} else {
			shakeX = 0;
			shakeY = 0;
		}
		// Reading the reactive chrome values here must not turn the draw effect into a dependency
		untrack(detectFeedback);
		stepParticles(particles, dt);
		const ratio = window.devicePixelRatio || 1;
		context.setTransform(
			scale * ratio,
			0,
			0,
			scale * ratio,
			shakeX * scale * ratio,
			shakeY * scale * ratio
		);
		context.clearRect(-10, -10, WORLD_WIDTH + 20, WORLD_HEIGHT + 20);
		drawScene(context, game.state, { ...game.sceneExtras(), particles });
	}

	function resize() {
		if (!canvas) return;
		const ratio = window.devicePixelRatio || 1;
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
			drag.abort();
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

	/** The drawn area in viewport pixels (inside the border) */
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

	let gesture: Gesture = createGesture();

	const drag = new PointerDrag({
		onStart: () => {
			gesture = createGesture();
		},
		onMove: (session) => {
			const action = gesture.move(
				session.pointer.x - session.start.x,
				session.pointer.y - session.start.y
			);
			if (action) game.command(action);
		},
		onEnd: (session) => {
			const rect = fieldRect();
			const share = rect && rect.height > 0 ? (session.pointer.y - rect.top) / rect.height : 0;
			const action = gesture.release(
				session.pointer.x - session.start.x,
				session.pointer.y - session.start.y,
				share
			);
			if (action) game.command(action);
		}
	});

	function onCanvasDown(event: PointerEvent) {
		if (game.status !== 'playing') return;
		if (drag.begin(event, { capture: canvas })) event.preventDefault();
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	const KEY_COMMANDS: Record<string, Command> = {
		ArrowLeft: 'left',
		KeyA: 'left',
		ArrowRight: 'right',
		KeyD: 'right',
		ArrowUp: 'jump',
		KeyW: 'jump',
		Space: 'jump',
		ArrowDown: 'duck',
		KeyS: 'duck'
	};

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
		} else if (event.code === 'KeyP' && !event.repeat && !isInteractive(event.target)) {
			game.togglePause();
		} else if (game.status === 'playing' && !isInteractive(event.target)) {
			const action = KEY_COMMANDS[event.code];
			if (action) {
				event.preventDefault();
				if (!event.repeat) game.command(action);
			}
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div data-playfield class="flex w-full flex-col gap-3 select-none">
	<div class="relative">
		<span
			aria-hidden="true"
			class="pointer-events-none absolute -inset-1.5 rounded-[18px_10px_20px_12px] border-2 border-dashed border-ink/15"
		></span>
		<canvas
			bind:this={canvas}
			class="block aspect-[36/56] w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink shadow-[4px_4px_0_var(--color-ink)]"
			style:touch-action="none"
			aria-label={m.runcomrade_playfield_label()}
			onpointerdown={onCanvasDown}
			onpointermove={(event) => drag.pointerMove(event)}
			onpointerup={(event) => drag.pointerUp(event)}
			onpointercancel={(event) => drag.pointerCancel(event)}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		<!-- A red flash around the field whenever a heart is lost -->
		{#key game.hurtCount}
			{#if game.hurtCount > 0 && game.status === 'playing'}
				<div
					class="hurt pointer-events-none absolute inset-0 rounded-[14px_8px_16px_10px] border-8 border-tie-red"
				></div>
			{/if}
		{/key}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[14px_8px_16px_10px] bg-ink/35 p-4"
			>
				<div
					class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-3 p-4 text-center"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="text-sm leading-snug font-semibold">{m.runcomrade_ready_hint()}</p>
					{#if game.best !== null}
						<p class="text-sm font-semibold">{m.runcomrade_best({ score: game.best })}</p>
					{/if}
					<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.runcomrade_start()}
					</button>
					<p class="text-xs leading-snug font-semibold opacity-70" dir="auto">
						{m.runcomrade_keyboard_hint()}
					</p>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>
</div>

<style>
	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	@keyframes hurt {
		from {
			opacity: 0.85;
		}
		to {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hurt {
			animation-duration: 1ms;
		}
	}
</style>
