<!--
	The round ticker: the round number, the five marks of the boss cycle (the last one is the
	algorithm's eye) and which front is up, over a scrolling tape of market glyphs. The tape
	stands still with reduced motion; the marks and the text stay.
-->
<script lang="ts">
	import { bossCycle } from '#lib/game/petrobras/visuals.js';
	import { m } from '#lib/paraglide/messages.js';
	import IconEye from '~icons/lucide/eye';

	let {
		round,
		boss,
		frontLabel,
		reducedMotion = false
	}: {
		round: number;
		boss: boolean;
		frontLabel: string;
		reducedMotion?: boolean;
	} = $props();

	const cycle = $derived(bossCycle(round));
	const tape = '▲ ▲ ▼ ● ◆ ▲ ● ▼ ◆ ● ▲ ▼ ◆ ●';
</script>

<div
	class="relative overflow-hidden rounded-md border-3 border-ink bg-[#101827] text-[#f2ecda] shadow-[2px_2px_0_var(--color-ink)]"
	class:still={reducedMotion}
>
	<div class="relative z-10 flex items-center gap-2 px-2 py-1">
		{#key round}
			<span
				dir="auto"
				class="round-pop shrink-0 rounded-sm border-2 border-[#f2ecda]/40 bg-explosion-yellow px-1.5 py-0.5 font-display text-[0.65rem] leading-none font-black tracking-wide text-[#141414] uppercase"
			>
				{m.petrobras_hud_round({ round })}
			</span>
		{/key}
		<span class="flex shrink-0 items-center gap-0.5" aria-hidden="true">
			{#each cycle.marks as mark, index (index)}
				<span
					class="flex size-3.5 items-center justify-center rounded-full border {mark
						? cycle.boss
							? 'border-[#f2ecda] bg-tie-red'
							: 'border-[#f2ecda] bg-mustard'
						: 'border-[#f2ecda]/40 bg-transparent'}"
				>
					{#if index === cycle.marks.length - 1}
						<IconEye class="size-2.5 {mark ? 'text-[#101827]' : 'text-[#f2ecda]/50'}" />
					{:else}
						<span class="size-1 rounded-full {mark ? 'bg-[#101827]' : 'bg-[#f2ecda]/30'}"></span>
					{/if}
				</span>
			{/each}
		</span>
		<p
			dir="auto"
			class="min-w-0 flex-1 truncate text-right font-display text-xs leading-none font-bold sm:text-sm"
			class:text-[#ff8a8f]={boss}
		>
			{boss ? m.petrobras_hud_boss() : m.petrobras_hud_front({ front: frontLabel })}
		</p>
	</div>
	<div
		class="tape relative h-2 overflow-hidden border-t border-[#f2ecda]/15 bg-[#070d19]"
		aria-hidden="true"
	>
		<div
			class="tape-track flex w-max items-center gap-4 font-display text-[0.5rem] leading-none whitespace-nowrap text-[#6fe3c1]/80"
		>
			<span>{tape}</span>
			<span>{tape}</span>
		</div>
	</div>
</div>

<style>
	.tape-track {
		animation: tape 16s linear infinite;
	}

	.round-pop {
		animation: round-pop 320ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
	}

	@keyframes round-pop {
		from {
			scale: 1.5;
			rotate: -6deg;
		}
	}

	@keyframes tape {
		to {
			transform: translateX(-50%);
		}
	}

	.still .tape-track,
	.still .round-pop {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.tape-track,
		.round-pop {
			animation: none;
		}
	}
</style>
