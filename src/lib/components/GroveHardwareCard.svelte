<!--
	One piece of Grove hardware in the sticker style: the same card silhouette for every kind,
	with what makes it that kind drawn inside - fans and a bracket on a GPU, a heat spreader on
	pins for a CPU, a chipped stick for RAM, a drive with a connector, a boxed PSU with a fan
	grille, a board with slots. `found={false}` turns it into a silhouette for the index.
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
	class="hw-card {className}"
	class:dim={!found}
	style:width="{size}px"
	style:--shroud={card.shroud}
	style:--rarity={spec.color}
	style:--mut={mutationColor ?? 'transparent'}
	dir="ltr"
	aria-hidden="true"
>
	<span class="body" class:gpu={card.kind === 'gpu'}>
		{#if card.kind === 'gpu'}
			<span class="bracket"></span>
			<span class="fans">
				{#each Array.from({ length: card.fans }, (_, i) => i) as i (i)}
					<span class="fan"><span class="hub"></span></span>
				{/each}
			</span>
			<span class="power"></span>
			<span class="fingers"></span>
		{:else if card.kind === 'cpu'}
			<span class="cpu-pins"></span>
			<span class="cpu-spreader"><span class="cpu-die"></span></span>
		{:else if card.kind === 'ram'}
			<span class="ram-chips">
				{#each Array.from({ length: 5 }, (_, i) => i) as i (i)}
					<span class="chip"></span>
				{/each}
			</span>
			<span class="ram-fingers"></span>
		{:else if card.kind === 'ssd'}
			<span class="ssd-label"></span>
			<span class="ssd-chips"><span></span><span></span></span>
			<span class="ssd-connector"></span>
		{:else if card.kind === 'psu'}
			<span class="psu-grille"><span class="psu-hub"></span></span>
			<span class="psu-socket"></span>
			<span class="psu-cables"></span>
		{:else}
			<span class="board-pcb">
				<span class="slot long"></span>
				<span class="slot short"></span>
				<span class="slot short second"></span>
				<span class="chipset"></span>
				<span class="board-trace"></span>
			</span>
		{/if}
		{#if mutation}
			<span class="mutation"></span>
		{/if}
		{#if !found}
			<span class="unknown">?</span>
		{/if}
	</span>
</div>

<style>
	.hw-card {
		position: relative;
		display: flex;
		aspect-ratio: 2.6;
		align-items: stretch;
		filter: drop-shadow(2px 3px 0 var(--color-ink));
	}
	.body {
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
	.body.gpu {
		border-radius: 4px 9px 9px 4px;
	}

	/* GPU */
	.bracket {
		position: absolute;
		inset-block: 12%;
		inset-inline-start: 0;
		width: 11%;
		border: 2px solid var(--color-ink);
		border-inline-start: none;
		border-radius: 0 3px 3px 0;
		background: linear-gradient(90deg, #b9c0c6, #e3e8ec 55%, #9aa3aa), #c9d0d6;
	}
	.fans {
		position: absolute;
		inset: 12% 8% 22% 15%;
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

	/* CPU: pins all around, a metal heat spreader over the die */
	.cpu-pins {
		position: absolute;
		inset: 14% 22%;
		background:
			repeating-linear-gradient(90deg, #e0b13c 0 1.5px, transparent 1.5px 4px) top / 100% 14%
				no-repeat,
			repeating-linear-gradient(90deg, #e0b13c 0 1.5px, transparent 1.5px 4px) bottom / 100% 14%
				no-repeat,
			repeating-linear-gradient(0deg, #e0b13c 0 1.5px, transparent 1.5px 4px) left / 14% 100%
				no-repeat,
			repeating-linear-gradient(0deg, #e0b13c 0 1.5px, transparent 1.5px 4px) right / 14% 100%
				no-repeat;
	}
	.cpu-spreader {
		position: absolute;
		inset: 20% 28%;
		display: grid;
		place-items: center;
		border: 2px solid var(--color-ink);
		border-radius: 2px;
		background: linear-gradient(135deg, #e8e8e8, #b8b8b8 60%, #d8d8d8);
		box-shadow: inset 0 0 0 2px #9a9a9a;
	}
	.cpu-die {
		width: 45%;
		height: 45%;
		border: 1.5px solid var(--color-ink);
		border-radius: 1px;
		background: color-mix(in oklch, var(--shroud), #7dd3fc 55%);
	}

	/* RAM: a long dark stick, chips on top, gold fingers below */
	.ram-chips {
		position: absolute;
		inset: 18% 10% auto;
		display: flex;
		justify-content: space-between;
	}
	.chip {
		width: 11%;
		aspect-ratio: 2.1;
		border: 1.5px solid var(--color-ink);
		background: #4a4f5a;
	}
	.ram-fingers {
		position: absolute;
		inset-inline: 8%;
		bottom: 0;
		height: 22%;
		border-inline: 2px solid var(--color-ink);
		background: repeating-linear-gradient(90deg, #e8b13a 0 3px, #4a3a18 3px 5px);
	}
	.ram-fingers::after {
		content: '';
		position: absolute;
		inset-block: 0;
		inset-inline-start: 46%;
		width: 5%;
		background: var(--color-ink);
	}

	/* SSD: a slab with a label, two chips and a toothed connector */
	.ssd-label {
		position: absolute;
		inset: 22% auto 22% 12%;
		width: 30%;
		border: 1.5px solid var(--color-ink);
		background: var(--color-paper);
	}
	.ssd-chips {
		position: absolute;
		inset: 28% 24% auto 50%;
		display: flex;
		gap: 10%;
	}
	.ssd-chips span {
		flex: 1;
		aspect-ratio: 1.5;
		border: 1.5px solid var(--color-ink);
		background: #4a4f5a;
	}
	.ssd-connector {
		position: absolute;
		inset-block: 18%;
		inset-inline-end: 0;
		width: 8%;
		border: 2px solid var(--color-ink);
		border-inline-end: none;
		background: repeating-linear-gradient(0deg, #e8b13a 0 3px, #4a3a18 3px 5px);
	}

	/* PSU: a boxed fan grille and cables out the side */
	.psu-grille {
		position: absolute;
		inset-block: 14%;
		inset-inline-start: 18%;
		aspect-ratio: 1;
		border: 2px solid var(--color-ink);
		border-radius: 50%;
		background: repeating-conic-gradient(#3a3f46 0 12deg, #5a5f66 12deg 24deg);
	}
	.psu-hub {
		position: absolute;
		inset: 34%;
		border: 2px solid var(--color-ink);
		border-radius: 50%;
		background: var(--rarity);
	}
	.psu-socket {
		position: absolute;
		top: 18%;
		right: 12%;
		width: 12%;
		height: 24%;
		border: 2px solid var(--color-ink);
		background: #1d1f22;
	}
	.psu-cables {
		position: absolute;
		inset-inline-end: 8%;
		bottom: 16%;
		width: 22%;
		height: 40%;
		border: 2px solid var(--color-ink);
		border-inline-end: none;
		border-radius: 8px 0 0 8px;
		background:
			linear-gradient(#e5484d, #e5484d) 20% 0 / 26% 100% no-repeat,
			linear-gradient(#ffce48, #ffce48) 55% 0 / 26% 100% no-repeat,
			linear-gradient(#111111, #111111) 90% 0 / 18% 100% no-repeat;
	}

	/* Board: a PCB with slots, the chipset and a trace */
	.board-pcb {
		position: absolute;
		inset: 10%;
		border: 2px solid var(--color-ink);
		border-radius: 2px;
		background:
			linear-gradient(135deg, rgba(255, 255, 255, 0.15), transparent 45%),
			color-mix(in oklch, var(--shroud), #2f5d3a 55%);
	}
	.slot {
		position: absolute;
		border: 1.5px solid var(--color-ink);
		background: #d8d8d0;
	}
	.slot.long {
		inset: 14% 36% auto 12%;
		height: 12%;
		background: repeating-linear-gradient(90deg, #e8b13a 0 2px, #4a3a18 2px 4px);
	}
	.slot.short {
		inset: 38% 12% auto auto;
		width: 10%;
		height: 34%;
	}
	.slot.short.second {
		inset-inline-end: 30%;
		height: 26%;
	}
	.chipset {
		position: absolute;
		inset: auto auto 18% 16%;
		width: 14%;
		aspect-ratio: 1;
		border: 2px solid var(--color-ink);
		background: var(--rarity);
	}
	.board-trace {
		position: absolute;
		inset: 62% 40% 16% 12%;
		border-bottom: 1.5px solid rgba(255, 255, 255, 0.5);
		border-left: 1.5px solid rgba(255, 255, 255, 0.5);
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
	.dim .body {
		background: #3a3a3a;
	}
	@media (prefers-reduced-motion: reduce) {
		.mutation {
			animation: none;
		}
	}
</style>
