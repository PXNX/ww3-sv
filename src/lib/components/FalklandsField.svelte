<!--
	Falklands playfield: the South Atlantic campaign chart with both fleets, today's weather and
	wind, the fuel and hull gauges, the day track, the fork between the war path and the talks
	table, the three speeds and the diplomatic actions. Every button is one day. The playfield is a
	chart, so it stays left to right and never scrolls.
-->
<script lang="ts">
	import {
		DIPLOMACY_TARGET,
		MAX_HULL,
		REPAIR_HULL,
		STORM_EXTRA_FUEL
	} from '#lib/game/falklands/config.js';
	import { SPEEDS, type Speed } from '#lib/game/falklands/state.js';
	import type { Weather } from '#lib/game/falklands/weather.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { FalklandsGame } from '#lib/stores/falklandsGame.svelte.js';
	import FalklandsFork from './FalklandsFork.svelte';
	import FalklandsSea from './FalklandsSea.svelte';
	import { legText, speedLabel, weatherEffect, weatherText } from './falklandsText.js';
	import IconChevronsRight from '~icons/lucide/chevrons-right';
	import IconCloudFog from '~icons/lucide/cloud-fog';
	import IconCloudLightning from '~icons/lucide/cloud-lightning';
	import IconFlag from '~icons/lucide/flag';
	import IconFuel from '~icons/lucide/fuel';
	import IconHandshake from '~icons/lucide/handshake';
	import IconPlay from '~icons/lucide/play';
	import IconSun from '~icons/lucide/sun';
	import IconWrench from '~icons/lucide/wrench';

	let { game, tutorialOpen = false }: { game: FalklandsGame; tutorialOpen?: boolean } = $props();

	const speeds: readonly Speed[] = ['slow', 'cruise', 'flank'];
	const playing = $derived(game.status === 'playing');
	const storm = $derived(game.weather === 'storm');
	const fuelColor = $derived(game.fuel > 50 ? '#8fd19e' : game.fuel > 25 ? '#f5c83a' : '#e5484d');
	const hullColor = $derived(game.hull > 40 ? '#8fd19e' : '#e5484d');
	const windAngle = $derived(game.weather === 'storm' ? -62 : game.weather === 'fog' ? 205 : 34);

	/** The forecast window from today, so the day track reads like a chart strip */
	const forecast = $derived.by(() => {
		const today = game.weather;
		const first = game.day;
		const source = game.state.weather;
		return Array.from({ length: 10 }, (_, index) => {
			const day = first + index;
			return {
				day,
				weather: source.length > 0 ? source[day % source.length] : today
			};
		});
	});

	function dayTone(index: number, weather: Weather): string {
		const tone =
			weather === 'fog'
				? 'bg-[#d8dee2]'
				: weather === 'storm'
					? 'bg-[#f3d5d0]'
					: index === 0
						? 'bg-explosion-yellow'
						: 'bg-[#f6ecc4]';
		if (index === 0) return `border-ink ${tone} text-ink ring-2 ring-ink/30`;
		return `border-ink/20 ${tone} text-ink/55`;
	}

	function costFor(speed: Speed): number {
		return SPEEDS[speed].fuel + (storm ? STORM_EXTRA_FUEL : 0);
	}

	function blocked(speed: Speed): boolean {
		return speed === 'flank' && game.weather !== 'clear';
	}

	function unaffordable(speed: Speed): boolean {
		return game.fuel < costFor(speed);
	}

	function onKey(event: KeyboardEvent) {
		if (game.status !== 'playing' || tutorialOpen) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target;
		if (target instanceof HTMLElement && target.closest('input, select, textarea')) return;
		if (event.code === 'Digit1') game.move('slow');
		if (event.code === 'Digit2') game.move('cruise');
		if (event.code === 'Digit3') game.move('flank');
		if (event.code === 'KeyT') game.talk();
		if (event.code === 'KeyD') game.deal();
		if (event.code === 'KeyR') game.repair();
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	data-playfield
	dir="ltr"
	class="relative flex w-full flex-1 flex-col gap-2 overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-sand p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:p-3"
>
	<!-- Today's weather, the wind and the fuel gauge -->
	<div
		class="flex items-center justify-between gap-2 rounded-md border-3 border-ink bg-paper px-2.5 py-1.5 shadow-[2px_2px_0_var(--color-ink)] sm:px-3"
	>
		<div class="flex min-w-0 items-center gap-2">
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink {game.weather ===
				'storm'
					? 'bg-[#f3d5d0]'
					: game.weather === 'fog'
						? 'bg-[#d8dee2]'
						: 'bg-explosion-yellow'}"
				aria-hidden="true"
			>
				{#if game.weather === 'fog'}
					<IconCloudFog class="size-5" />
				{:else if game.weather === 'storm'}
					<IconCloudLightning class="size-5" />
				{:else}
					<IconSun class="size-5" />
				{/if}
			</span>
			<div class="min-w-0">
				<p dir="auto" class="truncate font-display text-sm leading-tight font-bold sm:text-base">
					{weatherText(game.weather)}
				</p>
				<p dir="auto" class="truncate text-[0.65rem] font-semibold opacity-75 sm:text-xs">
					{weatherEffect(game.weather)}
				</p>
			</div>
		</div>
		<div class="flex shrink-0 items-center gap-2">
			<!-- Wind compass: a decorative read of the day's weather -->
			<svg viewBox="-14 -14 28 28" class="size-8 shrink-0" aria-hidden="true" focusable="false">
				<circle r="12" fill="rgba(244,241,222,0.65)" stroke="var(--color-ink)" stroke-width="1.4" />
				{#each [0, 90, 180, 270] as deg (deg)}
					<line
						x1="0"
						y1="-12"
						x2="0"
						y2="-9.5"
						transform="rotate({deg})"
						stroke="var(--color-ink)"
						stroke-width="1.1"
					/>
				{/each}
				<g
					class="wind-needle"
					style:transform="rotate({windAngle}deg)"
					style:transform-box="view-box"
					style:transform-origin="center"
				>
					<path
						d="M 0 7 L 0 -8"
						stroke="var(--color-ink)"
						stroke-width="2"
						stroke-linecap="round"
					/>
					<path
						d="M 0 -9 L -3.5 -3 L 3.5 -3 Z"
						fill={game.weather === 'storm'
							? 'var(--color-tie-red)'
							: game.weather === 'fog'
								? 'var(--color-banner-slate)'
								: 'var(--color-explosion-yellow)'}
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
					<path d="M -3 6 L 0 9 L 3 6" fill="none" stroke="var(--color-ink)" stroke-width="1.1" />
				</g>
				{#if !storm && game.weather !== 'fog'}
					<g class="wind-gust" stroke="var(--color-ink)" stroke-width="1" fill="none">
						<path d="M -11 -6 Q -7 -8 -3 -6" />
						<path d="M -11 1 Q -7 -1 -3 1" />
					</g>
				{/if}
			</svg>
			<div class="flex flex-col items-end gap-0.5">
				<p
					dir="auto"
					class="flex items-center gap-1 text-[0.65rem] font-bold tabular-nums sm:text-xs"
				>
					<IconFuel class="size-3.5" aria-hidden="true" />
					{m.falklands_hud_fuel({ fuel: game.fuel })}
				</p>
				<div
					class="relative h-3 w-20 overflow-hidden rounded-[3px] border-2 border-ink bg-[#f2ead0] sm:w-24"
					role="img"
					aria-label={m.falklands_hud_fuel({ fuel: game.fuel })}
				>
					<div
						class="absolute inset-y-0 left-0 transition-[width] duration-500 {game.fuel <= 25
							? 'fuel-low'
							: ''}"
						style:width="{Math.max(0, Math.min(100, game.fuel))}%"
						style:background={fuelColor}
					></div>
					<div class="absolute inset-0 flex justify-between px-[8%]" aria-hidden="true">
						{#each Array.from({ length: 9 }) as _, index (index)}
							<span class="h-full w-px bg-ink/20"></span>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Hull, chaff, streak and the current leg -->
	<div
		class="flex items-center justify-between gap-2 rounded-md border-2 border-ink bg-paper px-2.5 py-1 text-[0.68rem] font-bold tabular-nums sm:text-xs"
	>
		<span dir="auto" class="flex min-w-0 items-center gap-1">
			<IconFlag class="size-3.5 shrink-0" aria-hidden="true" />
			<span class="truncate">{legText(game.leg)}</span>
		</span>
		<span class="flex shrink-0 items-center gap-2">
			<span dir="auto" class="flex items-center gap-1">
				{m.falklands_hud_hull({ hull: game.hull })}
				<span
					class="relative h-2 w-10 overflow-hidden rounded-full border-2 border-ink bg-sand"
					aria-hidden="true"
				>
					<span
						class="block h-full transition-[width] duration-500"
						style:width="{Math.max(0, Math.min(100, (game.hull / MAX_HULL) * 100))}%"
						style:background={hullColor}
					></span>
				</span>
			</span>
			<span dir="auto">{m.falklands_hud_chaff({ count: game.chaff })}</span>
			{#if game.streak >= 2}
				<span dir="auto" class="text-[#a77a00]"
					>{m.falklands_hud_streak({ count: game.streak })}</span
				>
			{/if}
		</span>
	</div>

	<!-- The animated chart -->
	<div role="group" aria-label={m.falklands_aria_map()}>
		<FalklandsSea {game} />
		<p class="sr-only" aria-live="polite">
			{game.zonesLeft === 1
				? m.falklands_hud_distance_one()
				: m.falklands_hud_distance({ left: game.zonesLeft })}
			{game.enemyLeft === 1
				? m.falklands_hud_enemy_one()
				: m.falklands_hud_enemy({ left: game.enemyLeft })}
		</p>
	</div>

	<!-- The day track: today, then the forecast that is already fixed for the run -->
	<div
		class="flex items-center gap-2 rounded-md border-2 border-ink bg-paper px-2 py-1"
		aria-hidden="true"
	>
		<span dir="auto" class="font-display text-[0.65rem] font-bold whitespace-nowrap tabular-nums">
			{m.falklands_hud_day({ day: game.day })}
		</span>
		<div class="flex min-w-0 flex-1 items-center gap-[3px]">
			{#each forecast as entry, index (entry.day)}
				<span
					class="flex h-5 min-w-0 flex-1 items-center justify-center rounded-[3px] border {dayTone(
						index,
						entry.weather
					)}"
				>
					{#if entry.weather === 'fog'}
						<IconCloudFog class="size-3" />
					{:else if entry.weather === 'storm'}
						<IconCloudLightning class="size-3" />
					{:else}
						<IconSun class="size-3" />
					{/if}
				</span>
			{/each}
		</div>
	</div>

	<!-- The fork: war path to the islands, talks path to the table -->
	<FalklandsFork {game} />

	<!-- The three speeds, each worth a day and some fuel -->
	<div class="grid grid-cols-3 gap-1.5">
		{#each speeds as speed (speed)}
			<button
				type="button"
				class="btn-chunky flex-col gap-1 px-1 py-1.5 text-xs leading-tight disabled:opacity-50 sm:text-sm"
				disabled={!playing || blocked(speed) || unaffordable(speed)}
				onclick={() => game.move(speed)}
			>
				<span class="flex items-center gap-0.5">
					<IconChevronsRight class="size-4" aria-hidden="true" />
					<span dir="auto" class="font-bold">{speedLabel(speed)}</span>
				</span>
				<span class="flex items-center gap-1" aria-hidden="true">
					<span class="flex items-center gap-[2px]">
						{#each Array.from({ length: SPEEDS[speed].zones }) as _, index (index)}
							<span class="h-1.5 w-1.5 rounded-[1px] border border-ink bg-ink/70"></span>
						{/each}
					</span>
					<span class="flex items-center gap-0.5 text-[0.6rem] tabular-nums sm:text-xs">
						<IconFuel class="size-3" />
						{costFor(speed)}
					</span>
				</span>
				<span class="sr-only">
					{SPEEDS[speed].zones === 1
						? m.falklands_move_summary_one({ fuel: costFor(speed) })
						: m.falklands_move_summary({ zones: SPEEDS[speed].zones, fuel: costFor(speed) })}
				</span>
			</button>
		{/each}
	</div>

	<!-- The diplomatic track: talks take a day, the deal is the slower win -->
	<div class="grid grid-cols-3 gap-1.5">
		<button
			type="button"
			class="btn-chunky flex-col gap-0.5 px-2 py-1.5 text-xs leading-tight disabled:opacity-50 sm:text-sm"
			disabled={!playing}
			onclick={() => game.talk()}
		>
			<IconHandshake class="size-4" aria-hidden="true" />
			<span dir="auto">{m.falklands_action_talk()}</span>
			<span class="text-[0.65rem] tabular-nums sm:text-xs">
				{m.falklands_hud_talks({ count: game.talks, target: DIPLOMACY_TARGET })}
			</span>
		</button>
		<button
			type="button"
			class="btn-chunky flex-col gap-0.5 px-2 py-1.5 text-xs leading-tight disabled:opacity-50 sm:text-sm"
			class:deal-ready={game.dealReady}
			disabled={!playing || !game.dealReady}
			onclick={() => game.deal()}
		>
			<span dir="auto">{m.falklands_action_deal()}</span>
			<span class="text-[0.65rem] tabular-nums sm:text-xs">
				{m.falklands_hud_talks({ count: game.talks, target: DIPLOMACY_TARGET })}
			</span>
		</button>
		<button
			type="button"
			class="btn-chunky flex-col gap-0.5 px-2 py-1.5 text-xs leading-tight disabled:opacity-50 sm:text-sm"
			disabled={!playing || game.hull >= MAX_HULL}
			onclick={() => game.repair()}
		>
			<IconWrench class="size-4" aria-hidden="true" />
			<span dir="auto">{m.falklands_action_repair()}</span>
			<span class="text-[0.65rem] tabular-nums sm:text-xs">
				{m.falklands_repair_summary({ hull: REPAIR_HULL })}
			</span>
		</button>
	</div>

	<!-- What the last day did -->
	<p
		dir="auto"
		class="min-h-9 rounded-md border-2 border-ink bg-paper px-2 py-1 text-xs leading-snug font-semibold sm:text-sm"
		aria-live="polite"
	>
		{game.note?.text ?? m.falklands_note_idle()}
	</p>

	{#if game.status === 'ready'}
		<div
			class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-ink/35 p-4"
		>
			<div
				class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-3 p-4 text-center"
				style:--tilt="-1.5deg"
			>
				<p dir="auto" class="text-sm leading-snug font-semibold">{m.falklands_ready_hint()}</p>
				{#if game.best !== null}
					<p class="text-sm font-semibold">{m.falklands_best({ score: game.best })}</p>
				{/if}
				<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.falklands_start()}
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.wind-needle {
		transition: transform 700ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.wind-gust {
		animation: wind-gust 3.2s ease-in-out infinite alternate;
	}

	.fuel-low {
		animation: fuel-warn 900ms ease-in-out infinite;
	}

	.deal-ready {
		outline: 3px dashed var(--color-mustard);
		outline-offset: -5px;
	}

	@keyframes wind-gust {
		from {
			transform: translateX(1.5px);
			opacity: 0.25;
		}
		to {
			transform: translateX(-2px);
			opacity: 0.6;
		}
	}

	@keyframes fuel-warn {
		50% {
			opacity: 0.45;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wind-needle {
			transition: none;
		}
		.wind-gust,
		.fuel-low {
			animation: none;
		}
	}
</style>
