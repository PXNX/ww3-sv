<!--
	Level select for GPS Liar: a harbor postcard with the spoofing van, then tilted level cards
	with stars, best score and locks, laid over chart paper. A level opens once the one before it
	has been finished.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { totalStars } from '#lib/game/gpsliar/progress.js';
	import { LEVEL_IDS, type GpsLiarGame } from '#lib/stores/gpsliarGame.svelte.js';
	import { levelName } from './gpsliarText';
	import IconCompass from '~icons/lucide/compass';
	import IconLock from '~icons/lucide/lock';
	import IconStar from '~icons/lucide/star';
	import GpsLiarChartDoodle from './GpsLiarChartDoodle.svelte';
	import GpsLiarHarborScene from './GpsLiarHarborScene.svelte';
	import GpsLiarStars from './GpsLiarStars.svelte';

	let { game }: { game: GpsLiarGame } = $props();

	const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.3];
	const BADGES = [
		'bg-explosion-yellow',
		'bg-flag-blue text-paper',
		'bg-mustard',
		'bg-khaki text-paper'
	];
	const collected = $derived(totalStars(game.progress, LEVEL_IDS));
</script>

<section class="relative isolate flex flex-col gap-4" aria-labelledby="gpsliar-level-select">
	<GpsLiarChartDoodle class="absolute inset-0 -z-10 h-full w-full" />

	<!-- the harbor postcard, taped into the logbook -->
	<div class="sticker relative p-1.5" style:--tilt="-0.5deg">
		<span
			class="absolute start-8 -top-2 z-10 h-4 w-16 -rotate-2 border-2 border-ink bg-explosion-yellow/85"
			aria-hidden="true"
		></span>
		<GpsLiarHarborScene class="block w-full rounded-[6px_3px_7px_4px]" />
	</div>

	<div class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex items-center gap-3">
			<span
				class="grid size-12 shrink-0 -rotate-3 place-items-center rounded-[14px_8px_12px_9px] border-3 border-ink bg-flag-blue text-paper shadow-[3px_3px_0_var(--color-ink)]"
			>
				<IconCompass class="size-7" aria-hidden="true" />
			</span>
			<div>
				<h2 id="gpsliar-level-select" class="text-2xl font-bold">
					{m.gpsliar_level_select()}
				</h2>
				<p dir="auto">{m.gpsliar_intro()}</p>
			</div>
		</div>
		<p
			class="flex -rotate-1 items-center gap-1.5 rounded-[10px_5px_11px_6px] border-2 border-ink bg-paper px-2 py-0.5 font-display font-bold shadow-[2px_2px_0_var(--color-ink)]"
		>
			<IconStar class="size-4 fill-explosion-yellow text-ink" aria-hidden="true" />
			{m.gpsliar_total_stars({ stars: collected, total: LEVEL_IDS.length * 3 })}
		</p>
	</div>

	<ol class="grid grid-cols-2 gap-4 sm:grid-cols-3">
		{#each LEVEL_IDS as levelId, index (levelId)}
			{@const unlocked = game.isUnlocked(index)}
			{@const best = unlocked ? game.bestFor(levelId) : null}
			<li class="flex">
				<button
					type="button"
					class="sticker sticker-interactive relative flex min-h-28 w-full flex-col items-center justify-center gap-1 overflow-hidden p-2 text-center disabled:cursor-not-allowed disabled:bg-sand"
					style:--tilt="{TILTS[index % TILTS.length]}deg"
					disabled={!unlocked}
					aria-label={unlocked
						? `${m.gpsliar_level_label({ number: index + 1 })}, ${levelName(index)}, ${m.gpsliar_level_stars({ stars: game.starsFor(levelId) })}`
						: m.gpsliar_level_locked({ number: index + 1 })}
					onclick={() => game.openLevel(index)}
				>
					<!-- chart paper and a strip of sea along the bottom of every card -->
					<span class="level-chart pointer-events-none absolute inset-0" aria-hidden="true"></span>
					<svg
						class="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full"
						viewBox="0 0 100 24"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						<path
							d="M0 11 Q12 5 25 11 T50 11 T75 11 T100 11 V24 H0 Z"
							fill="var(--color-flag-blue)"
							opacity={unlocked ? 0.26 : 0.14}
						/>
						<path
							d="M0 17 Q12 11 25 17 T50 17 T75 17 T100 17"
							fill="none"
							stroke="var(--color-ink)"
							stroke-opacity="0.2"
							stroke-width="1.5"
						/>
					</svg>

					<span class="relative z-10 flex flex-col items-center gap-0.5">
						<span
							class="grid size-9 place-items-center rounded-full border-2 border-ink font-display text-lg leading-none font-bold shadow-[2px_2px_0_var(--color-ink)] {unlocked
								? BADGES[index % BADGES.length]
								: 'bg-sand text-ink'}"
							style:rotate={index % 2 === 0 ? '-4deg' : '3deg'}
						>
							{index + 1}
						</span>
						{#if unlocked}
							<span dir="auto" class="mt-0.5 text-sm leading-tight font-bold"
								>{levelName(index)}</span
							>
							<GpsLiarStars stars={game.starsFor(levelId)} class="size-4" />
							{#if best !== null}
								<span
									class="rounded-full border border-ink/40 bg-paper px-1.5 text-[11px] font-bold tabular-nums"
									>{m.gpsliar_level_best({ score: best })}</span
								>
							{/if}
						{:else}
							<span
								class="mt-0.5 grid size-8 place-items-center rounded-full border-2 border-dashed border-ink/50"
							>
								<IconLock class="size-4" aria-hidden="true" />
							</span>
						{/if}
					</span>
				</button>
			</li>
		{/each}
	</ol>
</section>

<style>
	.level-chart {
		background-image: radial-gradient(var(--color-ink) 1px, transparent 1px);
		background-size: 12px 12px;
		opacity: 0.07;
	}
</style>
