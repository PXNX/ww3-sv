<!--
	A dockside gantry crane straddling the dry dock: lattice legs, a riveted top beam, a cab, a
	counterweight and a hook swinging a small hull. Drawn as an SVG group with its feet at the
	origin. Purely decorative: hidden from screen readers, and the load sway and beacon blink stop
	under reduced motion.
-->
<script lang="ts">
	const legs = [-72, 72];
	const braces = [0, 1, 2, 3];
	const lattice = Array.from({ length: 11 }, (_, index) => -80 + index * 16);
</script>

<g aria-hidden="true">
	<!-- base plates and lattice legs -->
	{#each legs as x (x)}
		<g transform="translate({x} 0)">
			<rect
				x="-10"
				y="-4"
				width="20"
				height="5"
				rx="1.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M-6 0 V-50 M6 0 V-50" stroke="var(--color-ink)" stroke-width="2.5" />
			{#each braces as step (step)}
				<path
					d="M-6 {-8 - step * 11} L6 {-19 - step * 11} M6 {-8 - step * 11} L-6 {-19 - step * 11}"
					stroke="var(--color-ink)"
					stroke-width="1.3"
					opacity="0.75"
				/>
			{/each}
		</g>
	{/each}

	<!-- the top beam with its zigzag lattice -->
	<path d="M-88 -50 H88 M-88 -42 H88" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M-88 -50 H88" stroke="var(--color-mustard)" stroke-width="1" />
	{#each lattice as x (x)}
		<path
			d="M{x} -50 L{x + 8} -42 M{x + 8} -50 L{x} -42"
			stroke="var(--color-ink)"
			stroke-width="1.1"
			opacity="0.8"
		/>
	{/each}
	{#each [-80, -48, -16, 16, 48, 80] as x (x)}
		<circle cx={x} cy="-46" r="1.4" fill="var(--color-ink)" opacity="0.65" />
	{/each}

	<!-- the operator cab and the counterweight -->
	<rect
		x="26"
		y="-52"
		width="18"
		height="12"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="30"
		y="-49"
		width="10"
		height="5"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="58"
		y="-44"
		width="16"
		height="9"
		rx="1.5"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- the trolley on the beam -->
	<rect
		x="-32"
		y="-60"
		width="24"
		height="9"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle cx="-26" cy="-50" r="2.4" fill="var(--color-ink)" />
	<circle cx="-14" cy="-50" r="2.4" fill="var(--color-ink)" />

	<!-- the swinging load: cable, hook and a small hull -->
	<g class="merge-crane-load">
		<path d="M-20 -51 V-26" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M-20 -26 q0 5 4 5 q3 0 3 -3"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<path d="M-30 -22 L-20 -25 M-10 -22 L-20 -25" stroke="var(--color-ink)" stroke-width="1.2" />
		<path
			d="M-34 -22 H-6 L-11 -12 H-29 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<rect
			x="-25"
			y="-30"
			width="10"
			height="8"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M-22 -26 H-18" stroke="var(--color-ink)" stroke-width="1" />
	</g>

	<!-- the warning beacon and a little pennant -->
	<circle
		class="merge-crane-beacon"
		cx="84"
		cy="-54"
		r="2.6"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path d="M-88 -50 V-58" stroke="var(--color-ink)" stroke-width="1.6" />
	<path
		d="M-88 -58 L-76 -54 L-88 -50 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		stroke-linejoin="round"
	/>
</g>

<style>
	.merge-crane-load {
		transform-box: fill-box;
		transform-origin: top center;
		animation: merge-crane-sway 5.2s ease-in-out infinite;
	}

	.merge-crane-beacon {
		animation: merge-crane-blink 1.8s steps(1) infinite;
	}

	@keyframes merge-crane-sway {
		50% {
			transform: rotate(1.6deg);
		}
	}

	@keyframes merge-crane-blink {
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
		.merge-crane-load,
		.merge-crane-beacon {
			animation: none;
		}
	}
</style>
