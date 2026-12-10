<!--
	A short burst of confetti in the rally's colors, replayed whenever a move lands. Purely
	decorative: the pieces are aria-hidden and fade out after the animation; they are only rebuilt
	on the next trigger. Skipped entirely for reduced motion.
-->
<script lang="ts">
	import type { Side } from '#lib/game/sondage/board.js';
	import { rallyConfetti } from '#lib/game/sondage/visuals.js';

	let {
		trigger,
		side = null,
		reducedMotion = false,
		count = 18,
		spread = 1.1
	}: {
		/** Changes on every move: a new value replays the burst */
		trigger: number;
		side?: Side | null;
		reducedMotion?: boolean;
		/** How many pieces to throw */
		count?: number;
		/** How far they fly, as a factor of the base distance */
		spread?: number;
	} = $props();

	const pieces = $derived(
		trigger > 0 && !reducedMotion ? rallyConfetti(trigger, side, count, spread) : []
	);
</script>

{#if pieces.length > 0}
	{#key trigger}
		<div class="burst pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
			{#each pieces as piece, index (index)}
				<span
					class="piece"
					class:round={piece.round}
					style:--dx="{piece.dx}px"
					style:--dy="{piece.dy}px"
					style:--spin="{piece.spin}deg"
					style:--size="{piece.size}px"
					style:--delay="{piece.delay}ms"
					style:background={piece.color}
				></span>
			{/each}
		</div>
	{/key}
{/if}

<style>
	.piece {
		position: absolute;
		left: 50%;
		top: 52%;
		width: calc(var(--size) * 0.7);
		height: var(--size);
		border: 1.5px solid var(--color-ink);
		border-radius: 1px;
		opacity: 0;
		animation: rally-burst 780ms cubic-bezier(0.16, 0.8, 0.3, 1) forwards;
		animation-delay: var(--delay);
	}

	.round {
		width: var(--size);
		height: var(--size);
		border-radius: 999px;
	}

	@keyframes rally-burst {
		0% {
			opacity: 0;
			translate: -50% -50%;
			rotate: 0deg;
			scale: 0.4;
		}
		12% {
			opacity: 1;
		}
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: calc(-50% + var(--dx)) calc(-50% + var(--dy));
			rotate: var(--spin);
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			display: none;
		}
	}
</style>
