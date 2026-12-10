<!--
	The "Elections: Result" screen: a studio television set with the map as its broadcast picture.
	It first shows the board as it stood when the election was called; then, as the count comes in,
	every département swings to the winner in a wave from west to east (at once for reduced
	motion), the tiles pop as they are counted and confetti falls in the winner's colors. Left to
	right in every language.
-->
<script lang="ts">
	import { SIDE_COLOR } from '#lib/game/sondage/board.js';
	import type { Side } from '#lib/game/sondage/board.js';
	import type { CellView } from '#lib/stores/sondageGame.svelte.js';
	import SondageRallyBurst from './SondageRallyBurst.svelte';

	let {
		cells,
		cols,
		order,
		winner,
		active,
		reducedMotion = false,
		label
	}: {
		/** The board when the election was called */
		cells: readonly CellView[];
		cols: number;
		/** Tile indexes in swing order, see swingOrder() */
		order: readonly number[];
		winner: Side;
		/** True while the result is on screen: the swing starts when it turns true */
		active: boolean;
		reducedMotion?: boolean;
		label: string;
	} = $props();

	let swung = $state(false);

	$effect(() => {
		if (!active) {
			swung = false;
			return;
		}
		const timer = setTimeout(() => (swung = true), reducedMotion ? 0 : 700);
		return () => clearTimeout(timer);
	});

	/** Position of each tile in the wave */
	const rank = $derived(new Map(order.map((tile, position) => [tile, position])));
</script>

<div class="tv relative mx-auto w-full max-w-64 pt-4">
	<svg
		class="absolute inset-x-0 top-0 mx-auto h-4 w-20 text-ink"
		viewBox="0 0 80 18"
		fill="none"
		aria-hidden="true"
	>
		<path
			d="M22 18 L38 4 M58 18 L42 4"
			stroke="currentColor"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<circle cx="38" cy="4" r="2.5" fill="currentColor" />
		<circle cx="42" cy="4" r="2.5" fill="currentColor" />
	</svg>

	<div
		class="screen relative overflow-hidden rounded-[14px_9px_16px_10px] border-3 border-ink bg-stage p-2 shadow-[4px_4px_0_var(--color-ink)]"
	>
		<span class="scanlines absolute inset-0" aria-hidden="true"></span>
		<span class="absolute inset-0 glass" aria-hidden="true"></span>

		<!-- Test card strip and the tally lamp of the studio -->
		<div class="relative flex items-center justify-between gap-1 pb-1" aria-hidden="true">
			<span class="flex items-center gap-0.5">
				<span class="h-1 w-3 rounded-full bg-tie-red"></span>
				<span class="h-1 w-2 rounded-full bg-explosion-yellow"></span>
				<span class="h-1 w-4 rounded-full bg-[#4fa8d8]"></span>
			</span>
			<span class="live-lamp size-1.5 rounded-full bg-tie-red"></span>
		</div>

		<div
			class="map relative grid gap-0.5"
			class:won={swung}
			style:grid-template-columns="repeat({cols}, minmax(0, 1fr))"
			style:--winner={SIDE_COLOR[winner]}
			role="img"
			aria-label={label}
			data-playfield
		>
			{#each cells as cell, index (index)}
				{#if cell.name === null}
					<div aria-hidden="true"></div>
				{:else}
					<div
						class="tv-tile relative aspect-square overflow-hidden rounded-[2px] border border-ink/70"
						class:counted={swung}
						style:background={SIDE_COLOR[swung ? winner : (cell.owner ?? 'free')]}
						style:transition={reducedMotion ? 'none' : 'background-color 350ms ease'}
						style:transition-delay="{reducedMotion ? 0 : (rank.get(index) ?? 0) * 22}ms"
						style:--rank={rank.get(index) ?? 0}
					>
						<span class="tile-shine absolute inset-0" aria-hidden="true"></span>
					</div>
				{/if}
			{/each}
		</div>

		<!-- Lower third: a broadcast strip in the winner's color -->
		<div class="relative mt-1.5 flex items-center gap-1" aria-hidden="true">
			<span class="h-1 flex-1 rounded-full bg-white/15"></span>
			<span class="h-1 w-6 rounded-full" style:background={SIDE_COLOR[winner]}></span>
		</div>

		<SondageRallyBurst trigger={swung ? 1 : 0} side={winner} {reducedMotion} />
	</div>

	<!-- Television feet -->
	<span
		class="absolute -bottom-1 left-5 h-2 w-3 rounded-b-[3px] border-2 border-ink bg-banner-slate"
		aria-hidden="true"
	></span>
	<span
		class="absolute right-5 -bottom-1 h-2 w-3 rounded-b-[3px] border-2 border-ink bg-banner-slate"
		aria-hidden="true"
	></span>
</div>

<style>
	.scanlines {
		background: repeating-linear-gradient(
			180deg,
			rgb(255 255 255 / 0.05) 0 1px,
			transparent 1px 3px
		);
		mix-blend-mode: screen;
	}

	.glass {
		background: linear-gradient(
			155deg,
			rgb(255 255 255 / 0.22) 0%,
			rgb(255 255 255 / 0.04) 28%,
			transparent 42%
		);
		border-radius: inherit;
	}

	.live-lamp {
		animation: tally 1.4s ease-in-out infinite;
	}

	@keyframes tally {
		0%,
		100% {
			opacity: 1;
			box-shadow: 0 0 6px #e5484d;
		}
		50% {
			opacity: 0.35;
			box-shadow: none;
		}
	}

	.map {
		transition: filter 400ms ease;
	}

	.map.won {
		filter: drop-shadow(0 0 7px var(--winner));
	}

	.tv-tile {
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}

	.tv-tile.counted {
		animation: tally-pop 480ms var(--ease-spring) both;
		animation-delay: calc(var(--rank) * 22ms);
	}

	.tile-shine {
		background: linear-gradient(180deg, rgb(255 255 255 / 0.25), transparent 60%);
	}

	@keyframes tally-pop {
		0% {
			scale: 1;
			filter: brightness(1);
		}
		45% {
			scale: 1.22;
			filter: brightness(1.9);
		}
		100% {
			scale: 1;
			filter: brightness(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.live-lamp,
		.tv-tile.counted {
			animation: none;
		}

		.map {
			transition: none;
		}
	}
</style>
