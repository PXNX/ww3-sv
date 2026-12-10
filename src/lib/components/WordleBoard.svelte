<!--
	The guess grid of Sanctions Wordle, dressed as a sanctions case file: six rows of five tiles
	are stamped cards on a paper dossier, with a customs officer peeking over the top edge, a
	folder tab and punch holes behind them, and a rubber-stamp press animation when a guess is
	revealed. Every submitted tile carries a colour and a second cue that does not rely on colour
	(a symbol in the corner, stripes for "in the word", a plain muted look for "not in the word"),
	and is named for screen readers. The grid itself stays left-to-right; in Persian and Arabic
	each row is mirrored instead (see arrangeRow), so the first typed letter sits on the right and
	the row fills in reading order. When a puzzle ends, an approval (or embargo) stamp lands after
	the last tile has been pressed, and a win throws confetti.
-->
<script lang="ts">
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { officerMood, tileTilt } from '#lib/game/wordle/desk.js';
	import { MAX_GUESSES, arrangeRow } from '#lib/game/wordle/locales.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { WordleGame } from '#lib/stores/wordleGame.svelte.js';
	import Confetti from './Confetti.svelte';
	import WordleOfficer from './WordleOfficer.svelte';
	import IconCheck from '~icons/lucide/check';
	import IconCircle from '~icons/lucide/circle';
	import IconX from '~icons/lucide/x';

	let { game }: { game: WordleGame } = $props();

	const FLIP_STEP_MS = 190;
	const reduced = prefersReducedMotion();
	const typedCount = $derived([...game.current].length);

	function tileLabel(letter: string, mark: string | null): string {
		if (!letter) return m.wordle_tile_empty();
		if (mark === 'correct') return m.wordle_tile_correct({ letter });
		if (mark === 'present') return m.wordle_tile_present({ letter });
		if (mark === 'absent') return m.wordle_tile_absent({ letter });
		return letter;
	}

	const rows = $derived(
		game.rows.map((row) => ({
			kind: row.kind,
			// the index is the typing order, which also drives the reveal order of the press
			cells: arrangeRow(
				game.locale,
				row.cells.map((cell, index) => ({ ...cell, index }))
			)
		}))
	);

	const mood = $derived.by(() => {
		const marks = game.marks;
		return officerMood({
			won: game.won,
			lost: game.finished && !game.won,
			lastMarks: marks.length > 0 ? marks[marks.length - 1] : null
		});
	});

	// The verdict stamp only lands for a finish that happened during this visit (not for a saved,
	// already-finished puzzle), and only after the last tile of the row has been pressed.
	let celebrated = $state(0);
	$effect(() => {
		const finishes = game.finishes;
		if (finishes === 0) return;
		const timer = setTimeout(() => (celebrated = finishes), reduced ? 0 : 5 * FLIP_STEP_MS + 420);
		return () => clearTimeout(timer);
	});
	const verdict = $derived(
		game.finished && game.finishes > 0 && celebrated === game.finishes
			? game.won
				? 'won'
				: 'lost'
			: null
	);
</script>

<div class="wordle-scene relative mx-auto w-full max-w-[20.5rem]">
	<!-- The file folder under the sheet, with its tab sticking out at the top -->
	<div class="wordle-folder" aria-hidden="true">
		<span class="wordle-folder-tab"></span>
	</div>

	<!-- Standing on the top edge of the sheet; the header keeps the corner free for him -->
	<WordleOfficer
		{mood}
		pulse={game.guesses.length + game.shakes}
		class="absolute end-1 -top-7 z-20 h-12 w-12 drop-shadow-[1px_2px_0_rgba(17,17,17,0.25)]"
	/>

	<div class="wordle-sheet relative z-10" class:wordle-slam={verdict === 'won'}>
		<div class="wordle-sheet-head" aria-hidden="true">
			<span class="wordle-barcode"></span>
			<span class="wordle-punches"><i></i><i></i><i></i></span>
			<span class="wordle-fileline"></span>
		</div>

		<div
			role="grid"
			aria-label={m.wordle_board_label()}
			aria-rowcount={MAX_GUESSES}
			class="grid w-full gap-1.5"
		>
			{#each rows as row, rowIndex (rowIndex)}
				<!-- The shaking row is rebuilt on every rejected guess, which restarts its animation -->
				{#key rowIndex === game.shakeRow ? game.shakes : 0}
					<div
						role="row"
						aria-label={m.wordle_row_label({ number: rowIndex + 1 })}
						class="wordle-row grid grid-cols-5 gap-1.5"
						data-kind={row.kind}
						class:wordle-shake={rowIndex === game.shakeRow && game.shakes > 0}
					>
						{#each row.cells as cell (cell.index)}
							{@const tileState = cell.mark ?? (cell.letter ? 'typed' : 'empty')}
							<div
								role="gridcell"
								aria-label={tileLabel(cell.letter, cell.mark)}
								class="wordle-tile"
								class:wordle-press={rowIndex === game.revealRow}
								data-state={tileState}
								style:--tilt="{tileTilt(rowIndex, cell.index)}deg"
								style:--wordle-delay="{cell.index * FLIP_STEP_MS}ms"
							>
								<span class="wordle-letter" aria-hidden="true">{cell.letter}</span>
								{#if rowIndex === game.guesses.length && game.typing && cell.index === typedCount}
									<span class="wordle-caret" aria-hidden="true"></span>
								{/if}
								{#if cell.mark === 'correct'}
									<IconCheck class="wordle-badge" aria-hidden="true" />
								{:else if cell.mark === 'present'}
									<IconCircle class="wordle-badge" aria-hidden="true" />
								{:else if cell.mark === 'absent'}
									<IconX class="wordle-badge" aria-hidden="true" />
								{/if}
							</div>
						{/each}
					</div>
				{/key}
			{/each}
		</div>
	</div>

	{#if verdict}
		<!-- Decorative: the result sheet announces the outcome to screen readers -->
		<div
			class="wordle-verdict"
			data-verdict={verdict}
			style:--stamp-tilt={verdict === 'won' ? '-7deg' : '6deg'}
			aria-hidden="true"
		>
			{#if verdict === 'won'}
				<IconCheck class="size-[1.15em] shrink-0" stroke-width={4} />
				<span dir="auto">{m.wordle_result_won_title()}</span>
			{:else}
				<IconX class="size-[1.15em] shrink-0" stroke-width={4} />
				<span dir="auto">{m.wordle_result_lost_title()}</span>
			{/if}
		</div>
		{#if verdict === 'won'}
			<Confetti />
		{/if}
	{/if}
</div>

<style>
	.wordle-scene {
		isolation: isolate;
	}

	/* The folder is a rotated sheet of manila behind the case file, with a tab at the top */
	.wordle-folder {
		position: absolute;
		inset: -0.5rem -0.45rem -0.55rem;
		border: 3px solid var(--color-ink);
		border-radius: 16px 9px 14px 10px / 10px 14px 9px 16px;
		background:
			linear-gradient(180deg, rgb(255 255 255 / 0.2), transparent 45%),
			color-mix(in oklab, var(--color-mustard) 42%, var(--color-paper));
		rotate: -1.5deg;
		box-shadow: 2px 3px 0 color-mix(in oklab, var(--color-ink) 22%, transparent);
	}

	.wordle-folder::before {
		content: '';
		position: absolute;
		inset: 0.35rem -0.3rem -0.3rem 0.45rem;
		z-index: -1;
		border: 3px solid var(--color-ink);
		border-radius: 12px 8px 14px 7px / 8px 13px 7px 12px;
		background: color-mix(in oklab, var(--color-sand) 76%, var(--color-paper));
		rotate: 2.4deg;
	}

	.wordle-folder-tab {
		position: absolute;
		top: -0.85rem;
		inset-inline-start: 1.4rem;
		width: 4.6rem;
		height: 0.9rem;
		border: 3px solid var(--color-ink);
		border-bottom: 0;
		border-radius: 8px 8px 0 0;
		background: color-mix(in oklab, var(--color-mustard) 42%, var(--color-paper));
	}

	/* The sheet itself: a paper form with a red margin, a barcode and punch holes */
	.wordle-sheet {
		position: relative;
		z-index: 10;
		padding: 0.4rem 0.55rem 0.55rem;
		border: 3px solid var(--color-ink);
		border-radius: 13px 7px 12px 8px / 8px 12px 7px 13px;
		background-color: var(--color-paper);
		background-image:
			radial-gradient(
				circle at 1px 1px,
				color-mix(in oklab, var(--color-ink) 5%, transparent) 1px,
				transparent 1.25px
			),
			linear-gradient(180deg, rgb(255 255 255 / 0.12), transparent 50%);
		background-size:
			10px 10px,
			auto;
		box-shadow: var(--shadow-hard);
	}

	.wordle-sheet::before {
		content: '';
		position: absolute;
		inset-block: 0.4rem;
		inset-inline-start: 0.28rem;
		width: 2px;
		border-radius: 2px;
		background: color-mix(in oklab, var(--color-tie-red) 55%, transparent);
		opacity: 0.65;
		pointer-events: none;
	}

	.wordle-sheet-head {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		height: 1rem;
		margin-bottom: 0.35rem;
		padding-inline-start: 0.35rem;
		opacity: 0.6;
	}

	.wordle-barcode {
		width: 3.6rem;
		height: 0.55rem;
		background: repeating-linear-gradient(
			90deg,
			var(--color-ink) 0 2px,
			transparent 2px 4px,
			var(--color-ink) 4px 5px,
			transparent 5px 7px,
			var(--color-ink) 7px 10px,
			transparent 10px 11px
		);
	}

	.wordle-punches {
		display: flex;
		gap: 0.3rem;
	}

	.wordle-punches i {
		width: 0.42rem;
		height: 0.42rem;
		border: 2px solid color-mix(in oklab, var(--color-ink) 55%, transparent);
		border-radius: 50%;
		background: var(--color-sand);
		box-shadow: inset 1px 1px 0 color-mix(in oklab, var(--color-ink) 35%, transparent);
	}

	.wordle-fileline {
		flex: 1;
		height: 2px;
		margin-inline-end: 3.4rem;
		background: repeating-linear-gradient(
			90deg,
			color-mix(in oklab, var(--color-ink) 30%, transparent) 0 5px,
			transparent 5px 9px
		);
	}

	/* Tiles: embossed cards with a paper grain and a hand-stamped tilt */
	.wordle-tile {
		position: relative;
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		border: 3px solid var(--color-ink);
		border-radius: 10px 5px 9px 6px / 6px 9px 5px 10px;
		background: var(--color-paper);
		color: var(--color-ink);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: clamp(1.5rem, 8vw, 2.1rem);
		line-height: 1;
		rotate: var(--tilt, 0deg);
		box-shadow:
			2px 2px 0 var(--color-ink),
			inset 0 2px 0 color-mix(in oklab, var(--color-paper) 60%, white),
			inset 0 -3px 0 color-mix(in oklab, var(--color-ink) 12%, transparent);
	}

	.wordle-tile::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background-image: radial-gradient(
			circle at 1px 1px,
			color-mix(in oklab, var(--color-ink) 8%, transparent) 1px,
			transparent 1.3px
		);
		background-size: 7px 7px;
		opacity: 0.7;
		pointer-events: none;
	}

	.wordle-letter {
		position: relative;
		z-index: 1;
		text-shadow: 0 1px 0 color-mix(in oklab, var(--color-paper) 55%, transparent);
	}

	/* A blinking baseline in the next cell to type into */
	.wordle-caret {
		position: absolute;
		bottom: 0.32rem;
		left: 50%;
		width: 1.1rem;
		height: 3px;
		translate: -50% 0;
		border-radius: 2px;
		background: var(--color-ink);
		animation: wordle-caret 1.05s steps(1) infinite;
	}

	@keyframes wordle-caret {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0;
		}
	}

	.wordle-tile[data-state='empty'] {
		border-color: color-mix(in oklab, var(--color-ink) 38%, var(--color-paper));
		background: color-mix(in oklab, var(--color-paper) 72%, var(--color-sand));
		box-shadow: inset 0 2px 5px color-mix(in oklab, var(--color-ink) 13%, transparent);
	}

	.wordle-tile[data-state='empty']::before {
		opacity: 0.35;
	}

	.wordle-tile[data-state='typed'] {
		animation: wordle-pop 120ms ease-out;
		border-width: 4px;
		box-shadow:
			2px 2px 0 var(--color-ink),
			inset 0 2px 0 color-mix(in oklab, var(--color-paper) 60%, white),
			inset 0 -3px 0 color-mix(in oklab, var(--color-ink) 12%, transparent),
			0 0 0 3px color-mix(in oklab, var(--color-explosion-yellow) 25%, transparent);
	}

	/* Right letter, right place: green with a check mark */
	.wordle-tile[data-state='correct'] {
		--wordle-bg: var(--color-khaki);
		--wordle-fg: var(--color-ink);
		background: var(--wordle-bg);
	}

	/* In the word, wrong place: yellow with diagonal stripes and a ring */
	.wordle-tile[data-state='present'] {
		--wordle-bg: repeating-linear-gradient(
			135deg,
			var(--color-explosion-yellow) 0 7px,
			color-mix(in oklab, var(--color-explosion-yellow) 60%, var(--color-paper)) 7px 14px
		);
		--wordle-fg: var(--color-ink);
		background: var(--wordle-bg);
	}

	/* Not in the word: plain grey, no fill pattern, with a cross */
	.wordle-tile[data-state='absent'] {
		--wordle-bg: var(--color-sky);
		--wordle-fg: color-mix(in oklab, #111111 72%, var(--color-sky));
		background: var(--wordle-bg);
		color: var(--wordle-fg);
	}

	.wordle-tile[data-state='correct'],
	.wordle-tile[data-state='present'],
	.wordle-tile[data-state='absent'] {
		box-shadow:
			2px 2px 0 var(--color-ink),
			inset 0 0 0 2px color-mix(in oklab, var(--color-ink) 32%, transparent),
			inset 0 -3px 0 color-mix(in oklab, var(--color-ink) 18%, transparent);
	}

	:global(.wordle-badge) {
		position: absolute;
		top: 2px;
		inset-inline-end: 2px;
		z-index: 2;
		width: 0.8rem;
		height: 0.8rem;
		stroke-width: 3.5;
	}

	/* The stamp press: the tile lifts, slams down, and only then shows its ink */
	.wordle-press {
		animation: wordle-press 560ms cubic-bezier(0.3, 0.9, 0.4, 1.2) backwards;
		animation-delay: var(--wordle-delay, 0ms);
	}

	.wordle-press::after {
		content: '';
		position: absolute;
		inset: -5px;
		border: 3px solid color-mix(in oklab, var(--color-ink) 40%, transparent);
		border-radius: 14px 8px 12px 9px;
		opacity: 0;
		animation: wordle-thud 440ms ease-out backwards;
		animation-delay: calc(var(--wordle-delay, 0ms) + 150ms);
		pointer-events: none;
	}

	/* The corner symbol only pops in once the stamp has landed */
	.wordle-press :global(.wordle-badge) {
		animation: wordle-badge-in 160ms backwards;
		animation-delay: calc(var(--wordle-delay, 0ms) + 230ms);
	}

	.wordle-shake {
		animation: wordle-shake 380ms ease-in-out;
	}

	.wordle-slam {
		animation: wordle-slam 420ms 180ms ease-out both;
	}

	@keyframes wordle-pop {
		0% {
			scale: 0.88;
		}
		60% {
			scale: 1.08;
		}
		100% {
			scale: 1;
		}
	}

	@keyframes wordle-press {
		0% {
			translate: 0 -0.7rem;
			scale: 1.08;
			background: var(--color-paper);
			color: var(--color-ink);
			box-shadow: 0 12px 0 -4px color-mix(in oklab, var(--color-ink) 35%, transparent);
		}
		38% {
			translate: 0 0.15rem;
			scale: 0.94;
			background: var(--color-paper);
			color: var(--color-ink);
		}
		40% {
			background: var(--wordle-bg);
			color: var(--wordle-fg);
		}
		58% {
			translate: 0 -0.12rem;
			scale: 1.035;
		}
		78% {
			translate: 0 0.04rem;
			scale: 0.995;
		}
		100% {
			translate: 0 0;
			scale: 1;
			background: var(--wordle-bg);
			color: var(--wordle-fg);
		}
	}

	@keyframes wordle-thud {
		0%,
		30% {
			opacity: 0;
			scale: 1.2;
		}
		45% {
			opacity: 0.6;
			scale: 1;
		}
		100% {
			opacity: 0;
			scale: 1.45;
		}
	}

	@keyframes wordle-badge-in {
		from {
			opacity: 0;
			scale: 0.4;
		}
		to {
			opacity: 1;
			scale: 1;
		}
	}

	@keyframes wordle-shake {
		0%,
		100% {
			translate: 0 0;
		}
		20% {
			translate: -7px 0;
		}
		40% {
			translate: 7px 0;
		}
		60% {
			translate: -5px 0;
		}
		80% {
			translate: 5px 0;
		}
	}

	@keyframes wordle-slam {
		0% {
			translate: 0 0;
			rotate: 0deg;
		}
		20% {
			translate: -3px 2px;
			rotate: -0.4deg;
		}
		45% {
			translate: 2px -1px;
			rotate: 0.3deg;
		}
		70% {
			translate: -1px 1px;
			rotate: -0.1deg;
		}
		100% {
			translate: 0 0;
			rotate: 0deg;
		}
	}

	/* The verdict stamp: a double-ruled rubber stamp that slams onto the case file */
	.wordle-verdict {
		position: absolute;
		inset-inline: 0.6rem;
		top: 30%;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		padding: 0.35rem 0.55rem;
		border: 4px double currentColor;
		border-radius: 9px 4px 11px 5px / 5px 10px 4px 9px;
		outline: 2px solid currentColor;
		outline-offset: -8px;
		background: color-mix(in oklab, var(--color-paper) 74%, transparent);
		color: var(--color-tie-red);
		font-family: var(--font-display);
		font-weight: 800;
		font-size: clamp(0.95rem, 4.6vw, 1.3rem);
		line-height: 1.1;
		letter-spacing: 0.03em;
		text-align: center;
		text-transform: uppercase;
		rotate: var(--stamp-tilt, -7deg);
		box-shadow: 0 0 0 2px color-mix(in oklab, var(--color-paper) 60%, transparent);
		animation: wordle-stamp 500ms cubic-bezier(0.25, 1.2, 0.5, 1) both;
		pointer-events: none;
	}

	.wordle-verdict[data-verdict='lost'] {
		color: color-mix(in oklab, var(--color-tie-red) 55%, var(--color-ink));
		border-style: dashed;
	}

	@keyframes wordle-stamp {
		0% {
			opacity: 0;
			scale: 2.5;
			rotate: calc(var(--stamp-tilt, -7deg) - 12deg);
		}
		55% {
			opacity: 1;
			scale: 0.92;
			rotate: calc(var(--stamp-tilt, -7deg) + 2deg);
		}
		78% {
			scale: 1.04;
			rotate: calc(var(--stamp-tilt, -7deg) - 1deg);
		}
		100% {
			opacity: 1;
			scale: 1;
			rotate: var(--stamp-tilt, -7deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wordle-tile[data-state='typed'],
		.wordle-press,
		.wordle-press::after,
		.wordle-press :global(.wordle-badge),
		.wordle-shake,
		.wordle-slam,
		.wordle-verdict,
		.wordle-caret {
			animation: none;
		}

		.wordle-caret {
			opacity: 0.6;
		}
	}
</style>
