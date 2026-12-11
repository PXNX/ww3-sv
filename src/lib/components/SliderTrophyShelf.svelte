<!--
	The poll room's trophy shelf: a wooden plank with a cup, a star and a rosette on it, plus a
	little sparkle. Drawn as an SVG group with the shelf at the origin, so a parent <svg>
	places it with a transform. Purely decorative, and the sparkle stops under reduced motion.
-->
<g class="trophy-shelf" aria-hidden="true">
	<!-- the shelf, with its hard shadow and two brackets -->
	<rect x="-53" y="4" width="112" height="7" rx="2" fill="var(--color-ink)" opacity="0.15" />
	<rect
		x="-56"
		y="0"
		width="112"
		height="6"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		d="M-44 6 L-32 6 L-44 17 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<path
		d="M44 6 L32 6 L44 17 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>

	<!-- the champion cup -->
	<g transform="translate(-32 0)">
		<rect
			x="-9"
			y="-6"
			width="18"
			height="6"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="-3"
			y="-12"
			width="6"
			height="6"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-12 -28 H12 C12 -16 7 -11 0 -11 C-7 -11 -12 -16 -12 -28 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M-12 -25 C-19 -25 -19 -16 -11 -15 M12 -25 C19 -25 19 -16 11 -15"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linecap="round"
		/>
		<path
			d="M0 -24 L1.6 -21 L5 -20.6 L2.5 -18 L3 -14.6 L0 -16.2 L-3 -14.6 L-2.5 -18 L-5 -20.6 L-1.6 -21 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
	</g>

	<!-- the star on a pole -->
	<g transform="translate(0 0)">
		<rect
			x="-8"
			y="-5"
			width="16"
			height="5"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M0 -5 V-17" stroke="var(--color-ink)" stroke-width="2.5" />
		<path
			d="M0 -35 L3 -27 L11 -26 L5 -20 L6.5 -12 L0 -16 L-6.5 -12 L-5 -20 L-11 -26 L-3 -27 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
	</g>

	<!-- the rosette -->
	<g transform="translate(32 0)">
		<path
			d="M-6 -5 L-9 -18 L-2 -15 Z M6 -5 L9 -18 L2 -15 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<circle
			cx="0"
			cy="-24"
			r="9"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle r="5.5" cx="0" cy="-24" fill="none" stroke="var(--color-paper)" stroke-width="1.5" />
		<circle cx="0" cy="-24" r="2" fill="var(--color-paper)" />
	</g>

	<!-- a sparkle that comes and goes -->
	<path
		class="trophy-sparkle"
		d="M-18 -40 L-16.6 -36.6 L-13 -35 L-16.6 -33.4 L-18 -30 L-19.4 -33.4 L-23 -35 L-19.4 -36.6 Z"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		stroke-linejoin="round"
	/>
</g>

<style>
	.trophy-sparkle {
		transform-box: fill-box;
		transform-origin: center;
		animation: trophy-twinkle 2.4s ease-in-out infinite;
	}

	@keyframes trophy-twinkle {
		0%,
		100% {
			opacity: 0.25;
			transform: scale(0.7) rotate(0deg);
		}
		50% {
			opacity: 1;
			transform: scale(1.15) rotate(12deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.trophy-sparkle {
			animation: none;
			opacity: 0.8;
		}
	}
</style>
