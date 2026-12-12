<!--
	A witness-table microphone: a weighted base, a short gooseneck and a ribbon head with an
	on-air lamp. Drawn as an SVG group with the base at the origin, so a parent <svg> places it
	with a transform. Purely decorative; the on-air lamp glows steadily, no loop.
-->
<g class="witness-mic" aria-hidden="true">
	<ellipse cx="2" cy="1.5" rx="11" ry="2.8" fill="var(--color-ink)" opacity="0.18" />

	<!-- the weighted base -->
	<rect
		x="-7"
		y="-4"
		width="14"
		height="5"
		rx="2.2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M-4 -1.5 H4" stroke="var(--color-paper)" stroke-width="1" opacity="0.4" />

	<!-- the gooseneck -->
	<path
		d="M0 -4 C0 -9 4 -11 4 -14"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linecap="round"
	/>

	<!-- the ribbon head -->
	<g transform="translate(4 -19) rotate(16)">
		<rect
			x="-4.5"
			y="-7"
			width="9"
			height="12"
			rx="4.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-2.5 -4 H2.5 M-2.5 -1 H2.5"
			stroke="var(--color-ink)"
			stroke-width="0.9"
			opacity="0.4"
		/>
	</g>

	<!-- the on-air lamp -->
	<circle
		cx="4"
		cy="-27"
		r="1.6"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="0.9"
	/>
</g>
