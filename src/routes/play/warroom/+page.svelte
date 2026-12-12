<!--
	War Room: a turn-based campaign in the spirit of the big map games. Owned regions pay
	resources, factories turn those resources into equipment, equipment trains divisions, and
	divisions take more regions. Every day the player gives each stack one order, then ends the
	day: industry runs, training advances, morale recovers and the Pact answers.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import WarRoomCouncil from '#lib/components/WarRoomCouncil.svelte';
	import WarRoomCrisis from '#lib/components/WarRoomCrisis.svelte';
	import WarRoomCurve from '#lib/components/WarRoomCurve.svelte';
	import WarRoomDesk from '#lib/components/WarRoomDesk.svelte';
	import WarRoomTicker from '#lib/components/WarRoomTicker.svelte';
	import { rankName, rankOf } from '#lib/components/warroomText.js';
	import WarRoomArmy from '#lib/components/WarRoomArmy.svelte';
	import WarRoomHud from '#lib/components/WarRoomHud.svelte';
	import WarRoomIndustry from '#lib/components/WarRoomIndustry.svelte';
	import WarRoomInspector from '#lib/components/WarRoomInspector.svelte';
	import WarRoomMap from '#lib/components/WarRoomMap.svelte';
	import WarRoomRecruit from '#lib/components/WarRoomRecruit.svelte';
	import WarRoomScene from '#lib/components/WarRoomScene.svelte';
	import { MAX_DAYS } from '#lib/game/warroom/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { WarRoomGame } from '#lib/stores/warroomGame.svelte.js';
	import IconCircleHelp from '~icons/lucide/circle-help';
	import IconStepForward from '~icons/lucide/step-forward';
	import { tutorialSteps } from './tutorial.js';

	const game = new WarRoomGame();
	const modeName = m.mode_warroom_name();

	type Tab = 'army' | 'industry' | 'recruit' | 'council';
	let tab = $state<Tab>('army');
	let showTutorial = $state(false);

	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('warroom');
	});

	const tabs: { id: Tab; label: () => string }[] = [
		{ id: 'army', label: () => m.warroom_tab_army() },
		{ id: 'industry', label: () => m.warroom_tab_industry() },
		{ id: 'recruit', label: () => m.warroom_tab_recruit() },
		{ id: 'council', label: () => m.warroom_tab_council() }
	];

	const gameOverTitle = $derived(
		game.outcome === 'won'
			? m.warroom_gameover_won()
			: game.outcome === 'armistice'
				? m.warroom_gameover_armistice()
				: game.outcome === 'coup'
					? m.warroom_gameover_coup()
					: m.warroom_gameover_lost()
	);

	function onKey(event: KeyboardEvent) {
		if (showTutorial || game.status !== 'playing' || event.defaultPrevented) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target;
		if (
			target instanceof HTMLElement &&
			target.closest('input, select, textarea, [contenteditable]')
		) {
			return;
		}
		if (event.code === 'Digit1') tab = 'army';
		if (event.code === 'Digit2') tab = 'industry';
		if (event.code === 'Digit3') tab = 'recruit';
		if (event.code === 'Digit4') tab = 'council';
		if (event.code === 'KeyN' && !event.repeat) game.endTurn();
		if (event.code === 'Escape') game.clearSelection();
	}

	// The tabs follow the ARIA tabs pattern: one tab stop, arrows move between tabs
	function onTabKey(event: KeyboardEvent) {
		const index = tabs.findIndex((entry) => entry.id === tab);
		let next = index;
		if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
		else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else return;
		event.preventDefault();
		tab = tabs[next].id;
		document.getElementById(`warroom-tab-${tab}`)?.focus();
	}
</script>

<svelte:window onkeydown={onKey} />

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	wide
	confirmLeave={game.status === 'playing'}
>
	{#snippet actions()}
		<button
			type="button"
			data-tutorial="end-day"
			class="btn-chunky bg-explosion-yellow px-2 py-1 text-sm disabled:opacity-50 sm:px-3"
			disabled={game.status !== 'playing'}
			onclick={() => game.endTurn()}
		>
			<IconStepForward class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.warroom_end_day()}</span>
			<span class="sm:hidden">{m.warroom_end_day_short()}</span>
		</button>
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.warroom_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconCircleHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.warroom_help_button()}</span>
		</button>
	{/snippet}

	<section data-tutorial="playfield" class="mx-auto grid w-full max-w-6xl gap-2 pb-3">
		<div data-tutorial="hud" class="contents">
			<WarRoomHud {game} />
		</div>

		<div class="relative mx-auto w-full max-w-3xl">
			<div class="sticker overflow-hidden p-1">
				<WarRoomScene
					class="block w-full scale-[1.01] rotate-[-0.4deg] rounded-[4px_2px_5px_3px] sm:h-32 lg:h-40"
				/>
			</div>
			<span
				class="absolute start-6 -top-1 h-3 w-12 -rotate-6 border border-ink/60 bg-explosion-yellow/80"
				aria-hidden="true"
			></span>
			<span
				class="absolute end-8 -bottom-1 h-3 w-10 rotate-3 border border-ink/60 bg-explosion-yellow/80"
				aria-hidden="true"
			></span>
		</div>

		<div class="grid grid-cols-1 items-start gap-2 lg:grid-cols-[minmax(0,1fr)_21rem]">
			<div class="flex min-w-0 flex-col gap-2">
				<div data-tutorial="map" class="contents">
					<WarRoomMap {game} />
				</div>

				<WarRoomTicker {game} />

				<WarRoomCrisis {game} />

				<div class="relative -rotate-[0.3deg]">
					<p
						dir="auto"
						class="min-h-9 rounded-xl border-2 border-ink bg-paper px-2 py-1 text-xs leading-snug font-semibold shadow-[2px_2px_0_var(--color-ink)] sm:text-sm"
						aria-live="polite"
					>
						{game.note?.text ?? m.warroom_note_idle()}
					</p>
					<svg
						class="pointer-events-none absolute end-4 -top-2.5 h-5 w-3 -rotate-12"
						viewBox="0 0 12 20"
						aria-hidden="true"
						focusable="false"
					>
						<path
							d="M4 1 Q1 1 1 4 V15 Q1 19 6 19 Q11 19 11 15 V6 Q11 3 8 3 Q5 3 5 6 V14"
							fill="none"
							stroke="var(--color-ink)"
							stroke-width="2"
							stroke-linecap="round"
						/>
					</svg>
				</div>

				<div
					role="tablist"
					aria-label={m.warroom_tabs_label()}
					class="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
				>
					{#each tabs as entry (entry.id)}
						<button
							type="button"
							role="tab"
							data-tutorial="tab-{entry.id}"
							id="warroom-tab-{entry.id}"
							tabindex={tab === entry.id ? 0 : -1}
							aria-selected={tab === entry.id}
							aria-controls="warroom-panel-{entry.id}"
							class="tab-card btn-chunky relative justify-center px-1 py-1.5 text-center text-xs leading-tight sm:text-sm {tab ===
							entry.id
								? 'tab-active bg-explosion-yellow'
								: 'bg-paper'}"
							onclick={() => (tab = entry.id)}
							onkeydown={onTabKey}
						>
							<span class="tab-pin" aria-hidden="true"></span>
							<span dir="auto">{entry.label()}</span>
						</button>
					{/each}
				</div>

				<div
					role="tabpanel"
					id="warroom-panel-{tab}"
					aria-labelledby="warroom-tab-{tab}"
					class="flex flex-col gap-2"
				>
					{#if tab === 'army'}
						<WarRoomArmy {game} />
					{:else if tab === 'industry'}
						<WarRoomIndustry {game} />
					{:else if tab === 'council'}
						<WarRoomCouncil {game} />
					{:else}
						<WarRoomRecruit {game} />
					{/if}
				</div>
			</div>

			<div class="flex min-w-0 flex-col gap-2 lg:sticky lg:top-1">
				<WarRoomInspector {game} />
				<div class="sticker overflow-hidden p-1" style:--tilt="0.5deg">
					<WarRoomDesk class="block w-full" />
				</div>
			</div>
		</div>
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.warroom_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.warroom_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="warroom"
		{modeName}
		outcome={game.outcome === 'won' ? 'won' : 'lost'}
		isNewBest={game.isNewBest}
		title={gameOverTitle}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-2 gap-2 font-display text-sm sm:grid-cols-4">
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_days()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{Math.min(game.day, MAX_DAYS)}</dd>
			</div>
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_regions()}</dt>
				<dd class="text-2xl font-bold tabular-nums">
					{Object.values(game.owner).filter((owner) => owner === 'player').length}
				</dd>
			</div>
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_kills()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.state.kills}</dd>
			</div>
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_losses()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.state.losses}</dd>
			</div>
		</dl>
		<dl class="mt-2 grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_stability()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{Math.round(game.stability)}</dd>
			</div>
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_stat_crises()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.crisesHandled}</dd>
			</div>
			<div class="flex flex-col items-center rounded-xl border-2 border-ink bg-sand p-2">
				<dt dir="auto" class="text-center font-bold">{m.warroom_rank_title()}</dt>
				<dd dir="auto" class="rank-stamp text-center text-sm leading-tight font-bold">
					{rankName(rankOf(game.score, game.outcome))}
				</dd>
			</div>
		</dl>
		<div class="mt-2"><WarRoomCurve history={game.history} /></div>
	</GameOverModal>
</GameShell>

<style>
	.tab-card {
		transition: rotate 200ms var(--ease-spring);
	}
	.tab-active {
		rotate: -1.2deg;
	}
	.tab-pin {
		position: absolute;
		top: -5px;
		inset-inline-start: 7px;
		width: 8px;
		height: 8px;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-tie-red);
		opacity: 0;
		transition: opacity 150ms ease-out;
	}
	.tab-active .tab-pin {
		opacity: 1;
	}
	:global(.rank-stamp) {
		animation: rank-stamp 0.5s cubic-bezier(0.2, 1.6, 0.4, 1) 0.4s both;
	}
	@keyframes rank-stamp {
		from {
			transform: scale(2.4) rotate(-12deg);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.rank-stamp) {
			animation: none;
		}
	}
</style>
