<!--
	Level select for El Presidente: tilted level cards with stars, best score and locks. A level
	opens once the one before it has been finished. Tapping an open level opens its chapter card
	first - the story brief with the level's title, and the Go button that starts the run.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { totalStars } from '#lib/game/venezuela/progress.js';
	import { LEVEL_IDS, type VenezuelaGame } from '#lib/stores/venezuelaGame.svelte.js';
	import { levelName } from './venezuelaText';
	import { chapterFor } from './venezuelaStory';
	import VenezuelaCoastScene from './VenezuelaCoastScene.svelte';
	import VenezuelaIcon from './VenezuelaIcon.svelte';
	import VenezuelaParrot from './VenezuelaParrot.svelte';
	import VenezuelaStars from './VenezuelaStars.svelte';
	import IconLock from '~icons/lucide/lock';
	import IconX from '~icons/lucide/x';

	let { game }: { game: VenezuelaGame } = $props();

	const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.3];
	const collected = $derived(totalStars(game.progress, LEVEL_IDS));

	/** The level whose chapter card is open, or null */
	let briefIndex = $state<number | null>(null);
	let dialog: HTMLDialogElement | undefined = $state();
	const chapter = $derived(chapterFor(briefIndex ?? 0));

	$effect(() => {
		if (!dialog) return;
		if (briefIndex !== null && !dialog.open) dialog.showModal();
		else if (briefIndex === null && dialog.open) dialog.close();
	});

	/** The trail so far: the chapter of the furthest level that is open */
	const currentIndex = $derived.by(() => {
		let at = 0;
		for (let index = 0; index < LEVEL_IDS.length; index++) {
			if (game.isUnlocked(index)) at = index;
		}
		return at;
	});

	function play() {
		const at = briefIndex;
		briefIndex = null;
		if (at !== null) game.openLevel(at);
	}
</script>

<section class="flex flex-col gap-4" aria-labelledby="venezuela-level-select">
	<div class="-rotate-1">
		<VenezuelaCoastScene />
	</div>

	<div class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex items-center gap-3">
			<VenezuelaIcon kind="hero" class="size-14 shrink-0" />
			<div>
				<h2 id="venezuela-level-select" class="text-2xl font-bold">
					{m.venezuela_level_select()}
				</h2>
				<p>{m.venezuela_intro()}</p>
				<p
					class="mt-1 inline-flex max-w-full items-center gap-1 truncate rounded-full border-2 border-ink bg-explosion-yellow/60 px-2 py-0.5 text-xs font-bold"
					title={chapterFor(currentIndex).title()}
				>
					<span class="shrink-0 opacity-70">{m.venezuela_story_now()}</span>
					<span class="truncate">{chapterFor(currentIndex).title()}</span>
				</p>
			</div>
		</div>
		<div class="ms-auto flex items-end gap-1">
			<p class="rounded-md border-2 border-ink bg-paper px-2 py-0.5 font-display font-bold">
				{m.venezuela_total_stars({ stars: collected, total: LEVEL_IDS.length * 3 })}
			</p>
			<VenezuelaParrot class="size-12 shrink-0 -rotate-6" />
		</div>
	</div>

	<ol class="grid grid-cols-2 gap-4 sm:grid-cols-3">
		{#each LEVEL_IDS as levelId, index (levelId)}
			{@const unlocked = game.isUnlocked(index)}
			{@const best = unlocked ? game.bestFor(levelId) : null}
			<li class="flex">
				<button
					type="button"
					class="sticker sticker-interactive flex min-h-28 w-full flex-col items-center justify-center gap-1 p-2 text-center disabled:cursor-not-allowed disabled:bg-sand"
					style:--tilt="{TILTS[index % TILTS.length]}deg"
					disabled={!unlocked}
					aria-label={unlocked
						? `${m.venezuela_level_label({ number: index + 1 })}, ${levelName(index)}, ${m.venezuela_level_stars({ stars: game.starsFor(levelId) })}`
						: m.venezuela_level_locked({ number: index + 1 })}
					onclick={() => (briefIndex = index)}
				>
					<span class="font-display text-3xl leading-none font-bold">{index + 1}</span>
					{#if unlocked}
						<span dir="auto" class="text-sm leading-tight font-bold">{levelName(index)}</span>
						<VenezuelaStars stars={game.starsFor(levelId)} class="size-4" />
						{#if best !== null}
							<span class="text-xs font-bold tabular-nums"
								>{m.venezuela_level_best({ score: best })}</span
							>
						{/if}
					{:else}
						<IconLock class="size-5" aria-hidden="true" />
					{/if}
				</button>
			</li>
		{/each}
	</ol>
</section>

<!-- The chapter card: the story of the level before it starts -->
<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="venezuela-chapter-title"
	oncancel={(event) => {
		event.preventDefault();
		briefIndex = null;
	}}
>
	<div
		class="sticker modal-box relative flex max-h-[92dvh] flex-col gap-3 overflow-y-auto border-3 border-ink p-4 text-start sm:p-5"
		style:--tilt="-0.8deg"
	>
		<header class="flex items-center gap-2">
			<span
				class="shrink-0 rounded-[8px_4px_10px_5px] border-2 border-ink bg-tie-red px-2 py-0.5 font-display text-xs font-bold text-paper uppercase tabular-nums shadow-[2px_2px_0_var(--color-ink)]"
			>
				{m.venezuela_story_chapter({ number: chapter.number })}
			</span>
			<span class="min-w-0 flex-1 truncate font-display text-xs font-bold opacity-70">
				{m.venezuela_level_label({ number: (briefIndex ?? 0) + 1 })}
				· {levelName(briefIndex ?? 0)}
			</span>
			<button
				type="button"
				class="btn-chunky flex size-10 shrink-0 items-center justify-center rounded-full p-0"
				aria-label={m.venezuela_brief_close()}
				title={m.venezuela_brief_close()}
				onclick={() => (briefIndex = null)}
			>
				<IconX class="size-5" aria-hidden="true" />
			</button>
		</header>

		<div class="flex items-center gap-3">
			<VenezuelaIcon kind="hero" class="size-12 shrink-0 -rotate-3" />
			<div class="min-w-0">
				<h3 id="venezuela-chapter-title" class="text-xl leading-tight font-bold">
					{chapter.title()}
				</h3>
				<VenezuelaStars stars={game.starsFor(LEVEL_IDS[briefIndex ?? 0])} class="size-4" />
			</div>
		</div>

		<p
			class="story-brief rounded-[10px_6px_12px_8px] border-2 border-ink bg-sand px-3 py-2 text-sm leading-snug font-semibold"
			dir="auto"
		>
			{chapter.brief()}
		</p>

		<button
			type="button"
			class="btn-chunky mx-auto bg-tie-red px-6 text-xl text-paper"
			onclick={play}
		>
			{m.venezuela_start()}
		</button>
	</div>
</dialog>

<style>
	.story-brief {
		text-wrap: pretty;
	}
</style>
