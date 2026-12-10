<!--
	One piece of office furniture for the Bureaucracy Maze floor plan: a desk with its chair, a
	filing cabinet, a rubber plant, a water cooler, a copier, an abandoned chair with a jacket, a
	wall clock or a small stack of papers. Drawn in a 4 by 3 box with the origin at the top left,
	so MazeBoard can drop it into a corner of a room. Purely decorative.
-->
<script lang="ts">
	import type { ExtraKind, PropKind } from '#lib/game/maze/decor.js';

	let {
		kind,
		x = 0,
		y = 0,
		scale = 1,
		tilt = 0
	}: {
		kind: PropKind | ExtraKind | 'clock';
		x?: number;
		y?: number;
		scale?: number;
		tilt?: number;
	} = $props();
</script>

<g
	transform="translate({x} {y}) scale({scale}) rotate({tilt} 2 1.5)"
	aria-hidden="true"
	fill="none"
	stroke="var(--color-ink)"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if kind === 'desk'}
		<!-- Chair tucked under the desk -->
		<rect
			x="1.15"
			y="2"
			width="2"
			height="0.95"
			rx="0.4"
			fill="var(--color-banner-slate)"
			stroke-width="0.2"
		/>
		<path d="M1.35 2.05a0.8 0.8 0 0 1 1.6 0" stroke-width="0.18" />
		<!-- Desktop -->
		<rect x="0.1" y="0.3" width="3.8" height="1.65" rx="0.18" fill="#c19a6b" stroke-width="0.26" />
		<path d="M0.28 1.78h3.45" stroke-width="0.12" opacity="0.35" />
		<!-- Monitor and keyboard -->
		<rect
			x="0.45"
			y="0.5"
			width="1.15"
			height="0.8"
			rx="0.1"
			fill="var(--color-paper)"
			stroke-width="0.18"
		/>
		<rect
			x="0.58"
			y="0.63"
			width="0.9"
			height="0.5"
			fill="var(--color-banner-slate)"
			opacity="0.7"
		/>
		<rect
			x="1.75"
			y="0.95"
			width="0.75"
			height="0.28"
			rx="0.05"
			fill="var(--color-paper)"
			stroke-width="0.12"
		/>
		<!-- Forms and a mug -->
		<rect
			x="2.75"
			y="0.5"
			width="0.85"
			height="1.05"
			rx="0.05"
			fill="var(--color-paper)"
			stroke-width="0.12"
			transform="rotate(8 3.2 1)"
		/>
		<path d="M2.85 0.82h0.6M2.85 1.02h0.6M2.85 1.22h0.45" stroke-width="0.08" opacity="0.5" />
		<circle cx="3.35" cy="1.65" r="0.17" fill="var(--color-tie-red)" stroke-width="0.1" />
	{:else if kind === 'cabinet'}
		<!-- A paper has jammed the top drawer again -->
		<rect
			x="1.9"
			y="0.02"
			width="0.95"
			height="0.6"
			rx="0.04"
			fill="var(--color-paper)"
			stroke-width="0.12"
			transform="rotate(-8 2.35 0.32)"
		/>
		<path d="M2.05 0.25h0.6M2.05 0.4h0.45" stroke-width="0.07" opacity="0.5" />
		<rect
			x="0.6"
			y="0.35"
			width="2.5"
			height="2.45"
			rx="0.12"
			fill="var(--color-banner-slate)"
			stroke-width="0.24"
		/>
		<path d="M0.6 1.15h2.5M0.6 1.95h2.5" stroke-width="0.14" opacity="0.7" />
		{#each [0.72, 1.52, 2.32] as drawerY (drawerY)}
			<rect
				x="1.45"
				y={drawerY}
				width="0.8"
				height="0.14"
				rx="0.07"
				fill="var(--color-paper)"
				stroke-width="0.08"
			/>
			<rect
				x="0.85"
				y={drawerY - 0.1}
				width="0.42"
				height="0.3"
				rx="0.03"
				fill="var(--color-paper)"
				stroke-width="0.08"
			/>
		{/each}
	{:else if kind === 'plant'}
		<!-- Rubber plant: big glossy leaves, a terracotta pot -->
		<ellipse
			cx="2.05"
			cy="1.1"
			rx="0.34"
			ry="1.05"
			fill="var(--color-khaki)"
			stroke-width="0.16"
			transform="rotate(-8 2.05 1.1)"
		/>
		<ellipse
			cx="1.45"
			cy="1.3"
			rx="0.32"
			ry="0.9"
			fill="var(--color-khaki)"
			stroke-width="0.16"
			transform="rotate(-38 1.45 1.3)"
		/>
		<ellipse
			cx="2.65"
			cy="1.3"
			rx="0.32"
			ry="0.9"
			fill="var(--color-khaki)"
			stroke-width="0.16"
			transform="rotate(38 2.65 1.3)"
		/>
		<ellipse
			cx="1.12"
			cy="1.75"
			rx="0.28"
			ry="0.7"
			fill="var(--color-khaki)"
			stroke-width="0.14"
			transform="rotate(-62 1.12 1.75)"
		/>
		<ellipse
			cx="2.98"
			cy="1.75"
			rx="0.28"
			ry="0.7"
			fill="var(--color-khaki)"
			stroke-width="0.14"
			transform="rotate(62 2.98 1.75)"
		/>
		<path
			d="M2.05 2.2V0.55M2.05 1.4l-0.55-0.5M2.05 1.7l0.5-0.45"
			stroke-width="0.1"
			opacity="0.5"
		/>
		<path d="M1.1 2.25h1.9l-0.3 0.75h-1.3z" fill="#c46a4a" stroke-width="0.2" />
		<path d="M1.12 2.25h1.86" stroke-width="0.13" />
	{:else if kind === 'cooler'}
		<!-- Water cooler: bottle, tap, a stack of paper cups -->
		<rect
			x="1"
			y="1.9"
			width="1.4"
			height="0.85"
			rx="0.1"
			fill="var(--color-paper)"
			stroke-width="0.18"
		/>
		<rect
			x="1.15"
			y="0.5"
			width="1.1"
			height="1.35"
			rx="0.35"
			fill="var(--color-flag-blue)"
			fill-opacity="0.55"
			stroke-width="0.18"
		/>
		<path d="M1.22 1.25h0.96" stroke-width="0.1" opacity="0.4" />
		<rect
			x="1.35"
			y="0.28"
			width="0.7"
			height="0.26"
			rx="0.08"
			fill="var(--color-banner-slate)"
			stroke-width="0.14"
		/>
		<path d="M1.55 1.95v0.35h0.3v-0.35" stroke-width="0.12" fill="var(--color-tie-red)" />
		<path d="M2.55 1.75l0.16 0.5h0.34l0.16-0.5z" fill="var(--color-paper)" stroke-width="0.1" />
		<circle cx="1.7" cy="2.9" r="0.08" fill="var(--color-flag-blue)" stroke="none" />
	{:else if kind === 'copier'}
		<!-- Photocopier with a warm green light and a sheet in the tray -->
		<rect
			x="0.6"
			y="0.7"
			width="2.6"
			height="1.7"
			rx="0.15"
			fill="var(--color-paper)"
			stroke-width="0.22"
		/>
		<rect
			x="0.8"
			y="0.35"
			width="2.2"
			height="0.5"
			rx="0.1"
			fill="var(--color-banner-slate)"
			stroke-width="0.18"
		/>
		<circle cx="1.1" cy="0.6" r="0.12" fill="var(--color-explosion-yellow)" stroke-width="0.06" />
		<circle cx="1.45" cy="0.6" r="0.12" fill="var(--color-tie-red)" stroke-width="0.06" />
		<rect x="0.85" y="1.15" width="1.4" height="0.35" fill="var(--color-ink)" opacity="0.15" />
		<rect
			x="0.95"
			y="1.65"
			width="0.9"
			height="0.55"
			fill="var(--color-paper)"
			stroke-width="0.1"
			transform="rotate(-4 1.4 1.9)"
		/>
		<path d="M1.05 1.8h0.65M1.05 1.95h0.5" stroke-width="0.06" opacity="0.5" />
		<rect
			x="1.9"
			y="2.3"
			width="1.3"
			height="0.45"
			rx="0.05"
			fill="var(--color-paper)"
			stroke-width="0.12"
		/>
	{:else if kind === 'chair'}
		<!-- An empty office chair with someone's jacket over the back -->
		<path
			d="M1.55 0.6q0.45-0.35 0.9 0l0.2 0.7q-0.65 0.3-1.3 0z"
			fill="var(--color-tie-red)"
			stroke-width="0.14"
		/>
		<path d="M1.35 1.1a0.75 0.7 0 0 1 1.3 0" fill="var(--color-banner-slate)" stroke-width="0.18" />
		<ellipse
			cx="2"
			cy="1.6"
			rx="0.9"
			ry="0.75"
			fill="var(--color-banner-slate)"
			stroke-width="0.2"
		/>
		<path d="M1.2 2.05a0.9 0.8 0 0 0 1.6 0" stroke-width="0.14" />
		<circle cx="1.35" cy="2.5" r="0.12" fill="var(--color-ink)" stroke="none" />
		<circle cx="2" cy="2.65" r="0.12" fill="var(--color-ink)" stroke="none" />
		<circle cx="2.65" cy="2.5" r="0.12" fill="var(--color-ink)" stroke="none" />
	{:else if kind === 'clock'}
		<circle cx="2" cy="1.5" r="1" fill="var(--color-paper)" stroke-width="0.22" />
		<circle cx="2" cy="1.5" r="0.78" stroke-width="0.1" opacity="0.4" />
		<path d="M2 1.5V0.95M2 1.5l0.42 0.3" stroke-width="0.14" />
		{#each [0, 90, 180, 270] as angle (angle)}
			<line x1="2" y1="0.68" x2="2" y2="0.8" stroke-width="0.1" transform="rotate({angle} 2 1.5)" />
		{/each}
	{:else if kind === 'papers'}
		<!-- A little pile of forms, the top one half filled in -->
		<rect
			x="0.9"
			y="0.9"
			width="1.7"
			height="1.5"
			fill="var(--color-paper)"
			stroke-width="0.12"
			transform="rotate(-8 1.75 1.65)"
		/>
		<rect
			x="1"
			y="0.8"
			width="1.7"
			height="1.5"
			fill="var(--color-paper)"
			stroke-width="0.12"
			transform="rotate(5 1.85 1.55)"
		/>
		<rect
			x="1.05"
			y="0.85"
			width="1.6"
			height="1.4"
			fill="var(--color-paper)"
			stroke-width="0.14"
		/>
		<path d="M1.25 1.15h1.2M1.25 1.35h1.2M1.25 1.55h0.8" stroke-width="0.08" opacity="0.6" />
		<path d="M1.25 1.95l0.25 0.2 0.45-0.45" stroke-width="0.1" stroke="var(--color-khaki)" />
	{:else}
		<!-- A mug that has been waiting since Monday -->
		<path
			d="M1.35 1.25h1.1v1a0.55 0.55 0 0 1-1.1 0z"
			fill="var(--color-tie-red)"
			stroke-width="0.15"
		/>
		<path d="M2.45 1.45a0.3 0.3 0 0 1 0 0.55" stroke-width="0.15" />
		<path d="M1.6 0.9q0.15-0.3 0-0.55M1.95 0.9q0.15-0.3 0-0.55" stroke-width="0.08" opacity="0.5" />
	{/if}
</g>
