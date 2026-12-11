<!--
	A quay gantry crane: rails, two braced legs, a mustard boom, a little cab and a trolley whose
	cable swings a shipping container. Drawn as an SVG group with its rails on the origin, so a
	parent <svg> places it with a transform. Purely decorative; the sway stops under reduced motion.
-->
<g aria-hidden="true">
	<!-- the rails on the quay -->
	<rect
		x="-40"
		y="-4"
		width="80"
		height="4"
		rx="1"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- the legs and their cross bracing -->
	<g stroke="var(--color-ink)" stroke-linecap="round">
		<path d="M-32 0 V-58 M32 0 V-58" stroke-width="4.5" />
		<path d="M-32 -12 L32 -34 M32 -12 L-32 -34" stroke-width="1.6" opacity="0.6" />
	</g>

	<!-- the boom -->
	<rect
		x="-42"
		y="-64"
		width="84"
		height="6"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path
		d="M-42 -58 H-32 V-50 H-42 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- the cab -->
	<rect
		x="-20"
		y="-58"
		width="13"
		height="9"
		rx="1"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect x="-18" y="-56" width="5" height="4" fill="var(--color-paper)" />

	<!-- the trolley, its cable and the container swinging below -->
	<g class="crane-load">
		<rect
			x="18"
			y="-60"
			width="14"
			height="5"
			rx="1"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M25 -55 V-34" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M22 -34 H28" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="14"
			y="-34"
			width="22"
			height="10"
			rx="1"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M18 -34 V-24 M24 -34 V-24 M30 -34 V-24"
			stroke="var(--color-paper)"
			stroke-width="1"
			opacity="0.6"
		/>
	</g>
</g>

<style>
	.crane-load {
		transform-box: fill-box;
		transform-origin: top center;
		animation: crane-sway 4.6s ease-in-out infinite;
	}

	@keyframes crane-sway {
		0%,
		100% {
			transform: rotate(0deg);
		}
		50% {
			transform: rotate(2.2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.crane-load {
			animation: none;
		}
	}
</style>
