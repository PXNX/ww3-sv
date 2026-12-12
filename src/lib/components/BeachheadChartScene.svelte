<!--
	The chart's sea dressing: a worn compass rose, wave curls and foam, a galleon under full
	sail, a sea serpent off the starboard bow, gulls and a barrage balloon. Purely decorative:
	hidden from screen readers, no pointer events, and every ambient loop stops under reduced
	motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** The eight compass points, long ones on the axes and short ones between */
	const POINTS = [145, 96, 145, 96, 145, 96, 145, 96];

	/** Wave curls scattered over the chart: where, how big and how far they drift */
	const WAVES = [
		{ x: 120, y: 300, s: 1.05, drift: 8 },
		{ x: 340, y: 610, s: 0.9, drift: 6 },
		{ x: 470, y: 150, s: 0.7, drift: 9 },
		{ x: 700, y: 560, s: 1.1, drift: 7 },
		{ x: 820, y: 300, s: 0.8, drift: 6 },
		{ x: 1080, y: 470, s: 1.15, drift: 9 },
		{ x: 990, y: 640, s: 0.75, drift: 6 },
		{ x: 240, y: 480, s: 0.7, drift: 8 }
	];

	/** Gulls: where they hang, how big and how far off their wingbeat is */
	const GULLS = [
		{ x: 760, y: 110, s: 1, delay: -0.3 },
		{ x: 810, y: 146, s: 0.75, delay: -0.9 },
		{ x: 716, y: 164, s: 0.6, delay: -0.6 }
	];
</script>

<svg
	class="chart-scene {className}"
	viewBox="0 0 1200 675"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<!-- the compass rose, printed faintly under the islands like a watermark -->
	<g transform="translate(600 336)" opacity="0.2">
		<circle r="152" fill="none" stroke="var(--color-paper)" stroke-width="2.4" />
		<circle
			r="143"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1"
			stroke-dasharray="2 9"
		/>
		<circle r="60" fill="none" stroke="var(--color-paper)" stroke-width="1.8" />
		{#each POINTS as length, index (index)}
			<path
				d="M0 -{length} L9 -9 L0 0 L-9 -9 Z"
				transform="rotate({index * 45})"
				fill={index % 2 === 0 ? 'var(--color-paper)' : 'none'}
				stroke="var(--color-paper)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
		{/each}
		<g class="compass-needle">
			<path d="M0 -112 L9 0 L0 14 L-9 0 Z" fill="var(--color-paper)" />
			<path d="M0 -112 L9 0 L0 0 Z" fill="var(--color-tie-red)" />
		</g>
		<circle r="5.5" fill="var(--color-paper)" />
	</g>

	<!-- wave curls and foam -->
	{#each WAVES as wave, index (index)}
		<g
			class="chart-wave"
			transform="translate({wave.x} {wave.y}) scale({wave.s})"
			style:--drift="{wave.drift}s"
			style:animation-delay="{-index * 0.8}s"
		>
			<path
				d="M-28 0 Q-20 -10 -12 0 T4 0 T20 0"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				stroke-linecap="round"
				opacity="0.38"
			/>
			<path
				d="M-20 6 Q-14 -2 -8 6"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.4"
				stroke-linecap="round"
				opacity="0.24"
			/>
		</g>
	{/each}

	<!-- the galleon, riding at anchor off the home bay -->
	<g transform="translate(178 512)">
		<g class="galleon">
			<ellipse
				cx="6"
				cy="30"
				rx="78"
				ry="9"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				stroke-dasharray="5 9"
				opacity="0.4"
			/>
			<path
				d="M-68 0 Q-58 24 0 28 Q52 28 72 2 L56 18 Q4 32 -44 18 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M-54 6 Q-4 20 64 6"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.45"
			/>
			<circle cx="-36" cy="13" r="3" fill="var(--color-ink)" />
			<circle cx="-16" cy="16" r="3" fill="var(--color-ink)" />
			<circle cx="4" cy="17" r="3" fill="var(--color-ink)" />
			<path d="M64 2 L92 -14" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />

			<!-- foremast -->
			<path d="M38 2 V-84" stroke="var(--color-ink)" stroke-width="3" />
			<path
				d="M38 -78 C60 -68 62 -42 38 -32 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<path
				d="M38 -28 C64 -20 64 2 38 10 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>

			<!-- mainmast, its pennant snapping -->
			<path d="M2 2 V-116" stroke="var(--color-ink)" stroke-width="3.4" />
			<path
				class="galleon-flag"
				d="M2 -114 L36 -106 L2 -98 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<path
				d="M2 -108 C30 -96 32 -64 2 -52 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<path
				d="M2 -48 C34 -38 34 -6 2 4 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>

			<!-- mizzen -->
			<path d="M-38 2 V-70" stroke="var(--color-ink)" stroke-width="3" />
			<path
				d="M-38 -64 C-18 -56 -16 -34 -38 -26 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<path
				d="M-38 -22 C-14 -14 -14 4 -38 10 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
		</g>
	</g>

	<!-- the sea serpent, hump after hump -->
	<g transform="translate(944 468)">
		<ellipse
			cx="0"
			cy="12"
			rx="88"
			ry="8"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.6"
			opacity="0.28"
		/>
		<g class="serpent-hump" style:--delay="-0.4s">
			<path
				d="M-74 8 C-70 -26 -46 -26 -42 8 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M-68 0 C-64 -14 -52 -14 -48 0"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.6"
				opacity="0.5"
			/>
		</g>
		<g class="serpent-hump" style:--delay="-1.1s">
			<path
				d="M-38 10 C-34 -34 -2 -34 2 10 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M-30 2 C-26 -18 -10 -18 -6 2"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.6"
				opacity="0.5"
			/>
		</g>
		<g class="serpent-hump" style:--delay="-1.8s">
			<path
				d="M-6 8 C-2 -26 22 -26 26 8 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
		</g>
		<g class="serpent-head">
			<path
				d="M28 8 C24 -20 44 -36 66 -30 C84 -25 88 -6 74 6 C62 16 42 18 28 8 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M46 -20 C48 -34 58 -36 62 -27"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linecap="round"
			/>
			<circle
				cx="62"
				cy="-12"
				r="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx="63" cy="-12" r="2" fill="var(--color-ink)" />
			<path
				d="M82 -4 Q90 0 94 -7"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			<path
				d="M74 3 Q82 8 88 3"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linecap="round"
			/>
		</g>
	</g>

	<!-- gulls hanging over the water -->
	{#each GULLS as gull (gull.x + '-' + gull.y)}
		<g transform="translate({gull.x} {gull.y}) scale({gull.s})">
			<g class="gull" style:--delay="{gull.delay}s">
				<path
					d="M-10 0 Q-5 -7 0 0 Q5 -7 10 0"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.2"
					stroke-linecap="round"
				/>
			</g>
		</g>
	{/each}

	<!-- a barrage balloon, tethered over the fleet -->
	<g transform="translate(352 168)">
		<g class="balloon">
			<path
				d="M-54 0 C-54 -26 -26 -40 2 -40 C30 -40 56 -26 56 0 C56 22 30 34 2 34 C-26 34 -54 22 -54 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M-54 0 C-40 -8 -18 -10 2 -10 C24 -10 42 -8 56 0"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				opacity="0.35"
			/>
			<path
				d="M-40 -16 C-20 -4 -4 2 10 2"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.6"
				opacity="0.6"
			/>
			<path
				d="M-54 0 C-62 -6 -64 6 -54 10 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<path
				d="M50 -12 L74 -26 L70 -2 L76 18 L50 10 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<path
				d="M2 34 Q-4 52 6 70"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-dasharray="3 5"
				opacity="0.55"
			/>
		</g>
	</g>
</svg>

<style>
	.chart-scene {
		width: 100%;
		height: 100%;
	}

	.compass-needle {
		transform-box: fill-box;
		transform-origin: 50% 89%;
		animation: compass-sway 9s ease-in-out infinite;
	}

	.chart-wave {
		animation: wave-drift var(--drift, 7s) ease-in-out infinite alternate;
	}

	.galleon {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: galleon-bob 5.2s ease-in-out infinite;
	}

	.galleon-flag {
		transform-box: fill-box;
		transform-origin: 0% 50%;
		animation: flag-snap 1.8s ease-in-out infinite alternate;
	}

	.serpent-hump {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: serpent-bob 3.4s ease-in-out var(--delay, 0s) infinite;
	}

	.serpent-head {
		transform-box: fill-box;
		transform-origin: 30% 80%;
		animation: serpent-look 4.6s ease-in-out infinite;
	}

	.gull {
		transform-box: fill-box;
		transform-origin: 50% 50%;
		animation: gull-flap 1.4s ease-in-out var(--delay, 0s) infinite alternate;
	}

	.balloon {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: balloon-sway 7s ease-in-out infinite;
	}

	@keyframes compass-sway {
		0%,
		100% {
			transform: rotate(-4deg);
		}
		50% {
			transform: rotate(5deg);
		}
	}

	@keyframes wave-drift {
		from {
			transform: translateX(calc(var(--drift, 7px) * -1));
		}
		to {
			transform: translateX(var(--drift, 7px));
		}
	}

	@keyframes galleon-bob {
		0%,
		100% {
			transform: translateY(0) rotate(-1.2deg);
		}
		50% {
			transform: translateY(-4px) rotate(1.4deg);
		}
	}

	@keyframes flag-snap {
		from {
			transform: skewY(-3deg) scaleX(0.92);
		}
		to {
			transform: skewY(4deg) scaleX(1);
		}
	}

	@keyframes serpent-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-5px);
		}
	}

	@keyframes serpent-look {
		0%,
		100% {
			transform: rotate(-2deg);
		}
		50% {
			transform: rotate(3deg) translateY(-2px);
		}
	}

	@keyframes gull-flap {
		from {
			transform: scaleY(1);
		}
		to {
			transform: scaleY(0.5) translateY(1px);
		}
	}

	@keyframes balloon-sway {
		0%,
		100% {
			transform: translateX(-5px) rotate(-1.5deg);
		}
		50% {
			transform: translateX(6px) rotate(2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.compass-needle,
		.chart-wave,
		.galleon,
		.galleon-flag,
		.serpent-hump,
		.serpent-head,
		.gull,
		.balloon {
			animation: none;
		}
	}
</style>
