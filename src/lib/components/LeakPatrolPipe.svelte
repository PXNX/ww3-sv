<!--
	The sprinkler line running along a room's ceiling in the marble corridor: a brass pipe on
	wall brackets, a red fire valve, sprinkler heads with their deflectors and a droplet at one
	of them. Stretched to the room width (the strokes keep their weight), so it fits every
	screen. Purely decorative.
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
		y="7"
		width="120"
		height="6"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		vector-effect="non-scaling-stroke"
	/>
	<rect x="0" y="8" width="120" height="1.2" fill="var(--color-paper)" opacity="0.35" />
	<rect x="0" y="11.4" width="120" height="1.2" fill="var(--color-ink)" opacity="0.18" />

	<!-- the wall brackets at both ends -->
	{#each [3, 111] as x (x)}
		<rect
			{x}
			y="5"
			width="6"
			height="10"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			vector-effect="non-scaling-stroke"
		/>
		<rect x={x + 1.8} y="7" width="2.4" height="1.6" fill="var(--color-ink)" opacity="0.7" />
		<rect x={x + 1.8} y="11.2" width="2.4" height="1.6" fill="var(--color-ink)" opacity="0.7" />
	{/each}

	<!-- the red fire valve -->
	<rect
		x="40.6"
		y="3"
		width="4.8"
		height="5"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.3"
		vector-effect="non-scaling-stroke"
	/>
	<circle
		cx="43"
		cy="2.6"
		r="4.4"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="3.4"
		vector-effect="non-scaling-stroke"
	/>
	<circle
		cx="43"
		cy="2.6"
		r="4.4"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="2"
		vector-effect="non-scaling-stroke"
	/>
	<path
		d="M38.6 2.6 H47.4 M43 -1.8 V7"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		vector-effect="non-scaling-stroke"
	/>

	<!-- the sprinkler heads, one of them dripping -->
	{#each [24, 72, 96] as x (x)}
		<path
			d="M{x} 12.5 V15"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			vector-effect="non-scaling-stroke"
		/>
		<rect
			x={x - 3}
			y="14.4"
			width="6"
			height="1.5"
			rx="0.7"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
			vector-effect="non-scaling-stroke"
		/>
	{/each}
	<path
		d="M72 16.2 q1.8 2.6 0 3.6 q-1.8 -1 0 -3.6"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="0.8"
		vector-effect="non-scaling-stroke"
	/>
</svg>

<style>
	.leak-pipe {
		display: block;
		width: 100%;
		overflow: visible;
		pointer-events: none;
	}
</style>
