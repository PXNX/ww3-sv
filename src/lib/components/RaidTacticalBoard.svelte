<!--
	The bunker's tactical board: a cork board pinned with a sketched map, a scribbled note, a
	blurry photo of the boss, a red string between the pins, a crosshair and an arrow. Drawn as an
	SVG group centred on the origin so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const pins = [
		{ x: -46, y: -38, color: 'var(--color-tie-red)' },
		{ x: -6, y: -44, color: 'var(--color-flag-blue)' },
		{ x: 26, y: -14, color: 'var(--color-tie-red)' }
	];
</script>

<g class="raid-tactical-board {className}" aria-hidden="true">
	<!-- the hard shadow -->
	<rect
		x="-75"
		y="-55"
		width="150"
		height="110"
		rx="5"
		fill="var(--color-ink)"
		opacity="0.22"
		transform="translate(4 4)"
	/>

	<!-- the cork board -->
	<rect
		x="-75"
		y="-55"
		width="150"
		height="110"
		rx="5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3.5"
	/>
	<!-- cork speckle -->
	{#each [0, 1, 2, 3, 4, 5] as row (row)}
		{#each [0, 1, 2, 3, 4, 5, 6, 7] as col (col)}
			<circle
				cx={-62 + col * 18 + (row % 2) * 8}
				cy={-44 + row * 16}
				r="1.1"
				fill="var(--color-ink)"
				opacity="0.18"
			/>
		{/each}
	{/each}

	<!-- the sketched map -->
	<g transform="translate(-32 -22) rotate(-4)">
		<rect
			x="-34"
			y="-24"
			width="68"
			height="48"
			fill="var(--color-ink)"
			opacity="0.2"
			transform="translate(2 2)"
		/>
		<rect
			x="-34"
			y="-24"
			width="68"
			height="48"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<!-- coastline and river -->
		<path
			d="M-30 -16 Q-10 -8 -20 4 Q-28 14 -10 18"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="2.5"
		/>
		<path
			d="M-28 16 Q-8 8 4 14 Q18 20 28 8"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="1.5"
			opacity="0.8"
		/>
		<path
			d="M-26 -10 Q-8 -2 2 -10 Q14 -18 26 -12"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="1.5"
			opacity="0.8"
		/>
		<!-- the route and its objectives -->
		<path
			d="M-24 10 L-10 -2 L6 2 L18 -8"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2"
			stroke-dasharray="4 3"
		/>
		<circle cx="-24" cy="10" r="3" fill="none" stroke="var(--color-tie-red)" stroke-width="1.8" />
		<path d="M16 -11 L22 -5 M22 -11 L16 -5" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M-16 -14 h6 M-13 -17 v6" stroke="var(--color-ink)" stroke-width="1.6" />
		<!-- a couple of grid marks -->
		<path d="M-30 -18 V20 M30 -18 V20" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.2" />
	</g>

	<!-- the scribbled note -->
	<g transform="translate(34 -28) rotate(3)">
		<rect
			x="-24"
			y="-18"
			width="48"
			height="36"
			fill="var(--color-ink)"
			opacity="0.18"
			transform="translate(2 2)"
		/>
		<rect
			x="-24"
			y="-18"
			width="48"
			height="36"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-18 -10 H14 M-18 -4 H18 M-18 2 H8 M-18 8 H15"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			opacity="0.55"
		/>
		<path d="M-18 13 H-2" stroke="var(--color-tie-red)" stroke-width="2.5" />
	</g>

	<!-- the boss photo -->
	<g transform="translate(38 24) rotate(-2)">
		<rect
			x="-26"
			y="-20"
			width="52"
			height="40"
			fill="var(--color-ink)"
			opacity="0.18"
			transform="translate(2 2)"
		/>
		<rect
			x="-26"
			y="-20"
			width="52"
			height="40"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect x="-21" y="-15" width="42" height="26" fill="var(--color-stage)" />
		<!-- a horned boss silhouette -->
		<circle cx="0" cy="2" r="9" fill="var(--color-tie-red)" opacity="0.8" />
		<path
			d="M-8 -4 L-14 -12 L-6 -8 M8 -4 L14 -12 L6 -8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<circle cx="-3" cy="1" r="1.6" fill="var(--color-explosion-yellow)" />
		<circle cx="4" cy="1" r="1.6" fill="var(--color-explosion-yellow)" />
		<path d="M-4 7 H4" stroke="var(--color-ink)" stroke-width="1.5" />
		<path d="M-18 11 H18" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.4" />
	</g>

	<!-- the red string between the pins -->
	<path
		d="M-46 -38 Q-28 -50 -6 -44 Q12 -32 26 -14"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="2"
	/>

	<!-- the pins -->
	{#each pins as pin (pin.x + ':' + pin.y)}
		<g transform="translate({pin.x} {pin.y})">
			<ellipse cx="1" cy="4" rx="4" ry="2" fill="var(--color-ink)" opacity="0.25" />
			<circle r="4" fill={pin.color} stroke="var(--color-ink)" stroke-width="1.8" />
			<circle cx="-1.2" cy="-1.2" r="1.2" fill="var(--color-paper)" opacity="0.8" />
		</g>
	{/each}

	<!-- a crosshair sketch -->
	<g
		transform="translate(-46 28)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		fill="none"
		opacity="0.8"
	>
		<circle r="11" />
		<circle r="3" />
		<path d="M-16 0 H-6 M6 0 H16 M0 -16 V-6 M0 6 V16" />
	</g>

	<!-- an arrow sketch -->
	<g
		transform="translate(8 30) rotate(-8)"
		stroke="var(--color-tie-red)"
		stroke-width="2.5"
		fill="none"
		stroke-linecap="round"
	>
		<path d="M-14 6 Q0 -6 20 2" />
		<path d="M12 -4 L21 2 L12 6" stroke-linejoin="round" />
	</g>

	<!-- torn tape at the corners -->
	<g fill="var(--color-sand)" opacity="0.9" stroke="var(--color-ink)" stroke-width="1.2">
		<rect x="-70" y="-52" width="20" height="9" rx="1" transform="rotate(-40 -60 -48)" />
		<rect x="52" y="-52" width="20" height="9" rx="1" transform="rotate(32 62 -48)" />
	</g>
</g>
