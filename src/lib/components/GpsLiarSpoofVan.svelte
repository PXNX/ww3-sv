<!--
	The GPS Liar spoofing van: a boxy little van with a satellite dish, a radar dome and whip
	antennas on the roof, a laptop glowing through the window, a tangle of cables spilling out of
	the open back door and stickers slapped over the body. Drawn as an SVG group with its wheels
	on the origin, so a parent <svg> places it with a transform. Purely decorative: hidden from
	screen readers, and the dish steer, signal pulse and beacon blink stop under reduced motion.
-->
<g class="gps-van" aria-hidden="true">
	<!-- the shadow on the quay -->
	<ellipse cx="0" cy="2" rx="68" ry="5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the body -->
	<path
		d="M-60 -12 V-58 Q-60 -66 -52 -66 H32 Q48 -66 56 -52 L60 -44 V-12 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path
		d="M-60 -24 H60 V-12 H-60 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M-60 -30 H60" stroke="var(--color-mustard)" stroke-width="4" opacity="0.9" />
	<path d="M-60 -30 H60" stroke="var(--color-ink)" stroke-width="1.4" />

	<!-- the open back door -->
	<path
		d="M-60 -52 L-74 -46 V-20 L-60 -26 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M-70 -42 V-27" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5" />

	<!-- the windows, with the gear glowing inside -->
	<rect
		x="-50"
		y="-58"
		width="46"
		height="21"
		rx="4"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<g transform="translate(-42 -53)">
		<rect
			width="17"
			height="11"
			rx="1.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path d="M3 8 L7 4 L11 7 L15 3" fill="none" stroke="var(--color-paper)" stroke-width="1.2" />
		<circle cx="15" cy="3" r="1.4" fill="var(--color-tie-red)" />
	</g>
	<path
		d="M-25 -50 H-12"
		stroke="var(--color-explosion-yellow)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.8"
	/>
	<path
		d="M-25 -45 H-16"
		stroke="var(--color-explosion-yellow)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.5"
	/>
	<path
		d="M6 -58 H28 Q40 -58 46 -48 L48 -44 H6 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M10 -54 H40" stroke="var(--color-flag-blue)" stroke-width="2" opacity="0.35" />
	<path d="M2 -66 V-24" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.55" />
	<rect x="6" y="-36" width="7" height="2.5" rx="1" fill="var(--color-ink)" opacity="0.6" />

	<!-- stickers all over the body -->
	<path
		transform="translate(-34 -31) rotate(-12)"
		d="M0 -7 L1.76 -2.43 L6.66 -2.16 L2.85 0.93 L4.11 5.66 L0 3 L-4.11 5.66 L-2.85 0.93 L-6.66 -2.16 L-1.76 -2.43 Z"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linejoin="round"
	/>
	<path
		transform="translate(-10 -31) rotate(8)"
		d="M-1 -8 L4 -8 L1 -2 L5 -2 L-3 8 L0 1 L-4 1 Z"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
		stroke-linejoin="round"
	/>
	<g transform="translate(14 -31) rotate(-6)">
		<circle r="7" fill="var(--color-flag-blue)" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M-4 1 Q-2 -2 0 1 T4 1"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
	</g>
	<g transform="translate(38 -30) rotate(10)">
		<path
			d="M0 7 C-7 0 -7 -6 0 -6 C7 -6 7 0 0 7 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<circle cy="-2" r="2" fill="var(--color-paper)" />
	</g>
	<rect
		x="-38"
		y="-63"
		width="15"
		height="6"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1"
		transform="rotate(-6 -31 -60)"
		opacity="0.85"
	/>

	<!-- plate, lights and bumper -->
	<rect
		x="-7"
		y="-19"
		width="14"
		height="6"
		rx="1"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path d="M-4 -16.5 H-1 M1 -16.5 H4" stroke="var(--color-ink)" stroke-width="0.8" />
	<circle
		cx="56"
		cy="-30"
		r="4"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="54"
		y="-18"
		width="9"
		height="6"
		rx="2"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="-63"
		y="-30"
		width="4"
		height="9"
		rx="1"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path
		d="M52 -54 L58 -52 L58 -46 L52 -48 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>

	<!-- the roof rack and its antennas -->
	<path d="M-52 -66 H32" stroke="var(--color-ink)" stroke-width="3.5" stroke-linecap="round" />
	<path
		d="M-46 -66 V-62 M-18 -66 V-62 M10 -66 V-62 M28 -66 V-62"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- whip antenna -->
	<g transform="translate(-46 -66)">
		<g class="gps-van-antenna">
			<path d="M0 0 L-7 -34" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />
			<circle
				cx="-7"
				cy="-36"
				r="2.6"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
		</g>
	</g>

	<!-- the big dish, slowly steering -->
	<g transform="translate(-16 -66)">
		<path d="M0 0 V-8" stroke="var(--color-ink)" stroke-width="3" />
		<g class="gps-van-dish">
			<ellipse
				cx="0"
				cy="-18"
				rx="15"
				ry="6.5"
				transform="rotate(-22 0 -18)"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<ellipse
				cx="0"
				cy="-18"
				rx="9"
				ry="3.4"
				transform="rotate(-22 0 -18)"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path d="M0 -18 L9 -29" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cx="9"
				cy="-30"
				r="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.1"
			/>
			<path d="M-8 -11 L0 -5 L8 -11" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		</g>
	</g>

	<!-- the radar dome -->
	<path
		d="M-2 -66 A13 13 0 0 1 24 -66 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M4 -68 L18 -73" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.6" />
	<circle class="gps-van-beacon" cx="11" cy="-71" r="1.8" fill="var(--color-tie-red)" />
	<path d="M11 -66 V-78" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.4" />

	<!-- the tall whip with its blinking top -->
	<g transform="translate(30 -66)">
		<g class="gps-van-antenna gps-van-antenna-late">
			<path d="M0 0 V-30" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />
			<path d="M0 -30 V-34" stroke="var(--color-ink)" stroke-width="1.6" />
			<circle
				class="gps-van-beacon"
				cy="-36"
				r="2.6"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
	</g>

	<!-- a little dish at the front -->
	<g transform="translate(46 -66)">
		<path d="M0 0 V-12" stroke="var(--color-ink)" stroke-width="2.2" />
		<ellipse
			cx="3"
			cy="-15"
			rx="5"
			ry="2.6"
			transform="rotate(-30 3 -15)"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
	</g>

	<!-- the signal arcs above the dish -->
	<g
		class="gps-van-signal"
		transform="translate(-16 -100)"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="2"
		stroke-linecap="round"
	>
		<path d="M-9 4 Q0 -6 9 4" />
		<path d="M-16 10 Q0 -6 16 10" opacity="0.6" />
	</g>

	<!-- the wheels -->
	{#each [-40, 42] as x (x)}
		<g transform="translate({x} -11)">
			<circle r="12" fill="var(--color-ink)" />
			<circle r="7.5" fill="var(--color-sand)" stroke="var(--color-ink)" stroke-width="2" />
			<circle r="2.5" fill="var(--color-ink)" />
		</g>
	{/each}

	<!-- the cable tangle spilling out of the back -->
	<path
		d="M-72 -24 C-94 -10 -80 4 -64 2 C-50 0 -46 4 -30 1"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="4"
		stroke-linecap="round"
	/>
	<path
		d="M-72 -24 C-94 -10 -80 4 -64 2 C-50 0 -46 4 -30 1"
		fill="none"
		stroke="var(--color-mustard)"
		stroke-width="1.6"
		stroke-linecap="round"
	/>
	<path
		d="M-70 -18 C-88 -4 -68 6 -46 2"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linecap="round"
	/>
	<path
		d="M-70 -18 C-88 -4 -68 6 -46 2"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="1.2"
		stroke-linecap="round"
	/>
</g>

<style>
	.gps-van-antenna {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: gps-van-sway 4.6s ease-in-out infinite;
	}

	.gps-van-antenna-late {
		animation-delay: -2.2s;
	}

	.gps-van-dish {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: gps-van-steer 9s ease-in-out infinite;
	}

	.gps-van-beacon {
		animation: gps-van-blink 1.6s steps(1) infinite;
	}

	.gps-van-signal {
		animation: gps-van-pulse 2.2s ease-in-out infinite;
	}

	@keyframes gps-van-sway {
		50% {
			rotate: 2.5deg;
		}
	}

	@keyframes gps-van-steer {
		0%,
		100% {
			rotate: -5deg;
		}
		50% {
			rotate: 6deg;
		}
	}

	@keyframes gps-van-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@keyframes gps-van-pulse {
		50% {
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gps-van-antenna,
		.gps-van-dish,
		.gps-van-beacon,
		.gps-van-signal {
			animation: none;
		}
	}
</style>
