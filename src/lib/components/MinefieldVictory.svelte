<!--
	Minefield win screen (requirements Section 3): the surviving tankers sail past the sulking
	mascot, with a random line from the victory pool, the score, the times, and Play Again.
	A new best score or time adds confetti and a Share button.
-->
<script lang="ts" module>
	import { m } from '#lib/paraglide/messages.js';

	const VICTORY_LINES = [
		m.minefield_victory_1,
		m.minefield_victory_2,
		m.minefield_victory_3,
		m.minefield_victory_4
	];

	// Remembered across wins so the same line never appears twice in a row
	let lastLine = -1;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatTime } from '#lib/game/minefield/scoring.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import type { MinefieldResult } from '#lib/stores/minefieldGame.svelte.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
	import { spriteSrc } from '#lib/theme/sprites.js';
	import Confetti from './Confetti.svelte';
	import MinefieldLighthouse from './MinefieldLighthouse.svelte';
	import MinefieldMine from './MinefieldMine.svelte';
	import MinefieldScoreBreakdown from './MinefieldScoreBreakdown.svelte';
	import MinefieldSonarRings from './MinefieldSonarRings.svelte';
	import ResultCharacter from './ResultCharacter.svelte';
	import ShareButton from './ShareButton.svelte';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconSliders from '~icons/lucide/sliders-horizontal';

	let {
		open,
		result,
		tankers,
		modeName,
		drawBoard,
		onPlayAgain,
		onChangeDifficulty
	}: {
		open: boolean;
		result: MinefieldResult | null;
		/** Tankers that made it through */
		tankers: number;
		modeName: string;
		drawBoard?: ScoreCard['drawBoard'];
		onPlayAgain: () => void;
		onChangeDifficulty: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let line = $state(0);
	const uid = $props.id();
	const isNewBest = $derived(!!result && (result.isNewBestScore || result.isNewBestTime));

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			// Flavor text only, so it does not need the seeded game randomness
			line = Math.floor(Math.random() * VICTORY_LINES.length);
			if (line === lastLine) line = (line + 1) % VICTORY_LINES.length;
			lastLine = line;
			dialog.showModal();
			soundManager().play(isNewBest ? 'new-best' : 'chime-big');
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="minefield-victory-title"
	oncancel={(event) => event.preventDefault()}
>
	{#if result}
		<div
			class="sticker relative modal-box flex max-h-[92dvh] flex-col items-center gap-3 overflow-y-auto rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 text-center shadow-(--shadow-hard)"
			style:--tilt="1deg"
		>
			{#if isNewBest}
				<Confetti />
			{/if}

			<h2 id="minefield-victory-title" class="text-3xl font-bold">
				{m.minefield_victory_title()}
			</h2>

			<div class="flex w-full items-end gap-2">
				<ResultCharacter mode="minefield" outcome="won" class="w-20 sm:w-24" />
				<div
					data-playfield
					class="relative h-16 flex-1 overflow-hidden rounded-[10px_6px_12px_8px] border-3 border-ink bg-flag-blue"
					aria-hidden="true"
				>
					<!-- the harbor mouth behind the convoy: swell, a mine and the lighthouse -->
					<svg
						viewBox="0 0 320 64"
						preserveAspectRatio="xMidYMax slice"
						class="absolute inset-0 h-full w-full"
						aria-hidden="true"
						focusable="false"
					>
						<defs>
							<linearGradient id="{uid}-sea" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0" stop-color="var(--color-flag-blue)" />
								<stop offset="1" stop-color="var(--color-banner-slate)" />
							</linearGradient>
						</defs>
						<rect width="320" height="64" fill="url(#{uid}-sea)" />
						<path d="M0 16 H320" stroke="var(--color-ink)" stroke-width="2" opacity="0.4" />
						<path
							d="M0 16 Q20 8 40 16 T80 16 T120 16 T160 16 T200 16 T240 16 T280 16 T320 16"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="2"
							opacity="0.35"
						/>
						<path
							d="M0 34 Q16 28 32 34 T64 34 T96 34 T128 34 T160 34 T192 34 T224 34 T256 34 T288 34 T320 34"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="1.8"
							opacity="0.3"
						/>
						<path
							d="M0 50 Q20 44 40 50 T80 50 T120 50 T160 50 T200 50 T240 50 T280 50 T320 50"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="1.6"
							opacity="0.25"
						/>
						<path
							d="M0 62 Q18 56 36 62 T72 62 T108 62 T144 62 T180 62 T216 62 T252 62 T288 62 T320 62"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="1.4"
							opacity="0.2"
						/>
						<g transform="translate(160 42) scale(0.55)">
							<MinefieldSonarRings rings={2} />
						</g>
						<g transform="translate(92 34) scale(0.4)">
							<MinefieldMine chain={30} />
						</g>
						<g transform="translate(228 54) scale(0.45)">
							<MinefieldLighthouse />
						</g>
					</svg>
					{#each Array.from({ length: tankers }, (_, index) => index) as index (index)}
						<img
							src={spriteSrc('tanker')}
							alt=""
							class="sail absolute bottom-1 w-20"
							style:--delay="{index * 1.1}s"
							style:--rest="{8 + index * 30}%"
							draggable="false"
						/>
					{/each}
				</div>
			</div>

			<p class="leading-snug font-semibold">
				{VICTORY_LINES[line]({ characterName: CHARACTER_NAME[getLocale()] })}
			</p>

			<div class="flex flex-col items-center">
				<span class="text-sm font-bold uppercase">{m.gameover_final_score()}</span>
				<span class="pop-in font-display text-5xl font-bold text-tie-red tabular-nums">
					{result.score.total}
				</span>
				{#if result.isNewBestScore}
					<span
						class="pop-in mt-1 rotate-2 rounded-md border-2 border-ink bg-explosion-yellow px-2 font-bold"
					>
						{m.gameover_new_best()}
					</span>
				{/if}
			</div>

			<div class="flex flex-wrap justify-center gap-x-4 font-display font-bold tabular-nums">
				<span>{m.minefield_victory_time({ time: formatTime(result.seconds) })}</span>
				{#if result.bestTime !== null}
					<span>{m.minefield_best_time({ time: formatTime(result.bestTime) })}</span>
				{/if}
			</div>
			{#if result.isNewBestTime}
				<span
					class="pop-in -rotate-2 rounded-md border-2 border-ink bg-explosion-yellow px-2 font-bold"
				>
					{m.minefield_victory_new_best_time()}
				</span>
			{/if}

			<MinefieldScoreBreakdown score={result.score} />

			<div class="flex flex-wrap items-center justify-center gap-3">
				<button type="button" class="btn-chunky bg-tie-red text-lg" onclick={onPlayAgain}>
					<IconRotate class="size-5" aria-hidden="true" />
					{m.minefield_play_again()}
				</button>
				<button type="button" class="btn-chunky" onclick={onChangeDifficulty}>
					<IconSliders class="size-5" aria-hidden="true" />
					{m.minefield_change_difficulty()}
				</button>
				<a href={resolve('/')} class="btn-chunky">{m.gameover_home()}</a>
			</div>

			{#if isNewBest}
				<ShareButton {modeName} score={result.score.total} {drawBoard} />
			{/if}
		</div>
	{/if}
</dialog>

<style>
	.sail {
		animation: sail 6s linear var(--delay) infinite both;
	}

	@keyframes sail {
		from {
			left: -30%;
		}
		to {
			left: 110%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sail {
			animation: none;
			left: var(--rest);
		}
	}
</style>
