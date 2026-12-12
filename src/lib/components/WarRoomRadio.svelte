<!--
	A field radio on the desk: a chunky set with a speaker grille, a tuning dial whose needle
	drifts, a blinking indicator and a strip of morse tape curling out. Drawn as an SVG group
	with its base at the origin. Purely decorative.
-->
<g class="wr-radio" aria-hidden="true">
	<ellipse cx="0" cy="0" rx="30" ry="3.5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the antenna -->
	<path d="M14 -30 L26 -56" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />
	<circle
		cx="26"
		cy="-57"
		r="2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- the set -->
	<rect
		x="-30"
		y="-31"
		width="54"
		height="31"
		rx="2.5"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-26"
		y="-27"
		width="19"
		height="22"
		rx="1.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	{#each [0, 1, 2, 3, 4] as row (row)}
		<path d="M-23 {-23 + row * 4} H-10" stroke="var(--color-ink)" stroke-width="1" opacity="0.55" />
	{/each}

	<!-- the tuning dial -->
	<rect
		x="-3"
		y="-27"
		width="20"
		height="12"
		rx="1.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	{#each [0, 1, 2, 3, 4, 5] as tick (tick)}
		<path
			d="M{-0.5 + tick * 3.4} -25 V-23"
			stroke="var(--color-ink)"
			stroke-width="0.7"
			opacity="0.6"
		/>
	{/each}
	<g class="wr-radio-needle">
		<path d="M1 -25 V-17" stroke="var(--color-tie-red)" stroke-width="1.2" />
	</g>

	<!-- knobs and the indicator lamp -->
	<circle
		cx="2"
		cy="-10"
		r="3"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	<circle
		cx="12"
		cy="-10"
		r="3"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	<path d="M2 -12 V-8 M10 -12 L14 -8" stroke="var(--color-ink)" stroke-width="1" />
	<circle
		class="wr-radio-lamp"
		cx="21"
		cy="-24"
		r="1.8"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>

	<!-- the paper tape with its morse dashes -->
	<path
		d="M24 -6 Q 34 -8 36 0 Q 37 6 30 7"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="5.5"
		stroke-linecap="round"
	/>
	<path
		d="M24 -6 Q 34 -8 36 0 Q 37 6 30 7"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="3.5"
		stroke-linecap="round"
	/>
	<path
		d="M26 -5 H28 M30 -5.5 H31 M33 -3.5 H34 M35 -1 H35.8 M35 2 H35.7 M33.5 4.5 H34.5"
		stroke="var(--color-ink)"
		stroke-width="0.9"
	/>

	<!-- the cable running off the desk -->
	<path
		d="M-28 -2 Q -38 0 -39 8 Q -40 14 -32 15"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
</g>

<style>
	.wr-radio-needle {
		animation: wr-radio-tune 5s ease-in-out infinite;
	}

	.wr-radio-lamp {
		animation: wr-radio-blink 1.4s steps(1) infinite;
	}

	@keyframes wr-radio-tune {
		0%,
		100% {
			transform: translateX(0);
		}
		30% {
			transform: translateX(8px);
		}
		55% {
			transform: translateX(3px);
		}
		75% {
			transform: translateX(11px);
		}
	}

	@keyframes wr-radio-blink {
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
		.wr-radio-needle,
		.wr-radio-lamp {
			animation: none;
		}
	}
</style>
