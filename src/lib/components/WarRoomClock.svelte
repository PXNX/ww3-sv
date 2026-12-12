<!--
	A bunker wall clock: an inked paper face with brass ticks, an hour and a minute hand and a
	second hand that ticks once a second. Drawn as an SVG group around its centre, so a parent
	<svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let { rotate = 0 }: { rotate?: number } = $props();

	const ticks = Array.from({ length: 12 }, (_, index) => index * 30);
</script>

<g class="wr-clock" aria-hidden="true" transform="rotate({rotate})">
	<!-- the hard offset shadow and the enamelled rim -->
	<circle cx="2.5" cy="3" r="15" fill="var(--color-ink)" opacity="0.2" />
	<circle r="15" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />
	<circle r="11.5" fill="var(--color-sand)" opacity="0.5" />

	{#each ticks as angle, index (angle)}
		<line
			x1="0"
			y1="-13"
			x2="0"
			y2={index % 3 === 0 ? -10 : -11.4}
			stroke="var(--color-ink)"
			stroke-width={index % 3 === 0 ? 1.8 : 0.9}
			stroke-linecap="round"
			transform="rotate({angle})"
		/>
	{/each}

	<!-- hour, minute and the ticking second hand -->
	<path
		d="M0 0 L0 -6.6"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linecap="round"
		transform="rotate(-42)"
	/>
	<path
		d="M0 0 L0 -9.6"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linecap="round"
		transform="rotate(128)"
	/>
	<g class="wr-clock-second">
		<path d="M0 0 L0 -11" stroke="var(--color-tie-red)" stroke-width="1.2" stroke-linecap="round" />
	</g>
	<circle r="1.8" fill="var(--color-ink)" />
</g>

<style>
	.wr-clock-second {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: wr-clock-tick 60s steps(60) infinite;
	}

	@keyframes wr-clock-tick {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-clock-second {
			animation: none;
		}
	}
</style>
