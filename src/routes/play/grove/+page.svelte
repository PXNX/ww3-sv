<!--
	Silicon Grove: the world's chip regions as foraging grounds. Graphics cards grow in the
	valley, on the foundry coast, in the market, at the fabs, in the oil fields and at the hangar;
	each region has its own kinds and rarities, and weather brings out the rarer ones. Harvesting
	a card is a cutting minigame: stop the marker in the bright band once per clean cut. A card
	goes into the index, its coins into the bank for upgrades.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import GpuCard from '#lib/components/GpuCard.svelte';
	import GpuFieldScene from '#lib/components/GpuFieldScene.svelte';
	import {
		CARDS,
		MUTATIONS,
		RARITY_SPECS,
		REGIONS,
		cardById,
		cardsOf,
		mutationById,
		regionById,
		type RegionId,
		type Weather
	} from '#lib/game/grove/cards.js';
	import {
		regionUnlocked,
		upgradeCost,
		type Grade,
		type UpgradeKind
	} from '#lib/game/grove/state.js';
	import { m } from '#lib/paraglide/messages.js';
	import { GroveGame } from '#lib/stores/groveGame.svelte.js';
	import IconCloudFog from '~icons/lucide/cloud-fog';
	import IconCloudRain from '~icons/lucide/cloud-rain';
	import IconLock from '~icons/lucide/lock';
	import IconMoon from '~icons/lucide/moon';
	import IconSun from '~icons/lucide/sun';
	import IconX from '~icons/lucide/x';
	import IconZap from '~icons/lucide/zap';

	const game = new GroveGame();
	onDestroy(() => game.destroy());

	const save = $derived(game.save);
	let showIndex = $state(false);
	let showUpgrades = $state(false);

	const weatherIcon = { clear: IconSun, rain: IconCloudRain, fog: IconCloudFog, night: IconMoon };
	const GRADE_LABEL: Record<Grade, () => string> = {
		rough: m.grove_grade_rough,
		good: m.grove_grade_good,
		perfect: m.grove_grade_perfect
	};
	const RARITY_LABEL = {
		common: m.grove_rarity_common,
		uncommon: m.grove_rarity_uncommon,
		rare: m.grove_rarity_rare,
		epic: m.grove_rarity_epic,
		legendary: m.grove_rarity_legendary,
		mythic: m.grove_rarity_mythic
	};

	const weatherLabel = (weather: Weather) =>
		({
			clear: m.grove_weather_clear,
			rain: m.grove_weather_rain,
			fog: m.grove_weather_fog,
			night: m.grove_weather_night
		})[weather]();
	const weatherEffect = (weather: Weather) =>
		({
			clear: m.grove_weather_clear_effect,
			rain: m.grove_weather_rain_effect,
			fog: m.grove_weather_fog_effect,
			night: m.grove_weather_night_effect
		})[weather]();

	const foundIn = (region: RegionId) =>
		cardsOf(region).filter((card) => card.id in save.collection).length;
	const distinct = $derived(Object.keys(save.collection).length);
	const mutationLabel = (id: (typeof MUTATIONS)[number]['id']) =>
		({
			golden: m.grove_mutation_golden,
			crystal: m.grove_mutation_crystal,
			prismatic: m.grove_mutation_prismatic,
			luminous: m.grove_mutation_luminous,
			soaked: m.grove_mutation_soaked,
			misty: m.grove_mutation_misty
		})[id]();
	const regionName = (region: RegionId) =>
		({
			valley: m.grove_region_valley_name,
			strait: m.grove_region_strait_name,
			market: m.grove_region_market_name,
			dresden: m.grove_region_dresden_name,
			orinoco: m.grove_region_orinoco_name,
			groom: m.grove_region_groom_name
		})[region]();
	const regionDesc = (region: RegionId) =>
		({
			valley: m.grove_region_valley_desc,
			strait: m.grove_region_strait_desc,
			market: m.grove_region_market_desc,
			dresden: m.grove_region_dresden_desc,
			orinoco: m.grove_region_orinoco_desc,
			groom: m.grove_region_groom_desc
		})[region]();

	const UPGRADES: { kind: UpgradeKind; name: () => string; desc: () => string }[] = [
		{ kind: 'lens', name: m.grove_upgrade_lens, desc: m.grove_upgrade_lens_desc },
		{ kind: 'tweezers', name: m.grove_upgrade_tweezers, desc: m.grove_upgrade_tweezers_desc },
		{ kind: 'scanner', name: m.grove_upgrade_scanner, desc: m.grove_upgrade_scanner_desc }
	];

	// The harvest marker is stepped by the store's own frame loop; the page only reads it
	const harvest = $derived(game.harvest);
	const harvestCard = $derived(harvest ? cardById(harvest.card) : null);
	const foundCard = $derived(game.found ? cardById(game.found.card) : null);
</script>

<GameShell
	title={m.mode_grove_name()}
	score={save.coins}
	best={save.bestHaul || null}
	confirmLeave={!!game.trip}
>
	{#if !game.trip}
		<!-- The world map: one card per region, the locked ones still showing what waits there -->
		<section class="mx-auto flex w-full max-w-xl flex-col gap-3">
			<div class="sticker flex flex-col gap-2 p-4 text-center" style:--tilt="-0.6deg">
				<h2 class="font-display text-2xl leading-tight font-bold">{m.grove_home_title()}</h2>
				<p class="text-sm leading-snug opacity-80">{m.grove_home_body()}</p>
				<p
					class="mx-auto inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-explosion-yellow px-3 py-0.5 text-sm font-bold tabular-nums"
				>
					<IconZap class="size-4" aria-hidden="true" />
					{m.grove_collection({ found: distinct, total: CARDS.length })}
				</p>
			</div>

			<div class="grid gap-2 sm:grid-cols-2">
				{#each REGIONS as region (region.id)}
					{@const unlocked = regionUnlocked(save, region.id)}
					{@const regionCards = cardsOf(region.id)}
					{@const found = foundIn(region.id)}
					<button
						type="button"
						class="sticker relative flex min-h-32 flex-col gap-1 overflow-hidden p-3 text-start {unlocked
							? 'hover:-translate-y-0.5'
							: 'opacity-70'}"
						style:--tilt={region.id === 'valley' ? '-0.8deg' : '0.5deg'}
						style:background={region.tint}
						disabled={!unlocked}
						onclick={() => game.startTrip(region.id)}
					>
						<span class="flex items-center justify-between gap-2">
							<span class="font-display text-lg leading-tight font-bold"
								>{regionName(region.id)}</span
							>
							{#if unlocked}
								<span
									class="shrink-0 rounded-full border-2 border-ink bg-paper px-2 py-0.5 text-xs font-bold tabular-nums"
								>
									{m.grove_region_found({ found, total: regionCards.length })}
								</span>
							{:else}
								<IconLock class="size-5 shrink-0" aria-hidden="true" />
							{/if}
						</span>
						<span class="text-xs leading-snug opacity-80">{regionDesc(region.id)}</span>
						<span class="mt-auto flex items-center gap-1 pt-1">
							{#each region.weathers.filter((w, i) => region.weathers.indexOf(w) === i) as weather (weather)}
								{@const Icon = weatherIcon[weather]}
								<span
									class="inline-flex items-center gap-1 rounded-full border border-ink/40 bg-paper/60 px-1.5 py-0.5 text-[0.65rem] font-bold"
								>
									<Icon class="size-3" aria-hidden="true" />
									{weatherLabel(weather)}
								</span>
							{/each}
						</span>
						{#if !unlocked}
							<span class="text-xs font-bold">
								{m.grove_region_locked({ need: regionById(region.id).unlock - distinct })}
							</span>
						{/if}
					</button>
				{/each}
			</div>

			<div class="flex flex-wrap items-center justify-center gap-2">
				<button
					type="button"
					class="btn-chunky bg-flag-blue px-4 py-2 text-sm text-paper"
					onclick={() => (showIndex = true)}
				>
					{m.grove_index()}
				</button>
				<button
					type="button"
					class="btn-chunky bg-khaki px-4 py-2 text-sm"
					onclick={() => (showUpgrades = true)}
				>
					{m.grove_upgrades()}
				</button>
			</div>
		</section>
	{:else}
		<!-- A trip: the region's field of plots -->
		{@const trip = game.trip!}
		{@const region = regionById(trip.region)}
		{@const WeatherIcon = weatherIcon[trip.weather]}
		<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
			<div
				class="flex flex-wrap items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold"
			>
				<span class="min-w-0 truncate">{regionName(region.id)}</span>
				<span
					class="flex items-center gap-1 rounded-full border-2 border-ink bg-sand px-2 py-0.5 text-xs"
				>
					<WeatherIcon class="size-3.5" aria-hidden="true" />
					{weatherLabel(trip.weather)}
				</span>
				<span class="tabular-nums">{m.grove_trip_haul({ coins: game.haul() })}</span>
				<button
					type="button"
					class="btn-chunky bg-tie-red px-2 py-0.5 text-xs text-paper"
					onclick={() => game.leaveTrip()}
				>
					{m.grove_trip_leave()}
				</button>
			</div>
			<p class="-mt-1 text-center text-xs font-bold opacity-70">{weatherEffect(trip.weather)}</p>

			{#if game.tripFinished()}
				<div class="sticker flex flex-col items-center gap-2 p-5 text-center" style:--tilt="1deg">
					<span class="text-4xl" aria-hidden="true">🍃</span>
					<h3 class="font-display text-xl font-bold">{m.grove_trip_done_title()}</h3>
					<p class="text-sm font-bold">{m.grove_trip_done_body({ coins: game.haul() })}</p>
					<button
						type="button"
						class="btn-chunky bg-explosion-yellow px-5 py-2"
						onclick={() => game.leaveTrip()}
					>
						{m.grove_trip_back()}
					</button>
				</div>
			{:else}
				<div
					class="relative overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink p-3 shadow-(--shadow-hard)"
					style:background={region.tint}
				>
					<GpuFieldScene class="absolute inset-0 opacity-30" />
					<div class="relative grid grid-cols-3 gap-2">
						{#each trip.plots as plot, index (index)}
							<button
								type="button"
								class="plot relative flex aspect-square items-end justify-center rounded-[12px_7px_10px_8px] border-2 border-ink/60 bg-paper/40 p-1.5 disabled:opacity-40"
								disabled={!plot}
								aria-label={plot ? cardById(plot.card).name : m.grove_empty_plot()}
								onclick={() => game.tapPlot(index)}
							>
								{#if plot}
									<span class="plot-card">
										<GpuCard card={cardById(plot.card)} mutation={plot.mutation} size={84} />
									</span>
								{:else}
									<span class="weed" aria-hidden="true"></span>
								{/if}
								<span class="mound" aria-hidden="true"></span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="flex flex-wrap items-center justify-center gap-2">
				<button
					type="button"
					class="btn-chunky bg-flag-blue px-3 py-1 text-xs text-paper"
					onclick={() => (showIndex = true)}
				>
					{m.grove_index()}
				</button>
				<button
					type="button"
					class="btn-chunky bg-khaki px-3 py-1 text-xs"
					onclick={() => (showUpgrades = true)}
				>
					{m.grove_upgrades()}
				</button>
			</div>
		</section>
	{/if}

	<!-- The cutting minigame -->
	{#if harvest && harvestCard}
		{@const spec = RARITY_SPECS[harvestCard.rarity]}
		<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
			<div
				class="sticker flex w-full max-w-sm flex-col items-center gap-3 p-5 text-center"
				style:--tilt="-0.8deg"
			>
				<GpuCard card={harvestCard} mutation={harvest.mutation} size={150} />
				<h3 class="font-display text-lg leading-tight font-bold">{harvestCard.name}</h3>
				<div class="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
					<span
						class="rounded-full border-2 border-ink bg-paper px-2 py-0.5"
						style:color={spec.color}
					>
						{RARITY_LABEL[harvestCard.rarity]()}
					</span>
					{#if harvest.mutation}
						<span
							class="rounded-full border-2 border-ink bg-paper px-2 py-0.5"
							style:color={mutationById(harvest.mutation).color}
						>
							{mutationLabel(harvest.mutation)}
						</span>
					{/if}
				</div>
				<p class="text-sm leading-snug opacity-80">{m.grove_harvest_hint()}</p>

				<div class="flex items-center gap-1.5" aria-hidden="true">
					{#each Array.from({ length: harvest.cuts }, (_, i) => i) as i (i)}
						<span
							class="size-3 rounded-full border-2 border-ink {i < harvest.round
								? 'bg-khaki'
								: 'bg-paper'}"
						></span>
					{/each}
				</div>
				<p class="text-xs font-bold tabular-nums opacity-70">
					{m.grove_harvest_round({
						round: Math.min(harvest.round + 1, harvest.cuts),
						cuts: harvest.cuts
					})}
				</p>

				<button
					type="button"
					class="relative block h-10 w-full overflow-hidden rounded-full border-3 border-ink bg-sand"
					aria-label={m.grove_harvest_cut()}
					onclick={() => game.cutNow()}
				>
					<span
						class="absolute inset-y-0 bg-explosion-yellow/80"
						style:left="{harvest.zone.start * 100}%"
						style:width="{(harvest.zone.end - harvest.zone.start) * 100}%"
					></span>
					<span
						class="needle absolute inset-y-0 w-1 -translate-x-1/2 bg-tie-red"
						style:left="{harvest.needle * 100}%"
					></span>
				</button>

				<button
					type="button"
					class="btn-chunky w-full bg-explosion-yellow py-2 font-display text-lg font-bold"
					onclick={() => game.cutNow()}
				>
					{m.grove_harvest_cut()}
				</button>
			</div>
		</div>
	{/if}

	<!-- What the harvest brought -->
	{#if game.found && foundCard}
		<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
			<div
				class="sticker flex w-full max-w-sm flex-col items-center gap-2 p-5 text-center"
				style:--tilt="0.8deg"
			>
				{#if game.foundIsNew}
					<span
						class="rounded-full border-2 border-ink bg-explosion-yellow px-3 py-0.5 font-display text-sm font-black uppercase"
					>
						{m.grove_new_card()}
					</span>
				{/if}
				<GpuCard card={foundCard} mutation={game.found.mutation} size={150} />
				<h3 class="font-display text-lg leading-tight font-bold">{foundCard.name}</h3>
				<p class="text-sm font-bold">
					{m.grove_found_line({
						grade: GRADE_LABEL[game.found.grade](),
						coins: game.found.coins
					})}
				</p>
				{#if game.found.mutation}
					<p class="text-xs font-bold" style:color={mutationById(game.found.mutation).color}>
						{mutationLabel(game.found.mutation)}
					</p>
				{/if}
				<button
					type="button"
					class="btn-chunky w-full bg-explosion-yellow py-2 font-display text-lg font-bold"
					onclick={() => game.collectFound()}
				>
					{m.grove_collect()}
				</button>
			</div>
		</div>
	{/if}

	<!-- The index of every card -->
	{#if showIndex}
		<div class="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-3 sm:items-center">
			<div
				class="sticker flex max-h-[90dvh] w-full max-w-xl flex-col gap-3 overflow-y-auto p-4"
				style:--tilt="0.4deg"
			>
				<div class="flex items-center justify-between gap-2">
					<h2 class="font-display text-xl font-bold">{m.grove_index_title()}</h2>
					<button
						type="button"
						class="btn-chunky px-2 py-1 text-sm"
						aria-label={m.grove_close()}
						onclick={() => (showIndex = false)}
					>
						<IconX class="size-4" aria-hidden="true" />
					</button>
				</div>
				<p class="text-sm font-bold tabular-nums">
					{m.grove_collection({ found: distinct, total: CARDS.length })}
				</p>
				{#each REGIONS as region (region.id)}
					{@const regionCards = cardsOf(region.id)}
					<div class="flex flex-col gap-1.5">
						<h3 class="font-display text-sm font-bold uppercase opacity-70">
							{regionName(region.id)}
							<span class="tabular-nums">({foundIn(region.id)}/{regionCards.length})</span>
						</h3>
						<div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
							{#each regionCards as card (card.id)}
								{@const entry = save.collection[card.id]}
								<div
									class="flex items-center gap-2 rounded-lg border-2 border-ink/30 bg-paper/70 p-1.5"
								>
									<GpuCard {card} found={!!entry} size={56} />
									<span class="min-w-0">
										<span class="block truncate text-xs font-bold">{entry ? card.name : '???'}</span
										>
										<span
											class="block text-[0.65rem] font-bold"
											style:color={RARITY_SPECS[card.rarity].color}
										>
											{RARITY_LABEL[card.rarity]()}
										</span>
										{#if entry}
											<span class="block text-[0.65rem] tabular-nums opacity-70"
												>×{entry.count} · {GRADE_LABEL[entry.best]()}</span
											>
										{/if}
									</span>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- The upgrades -->
	{#if showUpgrades}
		<div class="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-3 sm:items-center">
			<div
				class="sticker flex max-h-[90dvh] w-full max-w-md flex-col gap-3 overflow-y-auto p-4"
				style:--tilt="-0.4deg"
			>
				<div class="flex items-center justify-between gap-2">
					<h2 class="font-display text-xl font-bold">{m.grove_upgrades_title()}</h2>
					<button
						type="button"
						class="btn-chunky px-2 py-1 text-sm"
						aria-label={m.grove_close()}
						onclick={() => (showUpgrades = false)}
					>
						<IconX class="size-4" aria-hidden="true" />
					</button>
				</div>
				<p class="text-sm font-bold tabular-nums">{m.grove_bank({ coins: save.coins })}</p>
				{#each UPGRADES as upgrade (upgrade.kind)}
					{@const level = save.upgrades[upgrade.kind]}
					{@const cost = upgradeCost(upgrade.kind, level)}
					<div class="flex items-center gap-2 rounded-lg border-2 border-ink bg-paper p-2">
						<div class="min-w-0 flex-1">
							<p class="text-sm font-bold">{upgrade.name()}</p>
							<p class="text-xs leading-snug opacity-70">{upgrade.desc()}</p>
							<div class="mt-1 flex gap-1" aria-hidden="true">
								{#each Array.from({ length: 5 }, (_, i) => i) as i (i)}
									<span
										class="h-1.5 w-4 rounded-full border border-ink {i < level
											? 'bg-khaki'
											: 'bg-sand'}"
									></span>
								{/each}
							</div>
						</div>
						{#if cost === null}
							<span class="shrink-0 text-xs font-bold opacity-60">{m.grove_upgrade_max()}</span>
						{:else}
							<button
								type="button"
								class="btn-chunky shrink-0 bg-explosion-yellow px-2 py-1 text-xs"
								disabled={save.coins < cost}
								onclick={() => game.buy(upgrade.kind)}
							>
								{m.grove_upgrade_buy({ cost })}
							</button>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	{/if}
</GameShell>

<style>
	.plot {
		background: linear-gradient(180deg, oklch(100% 0 0 / 0.25), oklch(0% 0 0 / 0.05));
	}
	.mound {
		position: absolute;
		bottom: 2px;
		left: 50%;
		width: 70%;
		height: 18%;
		translate: -50% 0;
		border-radius: 50% 50% 40% 40%;
		background: radial-gradient(ellipse at 50% 30%, #a08050, #6a5432);
		box-shadow: inset 0 -2px 0 oklch(0% 0 0 / 0.25);
	}
	.plot-card {
		position: relative;
		z-index: 1;
		margin-bottom: 6%;
		rotate: -4deg;
		transition: rotate 150ms ease;
	}
	.plot:hover .plot-card {
		rotate: 2deg;
	}
	.weed {
		position: relative;
		z-index: 1;
		width: 26px;
		height: 26px;
		margin-bottom: 8%;
		background:
			linear-gradient(75deg, transparent 45%, #6a8c4a 46% 54%, transparent 55%),
			linear-gradient(105deg, transparent 45%, #7ca05a 46% 54%, transparent 55%),
			linear-gradient(90deg, transparent 46%, #5a7a3a 47% 53%, transparent 54%);
	}
	.needle {
		box-shadow: 0 0 0 1px var(--color-ink);
	}
	@media (prefers-reduced-motion: reduce) {
		.plot-card {
			transition: none;
		}
	}
</style>
