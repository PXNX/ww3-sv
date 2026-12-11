<!--
	A potted plant for the poll room corner: a terracotta pot with a few chunky leaves that
	sway. Drawn as an SVG group with the pot's foot at the origin, so a parent <svg> places it
	with a transform. Purely decorative, and the sway stops under reduced motion.
-->
<g class="potted-plant" aria-hidden="true">
	<!-- the shadow on the floor -->
	<ellipse cx="3" cy="1" rx="21" ry="4" fill="var(--color-ink)" opacity="0.18" />

	<!-- the leaves, swaying from the rim -->
	<g class="plant-leaves">
		<path
			d="M0 -26 C-4 -42 -15 -51 -26 -55 C-22 -42 -13 -31 0 -26 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M0 -26 C2 -44 10 -55 22 -60 C19 -45 11 -32 0 -26 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M0 -26 C-3 -46 1 -60 7 -70 C13 -56 10 -38 0 -26 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M0 -26 C-10 -36 -22 -38 -30 -36 C-22 -29 -10 -25 0 -26 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M0 -26 C10 -38 20 -43 28 -43 C22 -34 11 -27 0 -26 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M0 -32 V-24 M0 -38 V-30"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linecap="round"
			opacity="0.45"
		/>
	</g>

	<!-- the pot -->
	<path
		d="M-15 -24 H15 L11 0 H-11 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path d="M-9 -17 H9" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.35" />
	<rect
		x="-17"
		y="-29"
		width="34"
		height="7"
		rx="2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path d="M-12 -27 H12" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.4" />
</g>

<style>
	.plant-leaves {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: plant-sway 4.6s ease-in-out infinite;
	}

	@keyframes plant-sway {
		0%,
		100% {
			transform: rotate(-2deg);
		}
		50% {
			transform: rotate(2.4deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plant-leaves {
			animation: none;
		}
	}
</style>
