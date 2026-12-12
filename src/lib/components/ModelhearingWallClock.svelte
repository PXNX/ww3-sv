<!--
	A hearing-room wall clock: a mustard case, a paper face, twelve hour marks and a second
	hand that ticks. Drawn as an SVG group around its own origin, so a parent <svg> places it
	with a transform. Purely decorative, and the tick stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const ticks = Array.from({ length: 12 }, (_, index) => (index * Math.PI) / 6);
</script>

<g class="hearing-clock {className}" aria-hidden="true">
	<!-- the case and its hard offset shadow -->
	<circle cx="4" cy="5" r="24" fill="var(--color-ink)" opacity="0.18" />
	<circle r="24" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="3.5" />
	<circle r="18.5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />

	<!-- the hour marks, longer on the quarters -->
	{#each ticks as angle, index (angle)}
		<line
			x1={Math.cos(angle) * 14.5}
			y1={Math.sin(angle) * 14.5}
			x2={Math.cos(angle) * (index % 3 === 0 ? 11 : 12.8)}
			y2={Math.sin(angle) * (index % 3 === 0 ? 11 : 12.8)}
			stroke="var(--color-ink)"
			stroke-width={index % 3 === 0 ? 2 : 1}
			stroke-linecap="round"
		/>
	{/each}

	<!-- ten past ten, and a second hand that ticks -->
	<path d="M0 0 L-7 -6" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
	<path d="M0 0 L5 -10" stroke="var(--color-ink)" stroke-width="2.2" stroke-linecap="round" />
	<g class="clock-second">
		<path
			d="M0 -15 L-0.9 0 L0.9 0 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.7"
		/>
	</g>
	<circle r="2.4" fill="var(--color-tie-red)" stroke="var(--color-ink)" stroke-width="1.5" />
</g>

<style>
	.clock-second {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: clock-tick 60s steps(60) infinite;
	}

	@keyframes clock-tick {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.clock-second {
			animation: none;
		}
	}
</style>
