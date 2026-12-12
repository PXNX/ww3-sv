<!--
	A line of barbed wire strung between leaning wooden posts, a tin can hanging off it. Purely
	decorative: an SVG strip that stretches to the width it is given. Used in front of the
	Drone Wall ramparts, and as a small divider on the pause card.
-->
<script lang="ts">
	let {
		class: className = '',
		x,
		y,
		width,
		height
	}: {
		class?: string;
		/** Position and size when nested inside another SVG; the class sizes it in HTML */
		x?: number | string;
		y?: number | string;
		width?: number | string;
		height?: number | string;
	} = $props();

	const POSTS = [24, 210, 396];
	const BARBS = [58, 104, 158, 252, 300, 348];
	/** The sag of the middle strand at a given x, matching the curve below */
	const sag = (bx: number) => Math.sin((bx / 420) * Math.PI * 2) * 2;
</script>

<svg
	{x}
	{y}
	{width}
	{height}
	viewBox="0 0 420 28"
	preserveAspectRatio="none"
	class={className}
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- the posts, with a dark grain line -->
	{#each POSTS as px (px)}
		<g transform="translate({px} 0)">
			<path
				d="M-3.5 27 L-2.5 7 L2.5 7 L3.5 27"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>
			<path d="M-4.5 6 H4.5" stroke="var(--color-ink)" stroke-width="2.6" stroke-linecap="round" />
			<path d="M-1 12 V24" stroke="var(--color-ink)" stroke-width="0.9" opacity="0.35" />
		</g>
	{/each}

	<!-- three strands, sagging between the posts -->
	<path d="M0 6 Q105 11 210 6 T420 6" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />
	<path d="M0 13 Q105 18 210 13 T420 13" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />
	<path d="M0 20 Q105 24 210 20 T420 20" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />

	<!-- barbs twisted onto the middle strand -->
	{#each BARBS as bx, index (bx)}
		{@const by = 13 + sag(bx)}
		<path
			d="M{bx - 3.5} {by - 3.5} L{bx + 3.5} {by + 3.5} M{bx + 3.5} {by - 3.5} L{bx - 3.5} {by +
				3.5}"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
		/>
		{#if index % 3 === 1}
			<circle cx={bx} cy={by} r="1.1" fill="var(--color-ink)" />
		{/if}
	{/each}

	<!-- a tin can strung to the wire, rattling in the wind -->
	<g transform="translate(300 15)">
		<g class="dw-can">
			<path d="M0 0 V7" stroke="var(--color-ink)" stroke-width="1" />
			<rect
				x="-4"
				y="7"
				width="8"
				height="10"
				rx="1.5"
				fill="var(--color-sky)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M-3.2 10 H3.2" stroke="var(--color-paper)" stroke-width="1" opacity="0.6" />
		</g>
	</g>
</svg>

<style>
	.dw-can {
		transform-box: fill-box;
		transform-origin: top center;
		animation: dw-can 4.2s ease-in-out infinite;
	}
	@keyframes dw-can {
		0%,
		100% {
			transform: rotate(6deg);
		}
		50% {
			transform: rotate(-7deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dw-can {
			animation: none;
		}
	}
</style>
