<!--
	A stack of model cards on the witness table, marked as exhibits: three paper cards at
	playful angles, the front one carrying a chip. Drawn as an SVG group with the stack's foot
	at the origin, so a parent <svg> places it with a transform. Purely decorative.
-->
<g class="hearing-exhibits" aria-hidden="true">
	<ellipse cx="3" cy="1.5" rx="24" ry="3.5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the back card, a model spec sheet -->
	<g transform="rotate(-9) translate(-3 -1)">
		<rect
			x="-17"
			y="-20"
			width="34"
			height="20"
			rx="2"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-12 -15 H9 M-12 -11 H4" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
	</g>

	<!-- the middle card -->
	<g transform="rotate(6) translate(3 -2)">
		<rect
			x="-17"
			y="-20"
			width="34"
			height="20"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-12 -14 H8 M-12 -10 H2" stroke="var(--color-ink)" stroke-width="1" opacity="0.4" />
		<circle
			cx="9"
			cy="-15"
			r="2.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
	</g>

	<!-- the front card: a chip on an exhibit label -->
	<g transform="rotate(-3) translate(-1 -4)">
		<rect
			x="-18"
			y="-21"
			width="36"
			height="21"
			rx="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="-7"
			y="-17"
			width="14"
			height="13"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M-9 -14 H-7 M-9 -11 H-7 M-9 -8 H-7 M7 -14 H9 M7 -11 H9 M7 -8 H9"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path d="M-5 -7 H5" stroke="var(--color-paper)" stroke-width="1" opacity="0.5" />
		<path
			d="M-13 -16 H-10 M-13 -12 H-10"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.4"
		/>
	</g>
</g>
