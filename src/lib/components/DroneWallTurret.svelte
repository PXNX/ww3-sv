<!--
	A dug-in gun turret on a nest of sandbags, its barrel trained over the rampart. Purely
	decorative: a `<g>` meant to be dropped inside another SVG (DroneWallOutpost).
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** The sandbags of the nest, back row first, alternating between the two fills */
	const BAGS = [
		{ x: -25, y: 1, rx: 14, ry: 7 },
		{ x: -1, y: -1, rx: 14, ry: 7 },
		{ x: 23, y: 1, rx: 13, ry: 6.5 },
		{ x: -35, y: 9, rx: 14, ry: 6.5 },
		{ x: -11, y: 9, rx: 14, ry: 6.5 },
		{ x: 13, y: 9, rx: 14, ry: 6.5 },
		{ x: 35, y: 9, rx: 12, ry: 6 }
	];
</script>

<g class={className} aria-hidden="true">
	<ellipse cx="0" cy="13" rx="46" ry="7" fill="var(--color-ink)" opacity="0.14" />

	<!-- the sandbag nest -->
	{#each BAGS as bag, index (index)}
		<ellipse
			cx={bag.x}
			cy={bag.y}
			rx={bag.rx}
			ry={bag.ry}
			fill={index % 2 === 0 ? 'var(--color-mustard)' : 'var(--color-sand)'}
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path
			d="M{bag.x - bag.rx * 0.45} {bag.y + bag.ry * 0.25} Q{bag.x} {bag.y + bag.ry * 0.55} {bag.x +
				bag.rx * 0.45} {bag.y + bag.ry * 0.2}"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.3"
		/>
	{/each}

	<!-- the mount and the armoured housing -->
	<path
		d="M-13 -5 L13 -5 L9 -18 L-9 -18 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<rect
		x="-17"
		y="-31"
		width="34"
		height="15"
		rx="4"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect x="-12" y="-29" width="24" height="3" fill="var(--color-flag-blue)" />
	<rect x="-12" y="-26" width="24" height="3" fill="var(--color-explosion-yellow)" />
	<circle cx="-11" cy="-21" r="1.4" fill="var(--color-paper)" />
	<circle cx="11" cy="-21" r="1.4" fill="var(--color-paper)" />

	<!-- the shield plate in front -->
	<path
		d="M-16 -14 L16 -14 L14 -2 L-14 -2 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M-10 -8 H10" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.5" />

	<!-- the barrel, pointed up and away -->
	<g transform="rotate(-14 6 -24)">
		<rect
			x="6"
			y="-27"
			width="36"
			height="7"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="40"
			y="-28.5"
			width="8"
			height="10"
			rx="2"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path d="M12 -24 H32" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.5" />
	</g>

	<!-- the antenna and its little red lamp -->
	<path d="M-9 -31 V-42" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />
	<circle
		class="dw-lamp"
		cx="-9"
		cy="-44"
		r="2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- spent casings on the ground -->
	<rect
		x="31"
		y="8"
		width="4"
		height="8"
		rx="1.6"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		transform="rotate(18 33 12)"
	/>
	<rect
		x="38"
		y="10"
		width="3.4"
		height="7"
		rx="1.4"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		transform="rotate(-12 40 13)"
	/>
</g>

<style>
	.dw-lamp {
		animation: dw-lamp 2.2s steps(1) infinite;
	}
	@keyframes dw-lamp {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.2;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dw-lamp {
			animation: none;
		}
	}
</style>
