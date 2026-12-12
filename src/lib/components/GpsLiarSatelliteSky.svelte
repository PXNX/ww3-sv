<!--
	The sky over the harbor: a warm sun, a constellation drawn as a location pin, two satellites
	riding dashed orbits and a scatter of sparkles, with their signals curling down toward the
	van. Drawn as an SVG group so the harbor scene can place it; purely decorative, and the
	twinkle, drift and beacon blink stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const stars = [
		{ x: 18, y: 44, r: 1.4, delay: 0 },
		{ x: 88, y: 12, r: 1.6, delay: -0.6 },
		{ x: 112, y: 62, r: 1.2, delay: -1.2 },
		{ x: 146, y: 26, r: 1.5, delay: -1.8 },
		{ x: 176, y: 72, r: 1.3, delay: -0.3 },
		{ x: 236, y: 14, r: 1.6, delay: -1.5 },
		{ x: 262, y: 66, r: 1.2, delay: -0.9 },
		{ x: 300, y: 40, r: 1.5, delay: -2.1 },
		{ x: 330, y: 82, r: 1.3, delay: -0.5 },
		{ x: 372, y: 18, r: 1.4, delay: -1.1 },
		{ x: 404, y: 58, r: 1.6, delay: -1.7 },
		{ x: 436, y: 30, r: 1.2, delay: -0.2 },
		{ x: 462, y: 70, r: 1.4, delay: -1.4 }
	];

	const sparkles = [
		{ x: 132, y: 8, size: 4, delay: -0.4 },
		{ x: 208, y: 52, size: 3.2, delay: -1.6 },
		{ x: 356, y: 56, size: 3.6, delay: -0.8 },
		{ x: 448, y: 8, size: 3, delay: -2 }
	];
</script>

<g class="gps-sky {className}" aria-hidden="true">
	<!-- the sun, low over the water -->
	<g transform="translate(50 30)">
		<g class="gps-sky-rays" stroke="var(--color-mustard)" stroke-width="2" stroke-linecap="round">
			<path d="M0 -19 V-25" />
			<path d="M0 19 V25" />
			<path d="M-19 0 H-25" />
			<path d="M19 0 H25" />
			<path d="M-13 -13 L-17 -17" />
			<path d="M13 -13 L17 -17" />
			<path d="M-13 13 L-17 17" />
			<path d="M13 13 L17 17" />
		</g>
		<circle
			r="12"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-6 1 Q-3 -2 0 1 T6 1"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			opacity="0.35"
		/>
	</g>

	<!-- the stars -->
	{#each stars as star (star.x + '-' + star.y)}
		<circle
			class="gps-sky-star"
			cx={star.x}
			cy={star.y}
			r={star.r}
			fill="var(--color-ink)"
			opacity="0.55"
			style:animation-delay="{star.delay}s"
		/>
	{/each}
	{#each sparkles as spark (spark.x + '-' + spark.y)}
		<g
			class="gps-sky-spark"
			transform="translate({spark.x} {spark.y})"
			style:animation-delay="{spark.delay}s"
		>
			<path
				d="M0 -{spark.size} L1 -1 L{spark.size} 0 L1 1 L0 {spark.size} L-1 1 L-{spark.size} 0 L-1 -1 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
	{/each}

	<!-- the constellation: a pin, as if the sky itself points at the boat -->
	<g stroke="var(--color-ink)" stroke-width="1" stroke-dasharray="3 3" opacity="0.35" fill="none">
		<path d="M368 22 L386 14 L402 24 L404 42 L388 56 L372 66 L360 46 Z" />
		<path d="M386 14 L388 56" />
	</g>
	{#each [[368, 22, 2.4], [386, 14, 1.8], [402, 24, 2.2], [404, 42, 1.7], [388, 56, 2.3], [372, 66, 1.8], [360, 46, 2]] as [cx, cy, r] (cx + '-' + cy)}
		<circle
			{cx}
			{cy}
			{r}
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	{/each}

	<!-- the orbits -->
	<g fill="none" stroke="var(--color-ink)" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.22">
		<path d="M96 78 Q210 8 330 44 T474 30" />
		<path d="M40 58 Q170 92 300 24 T470 74" />
	</g>

	<!-- a satellite with its solar panels -->
	<g class="gps-sky-sat" transform="translate(196 38) rotate(-12)">
		<path d="M-8 0 H-22 M8 0 H22" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="-38"
			y="-8"
			width="16"
			height="16"
			rx="2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-32 -8 V8 M-26 -8 V8 M-38 -2 H-22 M-38 3 H-22"
			stroke="var(--color-ink)"
			stroke-width="0.9"
			opacity="0.5"
		/>
		<rect
			x="22"
			y="-8"
			width="16"
			height="16"
			rx="2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M28 -8 V8 M34 -8 V8 M22 -2 H38 M22 3 H38"
			stroke="var(--color-ink)"
			stroke-width="0.9"
			opacity="0.5"
		/>
		<rect
			x="-10"
			y="-9"
			width="20"
			height="18"
			rx="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle
			cx="0"
			cy="0"
			r="3.4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path d="M0 -9 V-14" stroke="var(--color-ink)" stroke-width="1.8" />
		<circle
			class="gps-sky-beacon"
			cx="0"
			cy="-16"
			r="2.4"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>

	<!-- a smaller satellite, riding the other orbit -->
	<g class="gps-sky-sat gps-sky-sat-late" transform="translate(316 30) rotate(16) scale(0.7)">
		<path d="M-7 0 H-18 M7 0 H18" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="-30"
			y="-7"
			width="12"
			height="14"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="18"
			y="-7"
			width="12"
			height="14"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-9"
			y="-8"
			width="18"
			height="16"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle
			cx="0"
			cy="0"
			r="3"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.3"
		/>
		<path d="M0 8 V13" stroke="var(--color-ink)" stroke-width="1.8" />
		<circle
			class="gps-sky-beacon gps-sky-beacon-late"
			cx="0"
			cy="15"
			r="2.2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>

	<!-- the signals, curling down toward the dish on the van -->
	<g
		class="gps-sky-signal"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="1.6"
		stroke-dasharray="4 4"
		opacity="0.5"
	>
		<path d="M196 58 C188 76 172 86 154 100" />
		<path d="M312 42 C286 62 220 78 154 100" style:animation-delay="-1.2s" />
	</g>
</g>

<style>
	.gps-sky-star {
		animation: gps-sky-glow 3.2s ease-in-out infinite;
	}

	.gps-sky-spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: gps-sky-twinkle 2.6s ease-in-out infinite;
	}

	.gps-sky-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: gps-sky-turn 26s linear infinite;
	}

	.gps-sky-sat {
		animation: gps-sky-drift 7s ease-in-out infinite;
	}

	.gps-sky-sat-late {
		animation-delay: -3.5s;
	}

	.gps-sky-beacon {
		animation: gps-sky-blink 1.8s steps(1) infinite;
	}

	.gps-sky-beacon-late {
		animation-delay: -0.9s;
	}

	.gps-sky-signal {
		animation: gps-sky-pulse 2.4s ease-in-out infinite;
	}

	@keyframes gps-sky-glow {
		0%,
		100% {
			opacity: 0.9;
		}
		50% {
			opacity: 0.2;
		}
	}

	@keyframes gps-sky-twinkle {
		0%,
		100% {
			opacity: 0.9;
			scale: 1;
		}
		50% {
			opacity: 0.25;
			scale: 0.7;
		}
	}

	@keyframes gps-sky-turn {
		to {
			rotate: 360deg;
		}
	}

	@keyframes gps-sky-drift {
		50% {
			translate: 0 -4px;
		}
	}

	@keyframes gps-sky-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.25;
		}
	}

	@keyframes gps-sky-pulse {
		50% {
			opacity: 0.18;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gps-sky-star,
		.gps-sky-spark,
		.gps-sky-rays,
		.gps-sky-sat,
		.gps-sky-beacon,
		.gps-sky-signal {
			animation: none;
		}
	}
</style>
