<!--
	A string of maple leaves and little lights, sagging along the top of a room. Purely decorative:
	the parent SVG hides it from screen readers, and the sway stops under reduced motion.
-->
<script lang="ts">
	import MapleLeaf from './MapleLeaf.svelte';

	let { class: className = '' }: { class?: string } = $props();

	/** Hand-placed along the sagging string, alternating autumn colours */
	const LEAVES = [
		{ x: 38, y: 8.5, turn: -14, color: 'var(--color-tie-red)', delay: 0 },
		{ x: 98, y: 13.2, turn: 10, color: 'var(--color-mustard)', delay: -0.6 },
		{ x: 158, y: 16.4, turn: -8, color: 'var(--color-explosion-yellow)', delay: -1.2 },
		{ x: 218, y: 17.9, turn: 12, color: 'var(--color-tie-red)', delay: -1.8 },
		{ x: 278, y: 17.6, turn: -10, color: 'var(--color-mustard)', delay: -2.4 },
		{ x: 338, y: 15.7, turn: 8, color: 'var(--color-explosion-yellow)', delay: -3 },
		{ x: 398, y: 12, turn: -12, color: 'var(--color-tie-red)', delay: -3.6 },
		{ x: 446, y: 8, turn: 9, color: 'var(--color-mustard)', delay: -4.2 }
	];

	const LIGHTS = [
		{ x: 68, y: 11 },
		{ x: 128, y: 15 },
		{ x: 188, y: 17.3 },
		{ x: 248, y: 17.9 },
		{ x: 308, y: 16.8 },
		{ x: 368, y: 14 },
		{ x: 424, y: 10 }
	];
</script>

<g class="maple-garland {className}">
	<path
		d="M2 5 Q240 26 478 5"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linecap="round"
	/>
	{#each LIGHTS as light (light.x)}
		<circle
			cx={light.x}
			cy={light.y}
			r="2.2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	{/each}
	{#each LEAVES as leaf (leaf.x)}
		<g
			transform="translate({leaf.x} {leaf.y}) rotate({leaf.turn}) scale(0.72)"
			style:color={leaf.color}
		>
			<g class="garland-leaf" style:animation-delay="{leaf.delay}s">
				<MapleLeaf />
			</g>
		</g>
	{/each}
</g>

<style>
	.maple-garland {
		overflow: visible;
	}

	.garland-leaf {
		transform-box: fill-box;
		transform-origin: top center;
		animation: garland-sway 4.2s ease-in-out infinite;
	}

	@keyframes garland-sway {
		0%,
		100% {
			transform: rotate(-2deg);
		}
		50% {
			transform: rotate(2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.garland-leaf {
			animation: none;
		}
	}
</style>
