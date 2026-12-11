<!--
	A parlour wall clock for the poll room: a mustard case, a paper face and a pendulum that
	swings. Drawn as an SVG group around its own origin, so a parent <svg> places it with a
	transform. Purely decorative: hidden from screen readers, and the swing stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const ticks = Array.from({ length: 12 }, (_, index) => (index * Math.PI) / 6);
</script>

<g class="wall-clock {className}" aria-hidden="true">
	<!-- the case and its hard offset shadow -->
	<circle cx="4" cy="5" r="27" fill="var(--color-ink)" opacity="0.18" />
	<circle r="27" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="3.5" />
	<circle r="21" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />

	<!-- the hour marks, longer on the quarters -->
	{#each ticks as angle, index (angle)}
		<line
			x1={Math.cos(angle) * 15}
			y1={Math.sin(angle) * 15}
			x2={Math.cos(angle) * (index % 3 === 0 ? 11.5 : 13.3)}
			y2={Math.sin(angle) * (index % 3 === 0 ? 11.5 : 13.3)}
			stroke="var(--color-ink)"
			stroke-width={index % 3 === 0 ? 2 : 1}
			stroke-linecap="round"
		/>
	{/each}

	<!-- the hands, set to ten past ten -->
	<path d="M0 0 L-7 -6" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
	<path d="M0 0 L5 -10" stroke="var(--color-ink)" stroke-width="2.2" stroke-linecap="round" />
	<circle r="2.6" fill="var(--color-tie-red)" stroke="var(--color-ink)" stroke-width="1.5" />

	<!-- the pendulum swings below the case -->
	<g transform="translate(0 27)">
		<g class="clock-pendulum">
			<path d="M0 0 V17" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cy="21"
				r="5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cy="21" r="1.6" fill="var(--color-ink)" />
		</g>
	</g>
</g>

<style>
	.clock-pendulum {
		transform-box: fill-box;
		transform-origin: 50% 0;
		animation: clock-swing 2.8s ease-in-out infinite;
	}

	@keyframes clock-swing {
		0%,
		100% {
			transform: rotate(-9deg);
		}
		50% {
			transform: rotate(9deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.clock-pendulum {
			animation: none;
		}
	}
</style>
