<!--
	A little harbor tugboat with a tire bumper, a mustard funnel and two puffs of smoke, drawn as
	an SVG group with its waterline at the origin. Purely decorative: hidden from screen readers,
	and the bob and smoke stop under reduced motion.
-->
<script lang="ts">
	let { delay = 0 }: { delay?: number } = $props();
</script>

<g class="merge-tug" aria-hidden="true" style:animation-delay={`-${delay}s`}>
	<ellipse cx="0" cy="3" rx="24" ry="2.5" fill="var(--color-ink)" opacity="0.15" />
	<path
		d="M-22 -2 H20 L13 8 H-16 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M-14 2 H13" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.55" />
	<rect
		x="-9"
		y="-14"
		width="17"
		height="12"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="-5"
		y="-11"
		width="10"
		height="4"
		rx="1"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="9"
		y="-12"
		width="7"
		height="10"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path d="M9 -12 H16" stroke="var(--color-ink)" stroke-width="1.8" />
	<circle
		cx="-19"
		cy="0"
		r="3"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<circle
		cx="14"
		cy="1"
		r="2.6"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<g class="merge-tug-smoke" style:animation-delay={`-${delay}s`}>
		<circle
			cx="13"
			cy="-18"
			r="3.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.1"
		/>
	</g>
	<g class="merge-tug-smoke" style:animation-delay={`-${delay + 1.2}s`}>
		<circle
			cx="17"
			cy="-23"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>
</g>

<style>
	.merge-tug {
		animation: merge-tug-bob 3.8s ease-in-out infinite;
	}

	.merge-tug-smoke {
		animation: merge-tug-puff 3.2s ease-out infinite;
	}

	@keyframes merge-tug-bob {
		50% {
			transform: translateY(-1.5px) rotate(-0.5deg);
		}
	}

	@keyframes merge-tug-puff {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.85;
		}
		100% {
			transform: translateY(-12px) scale(1.3);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.merge-tug,
		.merge-tug-smoke {
			animation: none;
		}
	}
</style>
