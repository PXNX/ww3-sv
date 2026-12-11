<!--
	The trending ticker: a dark strip with rising and falling arrows and short readings. Drawn
	from its top-left corner, so the scene places it with a transform. Decorative: hidden from
	screen readers, and the live dot stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const readings = [
		{ up: true, value: '12' },
		{ up: false, value: '4' },
		{ up: true, value: '9' },
		{ up: true, value: '24' },
		{ up: false, value: '7' }
	];
</script>

<g class="feed-ticker {className}" aria-hidden="true">
	<rect x="3" y="4" width="168" height="20" rx="4" fill="var(--color-ink)" opacity="0.16" />
	<rect
		width="168"
		height="20"
		rx="4"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<!-- the live dot and its divider -->
	<circle class="ticker-live" cx="11" cy="10" r="3" fill="var(--color-tie-red)" />
	<path d="M20 4.5 V15.5" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.6" />
	<!-- the readings -->
	{#each readings as reading, index (index)}
		{@const x = 28 + index * 27}
		{#if reading.up}
			<path d="M{x} 8 L{x + 3.1} 4.5 L{x + 6.2} 8 Z" fill="var(--color-khaki)" />
		{:else}
			<path d="M{x} 6.5 L{x + 3.1} 10 L{x + 6.2} 6.5 Z" fill="var(--color-tie-red)" />
		{/if}
		<text
			x={x + 8}
			y="13"
			font-family="var(--font-display)"
			font-size="8"
			font-weight="700"
			fill="var(--color-paper)">{reading.value}</text
		>
	{/each}
</g>

<style>
	.ticker-live {
		animation: ticker-pulse 1.6s ease-in-out infinite;
	}

	@keyframes ticker-pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ticker-live {
			animation: none;
		}
	}
</style>
