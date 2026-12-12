<!--
	The coffee pot and a mug on the plotting table, steam curling off both. Drawn as an SVG
	group with its base at the origin. Purely decorative.
-->
<g class="wr-coffee" aria-hidden="true">
	<ellipse cx="4" cy="0" rx="22" ry="3" fill="var(--color-ink)" opacity="0.16" />

	<!-- the hot plate -->
	<rect
		x="-16"
		y="-4"
		width="23"
		height="4"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<circle cx="4" cy="-2" r="1.2" fill="var(--color-tie-red)" />

	<!-- the glass pot -->
	<path
		d="M-13 -4 L-10 -24 Q-9 -27 -6 -27 H2 Q5 -27 6 -24 L9 -4 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<path d="M-11 -11 L-8.5 -5 H7.5 L10 -11 Z" fill="#5b3a22" />
	<path d="M-11 -11 H10" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
	<path
		d="M-7 -19 H2"
		stroke="var(--color-paper)"
		stroke-width="1.8"
		stroke-linecap="round"
		opacity="0.9"
	/>
	<path
		d="M9 -21 Q 15 -21 15 -14 Q 15 -7 9 -7"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect x="-7" y="-30" width="10" height="3.2" rx="1.6" fill="var(--color-ink)" />
	<circle
		cx="-2"
		cy="-31"
		r="1.8"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>

	<g class="wr-steam">
		<path
			d="M-7 -34 Q -10 -38 -7 -42"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
			opacity="0.45"
		/>
	</g>
	<g class="wr-steam" style:animation-delay="-1.6s">
		<path
			d="M-1 -34 Q 2 -39 -1 -44"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linecap="round"
			opacity="0.35"
		/>
	</g>

	<!-- the mug -->
	<g transform="translate(22 0)">
		<path
			d="M-6 -11 H5 V-3 Q5 0 2 0 H-3 Q-6 0 -6 -3 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M5 -9 Q 9 -9 9 -6 Q 9 -3 5 -3.5"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M-4 -9 H3" stroke="var(--color-paper)" stroke-width="1" opacity="0.7" />
		<g class="wr-steam" style:animation-delay="-0.8s">
			<path
				d="M-2 -14 Q -5 -18 -2 -22"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				stroke-linecap="round"
				opacity="0.4"
			/>
		</g>
	</g>
</g>

<style>
	.wr-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: wr-steam 3.2s ease-out infinite;
	}

	@keyframes wr-steam {
		0% {
			opacity: 0;
			transform: translateY(2px) scale(0.7);
		}
		30% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-8px) scale(1.15);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-steam {
			animation: none;
			opacity: 0.35;
		}
	}
</style>
