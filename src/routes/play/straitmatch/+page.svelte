<!--
	Strait Memory Match (backlog 3.16, generic: flags and cargo): pairs of flags hidden behind
	cargo cards. Flip two; a matching pair stays up, anything else turns back after a moment.
	Clear the board in as few moves as you can; the stars compare the moves with the pairs.
	The size cards double as the level choice and the back link returns to them.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MazeStars from '#lib/components/MazeStars.svelte';
	import {
		SIZES,
		createMatch,
		flip,
		hideMismatch,
		openCards,
		remaining,
		starsFor,
		type MatchSize,
		type MatchState
	} from '#lib/game/straitmatch/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { flagAsset } from '#lib/theme/cameos.js';
	import IconContainer from '~icons/lucide/container';

	const modeName = m.mode_straitmatch_name();
	const SIZE_IDS: MatchSize[] = ['small', 'medium', 'large'];
	const SIZE_NAMES: Record<MatchSize, () => string> = {
		small: m.straitmatch_size_small,
		medium: m.straitmatch_size_medium,
		large: m.straitmatch_size_large
	};
	/** Milliseconds a mismatched pair stays visible */
	const PEEK_MS = 800;

	const bestParts = (size: MatchSize) => ['straitmatch', size, 'moves'] as const;

	let screen = $state<'select' | 'play'>('select');
	let size = $state<MatchSize>('medium');
	let game = $state.raw<MatchState>(createMatch(createRandom(randomSeed()), SIZES.medium));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let hideTimer: ReturnType<typeof setTimeout> | undefined;

	const stars = $derived(game.status === 'won' ? starsFor(game.moves, game.pairs) : 0);

	onMount(() => {
		best = highscores().get(bestParts(size));
	});

	onDestroy(() => clearTimeout(hideTimer));

	function start(id: MatchSize) {
		clearTimeout(hideTimer);
		size = id;
		game = createMatch(createRandom(randomSeed()), SIZES[id]);
		best = highscores().get(bestParts(id));
		isNewBest = false;
		screen = 'play';
	}

	function backToSizes() {
		clearTimeout(hideTimer);
		screen = 'select';
	}

	function tap(index: number) {
		const card = game.cards[index];
		if (!card || card.up || card.matched || game.status !== 'playing') return;
		// A mismatched pair still showing is turned back before the next card
		if (openCards(game).length === 2) game = hideMismatch(game);
		game = flip(game, index);
		const sound = soundManager();
		const open = openCards(game);
		if (open.length === 2) {
			if (open[0].flag === open[1].flag) {
				sound.play('chime');
				haptic().play(0.3);
			} else {
				sound.play('pop');
				haptic().play(0.1);
				clearTimeout(hideTimer);
				hideTimer = setTimeout(() => (game = hideMismatch(game)), PEEK_MS);
			}
		} else {
			sound.play('click');
		}
		if (game.status === 'won') finish();
	}

	function finish() {
		const result = highscores().submit(bestParts(size), game.moves, 'lower');
		best = result.best;
		isNewBest = result.isNewBest;
		soundManager().play('chime-big');
		haptic().play(0.5);
	}
</script>

<GameShell
	title={screen === 'play' ? `${modeName} · ${SIZE_NAMES[size]()}` : modeName}
	backTo={screen === 'play' ? backToSizes : undefined}
>
	{#if screen === 'play'}
		<section class="mx-auto flex w-full max-w-xl flex-col gap-3">
			<div
				class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
			>
				<span dir="auto">{m.straitmatch_moves({ moves: game.moves })}</span>
				<span dir="auto">{m.straitmatch_pairs_left({ count: remaining(game) })}</span>
				{#if best !== null}
					<span dir="auto">{m.straitmatch_best_moves({ moves: best })}</span>
				{/if}
			</div>

			<div class="grid grid-cols-4 gap-2" role="group" aria-label={m.straitmatch_board_label()}>
				{#each game.cards as card (card.id)}
					<button
						type="button"
						class="card aspect-square"
						class:matched={card.matched}
						aria-label={card.up || card.matched
							? m.straitmatch_card_flag()
							: m.straitmatch_card_hidden()}
						aria-pressed={card.up || card.matched}
						disabled={card.matched || card.up || game.status !== 'playing'}
						onclick={() => tap(card.id)}
					>
						<span class="card-inner" class:flipped={card.up || card.matched}>
							<span class="card-face card-back" aria-hidden="true">
								<IconContainer class="size-1/2 opacity-60" />
							</span>
							<span class="card-face card-front" aria-hidden="true">
								<img src={flagAsset(card.flag)} alt="" class="size-full object-contain p-1.5" />
							</span>
						</span>
					</button>
				{/each}
			</div>

			{#if game.status === 'won'}
				<div
					class="pop-in sticker flex flex-col items-center gap-2 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-4 text-center shadow-(--shadow-hard)"
				>
					<MazeStars {stars} class="size-10" />
					<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
						{m.straitmatch_won()}
					</h2>
					<p class="text-sm font-bold" dir="auto">
						{m.straitmatch_result({ moves: game.moves, pairs: game.pairs })}
					</p>
					{#if isNewBest}
						<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
					{/if}
					<div class="flex flex-wrap items-center justify-center gap-2">
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-4 py-2"
							onclick={() => start(size)}
						>
							{m.straitmatch_new_board()}
						</button>
						<button type="button" class="btn-chunky px-4 py-2" onclick={backToSizes}>
							{m.straitmatch_back_to_sizes()}
						</button>
					</div>
				</div>
			{/if}
		</section>
	{:else}
		<section
			class="mx-auto flex w-full max-w-xl flex-col gap-4"
			aria-labelledby="straitmatch-title"
		>
			<p class="leading-snug">{m.straitmatch_intro()}</p>
			<h2 id="straitmatch-title" class="text-2xl font-bold">{m.straitmatch_choose_size()}</h2>
			<ul class="grid gap-4 sm:grid-cols-3">
				{#each SIZE_IDS as id (id)}
					{@const record = highscores().get(bestParts(id))}
					<li class="flex">
						<button
							type="button"
							class="sticker sticker-interactive flex w-full flex-col items-start gap-1 p-4 text-start active:scale-95"
							onclick={() => start(id)}
						>
							<span class="font-display text-2xl leading-none font-bold">
								{SIZE_NAMES[id]()}
							</span>
							<span class="text-sm">{m.straitmatch_cards({ count: SIZES[id] * 2 })}</span>
							{#if record !== null}
								<span class="text-sm font-bold">
									{m.straitmatch_best_moves({ moves: record })}
								</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</GameShell>

<style>
	.card {
		perspective: 600px;
		background: none;
		border: 0;
		padding: 0;
		touch-action: manipulation;
	}
	.card-inner {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		transition: transform 260ms ease;
	}
	.card-inner.flipped {
		transform: rotateY(180deg);
	}
	.card-face {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3px solid var(--color-ink);
		border-radius: 10px 5px 9px 6px;
		backface-visibility: hidden;
		box-shadow: 2px 2px 0 var(--color-ink);
	}
	.card-back {
		background:
			repeating-linear-gradient(45deg, transparent 0 6px, oklch(0% 0 0 / 0.08) 6px 12px),
			var(--color-banner-slate);
		color: var(--color-paper);
	}
	.card-front {
		background: var(--color-paper);
		transform: rotateY(180deg);
	}
	.card.matched .card-front {
		background: var(--color-explosion-yellow);
		animation: pair-pop 320ms cubic-bezier(0.2, 1.4, 0.4, 1);
	}
	@keyframes pair-pop {
		0% {
			transform: rotateY(180deg) scale(1);
		}
		50% {
			transform: rotateY(180deg) scale(1.08);
		}
		100% {
			transform: rotateY(180deg) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card-inner {
			transition: none;
		}
		.card.matched .card-front {
			animation: none;
		}
	}
</style>
