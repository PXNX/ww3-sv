<!-- The parts of a Minefield score, shown on the victory and game-over screens -->
<script lang="ts">
	import type { ScoreBreakdown } from '#lib/game/minefield/scoring.js';
	import { m } from '#lib/paraglide/messages.js';

	let { score }: { score: ScoreBreakdown } = $props();

	const rows = $derived(
		[
			{ label: m.minefield_stat_revealed(), value: score.revealed },
			{ label: m.minefield_stat_flags(), value: score.flags },
			{ label: m.minefield_stat_win(), value: score.win },
			{ label: m.minefield_stat_time(), value: score.time },
			{ label: m.minefield_stat_tankers(), value: score.tankers },
			{ label: m.minefield_stat_submarines(), value: score.submarines },
			{ label: m.minefield_stat_perfect(), value: score.perfect }
		].filter((row, index) => index < 2 || row.value > 0)
	);
</script>

<dl
	class="grid shrink-0 grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 overflow-hidden rounded-[10px_6px_12px_8px] border-3 border-ink bg-sand px-3 pt-2 pb-0 text-start text-sm"
>
	{#each rows as row (row.label)}
		<dt>{row.label}</dt>
		<dd class="text-end font-display font-bold tabular-nums">+{row.value}</dd>
	{/each}
	<dt>{m.minefield_stat_multiplier()}</dt>
	<dd class="text-end font-display font-bold tabular-nums">× {score.multiplier}</dd>
	<!-- a waterline closing the tally, like the one under each difficulty card -->
	<svg
		viewBox="0 0 120 8"
		preserveAspectRatio="none"
		class="col-span-2 -mx-3 mt-1 block w-[calc(100%+1.5rem)]"
		aria-hidden="true"
		focusable="false"
	>
		<path
			d="M0 4 Q8 0 16 4 T32 4 T48 4 T64 4 T80 4 T96 4 T112 4 T120 4 V8 H0 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
</dl>
