<!--
	A vintage press microphone for the poll room desk: a ribbon head on a small stand with an
	on-air lamp. Drawn as an SVG group with its foot at the origin, so a parent <svg> places it
	with a transform. Purely decorative; the lamp breathes unless reduced motion is asked for.
-->
<g class="press-mic" aria-hidden="true">
	<!-- the shadow on the desk -->
	<ellipse cx="3" cy="1" rx="15" ry="3" fill="var(--color-ink)" opacity="0.18" />

	<!-- the stand -->
	<path d="M0 0 V-10" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M-11 0 H11" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
	<path d="M-5 -5 H5" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />

	<!-- the ribbon head -->
	<rect
		x="-10"
		y="-32"
		width="20"
		height="22"
		rx="5"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path
		d="M-6 -28 H6 M-6 -24 H6 M-6 -20 H6 M-6 -16 H6"
		stroke="var(--color-paper)"
		stroke-width="1.3"
		opacity="0.45"
	/>
	<rect
		x="-7"
		y="-14"
		width="14"
		height="4"
		rx="1.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>

	<!-- the on-air lamp -->
	<circle
		class="mic-lamp"
		cx="0"
		cy="-36"
		r="2.6"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
</g>

<style>
	.mic-lamp {
		animation: mic-lamp 1.8s ease-in-out infinite;
	}

	@keyframes mic-lamp {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mic-lamp {
			animation: none;
		}
	}
</style>
