<!--
	A ranking dial for the control-room wall: a mustard bezel, a paper face with a red
	over-reach zone and a wobbling needle. Drawn around its own origin, so the scene places it
	with a transform. Decorative: hidden from screen readers, and the wobble stops under
	reduced motion.
-->
<script lang="ts">
	let {
		angle = -30,
		tone = 'var(--color-explosion-yellow)',
		delay = 0,
		class: className = ''
	}: {
		angle?: number;
		tone?: string;
		delay?: number;
		class?: string;
	} = $props();

	// Ticks around the top of the face, leaving the bottom open like a gauge
	const ticks = Array.from({ length: 13 }, (_, index) => {
		const rad = ((150 + index * 20) * Math.PI) / 180;
		return {
			x1: Math.cos(rad) * 8,
			y1: Math.sin(rad) * 8,
			x2: Math.cos(rad) * 10.2,
			y2: Math.sin(rad) * 10.2
		};
	});
</script>

<g class="ranking-dial {className}" aria-hidden="true">
	<!-- the hard offset shadow -->
	<circle cx="2.5" cy="3" r="20" fill="var(--color-ink)" opacity="0.16" />
	<!-- the bezel and the paper face -->
	<circle r="20" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="3" />
	<circle r="14.5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
	<!-- the over-reach zone on the right of the scale -->
	<path
		d="M10.83 -6.25 A12.5 12.5 0 0 1 10.83 6.25"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="2.4"
	/>
	{#each ticks as tick, index (index)}
		<line
			x1={tick.x1}
			y1={tick.y1}
			x2={tick.x2}
			y2={tick.y2}
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.55"
		/>
	{/each}
	<!-- the needle -->
	<g class="dial-needle" style:--angle={`${angle}deg`} style:--delay={`${delay}s`}>
		<path d="M0 0 V-10" stroke="var(--color-ink)" stroke-width="2.4" stroke-linecap="round" />
		<path d="M-3 -7.5 L0 -13 L3 -7.5 Z" fill="var(--color-ink)" />
	</g>
	<circle r="3" fill={tone} stroke="var(--color-ink)" stroke-width="1.8" />
</g>

<style>
	.dial-needle {
		transform: rotate(var(--angle));
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: dial-wobble 3.6s ease-in-out infinite;
		animation-delay: var(--delay, 0s);
	}

	@keyframes dial-wobble {
		0%,
		100% {
			transform: rotate(calc(var(--angle) - 4deg));
		}
		50% {
			transform: rotate(calc(var(--angle) + 4deg));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dial-needle {
			animation: none;
		}
	}
</style>
