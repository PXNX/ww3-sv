<!--
	Pfand Pickup (backlog 3.16, Germany): the supermarket bottle-return machine. Bottles and the
	odd crate come down the chute, bounce off the glass walls and have to land in the cart. Each
	one is worth its deposit; one that hits the floor costs a life. The machine speeds up as more
	bottles are returned. Move the cart with the pointer or the arrow keys.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import { juice } from '#lib/game/juice.svelte.js';
	import {
		FIELD_HEIGHT,
		FIELD_WIDTH,
		START_LIVES,
		aimCart,
		createPfand,
		nudgeCart,
		revivePfand,
		stepPfand,
		type PfandState
	} from '#lib/game/pfand/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import IconCart from '~icons/lucide/shopping-cart';
	import IconCrate from '~icons/lucide/package';
	import IconMilk from '~icons/lucide/milk';
	import IconWine from '~icons/lucide/wine';

	const KEY = ['pfand', 'score'] as const;
	const modeName = m.mode_pfand_name();
	const STEP_MS = 16;

	let game = $state<PfandState>(createPfand(createRandom(randomSeed())));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let frame = 0;
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	let field = $state<HTMLDivElement>();
	/** The last caught deposit, for the little chip over the cart */
	let lastCatch = $state<{ id: number; value: number } | null>(null);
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
			frame = requestAnimationFrame(loop);
		});
	}

	function startRun() {
		started = true;
		startLoop();
	}

	function handle(events: ReturnType<typeof stepPfand>) {
		for (const event of events) {
			if (event.type === 'catch') {
				lastCatch = { id: ++catchId, value: event.value };
				soundManager().play('pickup', 0.5);
				haptic().play(0.2);
				if (field) {
					const rect = field.getBoundingClientRect();
					const x = rect.left + (event.x / FIELD_WIDTH) * rect.width;
					const y = rect.top + (event.y / FIELD_HEIGHT) * rect.height;
					juice.float(`+${event.value}¢`, x, y - 10, '#f5c83a');
					juice.burst(x, y, 'spark', 6);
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
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} score={game.score} {best} compact>
	<section class="mx-auto flex w-full max-w-md flex-col gap-2">
		{#if !started}
			<StartCard
				title={m.pfand_start_title()}
				body={m.pfand_start_body()}
				button={m.pfand_start_button()}
				onstart={startRun}
			/>
		{:else}
			<div
				class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
			>
				<span dir="auto">{m.pfand_score({ cents: game.score })}</span>
				<span dir="auto">{m.pfand_caught({ count: game.caught })}</span>
				<LivesBar lives={game.lives} max={START_LIVES} class="shrink-0 text-lg" />
			</div>

			<div
				bind:this={field}
				class="relative aspect-5/6 w-full touch-none overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand shadow-(--shadow-hard)"
				role="application"
				data-playfield
				aria-label={m.pfand_field_label()}
				onpointermove={point}
				onpointerdown={point}
			>
				<!-- the machine: a chute at the top and glass rails down the sides -->
				<div class="absolute inset-x-0 top-0 h-3 border-b-3 border-ink bg-banner-slate"></div>
				<div
					class="absolute inset-y-0 left-0 w-1.5 bg-linear-to-r from-paper/80 to-transparent"
				></div>
				<div
					class="absolute inset-y-0 right-0 w-1.5 bg-linear-to-l from-paper/80 to-transparent"
				></div>

				{#each game.bottles as bottle (bottle.id)}
					<span
						class="bottle absolute -translate-x-1/2 -translate-y-1/2 {bottle.kind === 'crate'
							? 'bottle-crate'
							: bottle.kind === 'glass'
								? 'bottle-glass'
								: 'bottle-plastic'}"
						style:left={percent(bottle.x, FIELD_WIDTH)}
						style:top={percent(bottle.y, FIELD_HEIGHT)}
						style:width="{bottle.radius * 2.2}%"
					>
						{#if bottle.kind === 'crate'}
							<IconCrate class="size-full" />
						{:else if bottle.kind === 'glass'}
							<IconWine class="size-full" />
						{:else}
							<IconMilk class="size-full" />
						{/if}
					</span>
				{/each}

				<!-- the cart, at the bottom of the machine -->
				<span
					class="absolute bottom-1.5 w-[22%] -translate-x-1/2 text-flag-blue"
					style:left={percent(game.cart, FIELD_WIDTH)}
					aria-hidden="true"
				>
					<IconCart class="w-full drop-shadow-[2px_2px_0_var(--color-ink)]" stroke-width="2.5" />
				</span>

				{#if lastCatch}
					{#key lastCatch.id}
						<span
							class="catch-chip absolute left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 font-display text-sm font-black"
						>
							+{lastCatch.value}¢
						</span>
					{/key}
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
		aspect-ratio: 1;
		animation: bottle-drop 160ms ease-out;
	}
	.bottle-plastic {
		color: var(--color-flag-blue);
	}
	.bottle-glass {
		color: var(--color-khaki);
	}
	.bottle-crate {
		color: var(--color-mustard);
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
		bottom: 12%;
		animation: catch-chip 700ms ease-out forwards;
	}
	@keyframes catch-chip {
		0% {
			opacity: 0;
			translate: 0 6px;
		}
		20% {
			opacity: 1;
			translate: 0 0;
		}
		100% {
			opacity: 0;
			translate: 0 -18px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bottle,
		.catch-chip {
			animation: none;
		}
	}
</style>
