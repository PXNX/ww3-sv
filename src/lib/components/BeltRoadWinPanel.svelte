<!--
	Level-finished panel for Belt & Road, styled as a page from the captain's ledger with a chart
	seal behind the stars. There are no lives and no game over: this shows the stars, the moves,
	the debt run up, then offers the next level, the level list or another try.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { compassStar } from '#lib/game/beltroad/chart.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import Confetti from './Confetti.svelte';
	import ResultCharacter from './ResultCharacter.svelte';
	import BeltRoadStars from './BeltRoadStars.svelte';
	import ShareButton from './ShareButton.svelte';
	import IconArrowRight from '~icons/lucide/arrow-right';
	import IconList from '~icons/lucide/list';
	import IconRotate from '~icons/lucide/rotate-ccw';

	let {
		open,
		stars,
		moves,
		debt,
		best,
		isNewBest,
		hasNext,
		totalStars,
		modeName,
		drawBoard,
		onNext,
		onRetry,
		onLevels
	}: {
		open: boolean;
		stars: number;
		moves: number;
		/** The debt (in billions) run up by the moves */
		debt: number;
		best: number | null;
		isNewBest: boolean;
		hasNext: boolean;
		/** All stars collected so far; this is the "score" on the share card */
		totalStars: number;
		modeName: string;
		drawBoard?: ScoreCard['drawBoard'];
		onNext: () => void;
		onRetry: () => void;
		onLevels: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="beltroad-win-title"
	oncancel={(event) => event.preventDefault()}
>
	<div
		class="sticker win-chart relative modal-box flex max-h-[92dvh] flex-col items-center gap-3 overflow-y-auto border-3 border-ink p-5 text-center"
		style:--tilt="1deg"
	>
		{#if isNewBest}
			<Confetti />
		{/if}

		<!-- A compass printed in the corner of the ledger page -->
		<svg
			class="pointer-events-none absolute -top-4 -right-4 h-28 w-28 -rotate-12 opacity-[0.08]"
			viewBox="0 0 40 40"
			aria-hidden="true"
		>
			<circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--color-ink)" stroke-width="1" />
			<path
				d={compassStar(20, 20, 17)}
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
		</svg>

		<h2 id="beltroad-win-title" class="flex w-full items-center gap-2 text-3xl font-bold">
			<span class="win-rule" aria-hidden="true"></span>
			<span class="min-w-0">{m.beltroad_win_title()}</span>
			<span class="win-rule" aria-hidden="true"></span>
		</h2>
		<ResultCharacter mode="beltroad" outcome="won" class="w-20" />
		<div class="win-seal relative grid place-items-center p-3">
			<svg class="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
				<circle
					cx="50"
					cy="50"
					r="47"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-dasharray="3 3"
					opacity="0.4"
				/>
				<circle
					cx="50"
					cy="50"
					r="41"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="0.8"
					opacity="0.3"
				/>
			</svg>
			<BeltRoadStars {stars} class="size-12" />
		</div>

		<dl class="grid w-full grid-cols-3 gap-2 text-center">
			<div class="win-slip relative overflow-hidden rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.beltroad_moves()}</dt>
				<dd class="font-display text-2xl font-bold text-tie-red tabular-nums">{moves}</dd>
			</div>
			<div class="win-slip relative overflow-hidden rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.beltroad_debt()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">
					{m.beltroad_debt_amount({ amount: debt })}
				</dd>
			</div>
			<div class="win-slip relative overflow-hidden rounded-lg border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold">{m.beltroad_best()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{best ?? moves}</dd>
			</div>
		</dl>

		{#if isNewBest}
			<span class="pop-in win-stamp rotate-2 border-2 px-3 py-0.5 font-display font-bold">
				{m.beltroad_new_best()}
			</span>
		{/if}

		{#if !hasNext}
			<p class="font-semibold">{m.beltroad_all_cleared()}</p>
		{/if}

		<div class="win-rule w-full" aria-hidden="true"></div>

		<div class="flex flex-wrap items-center justify-center gap-3">
			{#if hasNext}
				<button type="button" class="btn-chunky bg-khaki text-lg" onclick={onNext}>
					{m.beltroad_next_level()}
					<IconArrowRight class="size-5 rtl:rotate-180" aria-hidden="true" />
				</button>
			{/if}
			<button type="button" class="btn-chunky" onclick={onRetry}>
				<IconRotate class="size-5" aria-hidden="true" />
				{m.beltroad_play_again()}
			</button>
			<button type="button" class="btn-chunky" onclick={onLevels}>
				<IconList class="size-5" aria-hidden="true" />
				{m.beltroad_back_to_levels()}
			</button>
		</div>

		{#if isNewBest}
			<ShareButton {modeName} score={totalStars} {drawBoard} />
		{/if}
	</div>
</dialog>

<style>
	/* The ledger page: ruled lines and a warm wash behind the sticker's paper */
	.win-chart {
		background-image:
			repeating-linear-gradient(
				180deg,
				transparent 0 23px,
				color-mix(in srgb, var(--color-ink) 5%, transparent) 23px 24px
			),
			linear-gradient(
				180deg,
				color-mix(in srgb, var(--color-explosion-yellow) 10%, transparent),
				transparent 45%
			);
	}

	.win-rule {
		height: 0;
		flex: 1;
		border-top: 2px dashed var(--color-ink);
		opacity: 0.35;
	}

	/* Each number sits on its own little ledger slip */
	.win-slip::after {
		content: '';
		position: absolute;
		inset: 3px;
		border: 1px dotted color-mix(in srgb, var(--color-ink) 35%, transparent);
		border-radius: 0.3rem;
		pointer-events: none;
	}

	/* The "new best" mark reads as an ink stamp, not a badge */
	.win-stamp {
		color: var(--color-tie-red);
		border-color: currentColor;
		border-radius: 5px 3px 6px 4px;
		box-shadow:
			inset 0 0 0 2px var(--color-paper),
			inset 0 0 0 3px currentColor;
	}
</style>
