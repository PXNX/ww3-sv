<!-- Novideo's scheduler: send compute jobs to the coolest rack you can, before three heat alarms shut the cluster down. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import GpugridCoolantTank from '#lib/components/GpugridCoolantTank.svelte';
	import GpugridDataCenter from '#lib/components/GpugridDataCenter.svelte';
	import GpugridRack from '#lib/components/GpugridRack.svelte';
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
	const TILT = ['-rotate-1', 'rotate-[0.8deg]', '-rotate-[0.6deg]'];
	const BARCODE = [2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1];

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
		<!-- The hall itself, as a postcard of the shift; on short screens the racks need the room -->
		<div
			class="sticker overflow-hidden p-1 [@media(max-height:820px)]:hidden"
			style:--tilt="-0.6deg"
		>
			<GpugridDataCenter class="block w-full rounded-[4px_2px_5px_3px]" />
		</div>

		<!-- The goal, taped up like a shift note -->
		<div class="relative">
			<span
				class="absolute start-6 -top-2 z-10 h-4 w-14 -rotate-2 border-2 border-ink bg-explosion-yellow/85"
				aria-hidden="true"
			></span>
			<p
				class="rounded-[10px_4px_12px_6px] border-2 border-ink bg-paper px-3 py-2 text-sm leading-snug shadow-[2px_2px_0_var(--color-ink)]"
				dir="auto"
			>
				{m.gpugrid_goal({ alarm: ALARM_HEAT })}
			</p>
		</div>

		<!-- The cluster console: alarm lights, the coolant tank and the shift counter -->
		<div
			class="relative overflow-hidden rounded-[14px_7px_16px_9px] border-3 border-ink bg-banner-slate px-2.5 pt-3.5 pb-2 text-paper shadow-[4px_4px_0_var(--color-ink)]"
		>
			<span class="hazard-strip absolute inset-x-0 top-0 h-1.5" aria-hidden="true"></span>
			<span class="console-screw absolute start-1.5 top-2" aria-hidden="true"></span>
			<span class="console-screw absolute end-1.5 top-2" aria-hidden="true"></span>

			<div class="flex items-stretch gap-2">
				<div
					class="flex min-w-0 flex-1 flex-col justify-center gap-1.5 rounded-[8px_4px_9px_5px] border-2 border-ink bg-stage px-2 py-1.5"
				>
					<div class="flex items-center gap-1.5 font-display text-xs font-bold">
						<span class="flex items-center gap-1" aria-hidden="true">
							{#each Array.from({ length: MAX_ALARMS }, (_, index) => index) as index (index)}
								<span
									class="grid size-4 place-items-center rounded-full border-2 border-ink {index <
									game.alarms
										? 'gpugrid-alarm bg-tie-red'
										: 'bg-ink/70'}"
								>
									<span
										class="size-1.5 rounded-full {index < game.alarms
											? 'bg-explosion-yellow'
											: 'bg-paper/20'}"
									></span>
								</span>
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
					class="relative min-w-24 touch-none overflow-hidden rounded-[9px_5px_10px_6px] border-2 border-ink bg-paper px-2 py-1 text-xs font-bold text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-y-0.5 disabled:opacity-60"
					disabled={game.coolant <= 0 || game.status !== 'playing'}
					onclick={() => (game = flushCoolant(game))}
				>
					<GpugridCoolantTank
						share={coolantShare}
						class="pointer-events-none absolute inset-0 h-full w-full"
					/>
					<span class="relative z-10 flex items-center justify-center gap-1">
						<IconSnowflake class="size-3.5" aria-hidden="true" />
						{m.gpugrid_coolant({ count: game.coolant })}
					</span>
				</button>

				<span
					class="flex min-w-14 flex-col items-center justify-center rounded-[8px_4px_9px_5px] border-2 border-ink bg-stage px-2 font-display text-xs font-bold tabular-nums"
					dir="auto"
				>
					<span class="text-base leading-none text-explosion-yellow">{game.turn}</span>
					<span class="text-[0.6rem] leading-none opacity-60">/ {JOBS}</span>
				</span>
			</div>
		</div>

		{#if game.status === 'playing' && game.job}
			<!-- The job ticket -->
			{@const JobIcon = kindIcon[game.job.label]}
			{#key game.turn}
				<div
					class="ticket-in relative flex -rotate-[0.5deg] items-center gap-3 overflow-hidden rounded-[14px_8px_12px_10px] border-3 border-ink bg-explosion-yellow px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
				>
					<span class="ticket-stub absolute inset-y-0 start-0 w-1.5" aria-hidden="true"></span>
					<span
						class="relative grid size-11 shrink-0 -rotate-3 place-items-center rounded-[10px_5px_9px_6px] border-2 border-ink bg-paper text-ink shadow-[2px_2px_0_var(--color-ink)]"
					>
						<JobIcon class="size-6" aria-hidden="true" />
						<span
							class="absolute -end-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border-2 border-ink bg-khaki font-display text-[0.65rem] leading-none font-bold text-paper"
							>{game.job.size}</span
						>
					</span>
					<p class="min-w-0 flex-1 font-display text-base leading-tight font-bold" dir="auto">
						{m.gpugrid_job({ kind: kindText[game.job.label](), size: game.job.size })}
					</p>
					<span class="flex h-8 shrink-0 items-stretch gap-0.5" aria-hidden="true">
						{#each BARCODE as width, index (index)}
							<span
								class="bg-ink"
								style:width="{width}px"
								style:height={index % 3 === 0 ? '100%' : index % 3 === 1 ? '76%' : '88%'}
							></span>
						{/each}
					</span>
					<span
						class="ticket-punch absolute -start-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-sand"
						aria-hidden="true"
					></span>
					<span
						class="ticket-punch absolute -end-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-sand"
						aria-hidden="true"
					></span>
				</div>
			{/key}

			<!-- The three racks, each a machine you can see running hot -->
			<div class="grid grid-cols-3 gap-2" data-playfield>
				{#each game.heat as heat, rack (rack)}
					{@const hot = heat >= ALARM_HEAT - 15}
					{@const alarm = heat >= ALARM_HEAT}
					<button
						type="button"
						class="group relative flex touch-none flex-col items-center gap-1 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-1.5 pt-2.5 pb-2 shadow-[3px_3px_0_var(--color-ink)] transition active:translate-y-0.5 {TILT[
							rack
						]} {alarm ? 'rack-card-alarm bg-tie-red/20' : hot ? 'bg-explosion-yellow/20' : ''}"
						aria-label="{m.gpugrid_rack({ number: rack + 1 })}: {m.gpugrid_heat({
							value: Math.round(heat)
						})}"
						onclick={() => send(rack)}
					>
						<span class="hazard-strip absolute inset-x-0 top-0 h-1.5 opacity-70" aria-hidden="true"
						></span>
						<span class="console-screw absolute end-2 top-2.5" aria-hidden="true"></span>

						<!-- The heat glow behind the machine -->
						<span
							class="pointer-events-none absolute inset-0"
							style:background="radial-gradient(circle at 50% 62%, color-mix(in srgb,
							var(--color-tie-red) {Math.min(50, heat / 2)}%, transparent), transparent 72%)"
							aria-hidden="true"
						></span>

						<GpugridRack index={rack} {heat} {alarm} {hot} class="relative w-full max-w-24" />

						<span class="relative font-display text-xs leading-none font-bold">
							{m.gpugrid_rack({ number: rack + 1 })}
						</span>
						<span class="relative flex w-full items-center gap-1" aria-hidden="true">
							<IconThermometer class="size-3.5 shrink-0 {hot ? 'text-tie-red' : 'opacity-70'}" />
							<span
								class="relative h-2 flex-1 overflow-hidden rounded-full border border-ink bg-ink/10"
							>
								<span
									class="block h-full transition-[width] {alarm
										? 'bg-tie-red'
										: hot
											? 'bg-explosion-yellow'
											: 'bg-khaki'}"
									style:width="{Math.min(MAX_HEAT, heat)}%"
								></span>
								<span class="absolute inset-y-0 w-0.5 bg-ink/70" style:left="{ALARM_HEAT}%"></span>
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
					class="mx-auto flex w-fit items-center gap-1.5 rounded-full border-2 border-ink bg-paper px-3 py-1 text-center text-sm font-bold shadow-[2px_2px_0_var(--color-ink)]"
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
				class="sticker flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-3 shadow-(--shadow-hard)"
				style:--tilt="0.5deg"
			>
				<div class="overflow-hidden rounded-[6px_3px_7px_4px] border-2 border-ink">
					<GpugridDataCenter class="block w-full" />
				</div>
				<div class="flex items-center gap-3 px-1">
					<span
						class="grid size-14 shrink-0 place-items-center rounded-full border-3 border-ink {game.status ===
						'won'
							? 'bg-khaki text-paper'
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
				<div class="grid grid-cols-2 gap-2 font-display text-sm font-bold tabular-nums">
					<span
						class="rounded-[8px_4px_9px_5px] border-2 border-ink bg-sand px-2 py-1 text-center"
						dir="auto">{m.gpugrid_alarms({ count: game.alarms, max: MAX_ALARMS })}</span
					>
					<span class="rounded-[8px_4px_9px_5px] border-2 border-ink bg-sand px-2 py-1 text-center"
						>{game.turn} / {JOBS}</span
					>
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
	/* Hazard tape along the top edge of the console and the racks */
	.hazard-strip {
		background: repeating-linear-gradient(
			115deg,
			var(--color-mustard) 0 9px,
			var(--color-ink) 9px 18px
		);
	}

	.console-screw {
		width: 0.4rem;
		height: 0.4rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-paper) 35%, var(--color-banner-slate));
	}

	/* The perforated edge of the job ticket */
	.ticket-stub {
		background: repeating-linear-gradient(180deg, var(--color-ink) 0 4px, transparent 4px 8px);
		opacity: 0.45;
	}

	.ticket-punch {
		border: 2px solid var(--color-ink);
		box-shadow: inset 0 0 0 1px var(--color-ink);
	}

	.ticket-in {
		animation: ticket-in 340ms var(--ease-spring) both;
	}

	@keyframes ticket-in {
		from {
			opacity: 0;
			scale: 0.92;
		}
		to {
			opacity: 1;
			scale: 1;
		}
	}

	/* An alarmed rack pulses a red ring around its card */
	.rack-card-alarm {
		animation: rack-card-alarm 0.9s ease-in-out infinite alternate;
	}

	@keyframes rack-card-alarm {
		from {
			outline: 2px solid transparent;
			outline-offset: 2px;
		}
		to {
			outline: 3px solid var(--color-tie-red);
			outline-offset: 2px;
		}
	}

	.gpugrid-alarm {
		animation: gpugrid-alarm 0.9s ease-in-out infinite alternate;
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
		.gpugrid-alarm,
		.rack-card-alarm,
		.ticket-in {
			animation: none;
		}
	}
</style>
