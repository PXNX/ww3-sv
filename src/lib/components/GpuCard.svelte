<!--
	A graphics card drawn in the game's sticker style: a board with a shroud, one fan per
	cooler, a golden PCIe edge and a bracket, plus the hue of its rarity and a glow for a
	mutation. `found={false}` turns it into a silhouette for the collection index.
-->
<script lang="ts">
	import {
		RARITY_SPECS,
		mutationById,
		type CardType,
		type MutationId
	} from '#lib/game/grove/cards.js';

	let {
		card,
		mutation = null,
		found = true,
		size = 120,
		class: className = ''
	}: {
		card: CardType;
		mutation?: MutationId | null;
		found?: boolean;
		/** Width in pixels */
		size?: number;
		class?: string;
	} = $props();

	const spec = $derived(RARITY_SPECS[card.rarity]);
	const mutationColor = $derived(mutation ? mutationById(mutation).color : null);
</script>

<div
	class="gpu-card {className}"
	class:dim={!found}
	style:width="{size}px"
	style:--shroud={card.shroud}
	style:--rarity={spec.color}
	style:--mut={mutationColor ?? 'transparent'}
	aria-hidden="true"
>
	<span class="bracket"></span>
	<span class="board">
		<span class="fans">
			{#each Array.from({ length: card.fans }, (_, i) => i) as i (i)}
				<span class="fan"><span class="hub"></span></span>
			{/each}
		</span>
		<span class="power"></span>
		<span class="fingers"></span>
		{#if mutation}
			<span class="mutation"></span>
		{/if}
		{#if !found}
			<span class="unknown">?</span>
		{/if}
	</span>
</div>

<style>
	.gpu-card {
		position: relative;
		display: flex;
		aspect-ratio: 2.6;
		align-items: stretch;
		filter: drop-shadow(2px 3px 0 var(--color-ink));
	}
	.board {
		position: relative;
		display: block;
		flex: 1;
		overflow: hidden;
		border: 2px solid var(--color-ink);
		border-radius: 4px 9px 9px 4px;
		background:
			linear-gradient(180deg, color-mix(in oklch, var(--shroud), white 25%), var(--shroud)),
			var(--shroud);
	}
	.bracket {
		width: 12%;
		border: 2px solid var(--color-ink);
		border-inline-end: none;
		border-radius: 4px 0 0 4px;
		background: linear-gradient(90deg, #b9c0c6, #e3e8ec 55%, #9aa3aa), #c9d0d6;
		position: relative;
	}
	.bracket::before,
	.bracket::after {
		content: '';
		position: absolute;
		inset-inline-start: 20%;
		width: 60%;
		height: 10%;
		border: 1.5px solid var(--color-ink);
		background: #2a2f36;
	}
	.bracket::before {
		top: 24%;
	}
	.bracket::after {
		top: 52%;
	}
	.fans {
		position: absolute;
		inset: 12% 8% 22%;
		display: flex;
		align-items: center;
		justify-content: space-evenly;
		gap: 6%;
	}
	.fan {
		position: relative;
		aspect-ratio: 1;
		height: 100%;
		border: 2px solid var(--color-ink);
		border-radius: 50%;
		background:
			radial-gradient(circle at 50% 50%, #1d1f22 0 16%, transparent 17%),
			repeating-conic-gradient(
				from 0deg,
				color-mix(in oklch, var(--shroud), black 45%) 0deg 26deg,
				color-mix(in oklch, var(--shroud), white 35%) 26deg 40deg
			);
	}
	.hub {
		position: absolute;
		inset: 38%;
		border: 2px solid var(--color-ink);
		border-radius: 50%;
		background: var(--rarity);
	}
	.power {
		position: absolute;
		top: 0;
		right: 14%;
		width: 18%;
		height: 9%;
		border: 2px solid var(--color-ink);
		border-top: none;
		border-radius: 0 0 3px 3px;
		background: #1d1f22;
	}
	.fingers {
		position: absolute;
		bottom: 0;
		left: 22%;
		width: 58%;
		height: 12%;
		border: 2px solid var(--color-ink);
		border-bottom: none;
		background: repeating-linear-gradient(90deg, #e8b13a 0 4px, #4a3a18 4px 7px);
	}
	.mutation {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow:
			inset 0 0 0 2px var(--mut),
			inset 0 0 18px 4px color-mix(in oklch, var(--mut), transparent 45%);
		animation: mutation-glow 1.6s ease-in-out infinite alternate;
	}
	@keyframes mutation-glow {
		from {
			opacity: 0.55;
		}
		to {
			opacity: 1;
		}
	}
	.unknown {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		font-family: var(--font-display, inherit);
		font-size: 1.6rem;
		font-weight: 900;
		color: var(--color-paper);
		text-shadow: 1px 1px 0 var(--color-ink);
	}
	.dim {
		filter: grayscale(1) brightness(0.55) drop-shadow(2px 3px 0 var(--color-ink));
	}
	.dim .board {
		background: #3a3a3a;
	}
	@media (prefers-reduced-motion: reduce) {
		.mutation {
			animation: none;
		}
	}
</style>
