<!--
	On-screen keyboard of Sanctions Wordle, laid out for the language of the page (QWERTY, QWERTZ,
	the Russian and Ukrainian JCUKEN layouts, and the Persian and Arabic layouts). It sits in a dark
	ink pad like a rack of rubber stamps: each key is an inked block with an engraved letter, and
	each key shows what its letter has been so far in the same two ways as the tiles: colour and a
	corner symbol. In Persian and Arabic the rows read from right to left, so the first key of a row
	is on the right.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		KEYBOARDS,
		NARROW_KEYBOARD_MAX_KEYS,
		arrangeRow,
		narrowKeyboardRows
	} from '#lib/game/wordle/locales.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { WordleGame } from '#lib/stores/wordleGame.svelte.js';
	import IconCheck from '~icons/lucide/check';
	import IconCircle from '~icons/lucide/circle';
	import IconDelete from '~icons/lucide/delete';
	import IconCornerDownLeft from '~icons/lucide/corner-down-left';
	import IconX from '~icons/lucide/x';

	let {
		game,
		onletter,
		onenter,
		ondelete
	}: {
		game: WordleGame;
		onletter: (letter: string) => void;
		onenter: () => void;
		ondelete: () => void;
	} = $props();

	type KeySpec = { kind: 'letter'; letter: string } | { kind: 'enter' } | { kind: 'delete' };

	let narrow = $state(false);
	onMount(() => {
		const query = window.matchMedia('(max-width: 639px)');
		const update = () => {
			narrow = query.matches;
		};
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	// Wide keyboards keep the three familiar rows; phones balance the letters into up to 8-key
	// rows and put Enter/Delete in a final row (or at the ends of a short last letter row). The
	// whole row is mirrored for right-to-left locales.
	const rows = $derived.by((): KeySpec[][] => {
		const letterRows = narrow ? narrowKeyboardRows(game.locale) : KEYBOARDS[game.locale];
		const rows: KeySpec[][] = letterRows.map((letters) =>
			letters.map((letter) => ({ kind: 'letter', letter }))
		);
		const last = rows[rows.length - 1]!;
		if (!narrow) {
			rows[rows.length - 1] = [{ kind: 'enter' }, ...last, { kind: 'delete' }];
		} else if (last.length + 2 <= NARROW_KEYBOARD_MAX_KEYS) {
			rows[rows.length - 1] = [{ kind: 'enter' }, ...last, { kind: 'delete' }];
		} else {
			rows.push([{ kind: 'enter' }, { kind: 'delete' }]);
		}
		return rows.map((row) => arrangeRow(game.locale, row));
	});
	const states = $derived(game.keys);

	function keyLabel(letter: string): string {
		const state = states.get(letter);
		if (state === 'correct') return m.wordle_tile_correct({ letter });
		if (state === 'present') return m.wordle_tile_present({ letter });
		if (state === 'absent') return m.wordle_tile_absent({ letter });
		return letter;
	}

	// A tap leaves no focus on the key, so the Enter key of a physical keyboard still sends the guess
	function release(event: MouseEvent) {
		if (event.detail > 0) (event.currentTarget as HTMLElement).blur();
	}
</script>

<div
	class="wordle-inkpad relative mx-auto w-full max-w-xl rounded-[14px_8px_16px_10px] border-3 border-ink p-1.5 shadow-[3px_3px_0_var(--color-ink)] sm:p-2.5"
	role="group"
	aria-label={m.wordle_keyboard_label()}
>
	<span class="wordle-inkpad-felt" aria-hidden="true"></span>
	<span class="wordle-inkpad-smudge wordle-inkpad-smudge-a" aria-hidden="true"></span>
	<span class="wordle-inkpad-smudge wordle-inkpad-smudge-b" aria-hidden="true"></span>

	<div class="relative z-10 flex flex-col gap-1.5">
		{#each rows as row, rowIndex (rowIndex)}
			<div class="flex justify-center gap-1 sm:gap-1.5">
				{#each row as key, keyIndex (key.kind === 'letter' ? key.letter : key.kind)}
					{#if key.kind === 'letter'}
						{@const keyState = states.get(key.letter) ?? 'unused'}
						<button
							type="button"
							class="wordle-key"
							data-state={keyState}
							data-wordle-key
							style:--key-tilt="{(((rowIndex * 3 + keyIndex) % 5) - 2) * 0.22}deg"
							aria-label={keyLabel(key.letter)}
							disabled={!game.typing}
							onclick={(event) => {
								release(event);
								onletter(key.letter);
							}}
						>
							<span class="wordle-key-letter" aria-hidden="true">{key.letter}</span>
							{#if keyState === 'correct'}
								<IconCheck class="wordle-key-badge" aria-hidden="true" />
							{:else if keyState === 'present'}
								<IconCircle class="wordle-key-badge" aria-hidden="true" />
							{:else if keyState === 'absent'}
								<IconX class="wordle-key-badge" aria-hidden="true" />
							{/if}
						</button>
					{:else if key.kind === 'enter'}
						<button
							type="button"
							class="wordle-key wordle-key-wide"
							data-wordle-key
							aria-label={m.wordle_key_enter()}
							disabled={!game.typing}
							onclick={(event) => {
								release(event);
								onenter();
							}}
						>
							<IconCornerDownLeft class="size-5 rtl:-scale-x-100" aria-hidden="true" />
							<span class="hidden text-xs sm:inline">{m.wordle_key_enter()}</span>
						</button>
					{:else}
						<button
							type="button"
							class="wordle-key wordle-key-wide"
							data-wordle-key
							aria-label={m.wordle_key_delete()}
							disabled={!game.typing}
							onclick={(event) => {
								release(event);
								ondelete();
							}}
						>
							<IconDelete class="size-5 rtl:-scale-x-100" aria-hidden="true" />
						</button>
					{/if}
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	/* The pad: near-black felt with a red ink sheen, whatever the page theme */
	.wordle-inkpad {
		background-color: var(--color-stage);
		background-image:
			radial-gradient(ellipse at 25% 0%, rgb(229 72 77 / 0.22), transparent 55%),
			radial-gradient(ellipse at 82% 100%, rgb(245 200 58 / 0.08), transparent 60%);
		box-shadow:
			3px 3px 0 var(--color-ink),
			inset 0 2px 0 rgb(255 255 255 / 0.06),
			inset 0 -6px 14px rgb(0 0 0 / 0.45);
	}

	.wordle-inkpad-felt {
		position: absolute;
		inset: 0.28rem;
		border-radius: 10px 5px 9px 6px / 6px 9px 5px 10px;
		background-image: radial-gradient(
			circle at 1px 1px,
			rgb(255 255 255 / 0.045) 1px,
			transparent 1.2px
		);
		background-size: 5px 5px;
		box-shadow: inset 0 0 16px rgb(0 0 0 / 0.55);
		pointer-events: none;
	}

	.wordle-inkpad-smudge {
		position: absolute;
		width: 3.5rem;
		height: 1.1rem;
		border-radius: 50%;
		background: radial-gradient(ellipse, rgb(229 72 77 / 0.5), transparent 70%);
		filter: blur(1px);
		pointer-events: none;
	}

	.wordle-inkpad-smudge-a {
		top: 0.2rem;
		left: 1.2rem;
		rotate: -8deg;
	}

	.wordle-inkpad-smudge-b {
		bottom: 0.15rem;
		right: 2rem;
		rotate: 6deg;
		opacity: 0.7;
	}

	/* Keys: rubber stamp blocks with an engraved face and a hard bottom edge */
	.wordle-key {
		position: relative;
		display: grid;
		place-items: center;
		flex: 1 1 0;
		min-width: 2rem;
		height: 3rem;
		padding: 0;
		border: 3px solid var(--color-ink);
		border-radius: 8px 4px 7px 5px / 5px 7px 4px 8px;
		background: var(--color-paper);
		color: var(--color-ink);
		font-family: var(--font-display);
		font-size: clamp(0.9rem, 3.6vw, 1.15rem);
		font-weight: 700;
		line-height: 1;
		rotate: var(--key-tilt, 0deg);
		box-shadow:
			0 3px 0 var(--color-ink),
			inset 0 2px 0 color-mix(in oklab, var(--color-paper) 55%, white),
			inset 0 -2px 0 color-mix(in oklab, var(--color-ink) 14%, transparent);
		cursor: pointer;
		touch-action: manipulation;
		transition:
			translate 120ms ease-out,
			box-shadow 120ms ease-out;
	}

	.wordle-key:hover:not(:disabled) {
		translate: 0 -1px;
		box-shadow:
			0 4px 0 var(--color-ink),
			inset 0 2px 0 color-mix(in oklab, var(--color-paper) 55%, white),
			inset 0 -2px 0 color-mix(in oklab, var(--color-ink) 14%, transparent);
	}

	.wordle-key:active:not(:disabled) {
		translate: 0 2px;
		box-shadow:
			0 1px 0 var(--color-ink),
			inset 0 2px 0 color-mix(in oklab, var(--color-ink) 14%, transparent);
	}

	.wordle-key:focus-visible {
		outline: 3px dashed var(--color-tie-red);
		outline-offset: 2px;
	}

	.wordle-key:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.wordle-key-letter {
		text-shadow: 0 1px 0 color-mix(in oklab, var(--color-paper) 60%, transparent);
	}

	.wordle-key-wide {
		flex: 1.5 1 0;
		grid-auto-flow: column;
		gap: 0.25rem;
		border-radius: 6px 10px 5px 9px / 9px 5px 10px 6px;
		background: var(--color-sand);
	}

	.wordle-key[data-state='correct'] {
		background: var(--color-khaki);
	}

	.wordle-key[data-state='present'] {
		background: repeating-linear-gradient(
			135deg,
			var(--color-explosion-yellow) 0 6px,
			color-mix(in oklab, var(--color-explosion-yellow) 60%, var(--color-paper)) 6px 12px
		);
	}

	.wordle-key[data-state='absent'] {
		background: var(--color-sky);
		color: color-mix(in oklab, #111111 72%, var(--color-sky));
	}

	:global(.wordle-key-badge) {
		position: absolute;
		top: 1px;
		inset-inline-end: 1px;
		width: 0.6rem;
		height: 0.6rem;
		stroke-width: 4;
	}

	@media (prefers-reduced-motion: reduce) {
		.wordle-key {
			transition: none;
		}

		.wordle-key:hover:not(:disabled),
		.wordle-key:active:not(:disabled) {
			translate: none;
		}
	}
</style>
