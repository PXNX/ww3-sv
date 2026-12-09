<!--
	Maginot Breakout (backlog 3.16, France): the line as a brick breaker. The paddle is the line,
	the ball the counterattack, and the surrender timer runs the whole time - every brick buys
	seconds, every lost ball costs a chunk. Pointer, tap and arrow keys move the line; tap or Space
	serves. Clearing the wall brings a thicker one and a faster ball.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import {
		FIELD_HEIGHT,
		FIELD_WIDTH,
		PADDLE_HEIGHT,
		PADDLE_WIDTH,
		PADDLE_Y,
		SURRENDER_MS,
		createMaginot,
		launch,
		movePaddle,
		reviveMaginot,
		stepMaginot,
		type MaginotState
	} from '#lib/game/maginot/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';

	const KEY = ['maginot', 'score'] as const;
	const modeName = m.mode_maginot_name();
	const STEP_MS = 16;
	const INK = '#111111';
	const PAPER = '#ffffff';
	const BRICK_COLORS = ['#e5484d', '#ddb93c', '#7c8c5c', '#4fa8d8', '#aeb4be', '#e08a3c'];

	let game = $state.raw<MaginotState>(createMaginot(createRandom(randomSeed())));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let hud = $state({ surrender: 1, score: 0, level: 1 });
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	let canvas = $state<HTMLCanvasElement>();
	let context: CanvasRenderingContext2D | null = null;
	/** The sky only depends on the context, so it is built once instead of every frame */
	let sky: CanvasGradient | null = null;
	/** Where the ball has been, for its short trail */
	const trail: { x: number; y: number }[] = [];
	let random = createRandom(randomSeed());

	function sync() {
		hud = { surrender: game.surrenderMs / SURRENDER_MS, score: game.score, level: game.level };
	}

	onMount(() => {
		best = highscores().get(KEY);
		context = canvas?.getContext('2d') ?? null;
		const observer = new ResizeObserver(resize);
		if (canvas) observer.observe(canvas);
		let last = performance.now();
		let carry = 0;
		let frame = requestAnimationFrame(function loop(now: number) {
			carry = Math.min(200, carry + (now - last));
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
			draw();
			frame = requestAnimationFrame(loop);
		});
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	});

	function resize() {
		if (!canvas || !context) return;
		// Capped at 2: sharper is not visible on a phone, but costs fill rate every frame
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const width = canvas.clientWidth;
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(((width * FIELD_HEIGHT) / FIELD_WIDTH) * ratio);
		draw();
	}

	function draw() {
		if (!canvas || !context) return;
		const ctx = context;
		const scale = canvas.width / FIELD_WIDTH;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);

		// A dusk sky over the fortifications
		if (!sky) {
			sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
			sky.addColorStop(0, '#26343f');
			sky.addColorStop(0.55, '#8c9a7e');
			sky.addColorStop(1, '#e8e1bc');
		}
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

		// The bricks of the wall, the row colour cycling down it
		for (const brick of game.bricks) {
			const row = Math.round((brick.y - 12) / 6.5);
			ctx.fillStyle = BRICK_COLORS[row % BRICK_COLORS.length];
			ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
			ctx.strokeStyle = INK;
			ctx.lineWidth = 0.7;
			ctx.strokeRect(brick.x, brick.y, brick.w, brick.h);
			ctx.fillStyle = 'rgba(255,255,255,0.35)';
			ctx.fillRect(brick.x + 0.6, brick.y + 0.6, brick.w - 1.2, 1);
			if (brick.hp > 1) {
				ctx.fillStyle = INK;
				ctx.fillRect(brick.x + brick.w / 2 - 1.5, brick.y + brick.h / 2 - 0.5, 3, 1);
			}
		}

		// The ball's trail, oldest and faintest first
		trail.forEach((point, index) => {
			ctx.globalAlpha = (index / trail.length) * 0.35;
			ctx.fillStyle = PAPER;
			ctx.beginPath();
			ctx.arc(point.x, point.y, 1.6, 0, Math.PI * 2);
			ctx.fill();
		});
		ctx.globalAlpha = 1;

		// The ball
		ctx.fillStyle = PAPER;
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.8;
		ctx.beginPath();
		ctx.arc(game.ball.x, game.ball.y, 1.6, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();

		// The line: a fortification bar with its flag
		const left = game.paddle - PADDLE_WIDTH / 2;
		ctx.fillStyle = '#5b6770';
		ctx.fillRect(left, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
		ctx.strokeStyle = INK;
		ctx.lineWidth = 0.8;
		ctx.strokeRect(left, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
		ctx.fillStyle = '#ddb93c';
		for (let i = 0; i < 12; i++) ctx.fillRect(left + 0.8 + i * 2, PADDLE_Y + 0.8, 1, 1);
		ctx.fillStyle = INK;
		ctx.fillRect(game.paddle - 0.3, PADDLE_Y - 3.5, 0.6, 3.5);
		ctx.fillStyle = '#e5484d';
		ctx.fillRect(game.paddle + 0.3, PADDLE_Y - 3.5, 3, 2);
	}

	function handle(events: ReturnType<typeof stepMaginot>) {
		for (const event of events) {
			if (event.type === 'brick') {
				soundManager().play('impact-wood', 0.5);
				haptic().play(0.1);
			} else if (event.type === 'paddle') {
				soundManager().play('blocks-place', 0.4);
			} else if (event.type === 'lost') {
				soundManager().play('ui-error');
				haptic().play(0.5);
			} else if (event.type === 'level') {
				soundManager().play('chime-big');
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
	<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
		<div
			class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
		>
			<span dir="auto">{m.maginot_level({ level: hud.level })}</span>
			<span class="flex flex-1 items-center gap-2" dir="auto">
				<span class="shrink-0 text-xs">{m.maginot_surrender()}</span>
				<span class="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/10">
					<span
						class="block h-full {hud.surrender < 0.25 ? 'bg-tie-red' : 'bg-mustard'}"
						style:width="{hud.surrender * 100}%"
					></span>
				</span>
			</span>
		</div>

		<div class="relative">
			<canvas
				bind:this={canvas}
				class="block aspect-5/6 w-full touch-none rounded-[18px_10px_16px_8px] border-3 border-ink shadow-(--shadow-hard)"
				aria-label={m.maginot_field_label()}
				onpointermove={point}
				onpointerdown={(event) => {
					point(event);
					serve();
				}}
			></canvas>
			{#if !started}
				<div
					class="absolute inset-0 z-20 flex items-center justify-center rounded-[18px_10px_16px_8px] bg-paper/70 p-3 backdrop-blur-[2px]"
				>
					<StartCard
						title={m.maginot_start_title()}
						body={m.maginot_start_body()}
						button={m.maginot_start_button()}
						onstart={() => (started = true)}
					/>
				</div>
			{/if}
		</div>

		{#if !showResult}
			<p class="text-center text-xs leading-snug font-bold opacity-70" dir="auto">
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
