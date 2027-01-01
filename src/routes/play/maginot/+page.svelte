<!--
	Maginot Breakout (backlog 3.16, France): the line as a brick breaker. The paddle is the line,
	the ball the counterattack, and the surrender timer runs the whole time - every brick buys
	seconds, every lost ball costs a chunk. Pointer, tap and arrow keys move the line; tap or Space
	serves. Clearing the wall brings a thicker one and a faster ball.

	The field is painted as the 1940 fortress scene: dusk over the French countryside with village,
	farmhouse, poplars, barbed wire and sweeping searchlights; the wall is concrete casemates and
	pillboxes; the line is a fortified rampart with the tricolour; the counterattack flies as a
	shell with a tracer, and broken bricks throw debris. Only the visuals live here and in
	scene.ts - the rules, physics and timer stay in state.ts.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MaginotSurrenderClock from '#lib/components/MaginotSurrenderClock.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import {
		drawBackdrop,
		drawBrick,
		drawDebris,
		drawRampart,
		drawSearchlights,
		drawShell,
		drawStars,
		drawUrgency,
		spawnBrickDebris,
		spawnLevelBurst,
		spawnLostFlash,
		spawnPaddleSparks,
		stepDebris,
		type Debris
	} from '#lib/game/maginot/scene.js';
	import {
		FIELD_HEIGHT,
		FIELD_WIDTH,
		PADDLE_Y,
		SURRENDER_MS,
		createMaginot,
		launch,
		movePaddle,
		reviveMaginot,
		stepMaginot,
		type MaginotState
	} from '#lib/game/maginot/state.js';
	import { createRestingLoop, prefersReducedMotion } from '#lib/game/loop.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';

	const KEY = ['maginot', 'score'] as const;
	const modeName = m.mode_maginot_name();
	const STEP_MS = 16;

	let game = $state.raw<MaginotState>(createMaginot(createRandom(randomSeed())));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let hud = $state({ surrender: 1, score: 0, level: 1 });
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	let canvas = $state<HTMLCanvasElement>();
	let context: CanvasRenderingContext2D | null = null;
	/** The painted countryside, kept until the canvas changes size */
	let backdrop: HTMLCanvasElement | null = null;
	/** Whether the OS asks for less motion: debris, shake and pulses are dropped then */
	let reduced = $state(false);
	/** Concrete chunks, dust and sparks; purely visual and capped by scene.ts */
	const debris: Debris[] = [];
	/** When the ball was last lost, for the short shake of the action layer */
	let shakeAt = -Infinity;
	/** Where the shell has been, for its tracer */
	const trail: { x: number; y: number }[] = [];
	let random = createRandom(randomSeed());
	let last = 0;
	let carry = 0;

	function sync() {
		hud = { surrender: game.surrenderMs / SURRENDER_MS, score: game.score, level: game.level };
	}

	onMount(() => {
		best = highscores().get(KEY);
		context = canvas?.getContext('2d') ?? null;
		reduced = prefersReducedMotion();
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => (reduced = motion.matches);
		motion.addEventListener('change', onMotion);
		const observer = new ResizeObserver(resize);
		if (canvas) observer.observe(canvas);
		loop.wake();
		return () => {
			loop.stop();
			observer.disconnect();
			motion.removeEventListener('change', onMotion);
		};
	});

	function resize() {
		if (!canvas || !context) return;
		// Capped at 2: sharper is not visible on a phone, but costs fill rate every frame
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const width = canvas.clientWidth;
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(((width * FIELD_HEIGHT) / FIELD_WIDTH) * ratio);
		draw(performance.now());
	}

	function draw(now: number) {
		if (!canvas || !context || canvas.width === 0 || canvas.height === 0) return;
		const ctx = context;
		const scale = canvas.width / FIELD_WIDTH;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);

		// The dusk countryside is static, so it is painted once per canvas size and blitted
		if (!backdrop || backdrop.width !== canvas.width || backdrop.height !== canvas.height) {
			backdrop = document.createElement('canvas');
			backdrop.width = canvas.width;
			backdrop.height = canvas.height;
			const paint = backdrop.getContext('2d');
			if (!paint) return;
			paint.setTransform(scale, 0, 0, scale, 0, 0);
			drawBackdrop(paint);
		}
		ctx.drawImage(backdrop, 0, 0, FIELD_WIDTH, FIELD_HEIGHT);

		drawStars(ctx, now, reduced);
		drawSearchlights(ctx, now, reduced);

		// The action shakes for a moment after a lost ball; the scenery never does
		const shake = reduced ? 0 : Math.max(0, 1 - (now - shakeAt) / 420);
		ctx.save();
		if (shake > 0) {
			ctx.translate(Math.sin(now / 18) * 1.4 * shake, Math.cos(now / 14) * 0.8 * shake);
		}
		for (const brick of game.bricks) drawBrick(ctx, brick);
		drawDebris(ctx, debris);
		drawShell(ctx, game.ball, trail, now, reduced, game.launched);
		drawRampart(ctx, game.paddle, now, reduced);
		ctx.restore();

		drawUrgency(ctx, hud.surrender, now, reduced);
	}

	const loop = createRestingLoop(
		(now) => {
			const elapsed = last ? Math.min(200, now - last) : 0;
			const dt = Math.min(0.05, elapsed / 1000);
			carry = Math.min(200, carry + elapsed);
			last = now;
			while (carry >= STEP_MS && started && game.status === 'playing') {
				handle(stepMaginot(game, STEP_MS));
				carry -= STEP_MS;
				sync();
			}
			if (game.launched) {
				trail.push({ x: game.ball.x, y: game.ball.y });
				if (trail.length > 8) trail.shift();
			} else {
				trail.length = 0;
			}
			stepDebris(debris, dt);
			draw(now);
		},
		() => (started && game.status === 'playing') || debris.length > 0
	);

	$effect(() => {
		// Redraw once on start/over/revive and reduced-motion changes; the loop rests otherwise
		void started;
		void game.status;
		void reduced;
		if (loop.resting) {
			last = 0;
			carry = 0;
		}
		loop.wake();
	});

	function handle(events: ReturnType<typeof stepMaginot>) {
		for (const event of events) {
			if (event.type === 'brick') {
				soundManager().play('impact-wood', 0.5);
				haptic().play(0.1);
				spawnBrickDebris(debris, event.x, event.y, reduced);
			} else if (event.type === 'paddle') {
				soundManager().play('blocks-place', 0.4);
				spawnPaddleSparks(debris, game.ball.x, PADDLE_Y, reduced);
			} else if (event.type === 'lost') {
				soundManager().play('ui-error');
				haptic().play(0.5);
				spawnLostFlash(debris, reduced);
				shakeAt = performance.now();
			} else if (event.type === 'level') {
				soundManager().play('chime-big');
				spawnLevelBurst(debris, FIELD_WIDTH / 2, 28, reduced);
			} else if (event.type === 'over') {
				finish();
			}
		}
	}

	function finish() {
		const result = highscores().submit(KEY, game.score);
		best = result.best;
		isNewBest = result.isNewBest;
		showResult = true;
	}

	/** Continues a lost run where it broke off; the running loop picks it up again */
	function revive() {
		game = reviveMaginot(game);
		showResult = false;
		sync();
	}

	function restart() {
		random = createRandom(randomSeed());
		game = createMaginot(random);
		trail.length = 0;
		debris.length = 0;
		shakeAt = -Infinity;
		isNewBest = false;
		showResult = false;
		sync();
	}

	function point(event: PointerEvent) {
		if (!canvas || !started || game.status !== 'playing') return;
		const rect = canvas.getBoundingClientRect();
		game = movePaddle(game, ((event.clientX - rect.left) / rect.width) * FIELD_WIDTH);
	}

	function serve() {
		if (!started || game.status !== 'playing') return;
		game = launch(game);
	}

	function onKey(event: KeyboardEvent) {
		if (game.status !== 'playing') return;
		if (event.key === ' ' || event.key === 'Enter') {
			// Other controls (the back link, header actions) keep their own Enter and Space
			const target = event.target as HTMLElement | null;
			if (target?.closest('button, a, input, textarea, select')) return;
			event.preventDefault();
			serve();
			return;
		}
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		game = movePaddle(game, game.paddle + (event.key === 'ArrowRight' ? 8 : -8));
	}

	sync();
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} score={hud.score} {best} compact>
	<section class="relative mx-auto flex w-full max-w-xl flex-col gap-2">
		<div
			class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
		>
			<span dir="auto">{m.maginot_level({ level: hud.level })}</span>
			<span class="flex flex-1 items-center gap-2">
				<MaginotSurrenderClock value={hud.surrender} />
				<span class="shrink-0 text-xs" dir="auto">{m.maginot_surrender()}</span>
				<span
					class="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/10"
					role="progressbar"
					aria-label={m.maginot_surrender()}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(hud.surrender * 100)}
				>
					<span
						class="block h-full {hud.surrender < 0.25 ? 'bg-tie-red' : 'bg-mustard'}"
						style:width="{hud.surrender * 100}%"
					></span>
				</span>
			</span>
		</div>

		<div
			class="relative mx-auto w-full"
			style:max-width="min(100%, calc((100cqh - 5.5rem) * 5 / 6))"
			data-playfield
		>
			<canvas
				bind:this={canvas}
				class="block aspect-5/6 w-full touch-none rounded-[18px_10px_16px_8px] border-3 border-ink shadow-(--shadow-hard)"
				aria-label={m.maginot_field_label()}
				aria-describedby={showResult ? undefined : 'maginot-hint'}
				onpointermove={point}
				onpointerdown={(event) => {
					point(event);
					serve();
				}}
			></canvas>
		</div>

		{#if !started}
			<div
				class="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto rounded-[18px_10px_16px_8px] bg-paper/70 p-3 backdrop-blur-[2px]"
			>
				<StartCard
					title={m.maginot_start_title()}
					body={m.maginot_start_body()}
					button={m.maginot_start_button()}
					onstart={() => (started = true)}
				/>
			</div>
		{/if}

		{#if !showResult}
			<p id="maginot-hint" class="text-center text-xs leading-snug font-bold opacity-70" dir="auto">
				{m.maginot_hint()}
			</p>
		{/if}
	</section>

	<GameOverModal
		open={showResult}
		score={game.score}
		mode="maginot"
		{modeName}
		{isNewBest}
		title={m.maginot_over_title()}
		onRetry={restart}
		onRevive={revive}
	>
		<p class="text-sm font-bold" dir="auto">
			{m.maginot_over_line({ score: game.score, level: game.level })}
		</p>
	</GameOverModal>
</GameShell>
