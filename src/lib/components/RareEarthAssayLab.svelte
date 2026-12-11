<!--
	The assay-lab counter: a bench with a two-pan balance, a rack of test tubes in the crate
	colours and a clipboard with a ministry stamp. Drawn as an SVG group standing on the origin,
	so a parent <svg> places it with a transform. Purely decorative, no motion.
-->
<g aria-hidden="true">
	<!-- the bench -->
	<rect
		x="-42"
		y="-16"
		width="84"
		height="12"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		d="M-38 -4 V0 M38 -4 V0"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
	<path d="M-38 -10 H38" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.25" />

	<!-- the balance -->
	<g transform="translate(-26 -16)">
		<path
			d="M0 0 V-16 M-10 -16 H10"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<path d="M-10 -16 L-13 -8 M-10 -16 L-7 -8" stroke="var(--color-ink)" stroke-width="1.4" />
		<path
			d="M-15 -8 Q-10 -4 -5 -8"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path d="M10 -16 L7 -9 M10 -16 L13 -9" stroke="var(--color-ink)" stroke-width="1.4" />
		<path
			d="M6 -9 Q10 -5 14 -9"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<circle cx="0" cy="-17" r="1.6" fill="var(--color-ink)" />
	</g>

	<!-- the rack of test tubes, one liquid per element -->
	<g transform="translate(0 -16)">
		<rect
			x="-9"
			y="-9"
			width="24"
			height="4"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<rect
			x="-6"
			y="-24"
			width="5"
			height="16"
			rx="2.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<rect
			x="2"
			y="-22"
			width="5"
			height="14"
			rx="2.5"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<rect
			x="10"
			y="-26"
			width="5"
			height="18"
			rx="2.5"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path
			d="M-4 -20 V-12 M4 -18 V-12 M12 -22 V-12"
			stroke="var(--color-paper)"
			stroke-width="1"
			opacity="0.6"
		/>
	</g>

	<!-- the clipboard and its stamp -->
	<g transform="translate(26 -16) rotate(-5)">
		<rect
			x="-10"
			y="-16"
			width="20"
			height="16"
			rx="1.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<rect
			x="-4"
			y="-18"
			width="8"
			height="4"
			rx="1"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path d="M-6 -11 H6 M-6 -7 H6 M-6 -3 H2" stroke="var(--color-ink)" stroke-width="1" />
		<circle cx="5" cy="-8" r="4" fill="none" stroke="var(--color-tie-red)" stroke-width="1.6" />
	</g>
</g>
