<!--
	Hermit Hackers, stage 1 (breach): crack the access code. Each contract's lock is one cipher
	variant: plain, no repeats, forced repeats, a leaked byte, counted marks (classic Mastermind)
	or a dead key that never appears in the code. Marks are per slot unless the lock counts them:
	green is the right glyph in the right slot, amber the right glyph in the wrong slot.
	Keys: 1 to 8 type a glyph, Backspace deletes, Enter cracks (handled by the page).
-->
<script lang="ts">
	import { GLYPHS } from '#lib/game/hackers/config.js';
	import { countMarks, type BreachVariant, type Mark } from '#lib/game/hackers/mastermind.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { HackersGame } from '#lib/stores/hackersGame.svelte.js';
	import IconDelete from '~icons/lucide/delete';

	let { game }: { game: HackersGame } = $props();

	const MARK_CLASS: Record<Mark, string> = {
		hit: 'bg-[#39ff6a] text-[#021208]',
		near: 'bg-[#e8b923] text-[#021208]',
		miss: 'bg-[#0b2a14] text-[#39ff6a]/50'
	};
	const MARK_LABEL: Record<Mark, () => string> = {
		hit: m.hackers_mark_hit,
		near: m.hackers_mark_near,
		miss: m.hackers_mark_miss
	};
	const VARIANT_NAME: Record<BreachVariant, () => string> = {
		plain: m.hackers_breach_variant_plain,
		unique: m.hackers_breach_variant_unique,
		repeat: m.hackers_breach_variant_repeat,
		revealed: m.hackers_breach_variant_revealed,
		counts: m.hackers_breach_variant_counts,
		decoy: m.hackers_breach_variant_decoy
	};

	// 5 glyphs in one row, 6 in two even rows, 7 and 8 in rows of four
	const keypadColumns = $derived(game.symbols <= 5 ? game.symbols : game.symbols === 6 ? 3 : 4);
	const filled = $derived(game.input.length === game.codeLength);
	/** Classic Mastermind: the row only says how many marks, not where */
	const counted = $derived(game.breachVariant === 'counts');

	/** The attempts list scrolls on its own; it follows the newest row so the keypad never moves */
	function followNewest(node: HTMLElement, rows: number) {
		const down = () => node.scrollTo({ top: node.scrollHeight + rows });
		down();
		return { update: (next: number) => node.scrollTo({ top: node.scrollHeight + next }) };
	}
</script>

<div class="flex min-h-0 flex-1 flex-col gap-1.5">
	<div class="flex shrink-0 items-center gap-2 text-[11px] leading-none">
		<span
			class="rounded border border-(--hk-green-dim) px-1.5 py-0.5 font-bold tracking-wider uppercase"
		>
			{VARIANT_NAME[game.breachVariant]()}
		</span>
		{#if game.breachRevealed !== null && game.breachRevealedGlyph !== null}
			<span class="truncate opacity-80">
				{m.hackers_breach_revealed({
					slot: game.breachRevealed + 1,
					glyph: GLYPHS[game.breachRevealedGlyph]
				})}
			</span>
		{/if}
		<span class="ms-auto shrink-0 tabular-nums opacity-80">
			{m.hackers_breach_attempts({ count: game.attemptsLeft })}
		</span>
	</div>

	{#if game.contractNumber === 1 && game.guesses.length === 0}
		<p class="shrink-0 text-[11px] leading-snug opacity-70">{m.hackers_breach_hint()}</p>
	{/if}

	<ol
		class="flex min-h-[3rem] flex-1 flex-col gap-1 overflow-y-auto overscroll-contain [&>li:first-child]:mt-auto"
		aria-label={m.hackers_breach_history()}
		use:followNewest={game.guesses.length}
	>
		{#each game.guesses as guess, row (row)}
			{@const tally = countMarks(guess.marks)}
			<li class="flex shrink-0 items-center gap-1.5">
				{#each guess.symbols as symbol, i (i)}
					<span
						class="flex size-9 items-center justify-center rounded border text-base font-bold {counted
							? 'border-(--hk-green) bg-(--hk-green)/10'
							: MARK_CLASS[guess.marks[i]]}"
					>
						{GLYPHS[symbol]}
						{#if !counted}
							<span class="sr-only">{MARK_LABEL[guess.marks[i]]()}</span>
						{/if}
					</span>
				{/each}
				{#if counted}
					<span
						class="ms-1 flex items-center gap-1.5 text-xs font-bold"
						aria-label={m.hackers_breach_counts({ hits: tally.hits, nears: tally.nears })}
					>
						<span class="text-(--hk-green)">●{tally.hits}</span>
						<span class="text-(--hk-amber)">○{tally.nears}</span>
					</span>
				{/if}
			</li>
		{/each}
		<li class="flex shrink-0 items-center gap-1.5">
			{#each { length: game.codeLength }, i (i)}
				<span
					class="flex size-9 items-center justify-center rounded border border-dashed border-(--hk-green) text-base font-bold {game
						.input[i] !== undefined
						? 'bg-[#39ff6a]/15'
						: ''}"
				>
					{#if game.input[i] !== undefined}
						{GLYPHS[game.input[i]]}
					{:else if i === game.breachRevealed && game.breachRevealedGlyph !== null}
						<span class="opacity-40">{GLYPHS[game.breachRevealedGlyph]}</span>
					{:else if i === game.input.length}
						<span class="hk-cursor" aria-hidden="true"></span>
					{:else}
						_
					{/if}
				</span>
			{/each}
		</li>
	</ol>

	<div
		class="grid shrink-0 gap-1.5"
		style:grid-template-columns="repeat({keypadColumns}, minmax(0, 1fr))"
	>
		{#each GLYPHS.slice(0, game.symbols) as glyph, i (glyph)}
			<button
				type="button"
				class="hk-btn h-11 px-0 text-xl"
				aria-keyshortcuts={String(i + 1)}
				disabled={game.input.length >= game.codeLength}
				onclick={() => game.pushSymbol(i)}
			>
				{glyph}
			</button>
		{/each}
	</div>

	<div class="flex shrink-0 gap-1.5">
		<button
			type="button"
			class="hk-btn h-11 px-3"
			aria-label={m.hackers_breach_delete()}
			title={m.hackers_breach_delete()}
			disabled={game.input.length === 0}
			onclick={() => game.popSymbol()}
		>
			<IconDelete class="size-5" aria-hidden="true" />
		</button>
		<button
			type="button"
			class="hk-btn hk-btn-solid h-11 flex-1"
			disabled={!filled}
			onclick={() => game.submit()}
		>
			{m.hackers_breach_crack()}
		</button>
	</div>
</div>
