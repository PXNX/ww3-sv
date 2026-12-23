<script lang="ts">
	import '@fontsource/cinzel-decorative/latin-400.css';
	import '@fontsource/cinzel-decorative/latin-700.css';
	import '@fontsource/kurale/cyrillic-400.css';
	import '@fontsource/aref-ruqaa/arabic-400.css';
	import '@fontsource/aref-ruqaa/arabic-700.css';
	import '#lib/styles/riddle.css';
	import { onMount } from 'svelte';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import PurrFinalePanel from '#lib/components/PurrFinalePanel.svelte';
	import PurrPentagramBoard from '#lib/components/PurrPentagramBoard.svelte';
	import PurrPentagramParlour from '#lib/components/PurrPentagramParlour.svelte';
	import PurrRiddleCard from '#lib/components/PurrRiddleCard.svelte';
	import PurrRunPanel from '#lib/components/PurrRunPanel.svelte';
	import { charmIcon, charmText } from '#lib/components/purrCharms.js';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { COMBO_WINDOW_MS } from '#lib/game/purrpentagram/config.js';
	import { litCount } from '#lib/game/purrpentagram/candles.js';
	import { BANNER_DELAY_MS, epilogueFor, finaleStage } from '#lib/game/purrpentagram/finale.js';
	import type { RoomEvent } from '#lib/game/purrpentagram/reactions.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { epilogueText, eventText, stepText } from '#lib/theme/purrText.js';
	import { PurrPentagramGame, type NoticeKind } from '#lib/stores/purrPentagramGame.svelte.js';
	import IconCandle from '~icons/lucide/flame';
	import IconHelp from '~icons/lucide/circle-help';
	import IconMoon from '~icons/lucide/moon-star';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconCookie from '~icons/lucide/cookie';
	import { tutorialSteps } from './tutorial.js';

	const game = new PurrPentagramGame();
	const modeName = m.mode_purrpentagram_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.load();
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_purrpentagram?: PurrPentagramGame }).__ww3_purrpentagram = game;
		showTutorial = firstPlay('purrpentagram');
		return () => game.dispose();
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	const ritual = $derived(game.state);
	const banner = $derived(
		game.status === 'won' ? finaleStage(ritual.finaleMs, game.reducedMotion).banner : 0
	);

	const won = $derived(game.status === 'won');
	const inRun = $derived(game.status === 'playing' || game.status === 'paused');
	/** The star burns for a moment before the panel with the charms slides over it */
	const PANEL_DELAY_MS = BANNER_DELAY_MS + 1500;
	const panelOpen = $derived(won && ritual.finaleMs >= PANEL_DELAY_MS);
	const sheetOpen = $derived(game.status === 'over');

	/** The line of the verse to do next; closing the star goes back to the first cat */
	const nextStep = $derived(Math.min(ritual.chain.length, ritual.riddle.clues.length));
	const nextClue = $derived(
		nextStep < ritual.riddle.clues.length
			? stepText(nextStep, ritual.riddle.clues[nextStep])
			: stepText(0, ritual.riddle.clues[0])
	);

	function omenText(event: RoomEvent): string {
		if (event === 'draft') return m.purr_ward_window({ event: eventText(event) });
		if (event === 'creak') return m.purr_ward_door({ event: eventText(event) });
		return m.purr_omen({ event: eventText(event) });
	}

	const NOTICES: Record<NoticeKind, () => string> = {
		mistake: m.purr_notice_mistake,
		'not-ready': m.purr_notice_not_ready,
		'out-of-turn': m.purr_notice_out_of_turn,
		'no-treats': m.purr_notice_no_treats,
		'candle-spent': m.purr_notice_candle_spent,
		ruffled: m.purr_notice_ruffled,
		bliss: m.purr_notice_bliss,
		warded: m.purr_notice_warded,
		wisp: m.purr_notice_wisp
	};

	// The stars on the result sheet pop in one after another, each with a rising ping
	let shownStars = $state(0);
	$effect(() => {
		if (!panelOpen) {
			shownStars = 0;
			return;
		}
		const wanted = game.stars;
		const timers: ReturnType<typeof setTimeout>[] = [];
		for (let i = 1; i <= wanted; i++) {
			timers.push(
				setTimeout(
					() => {
						shownStars = i;
						soundManager().play('star-earn', i / 3);
						haptic().play(0.2 + i * 0.15);
					},
					game.reducedMotion ? 0 : 350 * i
				)
			);
		}
		return () => timers.forEach(clearTimeout);
	});
</script>

<GameShell
	title={modeName}
	score={game.score}
	compact
	wide
	best={game.best}
	confirmLeave={inRun}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.purr_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.purr_help_button()}</span>
		</button>
		{#if inRun}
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

	<div class="parlour-frame relative h-full min-h-0">
		<section class="ritual h-full overflow-y-auto" class:playing={inRun}>
			<div class="hud flex flex-col gap-1.5">
				<div
					data-tutorial="hud-notice"
					class="flex w-full items-center justify-between gap-3 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)]"
				>
					<p
						dir="auto"
						class="flex min-h-9 flex-1 items-center text-sm leading-tight font-bold"
						role="status"
					>
						{#if game.notice}
							{#key game.notice.id}
								<span class="pop-in inline-block">{NOTICES[game.notice.kind]()}</span>
							{/key}
						{:else if ritual.omen && game.status === 'playing'}
							{#key ritual.omen.kind}
								<span class="pop-in inline-block text-tie-red">{omenText(ritual.omen.kind)}</span>
							{/key}
						{:else if ritual.event && game.status === 'playing'}
							{#key ritual.event.kind}
								<span class="pop-in inline-block italic">
									{ritual.event.kind === 'laser'
										? m.purr_laser_hint()
										: eventText(ritual.event.kind)}
								</span>
							{/key}
						{:else}
							<span class="opacity-70">{m.purr_hud_hint()}</span>
						{/if}
					</p>
					<div data-tutorial="hud-lives" class="shrink-0">
						<LivesBar lives={game.lives} max={ritual.maxLives} class="text-xl" />
					</div>
				</div>

				<div class="flex min-h-8 items-center gap-2 text-sm font-bold">
					<button
						type="button"
						class="btn-chunky min-h-8 px-3 py-1 text-sm {game.treatArmed ? 'bg-tie-red' : ''}"
						aria-pressed={game.treatArmed}
						disabled={!inRun || (ritual.treats <= 0 && !game.treatArmed)}
						onclick={() => game.toggleTreat()}
					>
						<IconCookie class="size-4" aria-hidden="true" />
						{m.purr_treat_button({ count: ritual.treats })}
					</button>
					<p dir="auto" class="min-w-0 flex-1 text-xs leading-tight" aria-live="polite">
						{#if game.treatArmed}{m.purr_treat_armed()}{/if}
					</p>
					{#if ritual.combo > 1}
						{#key ritual.combo}
							<span
								class="combo pop-in relative overflow-hidden rounded-md border-2 border-ink bg-sand px-1.5 text-xs font-bold"
							>
								<span
									class="absolute inset-y-0 start-0 bg-explosion-yellow"
									style:width="{(ritual.comboMs / COMBO_WINDOW_MS) * 100}%"
									aria-hidden="true"
								></span>
								<span class="relative">{m.purr_combo({ count: ritual.combo })}</span>
							</span>
						{/key}
					{/if}
					{#each new Set(game.charms) as charm (charm)}
						{@const Icon = charmIcon(charm)}
						{@const text = charmText(charm)}
						<span
							class="flex size-7 items-center justify-center rounded-full border-2 border-ink bg-[#4a2466] text-[#ffd45e]"
							role="img"
							aria-label="{text.name}: {text.desc}"
							title="{text.name}: {text.desc}"
						>
							<Icon class="size-4" aria-hidden="true" />
						</span>
					{/each}
					<span class="flex items-center gap-1 whitespace-nowrap" aria-hidden="true">
						<IconCandle class="size-4" />{litCount(ritual.candles)}
					</span>
					<span class="flex items-center gap-1 whitespace-nowrap">
						<IconMoon class="size-4" aria-hidden="true" />
						<span class="sr-only">{m.purr_night({ night: game.night })}</span>
						<span aria-hidden="true">{game.night}</span>
					</span>
				</div>
			</div>

			<!-- On an upright phone only the line to do next stays above the board -->
			<div
				class="next-clue parchment riddle-font min-h-16 items-center gap-2 px-2.5 py-1"
				aria-hidden="true"
			>
				<span
					class="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-current text-xs font-bold"
				>
					{ritual.chain.length === 5 ? 1 : nextStep + 1}
				</span>
				{#key nextClue}
					<span
						dir="auto"
						class="pop-in line-clamp-3 min-w-0 flex-1 text-[13px] leading-tight font-bold"
						>{nextClue}</span
					>
				{/key}
			</div>

			<div class="board" data-tutorial="playfield">
				<PurrPentagramBoard {game}>
					<PurrFinalePanel {banner} calm={game.reducedMotion} />
				</PurrPentagramBoard>
			</div>

			<div class="verse flex flex-col gap-2">
				<PurrRiddleCard
					riddle={ritual.riddle}
					pact={ritual.pact}
					calm={game.reducedMotion}
					joined={ritual.chain.length}
					closed={ritual.closed}
				/>
				<PurrPentagramParlour class="mx-auto mt-1 w-full max-w-md rotate-[0.4deg]" />
			</div>
		</section>

		{#if game.status === 'ready' || panelOpen}
			<PurrRunPanel {game} {shownStars} />
		{/if}
	</div>

	<InteractiveTutorial
		open={showTutorial}
		title={m.purr_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.purr_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={sheetOpen}
		score={game.score}
		mode="purrpentagram"
		{modeName}
		outcome={game.survived > 0 ? 'won' : 'lost'}
		isNewBest={game.isNewBest}
		title={ritual.phase === 'won' ? m.purr_ritual_complete() : m.purr_gameover_title()}
		onRetry={() => game.start()}
	>
		{#if ritual.phase === 'won'}
			<p dir="auto" class="riddle-font mb-3 text-sm leading-snug">{m.purr_win_subtitle()}</p>
			<p dir="auto" class="mb-3 text-center text-xs leading-snug opacity-80">
				{epilogueText(epilogueFor(ritual))}
			</p>
		{/if}
		<dl class="grid grid-cols-3 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.purr_stat_nights()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.survived}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.purr_stat_time()}</dt>
				<dd class="text-2xl font-bold tabular-nums">
					{m.purr_time_value({ seconds: Math.round(game.runMs / 1000) })}
				</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.purr_stat_mistakes()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.runMistakes}</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* Upright: the board under the HUD and the line to do next, the whole verse further down.
	   Sideways or on a wide screen: the board at full height with everything else beside it. */
	.ritual {
		display: grid;
		align-content: start;
		gap: 0.5rem;
		padding-inline-end: 4px;
		padding-block-end: 4px;
		margin-inline: auto;
		max-width: 36rem;
	}

	.next-clue {
		display: flex;
	}

	.board {
		width: min(100%, 100cqh);
		margin-inline: auto;
	}

	@container (min-aspect-ratio: 11/10) {
		.ritual {
			--board: min(calc(100cqh - 6px), 62cqw);
			max-width: calc(var(--board) + 32rem);
			grid-template-columns: var(--board) minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
			grid-template-areas:
				'board hud'
				'board verse';
			column-gap: 0.75rem;
			overflow: hidden;
		}

		.next-clue {
			display: none;
		}

		.board {
			grid-area: board;
			width: 100%;
		}

		.hud {
			grid-area: hud;
		}

		.verse {
			grid-area: verse;
			overflow-y: auto;
			padding: 0 5px 5px 0;
		}
	}

	/* A phone held sideways has no room for the whole verse: the line to do next comes first */
	@container (min-aspect-ratio: 11/10) and (max-height: 420px) {
		.ritual {
			grid-template-rows: auto auto minmax(0, 1fr);
			grid-template-areas:
				'board hud'
				'board clue'
				'board verse';
		}

		.next-clue {
			display: flex;
			grid-area: clue;
			margin-inline-end: 5px;
		}
	}
</style>
