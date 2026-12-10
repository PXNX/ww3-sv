<!--
	The debt meter, drawn as a page of the company ledger: a ruled paper slip with the amount on a
	dotted leader line and a hatched gauge below. The bar runs to the two-star limit (double par);
	the tick and the little brass diamond mark the last move that still earns three stars. Past the
	end the bar stays full and turns red, and the level can still be finished for one star. The
	amount is always printed, so the bar never carries the information alone.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { debtFor, movesForStars } from '#lib/game/beltroad/board.js';

	let { moves, par }: { moves: number; par: number } = $props();

	const three = $derived(movesForStars(par, 3));
	const two = $derived(movesForStars(par, 2));
	const fill = $derived(Math.min(1, moves / two));
	const tick = $derived(three / two);
	const tone = $derived(
		moves <= three ? 'bg-khaki' : moves <= two ? 'bg-explosion-yellow' : 'bg-tie-red'
	);
	const amount = $derived(debtFor(moves));
</script>

<div
	class="ledger relative flex w-full flex-col gap-1 overflow-hidden rounded-[10px_6px_12px_8px] border-2 border-ink bg-paper px-2.5 py-1.5 shadow-[2px_2px_0_var(--color-ink)]"
>
	<div class="relative flex items-baseline gap-2 font-display font-bold">
		<span class="eyebrow shrink-0">{m.beltroad_debt()}</span>
		<span class="ledger-leader mb-1 h-0 min-w-4 flex-1 border-b-2 border-dotted" aria-hidden="true"
		></span>
		<span class="text-lg leading-none tabular-nums">{m.beltroad_debt_amount({ amount })}</span>
	</div>
	<div
		role="meter"
		aria-label={m.beltroad_debt_meter({ amount, moves })}
		aria-valuemin={0}
		aria-valuemax={two}
		aria-valuenow={Math.min(moves, two)}
		aria-valuetext={m.beltroad_debt_meter({ amount, moves })}
		class="relative h-4 w-full overflow-hidden rounded-[4px] border-2 border-ink bg-sand"
	>
		<!-- The stretch where the debt already costs a star -->
		<span
			class="absolute inset-y-0 right-0 bg-explosion-yellow opacity-20"
			style:left="{tick * 100}%"
			aria-hidden="true"
		></span>
		<!-- The debt itself, hatched like a ledger bar -->
		<div
			class="gauge-fill absolute inset-y-0 left-0 border-r-2 border-ink transition-[width] duration-150 {tone}"
			style:width="{fill * 100}%"
		></div>
		<!-- Quarter marks, then the three-star limit with its brass pin -->
		{#each [0.25, 0.5, 0.75] as at (at)}
			<span
				class="absolute inset-y-0 w-px bg-ink opacity-25"
				style:left="{at * 100}%"
				aria-hidden="true"
			></span>
		{/each}
		<span class="absolute inset-y-0 w-0.5 bg-ink" style:left="{tick * 100}%" aria-hidden="true"
		></span>
		<span
			class="absolute top-0 size-1.5 -translate-x-1/2 rotate-45 border border-ink bg-explosion-yellow"
			style:left="{tick * 100}%"
			aria-hidden="true"
		></span>
		{#if moves > two}
			<span class="absolute inset-0 bg-tie-red opacity-25" aria-hidden="true"></span>
		{/if}
	</div>
	<p class="relative text-xs">{m.beltroad_star_limits({ three, two })}</p>
</div>

<style>
	.ledger {
		background-image: repeating-linear-gradient(
			180deg,
			transparent 0 17px,
			color-mix(in srgb, var(--color-ink) 7%, transparent) 17px 18px
		);
	}

	.ledger-leader {
		border-color: color-mix(in srgb, var(--color-ink) 40%, transparent);
	}

	.gauge-fill {
		background-image: repeating-linear-gradient(
			135deg,
			rgb(255 255 255 / 0.18) 0 4px,
			transparent 4px 8px
		);
	}

	@media (prefers-reduced-motion: reduce) {
		.gauge-fill {
			transition: none;
		}
	}
</style>
