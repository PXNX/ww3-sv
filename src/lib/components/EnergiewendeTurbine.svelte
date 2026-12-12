<!--
	A wind turbine for the Energiewende landscape: a tapered paper tower, a nacelle and a
	three-blade rotor with red tips. Purely decorative; the rotor turns slowly unless motion is
	reduced. Positioned by the parent SVG through x/y/scale.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		delay = 0,
		class: className = ''
	}: { x?: number; y?: number; scale?: number; delay?: number; class?: string } = $props();
</script>

<g class={className} transform="translate({x} {y}) scale({scale})">
	<ellipse cx="6" cy="1" rx="12" ry="2.6" fill="var(--color-ink)" opacity="0.16" />
	<!-- the tower -->
	<path
		d="M-4.2 0 L-1.6 -58 L1.6 -58 L4.2 0 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<path d="M-2.8 -12 H2.8" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.3" />
	<path d="M-2.2 -34 H2.2" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.3" />
	<!-- the nacelle -->
	<rect
		x="-7.5"
		y="-64"
		width="13"
		height="7.5"
		rx="2.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	/>
	<!-- the rotor; the invisible circle keeps the spinning group's bounding box centred on the hub -->
	<g transform="translate(1.5 -60.5)">
		<g class="ew-rotor" style:animation-delay="{-delay}s">
			<circle r="30" fill="none" />
			{#each [0, 120, 240] as angle (angle)}
				<g transform="rotate({angle})">
					<path
						d="M0 0 C 3 -6 3.6 -15 1.8 -24 C -0.6 -16 -1.6 -8 0 0 Z"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1.8"
						stroke-linejoin="round"
					/>
					<path
						d="M1.8 -24 L1.2 -28.8 L0.2 -24.2 Z"
						fill="var(--color-tie-red)"
						stroke="var(--color-ink)"
						stroke-width="1.3"
						stroke-linejoin="round"
					/>
				</g>
			{/each}
			<circle r="3" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
			<circle r="1" fill="var(--color-ink)" />
		</g>
	</g>
</g>

<style>
	.ew-rotor {
		transform-box: fill-box;
		transform-origin: center;
		animation: ew-spin 7s linear infinite;
	}

	@keyframes ew-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ew-rotor {
			animation: none;
		}
	}
</style>
