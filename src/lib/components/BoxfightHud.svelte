<!--
	Boxfight's HUD: the two health bars with stamina and guard under them, the super meters, the
	round clock, round pips and the combo counter. Fed by the store's reactive fields.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { MAX_GUARD, MAX_HEALTH, MAX_STAMINA, MAX_SUPER } from '#lib/game/boxfight/fight.js';
	import type { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';

	let { game, names }: { game: BoxfightGame; names: [string, string] } = $props();

	const seconds = $derived(Math.max(0, Math.ceil(game.roundMs / 1000)));
	const pips = (value: number) => Math.floor((value / MAX_SUPER) * 4);
</script>

{#snippet meter(side: 0 | 1)}
	{@const mirror = side === 1}
	<div class="min-w-0 flex-1 {mirror ? 'text-right' : ''}">
		<div class="flex items-baseline gap-1 {mirror ? 'justify-end' : ''}">
			<span class="truncate font-display text-sm leading-tight font-bold sm:text-base"
				>{names[side]}</span
			>
		</div>
		<div class="mt-0.5 h-4 overflow-hidden rounded-md border-3 border-ink bg-paper sm:h-5">
			<div
				class="h-full {side === 0 ? 'bg-tie-red' : 'bg-flag-blue'} transition-[width] duration-150"
				class:ml-auto={mirror}
				style:width="{Math.round((game.health[side] / MAX_HEALTH) * 100)}%"
			></div>
		</div>
		<div class="mt-0.5 flex gap-0.5 {mirror ? 'justify-end' : ''}">
			<div class="h-1 w-2/3 overflow-hidden rounded-full bg-ink/15">
				<div
					class="h-full bg-khaki"
					style:width="{Math.round((game.stamina[side] / MAX_STAMINA) * 100)}%"
				></div>
			</div>
			<div class="h-1 w-1/3 overflow-hidden rounded-full bg-ink/15">
				<div
					class="h-full bg-banner-slate"
					style:width="{Math.round((game.guard[side] / MAX_GUARD) * 100)}%"
				></div>
			</div>
		</div>
		<div
			class="mt-1 flex gap-0.5 {mirror ? 'justify-end' : ''}"
			role="img"
			aria-label={m.boxfight_super_meter({ value: Math.round(game.superMeter[side]) })}
		>
			{#each [0, 1, 2, 3] as pip (pip)}
				<span
					class="h-1.5 w-5 rounded-full border border-ink {pip < pips(game.superMeter[side])
						? 'bg-explosion-yellow'
						: 'bg-ink/10'}"
				></span>
			{/each}
		</div>
	</div>
{/snippet}

<div class="flex items-center gap-2 sm:gap-4">
	{@render meter(0)}
	<div class="flex shrink-0 flex-col items-center">
		<span class="font-display text-2xl leading-none font-bold tabular-nums sm:text-3xl"
			>{seconds}</span
		>
		<span class="mt-0.5 text-[10px] font-bold tracking-wide uppercase opacity-70"
			>{m.boxfight_round({ number: game.round })}</span
		>
		<div class="mt-1 flex gap-1">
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

{#if game.combo > 1}
	<div class="pointer-events-none mt-1 text-center">
		<span
			class="pop-in inline-block rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5 font-display text-sm font-bold"
		>
			{m.boxfight_combo({ count: game.combo })}
		</span>
	</div>
{/if}
