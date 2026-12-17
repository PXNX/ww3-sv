<!--
	Spokesperson Whack playfield: a crisp high-DPI canvas driven by the fixed-step loop. Tapping a
	podium whacks whoever stands behind it (every finger counts, so two thumbs work); the digits 1
	to 9 do the same from a keyboard. The playfield never mirrors in right-to-left languages and
	never scrolls (touch-action: none).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { clientToLocal, type Rect } from '#lib/game/pointerDrag.js';
	import { WORLD_HEIGHT, WORLD_WIDTH, BOARD_IDS, type BoardId } from '#lib/game/whack/config.js';
	import {
		STRIKE_MS,
		drawParticles,
		drawStrike,
		spawnComboBurst,
		spawnDust,
		spawnHitBurst,
		spawnMissBurst,
		stepParticles,
		type Particle,
		type Strike
	} from '#lib/game/whack/fx.js';
	import { holeBase, holeForDigit } from '#lib/game/whack/layout.js';
	import { drawScene, type Effect } from '#lib/game/whack/render.js';
	import type { WhackGame } from '#lib/stores/whackGame.svelte.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import WhackBoardThumb from './WhackBoardThumb.svelte';
	import IconPlay from '~icons/lucide/play';
	import IconStart from '~icons/lucide/house';

	let { game }: { game: WhackGame } = $props();

	const boardNames: Record<BoardId, () => string> = {
		regime: () => m.whack_board_regime_name(),
		militant: () => m.whack_board_militant_name(),
		kremlin: () => m.whack_board_kremlin_name()
	};

	let canvas: HTMLCanvasElement | undefined = $state();
	let context: CanvasRenderingContext2D | null = null;
	/** CSS pixels per world unit */
	let scale = 1;
	let shakeMs = 0;
	let shakeTotal = 320;
	let shakePower = 5;
	let shakeX = 0;
	let shakeY = 0;
	let prevHurt = 0;
	let lastFrame = 0;
	/** Impact particles and mallet swings, purely visual and owned by this canvas */
	let particles: Particle[] = [];
	let strikes: Strike[] = [];
	const seenEffects = new WeakSet<Effect>();

	function addShake(durationMs: number, power: number) {
		if (game.reducedMotion || durationMs < shakeMs) return;
		shakeMs = durationMs;
		shakeTotal = durationMs;
		shakePower = power;
	}

	/** Turns new store effects into a mallet swing and matching particles, once per effect */
	function reactToEffects(now: number) {
		for (const effect of game.effects) {
			if (seenEffects.has(effect)) continue;
			seenEffects.add(effect);
			if (effect.kind === 'bonk') {
				strikes.push({ x: effect.x, y: effect.y, at: now, tone: 'hit' });
				spawnHitBurst(particles, effect.x, effect.y, game.reducedMotion);
				addShake(130, 2.4);
			} else if (effect.kind === 'ring') {
				strikes.push({ x: effect.x, y: effect.y, at: now, tone: 'miss' });
				spawnMissBurst(particles, effect.x, effect.y, game.reducedMotion);
			} else if (effect.kind === 'popup' && effect.big && effect.text.startsWith('x')) {
				spawnComboBurst(particles, effect.x, effect.y, game.reducedMotion);
				addShake(160, 3);
			}
		}
	}

	/** A tap on bare wood: a small mallet thud and a puff of dust */
	function thud(x: number, y: number) {
		strikes.push({ x, y, at: performance.now(), tone: 'miss' });
		spawnDust(particles, x, y, game.reducedMotion);
		addShake(90, 1.6);
	}

	function draw() {
		if (!canvas || !context) return;
		const now = performance.now();
		const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
		lastFrame = now;
		if (game.hurtCount > prevHurt) {
			addShake(320, 5);
			prevHurt = game.hurtCount;
		} else if (game.hurtCount < prevHurt) {
			prevHurt = game.hurtCount;
		}
		reactToEffects(now);
		stepParticles(particles, dt / 1000);
		strikes = strikes.filter((strike) => now - strike.at < STRIKE_MS);
		if (shakeMs > 0) {
			shakeMs = Math.max(0, shakeMs - dt);
			const t = shakeMs / shakeTotal;
			const magnitude = t * t * shakePower;
			shakeX = (Math.random() - 0.5) * magnitude;
			shakeY = (Math.random() - 0.5) * magnitude;
		} else {
			shakeX = 0;
			shakeY = 0;
		}
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const tx = shakeX * scale * ratio;
		const ty = shakeY * scale * ratio;
		context.setTransform(scale * ratio, 0, 0, scale * ratio, tx, ty);
		context.clearRect(-10, -10, WORLD_WIDTH + 20, WORLD_HEIGHT + 20);
		drawScene(context, game.state, game.sceneExtras());
		for (const strike of strikes) drawStrike(context, strike, now, game.reducedMotion);
		drawParticles(context, particles);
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

	/** The status seen on the previous effect run, to spot a fresh run starting */
	let lastStatus: string | null = null;

	$effect(() => {
		if (game.status === 'playing') {
			loop.start();
		} else {
			loop.pause();
		}
		// A fresh run starts with a clean effect layer
		if (game.status === 'playing' && lastStatus !== 'playing' && lastStatus !== 'paused') {
			particles = [];
			strikes = [];
		}
		lastStatus = game.status;
		// Redraw when the state changes while the loop is stopped (pause, a new game, game over,
		// another board)
		void game.status;
		void game.board;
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

	function onCanvasDown(event: PointerEvent) {
		if (game.status !== 'playing') return;
		const rect = fieldRect();
		if (!rect) return;
		const point = clientToLocal(
			rect,
			{ x: event.clientX, y: event.clientY },
			{ width: WORLD_WIDTH, height: WORLD_HEIGHT }
		);
		const emptyBefore = game.state.emptyTaps;
		const checkBefore = game.state.factCheck;
		game.pointerDown(point.x, point.y);
		if (game.state.emptyTaps > emptyBefore) thud(point.x, point.y);
		else if (!checkBefore && game.state.factCheck) {
			// The press starts a fact-check: let the mallet come down on that podium
			const check = game.state.factCheck;
			const base = holeBase(check.hole);
			strikes.push({ x: base.x, y: base.y - 40, at: performance.now(), tone: 'hit' });
		}
		event.preventDefault();
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	// The board choice is one radio group: one tab stop, arrows move between the boards
	function onBoardKey(event: KeyboardEvent) {
		const index = BOARD_IDS.indexOf(game.board);
		let next = index;
		if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
			next = (index + 1) % BOARD_IDS.length;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
			next = (index - 1 + BOARD_IDS.length) % BOARD_IDS.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = BOARD_IDS.length - 1;
		else return;
		event.preventDefault();
		game.selectBoard(BOARD_IDS[next]);
		document.getElementById(`whack-board-${BOARD_IDS[next]}`)?.focus();
	}

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
		} else if (event.code === 'KeyP' && !event.repeat && !isInteractive(event.target)) {
			game.togglePause();
		} else if (!event.repeat && !isInteractive(event.target)) {
			const hole = holeForDigit(event.key);
			if (hole !== null) {
				const emptyBefore = game.state.emptyTaps;
				game.pressHole(hole);
				if (game.state.emptyTaps > emptyBefore) {
					const base = holeBase(hole);
					thud(base.x, base.y - 30);
				}
			}
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div data-playfield class="flex w-full flex-col gap-3 select-none">
	<div class="relative">
		<canvas
			bind:this={canvas}
			class="block aspect-[36/51] w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink shadow-[4px_4px_0_var(--color-ink)]"
			style:touch-action="none"
			aria-label={m.whack_playfield_label()}
			onpointerdown={onCanvasDown}
			onpointerup={() => game.pointerUp()}
			onpointercancel={() => game.pointerUp()}
			onpointerleave={(event) => {
				if (event.pointerType === 'mouse') game.pointerUp();
			}}
			oncontextmenu={(event) => event.preventDefault()}
		></canvas>

		<!-- A red flash around the field whenever a heart is lost -->
		{#key game.hurtCount}
			{#if game.hurtCount > 0 && game.status === 'playing'}
				<div
					class="hurt pointer-events-none absolute inset-0 rounded-[14px_8px_16px_10px] border-8 border-tie-red"
				></div>
				<div
					class="hurt-pop pointer-events-none absolute top-[18%] left-1/2 z-20 rounded-full border-2 border-ink bg-tie-red px-3 py-1 font-display text-xl font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
				>
					-1
				</div>
			{/if}
		{/key}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 flex flex-col items-center justify-center-safe gap-4 overflow-y-auto rounded-[14px_8px_16px_10px] bg-ink/35 p-2 sm:p-4"
			>
				<div
					class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-2 p-3 text-center sm:gap-3 sm:p-4"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="text-sm leading-snug font-semibold">{m.whack_ready_hint()}</p>
					<div
						class="flex w-full flex-col gap-2"
						role="radiogroup"
						aria-label={m.whack_board_label()}
					>
						{#each BOARD_IDS as board (board)}
							<button
								type="button"
								role="radio"
								id="whack-board-{board}"
								tabindex={game.board === board ? 0 : -1}
								aria-checked={game.board === board}
								class="board-choice flex items-center gap-3 rounded-[10px_6px_12px_8px] border-3 border-ink bg-paper p-1.5 text-start font-display text-base leading-tight font-bold shadow-[2px_2px_0_var(--color-ink)]"
								class:selected={game.board === board}
								onclick={() => game.selectBoard(board)}
								onkeydown={onBoardKey}
							>
								<WhackBoardThumb {board} class="h-10 w-[4.5rem] shrink-0" />
								<span dir="auto" class="flex-1">{boardNames[board]()}</span>
							</button>
						{/each}
					</div>
					{#if game.best !== null}
						<p class="text-sm font-semibold">{m.whack_best_on_board({ score: game.best })}</p>
					{/if}
					<button
						type="button"
						class="btn-chunky start-pulse bg-tie-red text-xl"
						onclick={() => game.start()}
					>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.whack_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()}>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					onclick={() => game.backToStart()}
				>
					<IconStart class="size-4" aria-hidden="true" />
					{m.whack_change_board()}
				</button>
			</PauseOverlay>
		{/if}
	</div>
</div>

<style>
	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	.board-choice.selected {
		background: var(--color-explosion-yellow);
		outline: 3px solid var(--color-tie-red);
		outline-offset: 1px;
	}

	@media (prefers-reduced-motion: reduce) {
		.hurt {
			animation-duration: 1ms;
		}
		/* Still say what happened, just without the jump: a short fade in place */
		.hurt-pop {
			animation: hurt-fade 500ms ease-out forwards;
		}
	}

	.hurt-pop {
		animation: hurt-pop 700ms cubic-bezier(0.2, 1.2, 0.4, 1) forwards;
	}
	@keyframes hurt-fade {
		from {
			opacity: 1;
			transform: translateX(-50%);
		}
		to {
			opacity: 0;
			transform: translateX(-50%);
		}
	}
	@keyframes hurt-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 10px) scale(0.7);
		}
		20% {
			opacity: 1;
			transform: translate(-50%, -8px) scale(1.15);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -42px) scale(0.95);
		}
	}
	.start-pulse {
		animation: start-pulse 1.8s ease-in-out infinite;
	}
	@keyframes start-pulse {
		0%,
		100% {
			transform: translateY(0) scale(1);
			box-shadow: 4px 4px 0 var(--color-ink);
		}
		50% {
			transform: translateY(-2px) scale(1.03);
			box-shadow: 6px 8px 0 var(--color-ink);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.start-pulse {
			animation: none;
		}
	}
</style>
