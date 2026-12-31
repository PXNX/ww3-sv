<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname, RouteId } from '$app/types';
	import { isCareerMode } from '#lib/game/career/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { pickOne } from '#lib/game/random.js';
	import { m } from '#lib/paraglide/messages.js';
	import { telemetry } from '#lib/services/telemetry.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { MODES } from '#lib/modes/registry.js';
	import { PLAY_STYLES, STYLE_OF_MODE, type PlayStyle } from '#lib/modes/styles.js';
	import { leaderById, type LeaderId } from '#lib/theme/leaders.js';
	import IconHourglass from '~icons/lucide/hourglass';
	import IconShuffle from '~icons/lucide/shuffle';
	import IconTrophy from '~icons/lucide/trophy';
	import CameoLineup from './CameoLineup.svelte';

	// resolve() has one overload per route, and TypeScript gives up on matching a union of more than
	// 25 routes against them. The registry already type-checks every href against RouteId.
	const resolveRoute = resolve as (route: RouteId) => ResolvedPathname;

	let { leader = $bindable(null) }: { leader?: LeaderId | null } = $props();

	const careerState = career();

	const cards = $derived(MODES.filter((mode) => leader === null || mode.leaders.includes(leader)));

	// One formatter for the whole roster instead of one per card render
	const listFormat = new Intl.ListFormat(getLocale(), { type: 'conjunction' });
	const featured = (ids: readonly LeaderId[]) =>
		listFormat.format(ids.map((id) => leaderById(id).name()));

	const progressFor = (id: (typeof MODES)[number]['id']) =>
		isCareerMode(id) ? careerState.profile.modes[id] : undefined;

	/** How each style is named and described in its heading */
	const STYLE_TEXT: Record<PlayStyle, { name: () => string; hint: () => string }> = {
		reaction: { name: m.home_style_reaction, hint: m.home_style_reaction_hint },
		platformer: { name: m.home_style_platformer, hint: m.home_style_platformer_hint },
		shooter: { name: m.home_style_shooter, hint: m.home_style_shooter_hint },
		tactics: { name: m.home_style_tactics, hint: m.home_style_tactics_hint },
		infiltration: { name: m.home_style_infiltration, hint: m.home_style_infiltration_hint },
		puzzle: { name: m.home_style_puzzle, hint: m.home_style_puzzle_hint },
		riddle: { name: m.home_style_riddle, hint: m.home_style_riddle_hint },
		management: { name: m.home_style_management, hint: m.home_style_management_hint }
	};

	/** The visible games by play style, in the order of the styles; styles with none are left out */
	const groups = $derived(
		PLAY_STYLES.map((style) => ({
			style,
			cards: cards.filter((mode) => STYLE_OF_MODE[mode.id] === style)
		})).filter((group) => group.cards.length > 0)
	);

	const contestModeId = $derived(careerState.profile.contest?.mode ?? null);

	function surprise() {
		telemetry.track('surprise');
		const playable = MODES.filter((mode) => mode.status === 'playable');
		const mode = pickOne(Math.random, playable);
		if (mode.status !== 'playable') return;
		void goto(resolveRoute(mode.href));
	}
</script>

<div class="catalog-toolbar panel-muted">
	<div class="catalog-toolbar-head">
		<p class="eyebrow catalog-filter-label">{m.home_filter_label()}</p>
		<button
			type="button"
			class="btn-chunky ms-auto min-h-8 shrink-0 bg-explosion-yellow px-3 py-1 text-sm"
			onclick={surprise}
		>
			<IconShuffle class="size-4" aria-hidden="true" />
			{m.home_surprise()}
		</button>
	</div>
	<CameoLineup bind:selected={leader} />
</div>

{#snippet item(mode: (typeof MODES)[number])}
	{@const Icon = mode.icon}
	{@const progress = progressFor(mode.id)}
	{@const playable = mode.status === 'playable'}
	{@const contest = mode.id === contestModeId}
	<li class="flex min-w-0">
		{#snippet card()}
			<!-- The mode's own colour stays visible under the screenshot, so a slow or failed image
			     still leaves every card with a background -->
			<span
				class="pointer-events-none absolute inset-0 -z-20 {mode.tileClass} opacity-25"
				aria-hidden="true"
			></span>
			<img
				src="/cards/{mode.id}.webp"
				alt=""
				class="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-top opacity-[0.55]"
				decoding="async"
				loading="lazy"
				draggable="false"
				onerror={(event) => {
					// A transient network error used to leave the card blank until a reload; ask once more
					const image = event.currentTarget as HTMLImageElement;
					if (image.dataset.retried) return;
					image.dataset.retried = 'true';
					image.src = `/cards/${mode.id}.webp?retry=1`;
				}}
			/>
			<span
				class="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-stage via-stage/65 to-stage/20"
				aria-hidden="true"
			></span>

			<span class="relative z-[2] flex w-full flex-wrap items-start justify-between gap-1">
				<span class="flex min-w-0 flex-wrap items-center gap-1">
					{#if progress && progress.best > 0}
						<span
							class="inline-flex shrink-0 items-center gap-1 rounded-md border-2 border-ink bg-explosion-yellow px-1.5 py-0.5 text-xs leading-none font-bold tabular-nums"
							aria-label={m.career_best({ score: progress.best })}
						>
							<IconTrophy class="size-3.5" aria-hidden="true" />
							{progress.best}
						</span>
					{/if}
				</span>
				{#if mode.leaders.length > 0}
					<span class="flex shrink-0 flex-wrap justify-end gap-1" aria-hidden="true">
						{#each mode.leaders as id (id)}
							<img
								src={leaderById(id).flag}
								alt=""
								class="h-4 w-6 rounded-sm border-2 border-ink object-cover shadow-[1px_1px_0_rgb(0_0_0/0.4)]"
								loading="lazy"
								decoding="async"
								draggable="false"
							/>
						{/each}
					</span>
				{/if}
			</span>
			{#if mode.leaders.length > 0}
				<span class="sr-only">{m.mode_features({ names: featured(mode.leaders) })}</span>
			{/if}

			<span
				class="tile-icon mt-auto rounded-xl border-3 border-ink p-2.5 {mode.tileClass}"
				aria-hidden="true"
			>
				<Icon class="card-icon size-10" stroke-width="2.5" />
			</span>
			<h4
				class="text-base leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto text-paper [text-shadow:0_2px_0_rgb(0_0_0/0.65)] sm:text-lg"
			>
				{mode.name()}
			</h4>
			{#if !playable}
				<span
					class="inline-flex items-center gap-1 rounded-md border-2 border-ink bg-sand px-1.5 py-0.5 text-[0.68rem] leading-none font-bold text-ink"
				>
					<IconHourglass class="size-3" aria-hidden="true" />
					{m.mode_coming_soon()}
				</span>
			{/if}
		{/snippet}
		{#if playable}
			<a
				href={resolveRoute(mode.href)}
				class="sticker sticker-interactive card-sheen mode-card relative isolate flex h-full min-h-[10rem] w-full flex-col items-start gap-2 overflow-hidden bg-stage p-3 active:scale-95{contest
					? ' ring-4 ring-explosion-yellow ring-offset-2 ring-offset-paper'
					: ''}"
				onclick={() => telemetry.track('mode_select', { mode: mode.id })}
			>
				{@render card()}
			</a>
		{:else}
			<div
				class="sticker mode-card relative isolate flex h-full min-h-[10rem] w-full flex-col items-start gap-2 overflow-hidden bg-stage p-3 opacity-80{contest
					? ' ring-4 ring-explosion-yellow ring-offset-2 ring-offset-paper'
					: ''}"
			>
				{@render card()}
			</div>
		{/if}
	</li>
{/snippet}

{#if leader === null}
	<!-- Grouped by how the games are played -->
	<div class="catalog-groups">
		{#each groups as group, index (group.style)}
			<section
				class="catalog-group rise-in"
				style:--i={Math.min(index, 6)}
				aria-labelledby="style-{group.style}"
			>
				<div class="catalog-group-head">
					<div class="catalog-group-title-row">
						<h3 id="style-{group.style}" class="catalog-group-title sketch-underline">
							{STYLE_TEXT[group.style].name()}
						</h3>
						<span class="catalog-count" aria-hidden="true">{group.cards.length}</span>
					</div>
					<p class="section-hint">{STYLE_TEXT[group.style].hint()}</p>
				</div>
				<ul class="mode-grid">
					{#each group.cards as mode (mode.id)}
						{@render item(mode)}
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{:else}
	<ul class="mode-grid">
		{#each cards as mode (mode.id)}
			{@render item(mode)}
		{/each}
	</ul>
{/if}

<style>
	.catalog-toolbar {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.65rem 0.75rem;
	}

	.catalog-toolbar-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.catalog-filter-label {
		min-width: 0;
		margin: 0;
	}

	.catalog-groups {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 1.35rem;
	}

	.catalog-group {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.65rem;
	}

	.catalog-group-head {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.15rem;
	}

	.catalog-group-title-row {
		display: flex;
		min-width: 0;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.catalog-group-title {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(1.1rem, 1.6vw, 1.3rem);
		font-weight: 800;
		line-height: 1.1;
	}

	.catalog-count {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.5rem;
		border: 2px solid var(--panel-border);
		border-radius: 999px;
		background: var(--color-paper);
		padding: 0.1rem 0.4rem;
		font-family: var(--font-display);
		font-size: 0.7rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.mode-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.9rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	@container (min-width: 32rem) {
		.mode-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 1rem;
		}
	}

	@container (min-width: 44rem) {
		.mode-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	@container (min-width: 58rem) {
		.mode-grid {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
	}

	.mode-card {
		border-radius: var(--panel-radius);
	}
</style>
