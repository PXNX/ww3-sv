<!--
	A flare hanging over no man's land, trailing its smoke, with a few crows circling
	below it. Purely decorative and hidden from screen readers; the fall, the flicker
	and the wingbeats all stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** The crows: where each one circles and how far off its wingbeat is */
	const crows = [
		{ x: 112, y: 20, delay: -0.2, drift: 3.5, duration: 15 },
		{ x: 146, y: 40, delay: -1.1, drift: -2.5, duration: 18 },
		{ x: 122, y: 60, delay: -0.6, drift: 2, duration: 13 }
	];
</script>

<svg class="tug-sky-watch {className}" viewBox="0 0 180 120" aria-hidden="true" focusable="false">
	<defs>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.9" />
			<stop offset="0.45" stop-color="var(--color-explosion-yellow)" stop-opacity="0.35" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<!-- the flare and its trail -->
	<g transform="translate(46 34)">
		<g class="flare">
			<circle r="17" fill="url(#{uid}-glow)" />
			<path
				class="flare-trail"
				d="M0 5 C-4 22 -6 42 -14 62"
				fill="none"
				stroke="var(--scene-paper, var(--color-paper))"
				stroke-width="2.2"
				stroke-linecap="round"
				opacity="0.75"
			/>
			<path
				class="flare-trail"
				d="M0 5 C-4 22 -6 42 -14 62"
				fill="none"
				stroke="var(--scene-ink, var(--color-ink))"
				stroke-width="1.1"
				stroke-dasharray="2 5"
				stroke-linecap="round"
				opacity="0.5"
			/>
			<path
				class="flare-star"
				d="M0 -8 L2.2 -2.2 L8 0 L2.2 2.2 L0 8 L-2.2 2.2 L-8 0 L-2.2 -2.2 Z"
			/>
			<circle r="2.2" fill="var(--scene-paper, var(--color-paper))" />
		</g>
	</g>

	<!-- crows wheeling under it -->
	{#each crows as crow (crow.x + '-' + crow.y)}
		<g transform="translate({crow.x} {crow.y})">
			<g class="crow-drift" style:--drift="{crow.drift}px" style:--duration="{crow.duration}s">
				<g class="crow" style:--delay="{crow.delay}s">
					<path class="crow-wing" d="M-1 0 C-4 -5 -9 -7 -13 -4 C-9 -3 -5 0 -1 2 Z" />
					<path class="crow-wing" d="M1 0 C4 -5 9 -7 13 -4 C9 -3 5 0 1 2 Z" />
					<path class="crow-body" d="M-2 1 C-1 -3 1 -3 2 1 C1 3 -1 3 -2 1 Z" />
					<path class="crow-tail" d="M-1 2 L-4 6 L-1 4 Z" />
				</g>
			</g>
		</g>
	{/each}
</svg>

<style>
	.tug-sky-watch {
		/* The yard's fixed daylight tones (set on the play field), with the theme tokens as fallback */
		--watch-ink: var(--scene-ink, var(--color-ink));
		--watch-paper: var(--scene-paper, var(--color-paper));
	}

	.flare {
		animation: flare-fall 13s ease-in -6s infinite;
		transform-box: fill-box;
		transform-origin: center;
	}

	.flare-star {
		fill: var(--color-explosion-yellow);
		stroke: var(--watch-ink);
		stroke-width: 1.3;
		stroke-linejoin: round;
		animation: flare-flicker 0.7s steps(2) infinite;
	}

	.crow-drift {
		animation: crow-drift var(--duration) ease-in-out infinite alternate;
	}

	.crow {
		transform-box: fill-box;
		transform-origin: center;
		animation: crow-flap 0.9s ease-in-out var(--delay) infinite alternate;
	}

	.crow-wing,
	.crow-body,
	.crow-tail {
		fill: var(--watch-ink);
	}

	@keyframes flare-fall {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		7% {
			opacity: 1;
		}
		72% {
			opacity: 0.9;
		}
		100% {
			transform: translate(-11px, 34px);
			opacity: 0;
		}
	}

	@keyframes flare-flicker {
		0% {
			opacity: 1;
		}
		100% {
			opacity: 0.65;
		}
	}

	@keyframes crow-flap {
		from {
			transform: scaleY(1);
		}
		to {
			transform: scaleY(0.55) translateY(1px);
		}
	}

	@keyframes crow-drift {
		from {
			transform: translateX(calc(var(--drift) * -1)) translateY(2px);
		}
		to {
			transform: translateX(var(--drift)) translateY(-2px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flare,
		.flare-star,
		.crow,
		.crow-drift {
			animation: none;
		}
	}
</style>
