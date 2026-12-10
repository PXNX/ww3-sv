<!--
	The radar sweep over the Fleet Hunt grid: three range rings, a crosshair and a turning beam
	with a few fading blips. It lies above the cells but below the effects, takes no pointer
	events, and stops turning (keeping a faint static beam) under reduced motion.
-->
<script lang="ts">
	let { reduced = false }: { reduced?: boolean } = $props();

	const blips = [
		{ x: 31, y: 38, delay: -1.2 },
		{ x: 64, y: 57, delay: -3.4 },
		{ x: 44, y: 72, delay: -5.1 },
		{ x: 76, y: 30, delay: -2.3 }
	];
</script>

<div class="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
	<svg
		class="absolute inset-0 size-full"
		viewBox="0 0 100 100"
		preserveAspectRatio="none"
		focusable="false"
	>
		<g fill="none" stroke="#7dffc8" stroke-width="0.14" opacity="0.16">
			<circle cx="50" cy="50" r="16" />
			<circle cx="50" cy="50" r="32" />
			<circle cx="50" cy="50" r="48" />
			<path d="M50 0 V100 M0 50 H100" stroke-dasharray="0.8 2" opacity="0.55" />
		</g>
		<g fill="#7dffc8">
			{#each blips as blip (blip.x)}
				<circle
					cx={blip.x}
					cy={blip.y}
					r="0.5"
					class="blip"
					class:blip-dim={reduced}
					style="animation-delay: {blip.delay}s"
				/>
			{/each}
		</g>
	</svg>
	<div class="radar-sweep absolute inset-0" class:still={reduced}></div>
	<div class="radar-vignette absolute inset-0"></div>
</div>

<style>
	.radar-sweep {
		background: conic-gradient(
			from 0deg,
			transparent 0deg 292deg,
			rgb(125 255 200 / 0.05) 322deg,
			rgb(125 255 200 / 0.18) 352deg,
			rgb(125 255 200 / 0.4) 360deg
		);
		-webkit-mask-image: radial-gradient(circle at 50% 50%, transparent 0 5%, black 18%);
		mask-image: radial-gradient(circle at 50% 50%, transparent 0 5%, black 18%);
		mix-blend-mode: screen;
		animation: radar-turn 7.5s linear infinite;
		will-change: transform;
	}

	.radar-sweep.still {
		animation: none;
		opacity: 0.4;
	}

	.blip {
		opacity: 0.12;
		animation: radar-blip 7.5s linear infinite;
	}

	.blip-dim {
		animation: none;
		opacity: 0.35;
	}

	.radar-vignette {
		background: radial-gradient(ellipse at 50% 50%, transparent 58%, rgb(0 10 20 / 0.3));
	}

	@keyframes radar-turn {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes radar-blip {
		0%,
		92%,
		100% {
			opacity: 0.12;
		}
		96% {
			opacity: 0.7;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.radar-sweep,
		.blip {
			animation: none;
		}
	}
</style>
