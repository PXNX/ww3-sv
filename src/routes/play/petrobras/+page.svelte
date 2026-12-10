<!--
	Petrobras (improvements 5.1): defend an oil giant from a hostile takeover on one screen and the
	society feed on the other. Both fronts start level and the score is the lower of the two, so a
	player who camps on the boardroom runs the feed into the ground and the other way round. Every
	fifth round the feed algorithm itself asks for an answer, and only a boring press release wins.
	The strip above the playfield is the press badge: the streak with its five lamps and the count
	of right calls with its stamps, both read from the same store.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PetrobrasField from '#lib/components/PetrobrasField.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { PetrobrasGame } from '#lib/stores/petrobrasGame.svelte.js';
	import IconBadgeCheck from '~icons/lucide/badge-check';
	import IconCheckCheck from '~icons/lucide/check-check';
	import IconFlame from '~icons/lucide/flame';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import { tutorialSteps } from './tutorial.js';

	const game = new PetrobrasGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_petrobras_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('petrobras');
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
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.petrobras_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.petrobras_help_button()}</span>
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

	<section data-tutorial="playfield" class="mx-auto flex w-full flex-col items-center gap-2">
		<div
			data-tutorial="hud"
			class="relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<span
				class="pointer-events-none absolute inset-x-0 top-0 h-1 bg-explosion-yellow"
				aria-hidden="true"
			></span>
			<div class="flex min-w-0 items-center gap-2">
				<span
					class="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-explosion-yellow text-[#141414] shadow-[1px_1px_0_var(--color-ink)]"
				>
					<IconFlame class="size-5" aria-hidden="true" />
				</span>
				<div class="flex min-w-0 flex-col gap-1">
					<p
						dir="auto"
						class="truncate font-display text-sm leading-none font-bold tabular-nums sm:text-base"
					>
						{m.petrobras_hud_streak({ count: game.streak })}
					</p>
					<span class="flex gap-0.5" aria-hidden="true">
						{#each Array(5) as _, index (index)}
							<span
								class="h-1.5 w-3 rounded-full border border-ink {index < Math.min(5, game.streak)
									? 'bg-tie-red'
									: 'bg-sand'}"
							></span>
						{/each}
					</span>
				</div>
			</div>

			<span class="h-8 w-px shrink-0 bg-ink/25" aria-hidden="true"></span>

			<div class="flex min-w-0 items-center gap-2">
				<div class="flex min-w-0 flex-col items-end gap-1">
					<p
						dir="auto"
						class="truncate font-display text-sm leading-none font-bold tabular-nums sm:text-base"
					>
						{m.petrobras_hud_correct({ count: game.correct })}
					</p>
					<span class="flex gap-0.5" aria-hidden="true">
						{#each Array(3) as _, index (index)}
							<IconBadgeCheck
								class="size-3 {index < Math.min(3, game.correct) ? 'text-[#6f8d4b]' : 'opacity-25'}"
							/>
						{/each}
					</span>
				</div>
				<span
					class="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-[#8fd19e] text-[#141414] shadow-[1px_1px_0_var(--color-ink)]"
				>
					<IconCheckCheck class="size-5" aria-hidden="true" />
				</span>
			</div>
		</div>

		<PetrobrasField {game} />
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.petrobras_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.petrobras_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="petrobras"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.petrobras_gameover_title()}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.petrobras_stat_rounds()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.round}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.petrobras_stat_streak()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.bestStreak}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.petrobras_stat_timeouts()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.timeouts}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>
