<!--
	The surrender clock beside the timer bar: a small clock face whose ring and hand follow the
	time that is left. It is purely decorative - the bar already carries the value - so it is hidden
	from screen readers, and it only pulses (never in reduced motion) once the last quarter starts.
-->
<script lang="ts">
	let { value }: { value: number } = $props();

	const RADIUS = 8;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
	const left = $derived(Math.min(1, Math.max(0, value)));
	const urgent = $derived(left < 0.25);
	const color = $derived(urgent ? 'var(--color-tie-red)' : 'var(--color-mustard)');
</script>

<svg
	viewBox="0 0 24 24"
	class="size-6 shrink-0"
	class:surrender-urgent={urgent}
	aria-hidden="true"
	focusable="false"
>
	<circle
		cx="12"
		cy="12"
		r="10.2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<circle
		cx="12"
		cy="12"
		r={RADIUS}
		fill="none"
		stroke="var(--color-ink)"
		stroke-opacity="0.14"
		stroke-width="3"
	/>
	<circle
		cx="12"
		cy="12"
		r={RADIUS}
		fill="none"
		stroke={color}
		stroke-width="3"
		stroke-linecap="round"
		stroke-dasharray={CIRCUMFERENCE}
		stroke-dashoffset={CIRCUMFERENCE * (1 - left)}
		transform="rotate(-90 12 12)"
	/>
	{#each [0, 90, 180, 270] as tick (tick)}
		<line
			x1="12"
			y1="5.6"
			x2="12"
			y2="6.8"
			stroke="var(--color-ink)"
			stroke-width="1"
			stroke-linecap="round"
			stroke-opacity="0.55"
			transform="rotate({tick} 12 12)"
		/>
	{/each}
	<line
		x1="12"
		y1="12"
		x2="12"
		y2="7.4"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linecap="round"
		transform="rotate({360 * (1 - left)} 12 12)"
	/>
	<line
		x1="12"
		y1="12"
		x2="12"
		y2="9.6"
		stroke={color}
		stroke-width="2.2"
		stroke-linecap="round"
		transform="rotate({360 * (1 - left) * 12} 12 12)"
	/>
	<circle cx="12" cy="12" r="1.15" fill="var(--color-ink)" />
</svg>

<style>
	.surrender-urgent {
		animation: surrender-pulse 0.9s ease-in-out infinite;
	}

	@keyframes surrender-pulse {
		50% {
			opacity: 0.55;
			transform: scale(0.92);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.surrender-urgent {
			animation: none;
		}
	}
</style>
