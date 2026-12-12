<!--
	A little German village for the Energiewende landscape: a church with a slate spire and a
	clock, half-timbered houses with red roofs, trees and a fence. Purely decorative.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		class: className = ''
	}: { x?: number; y?: number; scale?: number; class?: string } = $props();
</script>

<g class={className} transform="translate({x} {y}) scale({scale})">
	<ellipse cx="0" cy="1" rx="52" ry="4" fill="var(--color-ink)" opacity="0.12" />

	<!-- the church: nave, red roof, tower with a slate spire -->
	<rect
		x="-36"
		y="-15"
		width="22"
		height="15"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path
		d="M-38 -15 L-25 -27 L-12 -15 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<rect
		x="-13"
		y="-40"
		width="12"
		height="40"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path
		d="M-16 -40 L-7 -58 L2 -40 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<path d="M-7 -58 V-65 M-11 -61 H-3" stroke="var(--color-ink)" stroke-width="1.8" />
	<circle
		cx="-7"
		cy="-33"
		r="3"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<path d="M-7 -33 V-35" stroke="var(--color-ink)" stroke-width="1" />
	<rect
		x="-9"
		y="-13"
		width="4"
		height="13"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<circle cx="-25" cy="-19" r="2.4" fill="var(--color-flag-blue)" stroke="var(--color-ink)" />

	<!-- the half-timbered house on the right -->
	<rect
		x="12"
		y="-14"
		width="20"
		height="14"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path
		d="M9 -14 L22 -24 L35 -14 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<path
		d="M12 -7 H32 M18 -1 V-14 M26 -1 V-14"
		stroke="var(--color-ink)"
		stroke-width="1.2"
		opacity="0.7"
	/>
	<rect
		x="16"
		y="-10"
		width="4"
		height="4"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="25"
		y="-10"
		width="4"
		height="4"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="20"
		y="-4"
		width="5"
		height="4"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>

	<!-- a smaller house further right and one behind the church -->
	<rect
		x="38"
		y="-11"
		width="14"
		height="11"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path
		d="M36 -11 L45 -19 L54 -11 Z"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<rect
		x="41"
		y="-7"
		width="3.5"
		height="3.5"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="-48"
		y="-18"
		width="10"
		height="9"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path
		d="M-50 -18 L-43 -24 L-36 -18 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>

	<!-- trees -->
	<g>
		<path d="M7 0 V-6" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			cx="7"
			cy="-12"
			r="7"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
	</g>
	<g>
		<path d="M56 0 V-4" stroke="var(--color-ink)" stroke-width="1.6" />
		<circle
			cx="56"
			cy="-9"
			r="5"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
	</g>

	<!-- the fence along the lane -->
	<path
		d="M-52 0 H-44 M-40 0 H-38"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linecap="round"
	/>
</g>
