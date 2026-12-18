<!--
	The procurement ledger: a ruled receipt from the ministry with the budget balance, the
	income ticker and what the night has spent so far, stamped and filed. The balance is the only
	figure read out; the ticker and the ink bar are drawn for the eye. Numbers and icons only, so
	nothing new needs translating.
-->
<script lang="ts">
	import { BUDGET_PER_SECOND } from '#lib/game/droneworks/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import IconArrowDown from '~icons/lucide/arrow-down';
	import IconArrowUp from '~icons/lucide/arrow-up';
	import IconCheck from '~icons/lucide/check';
	import IconCoins from '~icons/lucide/coins';

	let { credits, spent }: { credits: number; spent: number } = $props();

	const balance = $derived(Math.floor(credits));
	/** How much of the night's budget has already gone, for the ink bar */
	const spentShare = $derived(
		spent <= 0 ? 0 : Math.max(0.04, Math.min(1, spent / (spent + Math.max(1, credits))))
	);

	const PAPER_LINES =
		'repeating-linear-gradient(90deg, transparent 0 5px, var(--color-paper) 5px 6px)';
</script>

<div
	class="ledger relative overflow-hidden rounded-[10px_6px_12px_8px] border-3 border-ink bg-paper px-2.5 pt-1.5 pb-2 shadow-[3px_3px_0_var(--color-ink)]"
>
	<div class="relative flex items-center justify-between gap-2">
		<p class="flex items-center gap-1.5 font-display text-lg leading-none font-bold tabular-nums">
			<span class="sr-only">{m.droneworks_credits({ value: balance })}</span>
			<span
				class="coin inline-flex size-5 items-center justify-center rounded-full border-2 border-ink bg-explosion-yellow"
				aria-hidden="true"
			>
				<IconCoins class="size-3" />
			</span>
			<span aria-hidden="true">{balance}</span>
		</p>
		<span
			class="flex size-7 rotate-[-9deg] items-center justify-center rounded-full border-2 border-tie-red text-tie-red opacity-75"
			aria-hidden="true"
		>
			<IconCheck class="size-4" />
		</span>
	</div>
	<div class="relative mt-1 flex items-center gap-2">
		<span
			class="flex items-center gap-1.5 text-[0.68rem] leading-none font-bold tabular-nums"
			aria-hidden="true"
		>
			<span class="flex items-center gap-0.5 text-[#6f8d4b]">
				<IconArrowUp class="size-3" />{BUDGET_PER_SECOND.toFixed(1)}
			</span>
			{#if spent > 0}
				<span class="flex items-center gap-0.5 opacity-70">
					<IconArrowDown class="size-3" />{Math.floor(spent)}
				</span>
			{/if}
		</span>
		<div
			class="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full border border-ink bg-sand"
			aria-hidden="true"
		>
			<div
				class="h-full w-full origin-left bg-tie-red"
				style:transform="scaleX({spentShare})"
			></div>
			<div class="absolute inset-0 opacity-25" style:background-image={PAPER_LINES}></div>
		</div>
	</div>
</div>

<style>
	.ledger {
		background-image: repeating-linear-gradient(
			0deg,
			transparent 0 13px,
			color-mix(in srgb, var(--color-ink) 7%, transparent) 13px 14px
		);
	}

	.coin {
		box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--color-ink) 22%, transparent);
	}
</style>
