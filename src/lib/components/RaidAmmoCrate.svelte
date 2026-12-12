<!--
	Ammo crates by the bunker door: a big stencilled crate with a second one stacked on top, a
	grenade and a shell on the lid. Drawn as an SVG group with the base at the origin so a parent
	<svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="raid-ammo-crate {className}" aria-hidden="true">
	<ellipse cx="2" cy="2" rx="62" ry="6" fill="var(--color-ink)" opacity="0.2" />

	<!-- the bottom crate -->
	<rect
		x="-56"
		y="-45"
		width="112"
		height="45"
		rx="4"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3.5"
	/>
	<path
		d="M-52 -30 H52 M-52 -15 H52 M-30 -45 V0 M26 -45 V0"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		opacity="0.35"
	/>
	<!-- metal corners -->
	{#each [[-56, -45, 1, 1], [56, -45, -1, 1], [-56, 0, 1, -1], [56, 0, -1, -1]] as [cx, cy, sx, sy] (cx + ':' + cy)}
		<path
			d="M{cx} {cy} h{18 * sx} v{10 * sy} h{-10 * sx} v{-10 * sy} h{-8 * sx} z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
	{/each}
	<!-- stencil: three rounds -->
	<g transform="translate(-2 -24)" opacity="0.7">
		{#each [-12, 0, 12] as x (x)}
			<g transform="translate({x} 0)">
				<rect x="-3.5" y="-5" width="7" height="11" rx="1.5" fill="var(--color-ink)" />
				<path d="M-3.5 -5 L0 -9 L3.5 -5 Z" fill="var(--color-ink)" />
			</g>
		{/each}
	</g>

	<!-- the top crate, a little askew -->
	<g transform="translate(-6 -72) rotate(-2)">
		<rect
			x="-38"
			y="-16"
			width="76"
			height="32"
			rx="3"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M-34 -2 H34 M-16 -16 V16 M12 -16 V16"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			opacity="0.35"
		/>
		<!-- a taped-on label -->
		<g transform="translate(2 4) rotate(-3)">
			<rect
				x="-17"
				y="-7"
				width="34"
				height="14"
				rx="1"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M-12 -2 H8 M-12 2 H12" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.55" />
		</g>
		<!-- handle -->
		<path d="M-12 -16 q12 -10 24 0" fill="none" stroke="var(--color-ink)" stroke-width="3" />
	</g>

	<!-- a grenade on the lid -->
	<g transform="translate(34 -82)">
		<ellipse cx="1" cy="9" rx="10" ry="3" fill="var(--color-ink)" opacity="0.22" />
		<circle r="9" fill="var(--color-khaki)" stroke="var(--color-ink)" stroke-width="2.5" />
		<path
			d="M-9 0 H9 M0 -9 V9 M-6 -6 L6 6 M6 -6 L-6 6"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			opacity="0.5"
		/>
		<rect
			x="-4"
			y="-14"
			width="8"
			height="6"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M4 -13 q10 2 8 12" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
		<circle cx="12" cy="0" r="3" fill="none" stroke="var(--color-ink)" stroke-width="2" />
	</g>

	<!-- a shell standing by the crate -->
	<g transform="translate(-64 -2)">
		<rect
			x="-4"
			y="-26"
			width="8"
			height="18"
			rx="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-4 -26 Q0 -34 4 -26 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-5"
			y="-8"
			width="10"
			height="5"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
	</g>
</g>
