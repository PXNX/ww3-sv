<!--
	Pfand Pickup (backlog 3.16, Germany): the supermarket bottle-return machine. Bottles and the
	odd crate come down the chute, bounce off the glass walls and have to land in the cart. Each
	one is worth its deposit; one that hits the floor costs a life. The machine speeds up as more
	bottles are returned. Move the cart with the pointer or the arrow keys.

	The scene is dressed like the machine it is: a supermarket aisle behind tinted glass, the
	intake chute with rollers and a scanner, glossy labelled bottles, a cart with a deposit LED,
	and a conveyor with a coin counter. The physics stay a plain 2D field - the dressing only
	follows the same field coordinates.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import PfandBottle from '#lib/components/PfandBottle.svelte';
	import PfandCart from '#lib/components/PfandCart.svelte';
	import PfandMachine from '#lib/components/PfandMachine.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import { juice } from '#lib/game/juice.svelte.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import {
		FIELD_HEIGHT,
		FIELD_WIDTH,
		START_LIVES,
		aimCart,
		createPfand,
		nudgeCart,
		revivePfand,
		stepPfand,
		type BottleKind,
		type PfandState
	} from '#lib/game/pfand/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';

	const KEY = ['pfand', 'score'] as const;
	const modeName = m.mode_pfand_name();
	const STEP_MS = 16;
	const reducedMotion = prefersReducedMotion();

	let game = $state<PfandState>(createPfand(createRandom(randomSeed())));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let frame = 0;
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	let field = $state<HTMLDivElement>();
	/** The last caught deposit, for the little coin chip over the cart */
	let lastCatch = $state<{ id: number; value: number; x: number; kind: BottleKind } | null>(null);
	let catchId = 0;
	let random = createRandom(randomSeed());

	onMount(() => {
		best = highscores().get(KEY);
	});

	onDestroy(() => cancelAnimationFrame(frame));

	function startLoop() {
		cancelAnimationFrame(frame);
		let last = performance.now();
		let carry = 0;
		frame = requestAnimationFrame(function loop(now: number) {
			carry = Math.min(200, carry + (now - last));
			last = now;
			while (carry >= STEP_MS && game.status === 'playing') {
				handle(stepPfand(game, STEP_MS, random));
				carry -= STEP_MS;
			}
			// No work left once the run is over: the next one restarts the loop
			frame = game.status === 'over' ? 0 : requestAnimationFrame(loop);
		});
	}

	function startRun() {
		started = true;
		startLoop();
	}

	function handle(events: ReturnType<typeof stepPfand>) {
		for (const event of events) {
			if (event.type === 'catch') {
				lastCatch = { id: ++catchId, value: event.value, x: event.x, kind: event.kind };
				// The deposit chime, placed across the stereo field where the bottle landed
				soundManager().play('coin', 0.45, (event.x / FIELD_WIDTH) * 2 - 1);
				if (event.kind === 'crate') soundManager().play('chime-big', 0.6);
				haptic().play(0.2);
				if (field) {
					const rect = field.getBoundingClientRect();
					const x = rect.left + (event.x / FIELD_WIDTH) * rect.width;
					const y = rect.top + (event.y / FIELD_HEIGHT) * rect.height;
					juice.float(`+${event.value}¢`, x, y - 10, '#f5c83a');
					juice.burst(
						x,
						y,
						event.kind === 'crate' ? 'confetti' : 'spark',
						event.kind === 'crate' ? 14 : 6
					);
				}
			} else if (event.type === 'miss') {
				soundManager().play('ui-error');
				haptic().play(0.5);
				juice.shake(6);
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

	/** Continues a lost run where it broke off */
	function revive() {
		game = revivePfand(game);
		showResult = false;
		startLoop();
	}

	function restart() {
		startLoop();
		random = createRandom(randomSeed());
		game = createPfand(random);
		lastCatch = null;
		isNewBest = false;
		showResult = false;
	}

	function point(event: PointerEvent) {
		if (!field || game.status !== 'playing') return;
		const rect = field.getBoundingClientRect();
		game = aimCart(game, ((event.clientX - rect.left) / rect.width) * FIELD_WIDTH);
	}

	function onKey(event: KeyboardEvent) {
		if (!started) return;
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		game = nudgeCart(game, event.key === 'ArrowRight' ? 1 : -1);
	}

	const percent = (value: number, of: number) => `${(value / of) * 100}%`;
	/** A bottle leans into its sideways drift, at most a few degrees */
	const tilt = (vx: number) => Math.max(-14, Math.min(14, vx * 1.6));
</script>

<svelte:window onkeydown={onKey} />

<GameShell
	title={modeName}
	score={game.score}
	{best}
	compact
	confirmLeave={started && game.status === 'playing'}
>
	<section class="mx-auto flex w-full max-w-md flex-col gap-2 [@media(min-height:900px)]:max-w-xl">
		{#if !started}
			<StartCard
				title={m.pfand_start_title()}
				body={m.pfand_start_body()}
				button={m.pfand_start_button()}
				onstart={startRun}
			>
				<div class="flex items-end justify-center gap-3" aria-hidden="true">
					<span class="bottle-plastic block h-12 -rotate-6">
						<PfandBottle kind="plastic" />
					</span>
					<span class="bottle-glass block h-14">
						<PfandBottle kind="glass" />
					</span>
					<span class="bottle-crate block h-10 rotate-3">
						<PfandBottle kind="crate" />
					</span>
				</div>
			</StartCard>
		{:else}
			<div
				class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
			>
				<span dir="auto" aria-live="polite">{m.pfand_score({ cents: game.score })}</span>
				<span dir="auto">{m.pfand_caught({ count: game.caught })}</span>
				<LivesBar lives={game.lives} max={START_LIVES} class="shrink-0 text-lg" />
			</div>

			<div
				bind:this={field}
				class="relative aspect-5/6 w-full touch-none overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand shadow-(--shadow-hard)"
				class:calm={reducedMotion}
				role="application"
				data-playfield
				aria-label={m.pfand_field_label()}
				onpointermove={point}
				onpointerdown={point}
			>
				<!-- The machine around the bottles: aisle and back glass behind, chute and rails in front -->
				<PfandMachine {reducedMotion} caught={game.caught} />

				{#each game.bottles as bottle (bottle.id)}
					<span
						class="bottle absolute z-10 -translate-x-1/2 -translate-y-1/2 {bottle.kind === 'crate'
							? 'bottle-crate'
							: bottle.kind === 'glass'
								? 'bottle-glass'
								: 'bottle-plastic'}"
						style:left={percent(bottle.x, FIELD_WIDTH)}
						style:top={percent(bottle.y, FIELD_HEIGHT)}
						style:width="{bottle.radius * 2.2}%"
						style:rotate="{tilt(bottle.vx)}deg"
						aria-hidden="true"
					>
						<PfandBottle kind={bottle.kind} />
					</span>
				{/each}

				<!-- the cart, at the bottom of the machine -->
				<span
					class="absolute bottom-1.5 z-30 w-[22%] -translate-x-1/2"
					style:left={percent(game.cart, FIELD_WIDTH)}
					aria-hidden="true"
				>
					<PfandCart score={game.score} {reducedMotion} />
				</span>

				{#if lastCatch}
					<span
						class="absolute bottom-[18%] z-40 -translate-x-1/2"
						style:left={percent(lastCatch.x, FIELD_WIDTH)}
						aria-hidden="true"
					>
						{#key lastCatch.id}
							<span
								class="catch-chip flex items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 font-display text-sm font-black whitespace-nowrap text-ink shadow-[1px_1px_0_var(--color-ink)]"
								class:catch-big={lastCatch.kind === 'crate'}
							>
								<span
									class="inline-grid size-3.5 place-items-center rounded-full border border-ink bg-mustard text-[0.55rem] leading-none font-black"
									>€</span
								>
								+{lastCatch.value}¢
							</span>
						{/key}
					</span>
				{/if}
			</div>

			{#if !showResult}
				<p class="text-center text-xs leading-snug font-bold opacity-70" dir="auto">
					{m.pfand_hint()}
				</p>
			{/if}
		{/if}
	</section>

	<GameOverModal
		open={showResult}
		score={game.score}
		mode="pfand"
		{modeName}
		{isNewBest}
		title={m.pfand_over_title()}
		onRetry={restart}
		onRevive={revive}
	>
		<p class="text-sm font-bold" dir="auto">
			{m.pfand_caught({ count: game.caught })}
		</p>
	</GameOverModal>
</GameShell>

<style>
	.bottle {
		animation: bottle-drop 160ms ease-out;
		transform-origin: center;
	}
	.bottle-plastic {
		aspect-ratio: 26 / 62;
	}
	.bottle-glass {
		aspect-ratio: 20 / 64;
	}
	.bottle-crate {
		aspect-ratio: 52 / 44;
	}
	@keyframes bottle-drop {
		from {
			scale: 0.7;
			opacity: 0;
		}
		to {
			scale: 1;
			opacity: 1;
		}
	}

	.catch-chip {
		animation: catch-chip 750ms ease-out forwards;
		transform-origin: center;
	}
	.catch-big {
		font-size: 1.05rem;
		padding-inline: 0.6rem;
	}
	@keyframes catch-chip {
		0% {
			opacity: 0;
			translate: 0 8px;
			scale: 0.7;
		}
		20% {
			opacity: 1;
			translate: 0 0;
			scale: 1.08;
		}
		35% {
			scale: 1;
		}
		100% {
			opacity: 0;
			translate: 0 -22px;
		}
	}

	/* Reduced motion: the bottles still appear and the chip still comes and goes, just without
	   the drop, the bounce and the rise. */
	.calm .bottle {
		animation: bottle-in 160ms ease-out;
	}
	.calm .catch-chip {
		animation: catch-chip-fade 750ms ease-out forwards;
	}
	@keyframes bottle-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes catch-chip-fade {
		0%,
		55% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bottle {
			animation: bottle-in 160ms ease-out;
		}
		.catch-chip {
			animation: catch-chip-fade 750ms ease-out forwards;
		}
	}
</style>
