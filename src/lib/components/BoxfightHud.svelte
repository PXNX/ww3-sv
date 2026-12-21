<!--
	Boxfight's fighting HUD, laid over the top of the ring: each fighter's name, health,
	stamina, guard and super pips around the round clock and the rounds each side won. Fed by
	the store's reactive fields, so it redraws with every synced frame.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { MAX_GUARD, MAX_HEALTH, MAX_STAMINA, MAX_SUPER } from '#lib/game/boxfight/fight.js';
	import type { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';

	let {
		game,
		names,
		kits
	}: { game: BoxfightGame; names: [string, string]; kits: [string, string] } = $props();

	const seconds = $derived(Math.max(0, Math.ceil(game.roundMs / 1000)));
	const pips = (value: number) => Math.floor((value / MAX_SUPER) * 4);
	const percent = (value: number, max: number) => Math.round((value / max) * 100);
</script>

{#snippet meter(side: 0 | 1)}
	{@const mirror = side === 1}
	<div class="min-w-0 flex-1 {mirror ? 'text-right' : ''}">
		<span
			class="block truncate font-display text-[11px] leading-tight font-black tracking-wide uppercase italic drop-shadow-[0_1px_0_rgb(0_0_0/0.9)] text-white"
			>{names[side]}</span
		>
		<div
			class="relative mt-0.5 h-3.5 overflow-hidden rounded-[5px_2px_6px_3px] border-2 border-ink bg-ink/60 shadow-[0_2px_0_rgb(0_0_0/0.35)] sm:h-4"
		>
			<!-- What was just lost stays up for a moment, so every hit shows its size -->
			<div
				class="lost absolute inset-y-0 bg-explosion-yellow {mirror ? 'right-0' : 'left-0'}"
				style:width="{percent(game.health[side], MAX_HEALTH)}%"
			></div>
			<div
				class="absolute inset-y-0 {mirror ? 'right-0' : 'left-0'} {game.health[side] <= 25
					? 'low'
					: ''} transition-[width] duration-75"
				style:background-color={kits[side]}
				style:width="{percent(game.health[side], MAX_HEALTH)}%"
			>
				<div class="h-1/3 bg-white/35"></div>
			</div>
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
							? `bg-explosion-yellow ${game.superMeter[side] >= MAX_SUPER ? 'charged' : ''}`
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
								? 'bg-explosion-yellow'
								: 'bg-ink/50'}"
						></span>
					{/each}
				</div>
			{/each}
		</div>
	</div>
	{@render meter(1)}
</div>

<style>
	.lost {
		transition: width 500ms ease-in 320ms;
	}
	.low {
		animation: low 500ms ease-in-out infinite alternate;
	}
	.charged {
		animation: charged 380ms ease-in-out infinite alternate;
	}
	@keyframes low {
		to {
			filter: brightness(1.5);
		}
	}
	@keyframes charged {
		to {
			filter: brightness(1.35);
			box-shadow: 0 0 6px 2px var(--color-explosion-yellow);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.low,
		.charged {
			animation: none;
		}
	}
</style>
