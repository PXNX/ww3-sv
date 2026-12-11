<!--
	A little haul truck for the mine scene: a dump bed heaped with ore, a stubby cab and two
	heavy wheels. Drawn as an SVG group with the wheels on the origin, so a parent <svg> places
	it with a transform. Purely decorative and still on purpose: no motion of its own.
-->
<script lang="ts">
	let { loaded = true }: { loaded?: boolean } = $props();
</script>

<g aria-hidden="true">
	<!-- the hard shadow on the ground -->
	<ellipse cx="0" cy="1.5" rx="23" ry="3" fill="var(--color-ink)" opacity="0.18" />

	<!-- wheels: treads, hub and the heavy tyre -->
	<g stroke="var(--color-ink)">
		<circle cx="-13" cy="-6.5" r="7" fill="var(--color-ink)" />
		<circle cx="-13" cy="-6.5" r="3.6" fill="var(--color-mustard)" stroke-width="1.4" />
		<circle cx="-13" cy="-6.5" r="1.2" fill="var(--color-ink)" stroke="none" />
		<circle cx="13" cy="-6" r="6" fill="var(--color-ink)" />
		<circle cx="13" cy="-6" r="3" fill="var(--color-mustard)" stroke-width="1.2" />
		<circle cx="13" cy="-6" r="1" fill="var(--color-ink)" stroke="none" />
	</g>

	<!-- chassis -->
	<path
		d="M-21 -8 H19 V-12 H-21 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>

	<!-- the dump bed -->
	<path
		d="M-23 -11 L-25 -27 H2 L-1 -11 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<path d="M-25 -27 H2" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />

	{#if loaded}
		<!-- the ore heap, in the three colours of the crates -->
		<path
			d="M-22 -27 L-18 -34 L-12 -28 L-6 -35 L-1 -27 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<circle
			cx="-15"
			cy="-29"
			r="2.2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="-9"
			y="-32"
			width="4"
			height="4"
			transform="rotate(12 -7 -30)"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="-3"
			cy="-29"
			r="1.6"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	{/if}

	<!-- cab -->
	<path
		d="M1 -11 V-24 H11 L16 -17 V-11 Z"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<rect
		x="4.5"
		y="-21.5"
		width="5.5"
		height="5"
		rx="0.8"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- exhaust and headlight -->
	<path d="M9 -24 V-30" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />
	<circle
		cx="9"
		cy="-31.5"
		r="1.8"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<circle
		cx="16.5"
		cy="-14"
		r="1.6"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
</g>
