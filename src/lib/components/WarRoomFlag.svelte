<!--
	A stand flag for the war room: a brass pole on a weighted base with a small pennant that
	sways. Drawn as an SVG group with its base at the origin. Purely decorative.
-->
<script lang="ts">
	let { tone = 'red' }: { tone?: 'red' | 'blue' } = $props();
</script>

<g class="wr-flag" aria-hidden="true">
	<ellipse cx="1" cy="0" rx="9" ry="2.6" fill="var(--color-ink)" opacity="0.18" />
	<rect
		x="-6"
		y="-2.4"
		width="12"
		height="3.2"
		rx="1.6"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<path d="M0 -2 V-35" stroke="var(--color-ink)" stroke-width="2" />
	<circle
		cx="0"
		cy="-36"
		r="2.1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<g class="wr-flag-cloth">
		<path
			d="M0 -33 Q 11 -34 18 -30.5 Q 11 -26.5 0 -27.5 Z"
			fill={tone === 'red' ? 'var(--color-tie-red)' : 'var(--color-flag-blue)'}
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<path
			d="M3 -31 Q 9 -31.6 13 -30.4"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1"
			opacity="0.55"
			stroke-linecap="round"
		/>
		<circle cx="8" cy="-30" r="1.5" fill="var(--color-explosion-yellow)" />
	</g>
</g>

<style>
	.wr-flag-cloth {
		transform-box: fill-box;
		transform-origin: 0% 60%;
		animation: wr-flag-sway 3.8s ease-in-out infinite;
	}

	@keyframes wr-flag-sway {
		0%,
		100% {
			transform: rotate(0deg) skewY(0deg);
		}
		50% {
			transform: rotate(-1.6deg) skewY(2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-flag-cloth {
			animation: none;
		}
	}
</style>
