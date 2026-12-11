<!--
	A dripping candle for the parlour: warm wax with running drips, a flickering flame and a pool
	of light on the floor. It is drawn around its base (0, 0), so a scene places it with a
	translate and a scale. Decorative only, and the flame holds still under reduced motion.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		delay = 0
	}: {
		/** Where the candle stands, in the parent's coordinates */
		x?: number;
		y?: number;
		scale?: number;
		/** Seconds the flicker is offset by, so several candles never pulse together */
		delay?: number;
	} = $props();
</script>

<g transform="translate({x} {y}) scale({scale})" aria-hidden="true">
	<!-- The warm pool of light on the floor -->
	<ellipse cx="0" cy="1" rx="26" ry="5" fill="var(--color-explosion-yellow)" opacity="0.16" />

	<!-- Wax body -->
	<path
		d="M-8 0 V-34 Q-8 -40 -2 -40 H2 Q8 -40 8 -34 V0 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>

	<!-- Drips running down the wax -->
	<path
		d="M-8 -36 C-14 -33 -13 -25 -9 -23 C-6 -22 -5 -30 -7 -36 Z M8 -31 C13 -29 12 -22 9 -20 C6 -19 6 -26 7 -31 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>

	<!-- The rim and the wick -->
	<ellipse
		cx="0"
		cy="-40"
		rx="8"
		ry="3"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M0 -42 V-48" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />

	<!-- The flame -->
	<g class="flame" style="animation-delay: {delay}s">
		<circle cx="0" cy="-60" r="20" fill="var(--color-explosion-yellow)" opacity="0.18" />
		<path
			d="M0 -50 C-7 -56 -6 -66 0 -74 C6 -66 7 -56 0 -50 Z"
			fill="var(--color-explosion-yellow)"
		/>
		<path d="M0 -53 C-3 -58 -3 -64 0 -68 C3 -63 3 -57 0 -53 Z" fill="var(--color-paper)" />
	</g>
</g>

<style>
	.flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: candle-flicker 1.7s ease-in-out infinite alternate;
	}

	@keyframes candle-flicker {
		from {
			transform: scale(0.92, 0.96) skewX(-3deg);
			opacity: 0.85;
		}
		to {
			transform: scale(1.06, 1.08) skewX(4deg);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flame {
			animation: none;
		}
	}
</style>
