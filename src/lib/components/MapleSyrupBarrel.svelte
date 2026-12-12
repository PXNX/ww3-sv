<!--
	A maple syrup barrel with iron hoops, a tap and a slow drip. Purely decorative: the parent SVG
	hides it from screen readers, and the drip stops under reduced motion.
-->
<script lang="ts">
	import MapleLeaf from './MapleLeaf.svelte';

	let { class: className = '', golden = false }: { class?: string; golden?: boolean } = $props();
</script>

<g class="maple-barrel {className}">
	<ellipse cx="23" cy="55" rx="18" ry="3" fill="var(--color-ink)" opacity="0.18" />

	<!-- the barrel -->
	<path
		d="M8 10 Q3 29 8 48 L38 48 Q43 29 38 10 Z"
		fill={golden ? 'var(--color-explosion-yellow)' : '#c8791a'}
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<ellipse
		cx="23"
		cy="10"
		rx="15"
		ry="4.5"
		fill={golden ? 'var(--color-mustard)' : '#e0a04a'}
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		d="M10 18 Q23 22 36 18 M8 39 Q23 43 38 39"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	/>
	<path
		d="M15 12 Q14 30 16 46 M23 11 V47 M31 12 Q32 30 30 46"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1"
		opacity="0.35"
	/>
	<path
		d="M13 20 Q11 28 12 34"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.6"
		opacity="0.45"
	/>

	<!-- the stamp -->
	<g transform="translate(23 29) scale(0.62)" style:color="var(--color-paper)">
		<MapleLeaf />
	</g>

	<!-- the tap and its drip -->
	<g stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round">
		<rect x="37" y="30" width="7" height="5" rx="1.5" fill="var(--color-mustard)" />
		<path d="M44 31 H47" />
		<path d="M42 28 V25" stroke-width="1.6" />
	</g>
	<circle
		class="barrel-drip"
		cx="47"
		cy="36"
		r="1.8"
		fill="#c8791a"
		stroke="var(--color-ink)"
		stroke-width="0.8"
	/>
</g>

<style>
	.maple-barrel {
		overflow: visible;
	}

	.barrel-drip {
		animation: barrel-drip 2.6s ease-in infinite;
	}

	@keyframes barrel-drip {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		25% {
			opacity: 1;
		}
		100% {
			transform: translateY(16px);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.barrel-drip {
			animation: none;
		}
	}
</style>
