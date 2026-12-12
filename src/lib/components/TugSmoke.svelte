<!--
	The smoke of the far shelling: three slow columns drifting up over the horizon. Purely
	decorative and hidden from screen readers; the drift stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** Each column: where it rises, how big, and the drift's own rhythm */
	const columns = [
		{ x: 12, scale: 1.1, delay: -2.4, duration: 12 },
		{ x: 50, scale: 0.76, delay: -6.8, duration: 9.5 },
		{ x: 84, scale: 1.2, delay: -4.2, duration: 14 }
	];
</script>

<svg
	class="tug-smoke {className}"
	viewBox="0 0 100 100"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<radialGradient id="{uid}-flash">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.85" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	{#each columns as column (column.x)}
		<g transform="translate({column.x} 0)">
			<g class="smoke-column" style:--delay="{column.delay}s" style:--duration="{column.duration}s">
				<g transform="translate(0 47) scale({column.scale}) translate(0 -47)">
					<path
						class="smoke-fill"
						d="M-6 47 C-10 44 -5 41 -7 37 C-10 33 -5 30 -6 26 C-8 22 -2 19 2 20 C3 16 9 15 10 19 C14 18 15 23 12 26 C15 29 12 33 14 37 C16 41 12 44 13 47 Z"
					/>
					<path class="smoke-shine" d="M-1 43 C-4 39 0 36 -1 32 C-3 28 1 25 2 22" />
				</g>
			</g>
		</g>
	{/each}

	<!-- a shell landing far off, flashing at the foot of the smoke -->
	<circle class="smoke-flash" cx="53" cy="45" r="16" fill="url(#{uid}-flash)" />
</svg>

<style>
	.tug-smoke {
		/* The yard's fixed daylight tones (set on the play field), with the theme tokens as fallback */
		--smoke-ink: var(--scene-ink, var(--color-ink));
		--smoke-paper: var(--scene-paper, var(--color-paper));
		--smoke-slate: var(--scene-slate, var(--color-banner-slate));
	}

	.smoke-column {
		animation: smoke-drift var(--duration) ease-in-out var(--delay) infinite alternate;
	}

	.smoke-fill {
		fill: color-mix(in srgb, var(--smoke-slate) 42%, var(--smoke-paper));
		stroke: var(--smoke-ink);
		stroke-width: 1.1;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}

	.smoke-shine {
		fill: none;
		stroke: var(--smoke-paper);
		stroke-width: 1.4;
		stroke-linecap: round;
		opacity: 0.55;
		vector-effect: non-scaling-stroke;
	}

	@keyframes smoke-drift {
		from {
			transform: translateY(1.4px) skewX(-0.9deg);
		}
		to {
			transform: translateY(-2.4px) skewX(1.1deg);
		}
	}

	.smoke-flash {
		opacity: 0;
		animation: smoke-flash 9s ease-out -2s infinite;
	}

	@keyframes smoke-flash {
		0%,
		8% {
			opacity: 0;
		}
		9% {
			opacity: 1;
		}
		16%,
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.smoke-column,
		.smoke-flash {
			animation: none;
		}
	}
</style>
