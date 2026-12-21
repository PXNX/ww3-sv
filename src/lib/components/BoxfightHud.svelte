<!--
	Boxfight's fighting HUD, laid over the top of the ring: each fighter's name, health,
	stamina, guard and super pips around the round clock and the rounds each side won. Fed by
	the store's reactive fields, so it redraws with every synced frame.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { MAX_GUARD, MAX_HEALTH, MAX_STAMINA, MAX_SUPER } from '#lib/game/boxfight/fight.js';
	import type { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';

	let { game, names }: { game: BoxfightGame; names: [string, string] } = $props();

	const seconds = $derived(Math.max(0, Math.ceil(game.roundMs / 1000)));
	const pips = (value: number) => Math.floor((value / MAX_SUPER) * 4);
	const percent = (value: number, max: number) => Math.round((value / max) * 100);
</script>

{#snippet meter(side: 0 | 1)}
	{@const mirror = side === 1}
	<div class="min-w-0 flex-1 {mirror ? 'text-right' : ''}">
		<span
			class="block truncate font-display text-[11px] leading-tight font-black tracking-wide uppercase italic drop-shadow-[0_1px_0_rgb(0_0_0/0.9)] {side ===
			0
				? 'text-[#ffb3b5]'
				: 'text-[#b8d0ec]'}">{names[side]}</span
		>
		<div
			class="mt-0.5 h-3.5 overflow-hidden rounded-[5px_2px_6px_3px] border-2 border-ink bg-paper/95 shadow-[0_2px_0_rgb(0_0_0/0.35)] sm:h-4"
		>
			<div
				class="h-full {side === 0 ? 'bg-tie-red' : 'bg-flag-blue'} transition-[width] duration-150"
				class:ml-auto={mirror}
				style:width="{percent(game.health[side], MAX_HEALTH)}%"
			></div>
		</div>
		<div class="mt-0.5 flex items-center gap-1 {mirror ? 'flex-row-reverse' : ''}">
			<div class="h-1.5 flex-[2] overflow-hidden rounded-full border border-ink bg-ink/30">
				<div
					class="h-full bg-khaki"
					style:width="{percent(game.stamina[side], MAX_STAMINA)}%"
				></div>
			</div>
			<div class="h-1.5 flex-1 overflow-hidden rounded-full border border-ink bg-ink/30">
				<div class="h-full bg-white" style:width="{percent(game.guard[side], MAX_GUARD)}%"></div>
			</div>
			<div
				class="flex gap-0.5 {mirror ? 'flex-row-reverse' : ''}"
				role="img"
				aria-label={m.boxfight_super_meter({ value: Math.round(game.superMeter[side]) })}
			>
				{#each [0, 1, 2, 3] as pip (pip)}
					<span
						class="h-1.5 w-2.5 rounded-sm border border-ink {pip < pips(game.superMeter[side])
							? 'bg-explosion-yellow'
							: 'bg-ink/25'}"
					></span>
				{/each}
			</div>
		</div>
	</div>
{/snippet}

<div class="flex items-center gap-2 sm:gap-4">
	{@render meter(0)}
	<div class="flex shrink-0 flex-col items-center">
		<span
			class="rounded-md border-2 border-ink bg-ink/70 px-1.5 font-display text-xl leading-none font-black tabular-nums text-white shadow-[0_2px_0_rgb(0_0_0/0.35)] sm:text-2xl"
			>{seconds}</span
		>
		<span
			class="mt-0.5 text-[9px] font-bold tracking-wide text-white/85 uppercase drop-shadow-[0_1px_0_rgb(0_0_0/0.9)]"
			>{m.boxfight_round({ number: game.round })}</span
		>
		<div class="mt-0.5 flex gap-1">
			{#each [0, 1] as side (side)}
				<div class="flex gap-0.5">
					{#each [0, 1] as win (win)}
						<span
							class="size-1.5 rounded-full border border-ink {win < game.roundWins[side]
								? side === 0
									? 'bg-tie-red'
									: 'bg-flag-blue'
								: 'bg-paper'}"
						></span>
					{/each}
				</div>
			{/each}
		</div>
	</div>
	{@render meter(1)}
</div>
