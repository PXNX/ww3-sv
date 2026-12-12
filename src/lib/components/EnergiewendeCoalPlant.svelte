<!--
	The old coal plant of the Energiewende landscape: two cooling towers, a boiler house, a coal
	pile and a tall chimney with a drifting plume. The parent passes `faded` to sink it into the
	distance behind the ridge. Purely decorative; the smoke stops under reduced motion.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		faded = false,
		class: className = ''
	}: { x?: number; y?: number; scale?: number; faded?: boolean; class?: string } = $props();
</script>

<g class={className} transform="translate({x} {y}) scale({scale})" opacity={faded ? 0.55 : 1}>
	<!-- cooling towers -->
	<g>
		<path
			d="M-48 0 C-52 -12 -42 -20 -39 -31 L-25 -31 C-22 -20 -12 -12 -16 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path
			d="M-43 -8 H-21 M-40 -20 H-24"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.4"
		/>
		<ellipse
			cx="-32"
			cy="-31"
			rx="7"
			ry="2"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
	</g>
	<g transform="translate(14 0) scale(0.72)">
		<path
			d="M-48 0 C-52 -12 -42 -20 -39 -31 L-25 -31 C-22 -20 -12 -12 -16 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path
			d="M-43 -8 H-21 M-40 -20 H-24"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.4"
		/>
		<ellipse
			cx="-32"
			cy="-31"
			rx="7"
			ry="2"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
	</g>

	<!-- the boiler house -->
	<rect
		x="-2"
		y="-19"
		width="28"
		height="19"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path
		d="M-2 -19 L12 -26 L26 -19"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	{#each [3, 12, 21] as wx (wx)}
		<rect
			x={wx}
			y="-14"
			width="5"
			height="5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	{/each}
	<rect
		x="9"
		y="-6"
		width="8"
		height="6"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>

	<!-- the chimney with its plume -->
	<rect
		x="35"
		y="-52"
		width="7"
		height="52"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path d="M35 -42 H42 M35 -36 H42" stroke="var(--color-tie-red)" stroke-width="3" />
	<rect
		x="33.5"
		y="-54"
		width="10"
		height="3.5"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	<g class="ew-plume" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2">
		<circle cx="39" cy="-58" r="3.2" />
		<circle cx="43" cy="-63" r="2.2" />
	</g>
	<g
		class="ew-plume"
		style:animation-delay="-1.6s"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	>
		<circle cx="38" cy="-57" r="2.4" />
		<circle cx="34" cy="-62" r="1.6" />
	</g>

	<!-- the coal pile and the conveyor -->
	<path d="M26 -8 L54 -2" stroke="var(--color-ink)" stroke-width="2" />
	<path d="M30 -8 V0 M40 -6 V0 M50 -3 V0" stroke="var(--color-ink)" stroke-width="1.4" />
	<path d="M50 0 Q58 -11 66 0 Z" fill="var(--color-ink)" opacity="0.75" />
	<path d="M52 -2 L58 -7 L62 -2" stroke="var(--color-paper)" stroke-width="1" opacity="0.35" />

	<!-- the fence along the yard -->
	<path d="M-14 0 H30" stroke="var(--color-ink)" stroke-width="1.4" />
	{#each [-12, -4, 4, 14, 24] as fx (fx)}
		<path d="M{fx} 0 V-4" stroke="var(--color-ink)" stroke-width="1.2" />
	{/each}
</g>

<style>
	.ew-plume {
		transform-box: fill-box;
		transform-origin: bottom left;
		animation: ew-plume 4.2s ease-out infinite;
	}

	@keyframes ew-plume {
		0% {
			transform: translate(0, 2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.85;
		}
		100% {
			transform: translate(-7px, -10px) scale(1.25);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ew-plume {
			animation: none;
		}
	}
</style>
