<!--
	The bank alarm: a brass-mounted red dome on the wall. `on` makes it flash and throw its rays;
	the flash is an ambient loop and stops under reduced motion. Purely decorative.
-->
<script lang="ts">
	let { on = false, class: className = '' }: { on?: boolean; class?: string } = $props();
</script>

<svg
	viewBox="0 0 32 32"
	class="alarm block {className}"
	class:alarm-on={on}
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if on}
		<g class="alarm-rays" stroke="var(--color-explosion-yellow)" stroke-width="2">
			<path d="M5 9 L2 6 M27 9 L30 6 M3 19 H0 M32 19 H29" />
		</g>
	{/if}
	<!-- the wall bracket -->
	<rect
		x="7"
		y="23"
		width="18"
		height="5"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<!-- the dome -->
	<path
		class="alarm-dome"
		d="M8 23 Q8 8 16 5 Q24 8 24 23 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M11 20 Q11 11 15 8" stroke="var(--color-paper)" stroke-width="2" opacity="0.55" />
	<!-- the cap and the clapper -->
	<circle
		cx="16"
		cy="5"
		r="2.5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle cx="16" cy="27" r="1.6" fill="var(--color-ink)" />
</svg>

<style>
	.alarm-on .alarm-dome {
		animation: alarm-flash 0.9s steps(1) infinite;
	}

	.alarm-on .alarm-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: alarm-rays 0.9s steps(1) infinite;
	}

	@keyframes alarm-flash {
		0%,
		49% {
			fill: var(--color-tie-red);
		}
		50%,
		100% {
			fill: var(--color-explosion-yellow);
		}
	}

	@keyframes alarm-rays {
		0%,
		49% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.alarm-on .alarm-dome,
		.alarm-on .alarm-rays {
			animation: none;
		}
	}
</style>
