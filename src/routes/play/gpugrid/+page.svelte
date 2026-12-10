<!-- Novideo's scheduler: send compute jobs to the coolest rack you can, before three heat alarms shut the cluster down. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import {
		ALARM_HEAT,
		assign,
		COOLANT_CHARGES,
		createGpuGrid,
		flushCoolant,
		JOBS,
		MAX_ALARMS,
		MAX_HEAT
	} from '#lib/game/gpugrid/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import IconCpu from '~icons/lucide/cpu';
	import IconZap from '~icons/lucide/zap';
	import IconGauge from '~icons/lucide/gauge';
	import IconThermometer from '~icons/lucide/thermometer';
	import IconSnowflake from '~icons/lucide/snowflake';
	import IconFlame from '~icons/lucide/flame';

	const KEY = ['gpugrid', 'score'] as const;
	const modeName = m.mode_gpugrid_name();

	let game = $state(createGpuGrid(createRandom(randomSeed())));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);

	onMount(() => {
		best = highscores().get(KEY);
	});

	const kindText = {
		inference: m.gpugrid_inference,
		training: m.gpugrid_training,
		render: m.gpugrid_render
	};
	const kindIcon = { inference: IconCpu, training: IconZap, render: IconGauge };
	/** Each rack's GPU units, top to bottom, light up as it heats */
	const UNITS = [10, 24, 38, 52];

	function send(rack: number) {
		if (game.status !== 'playing') return;
		game = assign(game, rack, createRandom(randomSeed()));
		if (game.status !== 'playing') {
			const result = highscores().submit(KEY, game.score);
			best = result.best;
			isNewBest = result.isNewBest;
		}
	}

	function restart() {
		game = createGpuGrid(createRandom(randomSeed()));
		isNewBest = false;
	}

	const coolantShare = $derived((game.coolant / COOLANT_CHARGES) * 100);
	const turnShare = $derived((game.turn / JOBS) * 100);
</script>

<GameShell title={modeName} score={game.score} {best}>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-3">
		<p class="text-sm leading-snug" dir="auto">
			{m.gpugrid_goal({ alarm: ALARM_HEAT })}
		</p>

		<!-- The cluster: alarm lights, the coolant tank and the shift counter -->
		<div
			class="flex items-stretch gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-banner-slate px-2.5 py-2 text-paper shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex min-w-0 flex-1 flex-col justify-center gap-1">
				<div class="flex items-center gap-1.5 font-display text-xs font-bold">
					<span class="flex items-center gap-1" aria-hidden="true">
						{#each Array.from({ length: MAX_ALARMS }, (_, index) => index) as index (index)}
							<span
								class="size-3.5 rounded-full border-2 border-ink {index < game.alarms
									? 'gpugrid-alarm bg-tie-red'
									: 'bg-ink/40'}"
							></span>
						{/each}
					</span>
					<span dir="auto">{m.gpugrid_alarms({ count: game.alarms, max: MAX_ALARMS })}</span>
				</div>
				<div
					class="h-1.5 overflow-hidden rounded-full border border-ink bg-ink/40"
					aria-hidden="true"
				>
					<div class="h-full bg-explosion-yellow" style:width="{turnShare}%"></div>
				</div>
			</div>

			<!-- The coolant tank: the fill is the charges left -->
			<button
				type="button"
				class="relative min-w-24 touch-none overflow-hidden rounded-lg border-2 border-ink bg-cyan-100 px-2 py-1 text-xs font-bold text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-y-0.5 disabled:opacity-60"
				disabled={game.coolant <= 0 || game.status !== 'playing'}
				onclick={() => (game = flushCoolant(game))}
			>
				<span
					class="absolute inset-y-0 start-0 bg-cyan-300 transition-[width]"
					style:width="{coolantShare}%"
					aria-hidden="true"
				></span>
				<span class="relative flex items-center justify-center gap-1">
					<IconSnowflake class="size-3.5" aria-hidden="true" />
					{m.gpugrid_coolant({ count: game.coolant })}
				</span>
			</button>

			<span
				class="flex items-center justify-center rounded-lg bg-ink/40 px-2 font-display text-xs font-bold tabular-nums"
				dir="auto"
			>
				{game.turn} / {JOBS}
			</span>
		</div>

		{#if game.status === 'playing' && game.job}
			<!-- The job ticket -->
			{@const JobIcon = kindIcon[game.job.label]}
			<div
				class="flex items-center gap-3 rounded-[14px_8px_12px_10px] border-3 border-ink bg-explosion-yellow px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<span
					class="grid size-11 shrink-0 place-items-center rounded-lg border-2 border-ink bg-paper"
				>
					<JobIcon class="size-6" aria-hidden="true" />
				</span>
				<p class="min-w-0 flex-1 font-display text-base leading-tight font-bold" dir="auto">
					{m.gpugrid_job({ kind: kindText[game.job.label](), size: game.job.size })}
				</p>
				<span class="flex shrink-0 items-center gap-0.5" aria-hidden="true">
					{#each Array.from({ length: game.job.size }, (_, index) => index) as index (index)}
						<span class="size-2 rounded-full border border-ink bg-ink"></span>
					{/each}
				</span>
			</div>

			<!-- The three racks, each a machine you can see running hot -->
			<div class="grid grid-cols-3 gap-2">
				{#each game.heat as heat, rack (rack)}
					{@const hot = heat >= ALARM_HEAT - 15}
					{@const alarm = heat >= ALARM_HEAT}
					<button
						type="button"
						class="group relative flex touch-none flex-col items-center gap-1 overflow-hidden rounded-xl border-3 border-ink bg-paper px-1.5 pt-1.5 pb-2 shadow-[3px_3px_0_var(--color-ink)] transition active:translate-y-0.5 {alarm
							? 'bg-tie-red/20'
							: hot
								? 'bg-explosion-yellow/20'
								: ''}"
						aria-label="{m.gpugrid_rack({ number: rack + 1 })}: {m.gpugrid_heat({
							value: Math.round(heat)
						})}"
						onclick={() => send(rack)}
					>
						<!-- The heat glow behind the machine -->
						<span
							class="pointer-events-none absolute inset-0"
							style:background="radial-gradient(circle at 50% 62%, rgba(229,72,77,{Math.min(
								0.5,
								heat / 220
							)}), transparent 72%)"
							aria-hidden="true"
						></span>

						<svg viewBox="0 0 64 82" class="relative w-full max-w-20" aria-hidden="true">
							<!-- feet -->
							<rect
								x="12"
								y="72"
								width="40"
								height="6"
								rx="2"
								fill="#6a7c9b"
								stroke="#111"
								stroke-width="2.5"
							/>
							<!-- chassis -->
							<rect
								x="9"
								y="4"
								width="46"
								height="70"
								rx="4"
								fill="#2a2f3a"
								stroke="#111"
								stroke-width="3"
							/>
							<!-- the GPU units: the hotter, the more light up -->
							{#each UNITS as unitY, index (unitY)}
								{@const lit = heat > index * 22}
								<rect
									x="14"
									y={unitY}
									width="36"
									height="10"
									rx="2"
									fill={lit ? (alarm ? '#e5484d' : '#d8942a') : '#4a4f5a'}
									stroke="#111"
									stroke-width="1.5"
								/>
								<rect
									x="18"
									y={unitY + 3}
									width="15"
									height="4"
									rx="1"
									fill={lit ? '#ffce48' : '#9aa3aa'}
								/>
								<circle cx="45" cy={unitY + 5} r="1.8" fill={lit ? '#ffe27a' : '#7ff0a0'} />
							{/each}
							<!-- the big fan, faster the hotter it is -->
							<g transform="translate(32 32)">
								<circle r="12" fill="#1b1b1b" stroke="#111" stroke-width="2" />
								<g
									class="gpugrid-fan"
									style:animation-duration="{Math.max(0.35, 2.6 - heat / 45)}s"
								>
									<path d="M0 0C-3 -5 -2 -9 0 -10C3 -9 3 -4 0 0Z" fill="#9aa3aa" />
									<path d="M0 0C5 -2 9 0 9 3C5 5 2 3 0 0Z" fill="#9aa3aa" />
									<path d="M0 0C-3 4 -7 5 -9 3C-8 -1 -3 -2 0 0Z" fill="#9aa3aa" />
								</g>
								<circle r="2.5" fill="#e0e0e8" />
							</g>
						</svg>

						<span class="relative font-display text-xs leading-none font-bold">
							{m.gpugrid_rack({ number: rack + 1 })}
						</span>
						<span class="relative flex w-full items-center gap-1">
							<IconThermometer
								class="size-3.5 shrink-0 {hot ? 'text-tie-red' : 'opacity-70'}"
								aria-hidden="true"
							/>
							<span class="h-2 flex-1 overflow-hidden rounded-full border border-ink bg-ink/10">
								<span
									class="block h-full transition-[width] {alarm
										? 'bg-tie-red'
										: hot
											? 'bg-explosion-yellow'
											: 'bg-khaki'}"
									style:width="{Math.min(MAX_HEAT, heat)}%"
								></span>
							</span>
						</span>
						<span class="relative text-[0.65rem] leading-none font-bold tabular-nums">
							{m.gpugrid_heat({ value: Math.round(heat) })}
						</span>
					</button>
				{/each}
			</div>

			{#if game.last}
				<p
					class="flex items-center justify-center gap-1 text-center text-sm font-bold"
					dir="auto"
					aria-live="polite"
				>
					{#if game.last.points > 0}
						<IconZap class="size-4 text-khaki" aria-hidden="true" />
					{:else}
						<IconFlame class="size-4 text-tie-red" aria-hidden="true" />
					{/if}
					{m.gpugrid_last({ rack: game.last.rack + 1, points: game.last.points })}
				</p>
			{/if}
		{:else}
			<div
				class="sticker flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
			>
				<div class="flex items-center gap-3">
					<span
						class="grid size-14 place-items-center rounded-full border-3 border-ink {game.status ===
						'won'
							? 'bg-khaki'
							: 'bg-tie-red text-paper'}"
					>
						{#if game.status === 'won'}
							<IconCpu class="size-8" aria-hidden="true" />
						{:else}
							<IconFlame class="size-8" aria-hidden="true" />
						{/if}
					</span>
					<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
						{game.status === 'won' ? m.gpugrid_result_win() : m.gpugrid_result_lose()}
					</h2>
				</div>
				<div class="flex items-center justify-between font-display text-sm font-bold tabular-nums">
					<span>{m.gpugrid_alarms({ count: game.alarms, max: MAX_ALARMS })}</span>
					<span>{game.turn} / {JOBS}</span>
				</div>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button type="button" class="btn-chunky bg-explosion-yellow px-4 py-2" onclick={restart}>
					{m.alignment_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>

<style>
	.gpugrid-fan {
		transform-origin: center;
		animation: gpugrid-spin 2s linear infinite;
	}
	.gpugrid-alarm {
		animation: gpugrid-alarm 0.9s ease-in-out infinite alternate;
	}

	@keyframes gpugrid-spin {
		to {
			rotate: 360deg;
		}
	}
	@keyframes gpugrid-alarm {
		from {
			opacity: 0.55;
		}
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gpugrid-fan,
		.gpugrid-alarm {
			animation: none;
		}
	}
</style>
