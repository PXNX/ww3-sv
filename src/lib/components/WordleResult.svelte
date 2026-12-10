<!--
	Result and statistics sheet of Sanctions Wordle. Sanctions Wordle has no lives and no score, so
	this replaces the shared game-over modal: it shows how the puzzle ended, the daily stats (games
	played, win rate, streak, best streak and the guess distribution), the time until the next
	daily puzzle, and a share button that sends coloured squares only, never a letter. The sheet is
	dressed as the closed case file: a tabbed, punched folder page with a hazard strip, a paperclip
	and a small verdict stamp beside the distribution.
-->
<script lang="ts">
	import { formatCountdown } from '#lib/game/wordle/daily.js';
	import { MAX_GUESSES } from '#lib/game/wordle/locales.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { WordleGame } from '#lib/stores/wordleGame.svelte.js';
	import Confetti from './Confetti.svelte';
	import IconCalendar from '~icons/lucide/calendar-days';
	import IconCheck from '~icons/lucide/check';
	import IconDice from '~icons/lucide/dices';
	import IconPaperclip from '~icons/lucide/paperclip';
	import IconShare from '~icons/lucide/share-2';
	import IconX from '~icons/lucide/x';

	let {
		open,
		game,
		onclose,
		onpractice,
		ondaily
	}: {
		open: boolean;
		game: WordleGame;
		onclose: () => void;
		/** Starts a practice round (also used for "new word" after a practice round) */
		onpractice: () => void;
		/** Goes back to the daily puzzle from practice */
		ondaily: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let status = $state('');

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			status = '';
			dialog.showModal();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	const practice = $derived(game.mode === 'practice');
	const distribution = $derived(game.stats.distribution);
	const mostWins = $derived(Math.max(1, ...distribution));
	// The bar of the daily puzzle that was just solved is highlighted
	const solvedIn = $derived(game.mode === 'daily' && game.won ? game.guesses.length : 0);

	const title = $derived(
		game.finished
			? game.won
				? m.wordle_result_won_title()
				: m.wordle_result_lost_title()
			: m.wordle_stats_title()
	);

	const summary = $derived.by(() => {
		if (!game.finished) return '';
		if (game.won) {
			const values = { count: game.guesses.length, max: MAX_GUESSES };
			return practice ? m.wordle_result_practice_won(values) : m.wordle_result_won_text(values);
		}
		const values = { word: game.solution };
		return practice ? m.wordle_result_practice_lost(values) : m.wordle_result_lost_text(values);
	});

	async function copy(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			return false;
		}
	}

	async function share() {
		const text = game.share(m.wordle_share_title(), location.origin);
		try {
			if (typeof navigator.share === 'function') {
				await navigator.share({ text });
				status = '';
				return;
			}
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			// Any other failure falls back to copying
		}
		status = (await copy(text)) ? m.wordle_notice_copied() : m.wordle_notice_share_failed();
	}
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="wordle-result-title"
	{onclose}
>
	<div
		class="sticker wordle-case relative modal-box flex max-h-[92dvh] flex-col items-center gap-3 overflow-y-auto border-3 border-ink p-5 text-center"
		style:--tilt="1deg"
	>
		<!-- Case-file ornaments; all decorative, the content below carries the meaning -->
		<span class="wordle-case-strip" aria-hidden="true"></span>
		<span class="wordle-case-tape" aria-hidden="true"></span>
		<span class="wordle-case-holes" aria-hidden="true"><i></i><i></i><i></i></span>
		<IconPaperclip class="wordle-case-clip" aria-hidden="true" />

		{#if open && game.won && !practice}
			<Confetti />
		{/if}

		<h2 id="wordle-result-title" dir="auto" class="wordle-case-title text-3xl font-bold">
			{title}
		</h2>

		{#if game.finished}
			<p dir="auto" class="font-semibold">{summary}</p>
		{/if}

		<dl class="grid w-full grid-cols-4 gap-2 text-center">
			<div class="wordle-stat rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs leading-tight font-bold" dir="auto">{m.wordle_stat_played()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{game.stats.played}</dd>
			</div>
			<div class="wordle-stat rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs leading-tight font-bold" dir="auto">{m.wordle_stat_win_rate()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{game.winPercent}%</dd>
			</div>
			<div class="wordle-stat rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs leading-tight font-bold" dir="auto">{m.wordle_stat_streak()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{game.streak}</dd>
			</div>
			<div class="wordle-stat rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs leading-tight font-bold" dir="auto">{m.wordle_stat_best_streak()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{game.stats.maxStreak}</dd>
			</div>
		</dl>

		<section class="w-full" aria-labelledby="wordle-distribution-title">
			<h3
				id="wordle-distribution-title"
				dir="auto"
				class="mb-1 flex items-center justify-between gap-2 text-sm font-bold"
			>
				<span>{m.wordle_distribution_title()}</span>
				{#if game.finished}
					<span class="wordle-stamp" class:wordle-stamp-won={game.won} aria-hidden="true">
						{#if game.won}
							<IconCheck class="size-3.5" stroke-width={4} />
						{:else}
							<IconX class="size-3.5" stroke-width={4} />
						{/if}
						<span class="tabular-nums">{game.guesses.length}/{MAX_GUESSES}</span>
					</span>
				{/if}
			</h3>
			<ol class="flex flex-col gap-1" dir="ltr">
				{#each distribution as count, index (index)}
					<li class="flex items-center gap-2 text-sm font-bold">
						<span class="w-3 text-end font-display tabular-nums">{index + 1}</span>
						<span class="flex-1 text-start">
							<span
								class="wordle-bar inline-block min-w-[1.75rem] rounded-sm border-2 border-ink px-1.5 text-end font-display tabular-nums {solvedIn ===
								index + 1
									? 'bg-khaki'
									: 'bg-sky'}"
								style:width="{Math.max(8, Math.round((count / mostWins) * 100))}%"
							>
								{count}
							</span>
						</span>
					</li>
				{/each}
			</ol>
		</section>

		<p class="wordle-clock flex flex-col items-center gap-0.5 text-sm font-bold" dir="auto">
			<span>{m.wordle_next_puzzle()}</span>
			<span class="font-display text-3xl tabular-nums" dir="ltr"
				>{formatCountdown(game.msLeft)}</span
			>
		</p>

		<div class="flex flex-wrap items-center justify-center gap-3">
			{#if game.finished}
				<button type="button" class="btn-chunky bg-flag-blue" onclick={share}>
					<IconShare class="size-5" aria-hidden="true" />
					{m.wordle_share_button()}
				</button>
			{/if}
			{#if practice}
				<button type="button" class="btn-chunky bg-khaki" onclick={onpractice}>
					<IconDice class="size-5" aria-hidden="true" />
					{m.wordle_practice_next()}
				</button>
				<button type="button" class="btn-chunky" onclick={ondaily}>
					<IconCalendar class="size-5" aria-hidden="true" />
					{m.wordle_back_to_daily()}
				</button>
			{:else}
				<button type="button" class="btn-chunky bg-khaki" onclick={onpractice}>
					<IconDice class="size-5" aria-hidden="true" />
					{m.wordle_practice_start()}
				</button>
			{/if}
			<button type="button" class="btn-chunky" onclick={onclose}>{m.wordle_close()}</button>
		</div>

		<p class="min-h-5 text-sm" role="status">{status}</p>
	</div>
</dialog>

<style>
	.wordle-case {
		background-image:
			radial-gradient(
				circle at 1px 1px,
				color-mix(in oklab, var(--color-ink) 5%, transparent) 1px,
				transparent 1.25px
			),
			linear-gradient(180deg, rgb(255 255 255 / 0.1), transparent 45%);
		background-size:
			10px 10px,
			auto;
	}

	.wordle-case-strip {
		position: absolute;
		inset: 0 0 auto;
		height: 6px;
		background: repeating-linear-gradient(
			115deg,
			var(--color-mustard) 0 11px,
			var(--color-ink) 11px 22px
		);
		opacity: 0.9;
		pointer-events: none;
	}

	.wordle-case-tape {
		position: absolute;
		top: 0.3rem;
		left: 0.3rem;
		width: 4.2rem;
		height: 1.1rem;
		background: color-mix(in oklab, var(--color-explosion-yellow) 55%, transparent);
		border-inline: 2px dashed color-mix(in oklab, var(--color-ink) 25%, transparent);
		clip-path: polygon(0 12%, 6% 0, 100% 5%, 95% 95%, 4% 100%);
		rotate: -35deg;
		opacity: 0.8;
		pointer-events: none;
	}

	.wordle-case-holes {
		position: absolute;
		top: 24%;
		left: 0.4rem;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		pointer-events: none;
	}

	.wordle-case-holes i {
		width: 0.42rem;
		height: 0.42rem;
		border: 2px solid color-mix(in oklab, var(--color-ink) 50%, transparent);
		border-radius: 50%;
		background: var(--color-sand);
		box-shadow: inset 1px 1px 0 color-mix(in oklab, var(--color-ink) 35%, transparent);
	}

	:global(.wordle-case-clip) {
		position: absolute;
		top: 0.9rem;
		right: 0.9rem;
		width: 1.5rem;
		height: 1.5rem;
		rotate: 14deg;
		opacity: 0.55;
		pointer-events: none;
	}

	.wordle-case-title {
		position: relative;
		text-shadow: 0 2px 0 color-mix(in oklab, var(--color-sand) 80%, transparent);
	}

	.wordle-stat {
		position: relative;
		box-shadow: var(--shadow-hard-small);
		transition: rotate 200ms var(--ease-spring);
	}

	.wordle-stat:nth-child(odd) {
		rotate: -0.6deg;
	}

	.wordle-stat:nth-child(even) {
		rotate: 0.6deg;
	}

	.wordle-stat::before {
		content: '';
		position: absolute;
		inset: 0.2rem 0.2rem auto;
		height: 2px;
		background: repeating-linear-gradient(
			90deg,
			color-mix(in oklab, var(--color-ink) 30%, transparent) 0 4px,
			transparent 4px 7px
		);
		pointer-events: none;
	}

	.wordle-stamp {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.1rem 0.35rem;
		border: 3px double currentColor;
		border-radius: 4px 2px 5px 2px;
		color: color-mix(in oklab, var(--color-tie-red) 60%, var(--color-ink));
		font-family: var(--font-display);
		font-size: 0.8rem;
		letter-spacing: 0.04em;
		rotate: 6deg;
	}

	.wordle-stamp-won {
		color: var(--color-khaki);
		rotate: -7deg;
	}

	.wordle-bar {
		box-shadow:
			inset 0 -2px 0 color-mix(in oklab, var(--color-ink) 22%, transparent),
			inset 0 2px 0 color-mix(in oklab, var(--color-paper) 45%, transparent);
	}

	.wordle-clock {
		border: 2px dashed color-mix(in oklab, var(--color-ink) 35%, transparent);
		border-radius: 8px 4px 9px 5px;
		padding: 0.15rem 0.9rem 0.3rem;
	}

	.wordle-case::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: 0;
		width: 1.5rem;
		height: 1.5rem;
		background: linear-gradient(
			135deg,
			transparent 50%,
			color-mix(in oklab, var(--color-sand) 75%, var(--color-ink)) 50%
		);
		border-top-left-radius: 5px;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.wordle-stat {
			transition: none;
		}
	}
</style>
