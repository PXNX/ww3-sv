<!--
	Security Council Veto (roadmap 3.15): a reaction game at a table of five permanent seats. A silly
	draft resolution flashes, every seat holds up an aye, nay or meh card, and the player taps vote
	yes, abstain or veto before the clock bar runs out. Three alike decide; no majority goes to the
	veto stamp. A wrong vote costs a heart, and streaks make every round shorter.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import VetoChamberScene from '#lib/components/VetoChamberScene.svelte';
	import VetoField from '#lib/components/VetoField.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { STARTING_LIVES } from '#lib/game/veto/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { VetoGame } from '#lib/stores/vetoGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconFile from '~icons/lucide/file-text';
	import IconFlame from '~icons/lucide/flame';
	import IconGauge from '~icons/lucide/gauge';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import { tutorialSteps } from './tutorial.js';

	const game = new VetoGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_veto_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('veto');
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.veto_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.veto_help_button()}</span>
		</button>
		{#if game.status === 'playing' || game.status === 'paused'}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				title={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}
					<IconPlay class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_resume()}</span>
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_pause()}</span>
				{/if}
			</button>
		{/if}
	{/snippet}

	<section
		data-tutorial="playfield"
		class="mx-auto flex w-full max-w-xl flex-col items-center gap-2"
	>
		<!-- The establishing shot of the chamber stays up until the session opens, then the
		     table gets the height -->
		{#if game.status === 'ready'}
			<div
				class="chamber-frame sticker w-full overflow-hidden p-1"
				style:--tilt="-0.6deg"
				transition:slide={{ duration: prefersReducedMotion() ? 0 : 220 }}
			>
				<VetoChamberScene class="block w-full rounded-[5px_3px_6px_4px]" />
			</div>
		{/if}

		<div
			class="relative flex w-full items-center justify-between gap-2 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)] sm:gap-3"
		>
			<span
				class="absolute inset-x-2 top-0 h-1 rounded-b-full bg-[linear-gradient(90deg,transparent,#d9b45a,transparent)] opacity-70"
				aria-hidden="true"
			></span>
			<span data-tutorial="hud-lives" class="shrink-0">
				<LivesBar lives={game.lives} max={STARTING_LIVES} class="text-xl" />
			</span>
			<p
				dir="auto"
				class="flex items-center gap-1 font-display text-sm font-bold tabular-nums sm:text-base"
			>
				<IconFile class="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
				{m.veto_hud_round({ round: game.round })}
			</p>
			<p
				data-tutorial="hud-streak"
				dir="auto"
				class="flex items-center gap-1 font-display text-sm font-bold tabular-nums sm:text-base"
			>
				<IconFlame class="hidden size-4 shrink-0 text-tie-red sm:block" aria-hidden="true" />
				{m.veto_hud_streak({ count: game.streak })}
				<span
					class="rounded-full border border-tie-red px-1 text-[0.7em] leading-tight text-tie-red"
				>
					{m.veto_hud_multiplier({ multiplier: game.multiplier })}
				</span>
			</p>
			<p
				dir="auto"
				class="flex items-center gap-1 font-display text-sm font-bold tabular-nums sm:text-base"
			>
				<IconGauge class="hidden size-4 shrink-0 sm:block" aria-hidden="true" />
				{m.veto_hud_pace({ level: game.pace })}
			</p>
		</div>

		<VetoField {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.veto_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.veto_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="veto"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.veto_gameover_title()}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.veto_stat_drafts()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.correct}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.veto_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.veto_stat_ties()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.tieBreaks}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* The chamber panorama is decoration: on a short screen the game gets the height instead */
	@media (max-height: 720px) {
		.chamber-frame {
			display: none;
		}
	}
</style>
