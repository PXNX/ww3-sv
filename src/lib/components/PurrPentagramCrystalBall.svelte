<!--
	A crystal ball on a little brass stand: mist drifting inside the glass, a star twinkling in
	it and a shine on the surface. Drawn around the base of its stand (0, 0). Decorative only,
	and the mist holds still under reduced motion.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1
	}: {
		/** Where the stand stands, in the parent's coordinates */
		x?: number;
		y?: number;
		scale?: number;
	} = $props();

	const uid = $props.id();
</script>

<g transform="translate({x} {y}) scale({scale})" aria-hidden="true">
	<ellipse cx="0" cy="2" rx="24" ry="4.5" fill="var(--color-ink)" opacity="0.18" />

	<!-- The stand -->
	<path
		d="M-17 0 L-9 -11 H9 L17 0 Z"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M-20 0 H20" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />

	<!-- The glass -->
	<circle
		cx="0"
		cy="-36"
		r="26"
		fill="var(--color-flag-blue)"
		fill-opacity="0.55"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<defs>
		<clipPath id="{uid}-glass"><circle cx="0" cy="-36" r="23" /></clipPath>
	</defs>
	<g clip-path="url(#{uid}-glass)">
		<path
			class="mist"
			d="M-30 -28 q12 -9 26 0 t26 0"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="3"
			stroke-linecap="round"
			opacity="0.55"
		/>
		<path
			class="mist mist-b"
			d="M-30 -40 q12 9 26 0 t26 0"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2"
			stroke-linecap="round"
			opacity="0.4"
		/>
		<path
			class="spark"
			d="M2 -40 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4 z"
			fill="var(--color-paper)"
		/>
		<circle cx="-8" cy="-30" r="1.6" fill="var(--color-paper)" opacity="0.7" />
	</g>

	<!-- The shine on the glass -->
	<path
		d="M-15 -48 q5 -7 13 -8"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="3.5"
		stroke-linecap="round"
		opacity="0.85"
	/>
	<path
		d="M-18 -40 q1 -4 3 -6"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.6"
	/>
</g>

<style>
	.mist {
		animation: drift 5s ease-in-out infinite alternate;
	}

	.mist-b {
		animation-duration: 6.5s;
		animation-delay: -2s;
	}

	.spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: shimmer 2.4s ease-in-out infinite;
	}

	@keyframes drift {
		from {
			transform: translateX(-4px);
		}
		to {
			transform: translateX(5px);
		}
	}

	@keyframes shimmer {
		0%,
		100% {
			opacity: 0.35;
			transform: scale(0.8);
		}
		50% {
			opacity: 1;
			transform: scale(1.1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mist,
		.spark {
			animation: none;
		}
	}
</style>
