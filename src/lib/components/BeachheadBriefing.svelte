<!--
	The island dossier: the view of one island on the sea chart. A tap on an island opens it as a
	full-screen card - the island drawn as a little isometric picture, its chapter of the campaign
	story (a fragment from someone who lived it), and what the chapter left behind once the island
	was taken. Under it the intel: defences, best score, stars, captures, the tax of a held island.
	The arrows walk the whole chart, and the big button at the bottom lands you on the beach.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ISLAND_IDS, ISLANDS } from '#lib/game/beachhead/config.js';
	import { createBattle } from '#lib/game/beachhead/battle.js';
	import { BATTLE_VIEW, drawScene } from '#lib/game/beachhead/render.js';
	import type { Resources } from '#lib/game/beachhead/campaign.js';
	import type { BeachheadGame } from '#lib/stores/beachheadGame.svelte.js';
	import { islandName } from './beachheadText';
	import { chapterFor } from './beachheadStory';
	import BeachheadStars from './BeachheadStars.svelte';
	import ResourceIcon from './ResourceIcon.svelte';
	import IconChevronLeft from '~icons/lucide/chevron-left';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconCrosshair from '~icons/lucide/crosshair';
	import IconFlag from '~icons/lucide/flag-triangle-right';
	import IconLock from '~icons/lucide/lock';
	import IconScroll from '~icons/lucide/scroll-text';
	import IconSkull from '~icons/lucide/skull';
	import IconX from '~icons/lucide/x';

	let {
		game,
		index = $bindable(null),
		onclose
	}: {
		game: BeachheadGame;
		/** The island on show, or null while the dossier is closed */
		index: number | null;
		onclose: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();

	const islandId = $derived(index === null ? '' : (ISLAND_IDS[index] ?? ''));
	const charted = $derived(index !== null && game.isCharted(index));
	const unlocked = $derived(index !== null && game.isUnlocked(index));
	const controlled = $derived(islandId !== '' && game.isControlled(islandId));
	const captures = $derived(islandId === '' ? 0 : game.capturesFor(islandId));
	const stars = $derived(islandId === '' ? 0 : game.starsFor(islandId));
	const best = $derived(islandId === '' ? null : game.bestFor(islandId));
	const chapter = $derived(chapterFor(index ?? 0));
	/** An island whose story has not been earned yet: the chapter is a teaser */
	const sealed = $derived(charted && !unlocked && captures === 0);
	const tax = $derived<Resources | null>(
		controlled && index !== null ? game.incomeFor(index) : null
	);
	const defences = $derived(index === null ? 0 : (ISLANDS[index]?.buildings.length ?? 0));

	$effect(() => {
		if (!dialog) return;
		if (index !== null && !dialog.open) dialog.showModal();
		else if (index === null && dialog.open) dialog.close();
	});

	// The island picture: the same isometric scene as the chart's miniature, at a readable size
	$effect(() => {
		const at = index;
		const node = canvas;
		if (at === null || !node) return;
		const width = 360;
		const height = Math.round((width * BATTLE_VIEW.height) / BATTLE_VIEW.width);
		const ratio = Math.min(3, window.devicePixelRatio || 1);
		node.width = width * ratio;
		node.height = height * ratio;
		const context = node.getContext('2d');
		if (!context) return;
		const scale = (width * ratio) / BATTLE_VIEW.width;
		context.setTransform(scale, 0, 0, scale, 0, 0);
		drawScene(
			context,
			createBattle(ISLANDS[at]),
			{ effects: [], timeMs: 0, map: true },
			BATTLE_VIEW
		);
	});

	function go(step: number) {
		if (index === null) return;
		index = Math.max(0, Math.min(ISLAND_IDS.length - 1, index + step));
	}

	function land() {
		if (index === null || !game.isUnlocked(index) || game.isControlled(ISLAND_IDS[index])) return;
		const at = index;
		index = null;
		game.openIsland(at);
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowLeft') go(-1);
		else if (event.key === 'ArrowRight') go(1);
	}

	function close() {
		index = null;
		onclose();
	}
</script>

<dialog
	bind:this={dialog}
	class="modal"
	aria-labelledby="beachhead-brief-title"
	oncancel={(event) => {
		event.preventDefault();
		close();
	}}
	onkeydown={onKeydown}
>
	<article
		class="brief-card sticker relative m-auto flex max-h-[94dvh] w-[min(100%-1rem,42rem)] flex-col gap-1.5 overflow-y-auto border-3 border-ink p-2.5 text-start sm:gap-2 sm:p-4"
		style:--tilt="-0.5deg"
	>
		<!-- The chapter ribbon and the way out -->
		<header class="flex items-center gap-2">
			<span
				class="chapter-badge shrink-0 rounded-[8px_4px_10px_5px] border-2 border-ink bg-tie-red px-2 py-0.5 font-display text-xs font-bold text-paper uppercase tabular-nums shadow-[2px_2px_0_var(--color-ink)]"
			>
				{m.beachhead_brief_chapter({ number: chapter.number })}
			</span>
			<span class="min-w-0 flex-1 truncate font-display text-xs font-bold opacity-70">
				{chapter.source()}
			</span>
			<button
				type="button"
				class="btn-chunky flex size-10 shrink-0 items-center justify-center rounded-full p-0"
				aria-label={m.beachhead_tutorial_close()}
				title={m.beachhead_tutorial_close()}
				onclick={close}
			>
				<IconX class="size-5" aria-hidden="true" />
			</button>
		</header>

		<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
			<!-- The island itself, in a taped-up photo frame -->
			<div
				class="relative mx-auto w-full max-w-[18rem] shrink-0 sm:mx-0 sm:w-[46%] [@media(max-height:430px)]:max-w-[15rem]"
			>
				<figure class="photo-frame relative rounded-[6px] border-2 border-ink bg-sand p-1.5 pb-5">
					<canvas bind:this={canvas} class="block h-auto w-full" aria-hidden="true"></canvas>
					<figcaption
						class="absolute inset-x-1.5 bottom-0.5 flex items-baseline justify-between gap-1 px-0.5 font-display text-[0.68rem] leading-tight font-bold"
					>
						<span class="truncate">{islandName(index ?? 0)}</span>
						<span class="shrink-0 tabular-nums opacity-70">
							{m.beachhead_level_tag({ level: (index ?? 0) + 1 })}
						</span>
					</figcaption>
				</figure>
				{#if controlled}
					<span
						class="absolute -top-2 -right-2 flex -rotate-6 items-center gap-1 rounded-full border-2 border-ink bg-khaki px-2 py-0.5 font-display text-xs font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
					>
						<IconFlag class="size-3.5" aria-hidden="true" />
						{m.beachhead_island_controlled()}
					</span>
				{/if}
			</div>

			<!-- The chapter -->
			<div class="flex min-w-0 flex-1 flex-col gap-1.5">
				<h2 id="beachhead-brief-title" class="font-display text-xl leading-tight font-bold">
					{chapter.title()}
				</h2>
				{#if sealed}
					<p class="story-text story-sealed text-sm leading-snug font-semibold">
						{m.beachhead_island_locked()}
					</p>
				{:else}
					<p class="story-text text-sm leading-snug" dir="auto">{chapter.text()}</p>
				{/if}
				{#if controlled || captures > 0}
					<div
						class="after-note relative rounded-[10px_6px_12px_8px] border-2 border-ink bg-explosion-yellow/60 px-2.5 py-1.5"
					>
						<span
							class="mb-0.5 flex items-center gap-1 font-display text-[0.68rem] font-bold uppercase opacity-70"
						>
							<IconScroll class="size-3.5" aria-hidden="true" />
							{m.beachhead_brief_after()}
						</span>
						<p class="text-sm leading-snug font-semibold" dir="auto">{chapter.after()}</p>
					</div>
				{/if}
			</div>
		</div>

		<!-- The intel: what waits on the beach -->
		<div class="flex flex-wrap items-center gap-1.5 font-display text-xs font-bold">
			{#if charted}
				<span
					class="flex items-center gap-1 rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums"
					title={m.beachhead_brief_defences()}
				>
					<IconSkull class="size-3.5" aria-hidden="true" />
					{defences}
				</span>
				{#if stars > 0}
					<span class="flex items-center rounded-full border-2 border-ink bg-paper px-2 py-0.5">
						<BeachheadStars {stars} class="size-3.5" />
					</span>
				{/if}
				{#if captures > 0}
					<span
						class="flex items-center gap-1 rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums"
						title={m.beachhead_brief_taken({ count: captures })}
					>
						<IconFlag class="size-3.5" aria-hidden="true" />
						×{captures}
					</span>
				{/if}
				{#if game.defensePercent(islandId) > 0}
					<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums">
						{m.beachhead_island_defense({ percent: game.defensePercent(islandId) })}
					</span>
				{/if}
				{#if best !== null}
					<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5 tabular-nums">
						{m.beachhead_island_best({ score: best })}
					</span>
				{/if}
				{#if tax}
					<span
						class="flex flex-wrap items-center gap-1 rounded-full border-2 border-ink bg-paper px-2 py-0.5"
						title={m.beachhead_island_tax(tax)}
					>
						{#each ['wood', 'stone', 'iron', 'gold'] as const as kind (kind)}
							{#if tax[kind] > 0}
								<span class="flex items-center gap-0.5 tabular-nums">
									<ResourceIcon {kind} class="size-3.5" />
									+{tax[kind]}
								</span>
							{/if}
						{/each}
					</span>
				{/if}
			{:else}
				<span class="rounded-full border-2 border-ink bg-paper px-2 py-0.5">
					{m.beachhead_island_uncharted()}
				</span>
			{/if}
		</div>

		<!-- Walking the chart, and the landing itself -->
		<footer class="flex items-center gap-1.5">
			<button
				type="button"
				class="btn-chunky flex size-10 shrink-0 items-center justify-center rounded-full p-0 disabled:opacity-40"
				aria-label={m.beachhead_brief_prev()}
				title={m.beachhead_brief_prev()}
				disabled={(index ?? 0) <= 0}
				onclick={() => go(-1)}
			>
				<IconChevronLeft class="size-5 rtl:rotate-180" aria-hidden="true" />
			</button>
			{#if controlled}
				<span
					class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-khaki px-3 py-1.5 font-display text-sm font-bold text-paper"
				>
					<IconFlag class="size-4" aria-hidden="true" />
					{m.beachhead_island_controlled()}
				</span>
			{:else if unlocked}
				<button
					type="button"
					class="attack-btn btn-chunky flex min-w-0 flex-1 items-center justify-center gap-1.5 bg-tie-red px-3 py-1.5 font-display text-sm font-bold text-paper"
					onclick={land}
				>
					<IconCrosshair class="size-4" aria-hidden="true" />
					{m.beachhead_attack_island()}
				</button>
			{:else}
				<span
					class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-sand px-3 py-1.5 font-display text-sm font-bold"
				>
					<IconLock class="size-4 shrink-0" aria-hidden="true" />
					<span class="truncate">{m.beachhead_island_locked()}</span>
				</span>
			{/if}
			<button
				type="button"
				class="btn-chunky flex size-10 shrink-0 items-center justify-center rounded-full p-0 disabled:opacity-40"
				aria-label={m.beachhead_brief_next()}
				title={m.beachhead_brief_next()}
				disabled={(index ?? 0) >= ISLAND_IDS.length - 1}
				onclick={() => go(1)}
			>
				<IconChevronRight class="size-5 rtl:rotate-180" aria-hidden="true" />
			</button>
		</footer>
	</article>
</dialog>

<style>
	/* The sea shows through behind the dossier, dimmed like a chart under a lamp */
	dialog.modal {
		background: rgb(10 30 40 / 0.55);
	}

	.brief-card {
		animation: brief-in 260ms cubic-bezier(0.2, 1.2, 0.4, 1);
	}

	@keyframes brief-in {
		from {
			opacity: 0;
			transform: rotate(0deg) scale(0.92);
		}
	}

	/* The island picture is a photo pinned to the dossier: paper frame, a strip of tape */
	.photo-frame {
		box-shadow: 2px 2px 0 var(--color-ink);
	}

	.photo-frame::before {
		content: '';
		position: absolute;
		top: -0.4rem;
		left: 50%;
		width: 3.2rem;
		height: 1rem;
		transform: translateX(-50%) rotate(-3deg);
		background: color-mix(in srgb, var(--color-paper) 70%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-ink) 25%, transparent);
	}

	.story-text {
		text-wrap: pretty;
	}

	.story-sealed {
		opacity: 0.55;
		filter: blur(0.5px);
	}

	.after-note {
		transform: rotate(0.4deg);
	}

	.attack-btn {
		animation: brief-pulse 2s ease-in-out infinite;
	}

	@keyframes brief-pulse {
		0%,
		100% {
			box-shadow: 3px 3px 0 var(--color-ink);
		}
		50% {
			box-shadow:
				3px 3px 0 var(--color-ink),
				0 0 0 5px color-mix(in srgb, var(--color-tie-red) 40%, transparent);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.brief-card,
		.attack-btn {
			animation: none;
		}
	}
</style>
