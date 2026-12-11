<!--
	The news chyron of Centrifuge Spin: the BREAKING lower third with the current fake headline,
	chips for the shake and siren scares, and a scrolling ticker at the bottom of the scene that
	repeats the neighbouring headlines. Everything here is a fake scare; the chyron never speaks
	for the dial. Reduced motion stops the entrance, the live dot and the ticker.
-->
<script lang="ts">
	import type { Scare } from '#lib/game/centrifuge/scares.js';
	import { m } from '#lib/paraglide/messages.js';
	import { bannerText } from './centrifugeText.js';

	let {
		banner = null,
		shake = null,
		siren = null,
		still = false
	}: {
		banner?: Scare | null;
		shake?: Scare | null;
		siren?: Scare | null;
		still?: boolean;
	} = $props();

	/** The current headline and its two neighbours, so the ticker keeps moving when nothing changes */
	const ticker = $derived(
		banner
			? [banner.variant, banner.variant + 1, banner.variant + 2]
					.map((variant) => bannerText(variant))
					.join('   •   ')
			: ''
	);
</script>

<div class="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-1 p-2">
	{#if banner}
		{#key banner.id}
			<div
				class="chyron flex items-stretch overflow-hidden rounded-[6px_3px_8px_4px] border-3 border-ink bg-paper shadow-[2px_2px_0_var(--color-ink)]"
				class:chyron-still={still}
			>
				<span
					dir="auto"
					class="flex shrink-0 items-center gap-1.5 bg-tie-red px-2 font-display text-xs font-bold tracking-wide text-paper uppercase"
				>
					<span class="live-dot" class:live-dot-still={still}></span>
					{m.centrifuge_breaking()}
				</span>
				<span dir="auto" class="px-2 py-1 text-xs leading-tight font-bold sm:text-sm">
					{bannerText(banner.variant)}
				</span>
			</div>
		{/key}
	{/if}
	<div class="flex flex-wrap items-start gap-1">
		{#if shake}
			<span dir="auto" class="chip bg-explosion-yellow">{m.centrifuge_scare_shake()}</span>
		{/if}
		{#if siren}
			<span dir="auto" class="chip bg-tie-red text-paper">{m.centrifuge_scare_siren()}</span>
		{/if}
	</div>
</div>

{#if banner}
	<div
		class="ticker pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-stretch overflow-hidden border-t-3 border-ink bg-paper"
		aria-hidden="true"
	>
		<span
			class="flex shrink-0 items-center bg-tie-red px-2 font-display text-[10px] font-bold tracking-wide text-paper uppercase"
		>
			{m.centrifuge_breaking()}
		</span>
		<div class="ticker-track min-w-0 flex-1 overflow-hidden py-0.5" class:ticker-still={still}>
			<div
				class="ticker-move flex w-max gap-6 font-display text-[11px] font-bold whitespace-nowrap"
			>
				<span dir="auto">{ticker}</span>
				<span dir="auto">{ticker}</span>
			</div>
		</div>
	</div>
{/if}

<style>
	.chyron {
		animation: chyron-in 260ms ease-out;
	}

	.chyron-still {
		animation: none;
	}

	.live-dot {
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 999px;
		background: var(--color-paper);
		animation: live-blink 1.1s steps(2, jump-none) infinite;
	}

	.live-dot-still {
		animation: none;
	}

	.chip {
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		padding: 0 0.6rem;
		font-family: var(--font-display);
		font-size: 0.72rem;
		font-weight: 700;
		line-height: 1.5;
	}

	.ticker-move {
		animation: ticker 18s linear infinite;
		animation-play-state: var(--play, running);
	}

	.ticker-still .ticker-move {
		animation: none;
	}

	@keyframes chyron-in {
		from {
			transform: translateY(-120%);
		}
		to {
			transform: translateY(0);
		}
	}

	@keyframes live-blink {
		from {
			opacity: 1;
		}
		to {
			opacity: 0.2;
		}
	}

	@keyframes ticker {
		to {
			transform: translateX(-50%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.chyron,
		.live-dot,
		.ticker-move {
			animation: none;
		}
	}
</style>
