<!-- Level-won panel for GPS Liar: stars, score, what was delivered, next level, and sharing on a new best -->
<script lang="ts">
	import type { Breakdown } from '#lib/game/gpsliar/state.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import Confetti from './Confetti.svelte';
	import GpsLiarSpoofVan from './GpsLiarSpoofVan.svelte';
	import GpsLiarStars from './GpsLiarStars.svelte';
	import ShareButton from './ShareButton.svelte';
	import IconArrowRight from '~icons/lucide/arrow-right';
	import IconList from '~icons/lucide/list';
	import IconRotate from '~icons/lucide/rotate-ccw';

	let {
		open,
		score,
		stars,
		seconds,
		par,
		hearts,
		crossChecksUsed,
		breakdown = null,
		isNewBest,
		hasNext,
		modeName,
		drawBoard,
		onNext,
		onRetry,
		onLevels
	}: {
		open: boolean;
		score: number;
		stars: number;
		/** Whole seconds the run took, and the par time of the level */
		seconds: number;
		par: number;
		hearts: number;
		crossChecksUsed: number;
		/** The points line by line */
		breakdown?: Breakdown | null;
		isNewBest: boolean;
		/** Another level follows this one */
		hasNext: boolean;
		modeName: string;
		drawBoard?: ScoreCard['drawBoard'];
		onNext: () => void;
		onRetry: () => void;
		onLevels: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();

	/** The score lines worth showing: everything that paid or cost something */
	const lines = $derived(
		breakdown
			? [
					{ label: m.gpsliar_result_stops(), points: breakdown.stops },
					{ label: m.gpsliar_result_time(), points: breakdown.time },
					{ label: m.gpsliar_result_hearts(), points: breakdown.hearts },
					{ label: m.gpsliar_result_clean(), points: breakdown.clean },
					{ label: m.gpsliar_result_fuel(), points: breakdown.fuel },
					{ label: m.gpsliar_result_sanctions(), points: breakdown.sanctions },
					{ label: m.gpsliar_result_fines(), points: breakdown.fines }
				].filter((line) => line.points !== 0)
			: []
	);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="gpsliar-win-title"
	oncancel={(event) => event.preventDefault()}
>
	<div
		class="sticker relative modal-box flex max-h-[92dvh] flex-col items-center gap-3 overflow-y-auto border-3 border-ink p-5 text-center"
		style:--tilt="1deg"
	>
		{#if isNewBest}
			<Confetti />
		{/if}

		<h2 id="gpsliar-win-title" class="text-3xl font-bold">{m.gpsliar_win_title()}</h2>

		<!-- the spoofing van, parked in the corner of the certificate -->
		<svg
			viewBox="-100 -125 200 140"
			class="-mt-1 h-16 w-24 -rotate-3"
			aria-hidden="true"
			focusable="false"
		>
			<GpsLiarSpoofVan />
		</svg>

		<GpsLiarStars {stars} class="size-12" />

		<div class="flex flex-col items-center">
			<span class="text-sm font-bold uppercase">{m.gameover_final_score()}</span>
			<span class="pop-in font-display text-5xl font-bold text-tie-red tabular-nums">{score}</span>
			{#if isNewBest}
				<span
					class="pop-in mt-1 rotate-2 rounded-md border-2 border-ink bg-explosion-yellow px-2 font-bold"
				>
					{m.gameover_new_best()}
				</span>
			{/if}
		</div>

		<!-- One line per star, so the stars are explained and not only counted -->
		<ul class="flex flex-col gap-0.5 text-sm font-semibold">
			<li>{m.gpsliar_win_time({ seconds, par })}</li>
			<li>{m.gpsliar_win_checks({ count: crossChecksUsed })}</li>
			<li>{m.gpsliar_win_hearts({ count: hearts })}</li>
		</ul>

		{#if lines.length > 0}
			<dl class="w-full max-w-xs text-sm">
				{#each lines as line (line.label)}
					<div class="flex justify-between gap-3 border-b border-dashed border-ink/30 py-0.5">
						<dt dir="auto" class="font-semibold">{line.label}</dt>
						<dd
							class="font-display font-bold tabular-nums {line.points < 0 ? 'text-tie-red' : ''}"
							dir="ltr"
						>
							{line.points > 0 ? '+' : ''}{line.points}
						</dd>
					</div>
				{/each}
			</dl>
		{/if}

		{#if !hasNext}
			<p class="font-semibold">{m.gpsliar_all_cleared()}</p>
		{/if}

		<div class="flex flex-wrap items-center justify-center gap-3">
			{#if hasNext}
				<button type="button" class="btn-chunky bg-khaki text-lg" onclick={onNext}>
					{m.gpsliar_next_level()}
					<IconArrowRight class="size-5 rtl:rotate-180" aria-hidden="true" />
				</button>
			{/if}
			<button type="button" class="btn-chunky" onclick={onRetry}>
				<IconRotate class="size-5" aria-hidden="true" />
				{m.gpsliar_restart()}
			</button>
			<button type="button" class="btn-chunky" onclick={onLevels}>
				<IconList class="size-5" aria-hidden="true" />
				{m.gpsliar_back_to_levels()}
			</button>
		</div>

		{#if isNewBest}
			<ShareButton {modeName} {score} {drawBoard} />
		{/if}
	</div>
</dialog>
