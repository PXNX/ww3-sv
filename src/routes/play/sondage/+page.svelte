<!--
	Sondage Surge (roadmap 3.11): a French election on a map of abstract départements. Hold rallies
	Othello-style, flip the rival's lines, and keep an eye on the poll bar. La Candidate answers with
	a greedy rally every round, scandals freeze rallies and strikes block départements. There are no
	lives: whoever crosses the majority wins the "Elections: Result" screen, or the larger map share
	after the last round.

	The page is dressed as the campaign HQ on election night: bunting over the desk, a studio poll
	gauge, La Candidate at her podium, a press-desk status ticker and the map table with its own
	marquee bulbs.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import SondageBoard from '#lib/components/SondageBoard.svelte';
	import SondageCandidate from '#lib/components/SondageCandidate.svelte';
	import SondagePollBar from '#lib/components/SondagePollBar.svelte';
	import SondageRallyBurst from '#lib/components/SondageRallyBurst.svelte';
	import SondageResultMap from '#lib/components/SondageResultMap.svelte';
	import {
		actionText,
		candidateAlt,
		candidateName,
		candidateQuote,
		eventText,
		reasonText,
		SIDE_BACKGROUND
	} from '#lib/components/sondageText.js';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { swingOrder } from '#lib/game/sondage/board.js';
	import { candidateFile, candidatePose } from '#lib/game/sondage/candidate.js';
	import { majority } from '#lib/game/sondage/rules.js';
	import { createFixedLoop, onAppHidden, prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { SondageGame } from '#lib/stores/sondageGame.svelte.js';
	import { cameoAsset } from '#lib/theme/cameos.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconBan from '~icons/lucide/ban';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconSnowflake from '~icons/lucide/snowflake';
	import { tutorialSteps } from './tutorial.js';

	const game = new SondageGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_sondage_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('sondage');
		return onAppHidden(() => game.pause());
	});

	// La Candidate answers after a short beat of real time; the loop runs only on her turn
	$effect(() => {
		if (game.status !== 'playing' || game.phase !== 'rival') return;
		const loop = createFixedLoop({ stepMs: 50, update: (dt) => game.update(dt), render: () => {} });
		loop.start();
		return () => loop.pause();
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	const playing = $derived(game.status === 'playing' || game.status === 'paused');
	const yourMove = $derived(game.status === 'playing' && game.phase === 'you');
	const needed = $derived(majority(game.counts.total));
	const pose = $derived(candidatePose(game.mood));
	const outcome = $derived(game.outcome);
	const winnerYou = $derived(outcome?.winner === 'you');
	/** A rally that flipped something throws confetti over the map table */
	const burst = $derived(game.last && game.last.flips > 0 ? game.moves : 0);
	/** Bunting flags sag on a curve between the two ends of the string */
	const bunting = Array.from({ length: 11 }, (_, i) => ({
		sag: Math.round(Math.sin((i / 10) * Math.PI) * 7),
		tone: i % 3
	}));

	const statusLine = $derived(
		game.phase === 'rival' ? m.sondage_turn_rival() : m.sondage_turn_you()
	);

	const overCameo = $derived(
		outcome
			? {
					image: cameoAsset(candidateFile(candidatePose(game.mood))),
					alt: candidateAlt(candidatePose(game.mood)),
					message: winnerYou ? m.sondage_cameo_message_win() : m.sondage_cameo_message_lose(),
					label: m.sondage_cameo_label()
				}
			: null
	);
</script>

<GameShell title={modeName} score={game.score} best={game.best} confirmLeave={playing}>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.sondage_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.sondage_help_button()}</span>
		</button>
		{#if playing}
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
		class="hq relative mx-auto flex w-full max-w-xl flex-col gap-2"
	>
		<!-- Party bunting over the HQ */
		<div
			class="bunting pointer-events-none relative -mb-0.5 flex h-3 items-start justify-between px-2"
			aria-hidden="true"
		>
			{#each bunting as flag, index (index)}
				<span
					class="bunting-flag"
					class:red={flag.tone === 0}
					class:blue={flag.tone === 1}
					style:--sag="{flag.sag}px"
				></span>
			{/each}
		</div>

		<!-- The poll desk: map share of each side, with the majority needle -->
		<div
			data-tutorial="poll-bar"
			class="studio relative flex flex-col gap-1.5 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-stage px-3 pt-2.5 pb-2 text-paper shadow-[3px_3px_0_var(--color-ink)]"
		>
			<span class="studio-tape absolute inset-x-0 top-0 h-1" aria-hidden="true"></span>
			<p
				dir="auto"
				class="flex items-center justify-between gap-2 font-display text-sm font-bold text-paper"
			>
				<span class="flex items-center gap-1.5">
					<span class="live-dot" aria-hidden="true"></span>
					<span class="tabular-nums"
						>{m.sondage_hud_round({ round: game.round, total: game.totalRounds })}</span
					>
				</span>
				<span
					class="hidden items-center gap-1 text-[0.65rem] font-semibold tracking-wider uppercase opacity-70 sm:flex"
				>
					{m.sondage_poll_title()}
				</span>
			</p>
			<SondagePollBar
				you={game.counts.you}
				rival={game.counts.rival}
				total={game.counts.total}
				{needed}
			/>
		</div>

		<SondageCandidate
			{pose}
			name={candidateName()}
			alt={candidateAlt(pose)}
			quote={candidateQuote(game.mood, game.round)}
			thinking={game.status === 'playing' && game.phase === 'rival'}
		/>

		<!-- The press desk: whose move it is, the last rally and the round's event -->
		<div
			data-tutorial="status"
			class="press relative flex min-h-12 flex-col gap-1 overflow-hidden rounded-[10px_6px_12px_7px] border-3 border-ink bg-paper px-2 pt-2.5 pb-1.5 text-sm font-semibold shadow-[3px_3px_0_var(--color-ink)]"
			role="status"
		>
			<span class="press-tape absolute inset-x-0 top-0 h-1.5" aria-hidden="true"></span>
			<p dir="auto" class="flex items-center gap-1.5 font-display font-bold">
				<span class="status-lamp" class:live={yourMove} aria-hidden="true"></span>
				{statusLine}
			</p>
			{#if game.last && playing}
				<p dir="auto" class="flex items-center gap-1.5 text-xs">
					<span
						class="inline-block size-3 shrink-0 rounded-full border-2 border-ink {SIDE_BACKGROUND[
							game.last.side
						]}"
						aria-hidden="true"
					></span>
					<span>{actionText(game.last)}</span>
				</p>
			{/if}
			{#if game.event && playing}
				<p
					dir="auto"
					class="event relative flex items-center gap-1.5 overflow-hidden rounded-full border-2 border-ink px-2 py-0.5 text-xs font-bold {game
						.event.kind === 'strike'
						? 'event-strike bg-mustard text-ink'
						: 'event-scandal bg-[#bfe6ff] text-[#0b2b46]'}"
				>
					{#if game.event.kind === 'strike'}
						<IconBan class="relative size-4 shrink-0" aria-hidden="true" />
					{:else}
						<IconSnowflake class="relative size-4 shrink-0" aria-hidden="true" />
					{/if}
					<span class="relative">{eventText(game.event)}</span>
				</p>
			{/if}
		</div>

		<!-- The map table: stays left to right in every language -->
		<div
			data-tutorial="board"
			class="map-table relative rounded-[18px_10px_20px_12px] border-3 border-ink bg-[#101d33] p-1.5 shadow-[4px_4px_0_var(--color-ink)]"
		>
			<div class="bulbs absolute inset-x-4 -top-1 z-10 flex justify-between" aria-hidden="true">
				{#each Array(14) as _, index (index)}
					<span class="bulb" style:--i={index}></span>
				{/each}
			</div>

			<SondageBoard
				cells={game.cells}
				cols={game.board.cols}
				hints={game.hints}
				stamps={game.stamps}
				active={yourMove}
				onrally={(index) => game.rally(index)}
				preview={(index) => game.preview(index)}
			/>

			<SondageRallyBurst
				trigger={burst}
				side={game.last?.side ?? null}
				reducedMotion={game.reducedMotion}
				count={22}
				spread={2.2}
			/>

			{#if game.status === 'ready'}
				<div
					class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[inherit] bg-stage/70 p-4"
					role="dialog"
					aria-labelledby="sondage-ready-hint"
				>
					<div
						class="poster pop-in relative flex w-full max-w-xs flex-col items-center gap-3 overflow-hidden rounded-[10px_6px_12px_7px] border-3 border-ink bg-paper p-4 pt-5 text-center shadow-[4px_4px_0_var(--color-ink)]"
					>
						<span class="poster-strip absolute inset-x-0 top-0 h-2" aria-hidden="true"></span>
						<span class="poster-star" aria-hidden="true"></span>
						<p id="sondage-ready-hint" dir="auto" class="text-sm leading-snug font-semibold">
							{m.sondage_ready_hint()}
						</p>
						{#if game.best !== null}
							<p dir="auto" class="text-sm font-semibold">
								{m.sondage_best({ score: game.best })}
							</p>
						{/if}
						<button
							type="button"
							class="btn-chunky bg-tie-red text-xl"
							onclick={() => game.start()}
						>
							<IconPlay class="size-5" aria-hidden="true" />
							{m.sondage_start()}
						</button>
					</div>
				</div>
			{:else if game.status === 'paused'}
				<PauseOverlay onResume={() => game.resume()} />
			{/if}
		</div>
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.sondage_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.sondage_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="sondage"
		outcome={winnerYou ? 'won' : 'lost'}
		{modeName}
		isNewBest={game.isNewBest}
		title={m.sondage_result_title()}
		customCameo={overCameo}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		{#if outcome}
			<div class="flex flex-col items-center gap-2">
				<p
					dir="auto"
					class="font-display text-xl font-bold {winnerYou
						? 'text-khaki'
						: 'text-[#1f3a6e] dark:text-[#9fc4e8]'}"
				>
					{winnerYou ? m.sondage_result_win() : m.sondage_result_lose()}
				</p>
				<p dir="auto" class="text-sm leading-snug font-semibold">
					{reasonText(outcome, game.round, game.counts.you, game.counts.rival)}
				</p>
				<SondageResultMap
					cells={game.finalCells}
					cols={game.board.cols}
					order={swingOrder(game.board)}
					winner={outcome.winner}
					active={game.status === 'over'}
					reducedMotion={game.reducedMotion}
					label={m.sondage_result_map_label({ you: game.counts.you, rival: game.counts.rival })}
				/>
				<p dir="auto" class="text-sm font-bold">
					{winnerYou ? m.sondage_result_swing_you() : m.sondage_result_swing_rival()}
				</p>
				<dl class="grid w-full grid-cols-3 gap-2 font-display text-sm">
					<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
						<dt class="font-bold">{m.sondage_stat_tiles()}</dt>
						<dd class="text-2xl font-bold tabular-nums">{game.counts.you}</dd>
					</div>
					<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
						<dt class="font-bold">{m.sondage_stat_flips()}</dt>
						<dd class="text-2xl font-bold tabular-nums">{game.flips}</dd>
					</div>
					<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
						<dt class="font-bold">{m.sondage_stat_rounds()}</dt>
						<dd class="text-2xl font-bold tabular-nums">{game.round}</dd>
					</div>
				</dl>
			</div>
		{/if}
	</GameOverModal>
</GameShell>

<style>
	.hq {
		isolation: isolate;
	}

	.hq::before {
		content: '';
		position: absolute;
		inset: -10px -6px;
		z-index: -1;
		pointer-events: none;
		background:
			radial-gradient(circle at 12% 0%, rgb(229 72 77 / 0.09), transparent 42%),
			radial-gradient(circle at 88% 6%, rgb(31 58 110 / 0.12), transparent 46%);
	}

	.bunting::before {
		content: '';
		position: absolute;
		inset-inline: 6px;
		top: 0;
		height: 1.5px;
		border-radius: 999px;
		background: var(--color-ink);
		opacity: 0.35;
	}

	.bunting-flag {
		width: 0;
		height: 0;
		border-left: 6px solid transparent;
		border-right: 6px solid transparent;
		border-top: 11px solid var(--color-paper);
		filter: drop-shadow(1px 1px 0 rgb(17 17 17 / 0.35));
		translate: 0 var(--sag);
	}

	.bunting-flag.red {
		border-top-color: var(--color-tie-red);
	}

	.bunting-flag.blue {
		border-top-color: #1f3a6e;
	}

	.studio-tape {
		background: repeating-linear-gradient(
			115deg,
			var(--color-tie-red) 0 10px,
			var(--color-paper) 10px 20px,
			#1f3a6e 20px 30px,
			var(--color-paper) 30px 40px
		);
	}

	.live-dot {
		width: 8px;
		height: 8px;
		flex-shrink: 0;
		border-radius: 999px;
		border: 1.5px solid var(--color-ink);
		background: var(--color-tie-red);
		box-shadow: 0 0 7px var(--color-tie-red);
		animation: live 1.4s ease-in-out infinite;
	}

	@keyframes live {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.4;
		}
	}

	.press-tape {
		background: repeating-linear-gradient(115deg, var(--color-mustard) 0 8px, #111111 8px 16px);
	}

	.status-lamp {
		width: 7px;
		height: 7px;
		flex-shrink: 0;
		border-radius: 999px;
		border: 1.5px solid var(--color-ink);
		background: var(--color-khaki);
	}

	.status-lamp.live {
		background: var(--color-explosion-yellow);
		animation: live 1s ease-in-out infinite;
	}

	.event::before {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.5;
	}

	.event-strike::before {
		background: repeating-linear-gradient(115deg, transparent 0 9px, rgb(17 17 17 / 0.18) 9px 18px);
		animation: event-slide 1.4s linear infinite;
	}

	.event-scandal::before {
		background: repeating-linear-gradient(
			100deg,
			rgb(255 255 255 / 0.55) 0 3px,
			transparent 3px 9px
		);
		animation: event-slide 2.4s linear infinite;
	}

	@keyframes event-slide {
		to {
			background-position: 26px 0;
		}
	}

	.bulb {
		width: 5px;
		height: 5px;
		border-radius: 999px;
		border: 1px solid var(--color-ink);
		background: var(--color-explosion-yellow);
		box-shadow: 0 0 5px var(--color-explosion-yellow);
		animation: bulb 2.4s ease-in-out infinite;
		animation-delay: calc(var(--i) * -0.17s);
	}

	@keyframes bulb {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.3;
			box-shadow: none;
		}
	}

	.poster-strip {
		background: repeating-linear-gradient(
			115deg,
			var(--color-tie-red) 0 12px,
			var(--color-paper) 12px 24px,
			#1f3a6e 24px 36px,
			var(--color-paper) 36px 48px
		);
	}

	.poster-star {
		width: 2.5rem;
		height: 2.5rem;
		background: var(--color-explosion-yellow);
		filter: drop-shadow(2px 2px 0 var(--color-ink));
		clip-path: polygon(
			50% 0%,
			61% 35%,
			98% 35%,
			68% 57%,
			79% 91%,
			50% 70%,
			21% 91%,
			32% 57%,
			2% 35%,
			39% 35%
		);
	}

	@media (prefers-reduced-motion: reduce) {
		.live-dot,
		.status-lamp.live,
		.event::before,
		.bulb {
			animation: none;
		}
	}
</style>
