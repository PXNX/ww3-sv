<!--
	A striped harbor buoy with a blinking beacon, drawn as an SVG group with its waterline at
	the origin, so a parent <svg> places it with a transform. Purely decorative: hidden from
	screen readers and its ambient bob and blink stop under reduced motion.
-->
<script lang="ts">
	let {
		tone = 'red',
		delay = 0
	}: {
		tone?: 'red' | 'yellow';
		/** Seconds of animation offset, so a row of buoys does not bob in lockstep */
		delay?: number;
	} = $props();

	const body = $derived(tone === 'red' ? 'var(--color-tie-red)' : 'var(--color-mustard)');
</script>

<g class="merge-buoy" aria-hidden="true" style:animation-delay={`-${delay}s`}>
	<ellipse cx="0" cy="1" rx="9" ry="2" fill="var(--color-ink)" opacity="0.18" />
	<path
		d="M-7 -2 Q0 8 7 -2 Z"
		fill={body}
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<path
		d="M-4 -1 Q0 4 4 -1"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.3"
		opacity="0.7"
	/>
	<path d="M0 -2 V-11" stroke="var(--color-ink)" stroke-width="2" />
	<path d="M-3 -11 H3" stroke="var(--color-ink)" stroke-width="2" />
	<circle
		class="merge-buoy-light"
		cx="0"
		cy="-14"
		r="2.6"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		style:animation-delay={`-${delay + 0.6}s`}
	/>
</g>

<style>
	.merge-buoy {
		animation: merge-buoy-bob 3.6s ease-in-out infinite;
	}

	.merge-buoy-light {
		animation: merge-buoy-blink 1.8s steps(1) infinite;
	}

	@keyframes merge-buoy-bob {
		50% {
			transform: translateY(-2px);
		}
	}

	@keyframes merge-buoy-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.merge-buoy,
		.merge-buoy-light {
			animation: none;
		}
	}
</style>
