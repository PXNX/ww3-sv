<!--
	Sanctions Wordle (roadmap 3.16): a daily five-letter word puzzle with six guesses, themed on
	sanctions, energy, trade and bureaucracy. Every language has its own word list and its own
	daily word (the same for everyone on the same local day), the result and stats stay in local
	storage, and practice mode gives unlimited random words. There are no lives and no score: a
	puzzle ends after six guesses or when the word is found, and the result sheet shows the stats,
	a countdown to the next puzzle and a share button that sends coloured squares only.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import WordleBoard from '#lib/components/WordleBoard.svelte';
	import WordleKeyboard from '#lib/components/WordleKeyboard.svelte';
	import WordleResult from '#lib/components/WordleResult.svelte';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { formatCountdown } from '#lib/game/wordle/daily.js';
	import {
		MAX_GUESSES,
		inputLetters,
		wordleLocale,
		type WordleLocale
	} from '#lib/game/wordle/locales.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { WordleGame } from '#lib/stores/wordleGame.svelte.js';
	import IconCalendar from '~icons/lucide/calendar-days';
	import IconChart from '~icons/lucide/chart-column';
	import IconHelp from '~icons/lucide/circle-help';
	import IconDice from '~icons/lucide/dices';
	import { tutorialSteps } from './tutorial.js';

	const locale = wordleLocale(getLocale());
	const game = new WordleGame({ locale });
	const modeName = m.mode_wordle_name();
	const reducedMotion = prefersReducedMotion();

	// The letter rules of each language that is worth a line in the how-to-play screen
	const letterRules: Partial<Record<WordleLocale, () => string>> = {
		de: m.wordle_tutorial_letters_de,
		ru: m.wordle_tutorial_letters_ru,
		fa: m.wordle_tutorial_letters_fa,
		ar: m.wordle_tutorial_letters_ar,
		uk: m.wordle_tutorial_letters_uk
	};
	const letterRule = letterRules[locale];

	const NOTICE_MS = 1800;
	// The tiles of a guess flip one after the other; the sheet opens after the last one
	const REVEAL_MS = reducedMotion ? 300 : 5 * 190 + 800;

	let showTutorial = $state(false);
	let showResult = $state(false);

	onMount(() => {
		showTutorial = firstPlay('wordle');
		const timer = setInterval(() => game.tick(), 1000);
		const onVisible = () => {
			if (document.visibilityState === 'visible') game.tick();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	// The result sheet opens when a puzzle ends during play, once the last tile has turned over
	let seenFinishes = 0;
	$effect(() => {
		const finishes = game.finishes;
		if (finishes === seenFinishes) return;
		seenFinishes = finishes;
		const timer = setTimeout(() => (showResult = true), REVEAL_MS);
		return () => clearTimeout(timer);
	});

	// Notices fade away by themselves
	$effect(() => {
		const notice = game.notice;
		if (!notice) return;
		const timer = setTimeout(() => {
			if (game.notice?.id === notice.id) game.notice = null;
		}, NOTICE_MS);
		return () => clearTimeout(timer);
	});

	const noticeText = $derived.by(() => {
		switch (game.notice?.kind) {
			case 'short':
				return m.wordle_notice_short();
			case 'unknown':
				return m.wordle_notice_unknown();
			case 'newDay':
				return m.wordle_notice_new_day();
			default:
				return '';
		}
	});

	function onKeydown(event: KeyboardEvent) {
		if (showTutorial || showResult || event.isComposing) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		// Enter on a focused button or link belongs to that control
		const interactive = (event.target as HTMLElement | null)?.closest?.(
			'button, a, input, textarea, select, [role="button"]'
		);
		if (event.key === 'Enter') {
			if (interactive) return;
			event.preventDefault();
			game.submit();
		} else if (event.key === 'Backspace') {
			event.preventDefault();
			game.backspace();
		} else if (event.key.length === 1) {
			const letters = inputLetters(locale, event.key);
			if (letters.length > 0) {
				event.preventDefault();
				game.type(letters);
			}
		}
	}

	function openHelp() {
		showTutorial = true;
	}

	function startPractice() {
		game.startPractice();
		showResult = false;
	}

	function showDaily() {
		game.showDaily();
		showResult = false;
	}
</script>

<svelte:window onkeydown={onKeydown} />

<GameShell title={modeName} confirmLeave={false}>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.wordle_stats_button()}
			onclick={() => (showResult = true)}
		>
			<IconChart class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.wordle_stats_button()}</span>
		</button>
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.wordle_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.wordle_help_button()}</span>
		</button>
	{/snippet}

	<section class="mx-auto flex w-full max-w-xl flex-col gap-2 pb-2">
		<div class="grid grid-cols-2 gap-2" role="group" aria-label={m.wordle_tabs_label()}>
			<button
				type="button"
				class="btn-chunky justify-center px-2 py-1 text-sm {game.mode === 'daily'
					? 'bg-explosion-yellow'
					: 'bg-paper'}"
				aria-pressed={game.mode === 'daily'}
				data-tutorial="tab-daily"
				onclick={showDaily}
			>
				<IconCalendar class="size-4" aria-hidden="true" />
				{m.wordle_tab_daily()}
			</button>
			<button
				type="button"
				class="btn-chunky justify-center px-2 py-1 text-sm {game.mode === 'practice'
					? 'bg-explosion-yellow'
					: 'bg-paper'}"
				aria-pressed={game.mode === 'practice'}
				data-tutorial="tab-practice"
				onclick={() => game.mode !== 'practice' && startPractice()}
			>
				<IconDice class="size-4" aria-hidden="true" />
				{m.wordle_tab_practice()}
			</button>
		</div>

		<div
			data-tutorial="hud"
			class="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
		>
			{#if game.mode === 'daily'}
				<p dir="auto" class="tabular-nums">{m.wordle_hud_daily({ number: game.puzzleNumber })}</p>
				<p dir="auto" class="tabular-nums">
					{m.wordle_hud_guess({
						number: game.finished
							? game.guesses.length
							: Math.min(game.guesses.length + 1, MAX_GUESSES),
						max: MAX_GUESSES
					})}
				</p>
				<p dir="auto" class="tabular-nums">{m.wordle_hud_streak({ count: game.streak })}</p>
			{:else}
				<p dir="auto">{m.wordle_hud_practice()}</p>
				<p dir="auto" class="tabular-nums">
					{m.wordle_hud_guess({
						number: game.finished
							? game.guesses.length
							: Math.min(game.guesses.length + 1, MAX_GUESSES),
						max: MAX_GUESSES
					})}
				</p>
			{/if}
		</div>

		<p
			class="relative z-10 min-h-7 text-center font-display text-lg font-bold"
			role="status"
			aria-live="polite"
			dir="auto"
		>
			{#if game.notice}
				<span
					class="wordle-notice pop-in inline-block rounded-md border-2 border-ink bg-explosion-yellow px-2"
				>
					{noticeText}
				</span>
			{/if}
		</p>

		<!-- The sanctions office desk: a blotter with a coffee ring, tape, a pencil and a paper clip
		around the case-file board and the ink-pad keyboard -->
		<div
			data-playfield
			dir="ltr"
			class="wordle-desk relative flex flex-col gap-4"
			style:touch-action="none"
		>
			<div class="wordle-desk-props pointer-events-none absolute inset-0" aria-hidden="true">
				<span class="desk-coffee"></span>
				<span class="desk-tape desk-tape-a"></span>
				<span class="desk-tape desk-tape-b"></span>
				<span class="desk-clip"></span>
				<span class="desk-pencil"></span>
				<span class="desk-stamp"></span>
				<span class="desk-pin"></span>
			</div>
			<div data-tutorial="board" class="relative z-10">
				<WordleBoard {game} />
			</div>
			<div data-tutorial="keyboard" class="relative z-10">
				<WordleKeyboard
					{game}
					onletter={(letter) => game.type([letter])}
					onenter={() => game.submit()}
					ondelete={() => game.backspace()}
				/>
			</div>
		</div>

		{#if game.finished && !showResult}
			<div class="flex flex-col items-center gap-2 pt-1">
				{#if game.mode === 'daily'}
					<p class="text-sm font-bold" dir="auto">
						{m.wordle_next_puzzle()}
						<span class="font-display text-lg tabular-nums" dir="ltr">
							{formatCountdown(game.msLeft)}
						</span>
					</p>
				{/if}
				<div class="flex flex-wrap justify-center gap-2">
					<button type="button" class="btn-chunky bg-flag-blue" onclick={() => (showResult = true)}>
						{m.wordle_show_result()}
					</button>
					<button type="button" class="btn-chunky bg-khaki" onclick={startPractice}>
						<IconDice class="size-5" aria-hidden="true" />
						{game.mode === 'practice' ? m.wordle_practice_next() : m.wordle_practice_start()}
					</button>
				</div>
			</div>
		{/if}
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.wordle_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.wordle_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<WordleResult
		open={showResult}
		{game}
		onclose={() => (showResult = false)}
		onpractice={startPractice}
		ondaily={showDaily}
	/>
</GameShell>

<style>
	.wordle-notice {
		rotate: -1deg;
		box-shadow: 2px 2px 0 var(--color-ink);
	}

	/* The blotter under the board and keyboard, plus a stack of paper at the bottom edge */
	.wordle-desk {
		isolation: isolate;
	}

	.wordle-desk::before {
		content: '';
		position: absolute;
		inset: -0.65rem -0.4rem -0.55rem;
		z-index: -1;
		border: 3px solid color-mix(in oklab, var(--color-ink) 32%, transparent);
		border-radius: 20px 12px 18px 14px / 14px 18px 12px 20px;
		background:
			radial-gradient(
				ellipse at 18% 0%,
				color-mix(in oklab, var(--color-explosion-yellow) 20%, transparent),
				transparent 58%
			),
			linear-gradient(
				160deg,
				color-mix(in oklab, var(--color-sand) 78%, var(--color-paper)),
				color-mix(in oklab, var(--color-sand) 55%, var(--color-paper))
			);
		box-shadow: 3px 4px 0 color-mix(in oklab, var(--color-ink) 16%, transparent);
	}

	.wordle-desk::after {
		content: '';
		position: absolute;
		inset-inline: 1.6rem;
		bottom: -0.55rem;
		z-index: -1;
		height: 0.7rem;
		border: 2px solid color-mix(in oklab, var(--color-ink) 35%, transparent);
		border-radius: 3px 3px 6px 6px;
		background:
			linear-gradient(
				180deg,
				transparent 0 58%,
				color-mix(in oklab, var(--color-banner-slate) 55%, var(--color-paper)) 58%
			),
			repeating-linear-gradient(
				180deg,
				var(--color-paper) 0 2px,
				color-mix(in oklab, var(--color-ink) 18%, var(--color-paper)) 2px 3px
			);
		rotate: 0.4deg;
	}

	/* A faint coffee ring in the corner of the blotter */
	.desk-coffee {
		position: absolute;
		top: -1.1rem;
		left: -0.2rem;
		width: 4.2rem;
		height: 4.2rem;
		border: 5px solid color-mix(in oklab, #8a5a2b 28%, transparent);
		border-radius: 50%;
		box-shadow: inset 0 0 0 3px color-mix(in oklab, #8a5a2b 14%, transparent);
		rotate: -14deg;
		opacity: 0.6;
	}

	.desk-coffee::after {
		content: '';
		position: absolute;
		inset: 0.55rem;
		border: 2px dashed color-mix(in oklab, #8a5a2b 20%, transparent);
		border-top-color: transparent;
		border-radius: 50%;
		rotate: 35deg;
	}

	/* Two bits of tape holding the file down */
	.desk-tape {
		position: absolute;
		width: 3.6rem;
		height: 1.05rem;
		background: color-mix(in oklab, var(--color-explosion-yellow) 42%, transparent);
		border-inline: 2px dashed color-mix(in oklab, var(--color-ink) 20%, transparent);
		clip-path: polygon(0 10%, 5% 0, 100% 5%, 95% 95%, 3% 100%);
		opacity: 0.85;
	}

	.desk-tape-a {
		top: -1.25rem;
		right: 1.8rem;
		rotate: 9deg;
	}

	.desk-tape-b {
		bottom: 0.4rem;
		left: -0.2rem;
		rotate: -34deg;
	}

	/* A paper clip on the top edge of the board */
	.desk-clip {
		position: absolute;
		top: -1.35rem;
		right: 6.5rem;
		width: 0.95rem;
		height: 1.75rem;
		border: 3px solid color-mix(in oklab, var(--color-ink) 55%, transparent);
		border-radius: 999px;
		rotate: -20deg;
	}

	.desk-clip::before {
		content: '';
		position: absolute;
		inset: 3px 2px 4px;
		border: 2px solid color-mix(in oklab, var(--color-ink) 45%, transparent);
		border-bottom-color: transparent;
		border-radius: 999px;
	}

	/* A pencil resting in the gap between the board and the keyboard */
	.desk-pencil {
		position: absolute;
		top: 68%;
		right: -0.2rem;
		width: 5.6rem;
		height: 0.55rem;
		border: 2px solid var(--color-ink);
		border-radius: 2px;
		background: linear-gradient(
			90deg,
			var(--color-skin) 0 14%,
			#c9a36a 14% 18%,
			var(--color-explosion-yellow) 18% 100%
		);
		rotate: -24deg;
		box-shadow: 1px 2px 0 color-mix(in oklab, var(--color-ink) 25%, transparent);
	}

	.desk-pencil::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 10%;
		width: 2px;
		background: color-mix(in oklab, var(--color-ink) 35%, transparent);
	}

	.desk-pencil::after {
		content: '';
		position: absolute;
		top: -2px;
		right: -0.62rem;
		border-top: 0.28rem solid transparent;
		border-bottom: 0.28rem solid transparent;
		border-left: 0.62rem solid var(--color-ink);
	}

	/* A rubber stamp lying on the desk between the board and the keyboard */
	.desk-stamp {
		position: absolute;
		top: 68%;
		left: 0.3rem;
		width: 2.3rem;
		height: 1rem;
		border: 2px solid var(--color-ink);
		border-radius: 3px 3px 2px 2px;
		background: var(--color-tie-red);
		rotate: -8deg;
		box-shadow: 1px 2px 0 color-mix(in oklab, var(--color-ink) 25%, transparent);
	}

	.desk-stamp::before {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 100%;
		width: 0.7rem;
		height: 0.7rem;
		translate: -50% 0;
		border: 2px solid var(--color-ink);
		border-radius: 4px 4px 1px 1px;
		background: var(--color-explosion-yellow);
	}

	.desk-stamp::after {
		content: '';
		position: absolute;
		inset: auto 0.15rem -0.3rem;
		height: 0.3rem;
		border: 2px solid var(--color-ink);
		border-radius: 1px 1px 3px 3px;
		background: var(--color-sand);
	}

	/* A red push pin on the left edge */
	.desk-pin {
		position: absolute;
		top: 38%;
		left: -0.2rem;
		width: 0.8rem;
		height: 0.8rem;
		border: 2px solid var(--color-ink);
		border-radius: 50% 50% 45% 45%;
		background: radial-gradient(circle at 35% 30%, #ff8a8e, var(--color-tie-red) 60%);
		box-shadow: 2px 3px 0 color-mix(in oklab, var(--color-ink) 30%, transparent);
		rotate: -18deg;
	}
</style>
