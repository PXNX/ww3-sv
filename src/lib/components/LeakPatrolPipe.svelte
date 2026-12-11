<!--
	The pipe running along a room's ceiling: a steel line with flange collars, bolts and a hand
	valve. Stretched to the room width (the strokes keep their weight), so it fits every screen.
	Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	class="leak-pipe {className}"
	viewBox="0 0 120 16"
	preserveAspectRatio="none"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- the pipe itself -->
	<rect
		x="0"
		y="8"
		width="120"
		height="6"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		vector-effect="non-scaling-stroke"
	/>
	<rect x="0" y="9" width="120" height="1.4" fill="var(--color-paper)" opacity="0.35" />
	<rect x="0" y="12.6" width="120" height="1.4" fill="var(--color-ink)" opacity="0.18" />

	<!-- the flange collars at both ends -->
	{#each [4, 109] as x (x)}
		<rect
			{x}
			y="5"
			width="7"
			height="11"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			vector-effect="non-scaling-stroke"
		/>
		<rect x={x + 2.2} y="7" width="2.6" height="1.8" fill="var(--color-ink)" opacity="0.7" />
		<rect x={x + 2.2} y="12.2" width="2.6" height="1.8" fill="var(--color-ink)" opacity="0.7" />
	{/each}

	<!-- the hand valve in the middle -->
	<rect
		x="57.4"
		y="2"
		width="5.2"
		height="6"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
		vector-effect="non-scaling-stroke"
	/>
	<rect
		x="51"
		y="0"
		width="18"
		height="3.6"
		rx="1.8"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
		vector-effect="non-scaling-stroke"
	/>
	<path
		d="M54.5 1.8 H65.5 M60 0 V3.6"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		vector-effect="non-scaling-stroke"
	/>
</svg>

<style>
	.leak-pipe {
		display: block;
		overflow: visible;
	}
</style>
