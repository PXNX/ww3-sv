<!--
	Level select for Magyar's Birds: the birds' seaside headquarters painted above fifteen tilted
	level cards with stars, best score and locks, followed by the generated levels once the
	prepared ones are won, and a boardwalk closing the page.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { LEVEL_IDS, type FuryGame } from '#lib/stores/furyGame.svelte.js';
	import { levelIdAt } from '#lib/game/fury/levels/index.js';
	import { totalStars } from '#lib/game/fury/progress.js';
	import FuryBoardwalk from './FuryBoardwalk.svelte';
	import FuryGull from './FuryGull.svelte';
	import FuryHarborScene from './FuryHarborScene.svelte';
	import FuryStars from './FuryStars.svelte';
	import IconLock from '~icons/lucide/lock';

	let { game }: { game: FuryGame } = $props();

	const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.3, 0.9, -1.9, 1.4];
	const collected = $derived(totalStars(game.progress, LEVEL_IDS));
</script>

<section class="flex flex-col gap-4" aria-labelledby="fury-level-select">
	<!-- the birds' seaside headquarters, painted around the level list -->
	<div
		class="overflow-hidden rounded-[14px_9px_16px_8px] shadow-(--shadow-hard)"
		aria-hidden="true"
	>
		<FuryHarborScene class="w-full" />
	</div>

	<div class="flex flex-wrap items-end justify-between gap-2">
		<div>
			<div class="flex items-center gap-2">
				<h2 id="fury-level-select" class="text-2xl font-bold">{m.fury_level_select()}</h2>
				<svg
					class="w-9 shrink-0 -rotate-3"
					viewBox="0 0 72 48"
					aria-hidden="true"
					focusable="false"
				>
					<FuryGull />
				</svg>
			</div>
			<p>{m.fury_intro()}</p>
		</div>
		<p class="rounded-md border-2 border-ink bg-paper px-2 py-0.5 font-display font-bold">
			{m.fury_total_stars({ stars: collected, total: LEVEL_IDS.length * 3 })}
		</p>
	</div>

	<ol class="grid grid-cols-3 gap-4 sm:grid-cols-5">
		{#each { length: game.visibleLevels }, index (index)}
			{@const levelId = levelIdAt(index)}
			{@const unlocked = game.isUnlocked(index)}
			{@const best = unlocked ? game.bestFor(levelId) : null}
			{#if index === LEVEL_IDS.length}
				<li class="col-span-full">
					<h3 class="text-xl font-bold">{m.fury_endless_title()}</h3>
					<p>{m.fury_endless_intro()}</p>
				</li>
			{/if}
			<li class="flex">
				<button
					type="button"
					class="sticker sticker-interactive flex min-h-24 w-full flex-col items-center justify-center gap-1 p-2 disabled:cursor-not-allowed disabled:bg-sand"
					style:--tilt="{TILTS[index % TILTS.length]}deg"
					disabled={!unlocked}
					aria-label={unlocked
						? `${m.fury_level_label({ number: index + 1 })}, ${m.fury_level_stars({ stars: game.starsFor(levelId) })}`
						: m.fury_level_locked({ number: index + 1 })}
					onclick={() => game.openLevel(index)}
				>
					<span class="font-display text-3xl leading-none font-bold">{index + 1}</span>
					{#if unlocked}
						<FuryStars stars={game.starsFor(levelId)} class="size-4" />
						{#if best !== null}
							<span class="text-xs font-bold tabular-nums"
								>{m.fury_level_best({ score: best })}</span
							>
						{/if}
					{:else}
						<IconLock class="size-5" aria-hidden="true" />
					{/if}
				</button>
			</li>
		{/each}
	</ol>

	<div class="mt-1 overflow-hidden" aria-hidden="true">
		<FuryBoardwalk class="w-full" />
	</div>
</section>
