<!--
	A short stack of pancakes with butter, syrup and a maple leaf on the plate, steaming. Purely
	decorative: the parent SVG hides it from screen readers, and the steam stops under reduced
	motion.
-->
<script lang="ts">
	import MapleLeaf from './MapleLeaf.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const STACK = [0, 1, 2, 3];
</script>

<g class="maple-pancake-stack {className}">
	<!-- steam -->
	<g
		class="stack-steam"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linecap="round"
		fill="none"
		opacity="0.3"
	>
		<path d="M27 10 Q24 6 27 2" />
	</g>
	<g
		class="stack-steam"
		style:animation-delay="-1.3s"
		stroke="var(--color-ink)"
		stroke-width="1.7"
		stroke-linecap="round"
		fill="none"
		opacity="0.25"
	>
		<path d="M36 12 Q39 8 36 3" />
	</g>

	<!-- the plate -->
	<ellipse
		cx="32"
		cy="49"
		rx="27"
		ry="5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<ellipse cx="32" cy="48" rx="17" ry="2.6" fill="var(--color-sand)" opacity="0.7" />

	<!-- the pancakes -->
	{#each STACK as layer (layer)}
		<g>
			<rect
				x="16"
				y={42 - layer * 6.4}
				width="32"
				height="7"
				rx="3.5"
				fill="#d9a05b"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<ellipse cx="32" cy={42 - layer * 6.4} rx="16" ry="2.6" fill="#efc384" />
		</g>
	{/each}

	<!-- syrup running down the stack -->
	<path
		d="M19 24 Q22 31 20 37 Q23 34 24 29 Q27 38 25 43 Q29 36 30 30 Q33 40 31 45 Q35 38 36 31 Q38 37 40 33 Q42 30 44 24 Q36 19 32 22 Q27 18 19 24 Z"
		fill="#c8791a"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linejoin="round"
	/>
	<!-- butter -->
	<rect
		x="28"
		y="15"
		width="10"
		height="7"
		rx="1.5"
		transform="rotate(-6 33 18.5)"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- the garnish -->
	<g transform="translate(48 40) scale(0.42) rotate(16)" style:color="var(--color-tie-red)">
		<MapleLeaf />
	</g>
</g>

<style>
	.maple-pancake-stack {
		overflow: visible;
	}

	.stack-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: stack-steam 2.8s ease-out infinite;
	}

	@keyframes stack-steam {
		0% {
			transform: translateY(5px) scale(0.7);
			opacity: 0;
		}
		35% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-8px) scale(1.15);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stack-steam {
			animation: none;
		}
	}
</style>
