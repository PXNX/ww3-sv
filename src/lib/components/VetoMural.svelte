<!--
	The chamber's wall mural: a peace dove over a globe in front of a rising sun, framed in
	carved wood with a brass plaque. A made-up painting for the game, no real insignia or
	lettering. Drawn as an SVG group centred on its origin; purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const RAYS = Array.from({ length: 14 }, (_, index) => index);
	const STARS = [
		{ x: -58, y: -14 },
		{ x: 58, y: -14 }
	];
	// Olive leaves climbing each edge of the painting
	const LEAVES = [0, 1, 2, 3, 4];
</script>

<g class="veto-mural {className}" aria-hidden="true">
	<!-- the hard offset shadow and the carved frame -->
	<rect x="-71" y="-21" width="146" height="46" rx="3" fill="var(--color-ink)" opacity="0.3" />
	<rect
		x="-73"
		y="-23"
		width="146"
		height="46"
		rx="3"
		fill="#b07a3f"
		stroke="var(--color-ink)"
		stroke-width="2.6"
	/>
	<rect
		x="-69"
		y="-19"
		width="138"
		height="38"
		rx="1"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path d="M-69 -16 H69" stroke="#d9b45a" stroke-width="1" opacity="0.8" />

	<clipPath id="{uid}-canvas">
		<rect x="-68" y="-18" width="136" height="36" rx="1" />
	</clipPath>

	<g clip-path="url(#{uid}-canvas)">
		<!-- the sky wash -->
		<rect x="-68" y="-18" width="136" height="36" fill="#f3e3bd" />
		<rect x="-68" y="-18" width="136" height="14" fill="#e9d3a4" opacity="0.7" />

		<!-- the rising sun and its rays -->
		{#each RAYS as ray (ray)}
			<path
				d="M0 -9 L-3.4 -36 L3.4 -36 Z"
				fill={ray % 2 === 0 ? 'var(--color-explosion-yellow)' : 'var(--color-mustard)'}
				opacity="0.55"
				transform="rotate({ray * (360 / RAYS.length)} 0 -9)"
			/>
		{/each}
		<circle
			cx="0"
			cy="-9"
			r="10.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>

		<!-- the globe -->
		<circle
			cx="0"
			cy="15"
			r="14"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M-10 7 C-6 5 -2 8 1 6 C4 4 8 6 10 9 C7 11 4 10 2 12 C-1 14 -6 12 -10 7 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
		<path
			d="M-8 18 C-4 16 0 18 3 17 C6 16 9 18 9 21 C5 23 1 22 -3 23 C-6 23 -8 21 -8 18 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
		<ellipse
			cx="0"
			cy="15"
			rx="6.5"
			ry="14"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.9"
			opacity="0.7"
		/>
		<ellipse
			cx="0"
			cy="15"
			rx="14"
			ry="5"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.9"
			opacity="0.7"
		/>

		<!-- the peace dove -->
		<g transform="translate(0 -1)">
			<!-- the wings, spread wide -->
			<path
				d="M-2 -3 C-11 -11 -24 -12 -33 -5 C-22 -5 -12 0 -5 5 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<path
				d="M2 -3 C11 -11 24 -12 33 -5 C22 -5 12 0 5 5 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<path
				d="M-28 -6 C-21 -6 -14 -3 -9 1 M28 -6 C21 -6 14 -3 9 1"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.55"
			/>
			<!-- the tail -->
			<path
				d="M-1 4 L-10 12 L-4 11 L-3 15 L2 9 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				stroke-linejoin="round"
			/>
			<!-- the body -->
			<path
				d="M0 -8 C6 -5 7 2 0 7 C-7 2 -6 -5 0 -8 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				stroke-linejoin="round"
			/>
			<!-- the head and the olive branch -->
			<circle
				cx="0"
				cy="-9"
				r="3.6"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<circle cx="-1.2" cy="-9.6" r="0.7" fill="var(--color-ink)" />
			<path
				d="M2.6 -9 L6 -8 L2.6 -6.8 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				stroke-linejoin="round"
			/>
			<path
				d="M5 -7.6 C9 -4 10 1 9 6"
				fill="none"
				stroke="var(--color-khaki)"
				stroke-width="1.2"
				stroke-linecap="round"
			/>
			{#each [0, 1, 2] as leaf (leaf)}
				<ellipse
					cx={7.5 + leaf * 1.1}
					cy={-3 + leaf * 2.8}
					rx="2.2"
					ry="1"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="0.6"
					transform="rotate({50 + leaf * 10} {7.5 + leaf * 1.1} {-3 + leaf * 2.8})"
				/>
			{/each}
		</g>

		<!-- olive branches climbing the side edges -->
		{#each LEAVES as leaf (leaf)}
			<ellipse
				cx={-62 + leaf * 1.4}
				cy={12 - leaf * 7}
				rx="3.4"
				ry="1.5"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				transform="rotate({-40 + leaf * 14} {-62 + leaf * 1.4} {12 - leaf * 7})"
			/>
			<ellipse
				cx={62 - leaf * 1.4}
				cy={12 - leaf * 7}
				rx="3.4"
				ry="1.5"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				transform="rotate({40 - leaf * 14} {62 - leaf * 1.4} {12 - leaf * 7})"
			/>
		{/each}

		<!-- two small stars in the corners -->
		{#each STARS as star (star.x)}
			<path
				d="M{star.x} {star.y - 4} L{star.x + 1.2} {star.y - 1.2} L{star.x + 4} {star.y} L{star.x +
					1.2} {star.y + 1.2} L{star.x} {star.y + 4} L{star.x - 1.2} {star.y + 1.2} L{star.x -
					4} {star.y} L{star.x - 1.2} {star.y - 1.2} Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				stroke-linejoin="round"
			/>
		{/each}
	</g>

	<!-- the brass plaque on the frame -->
	<rect
		x="-15"
		y="20"
		width="30"
		height="5.5"
		rx="1.5"
		fill="#c9a24a"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	{#each [-7, 0, 7] as dot (dot)}
		<circle cx={dot} cy="22.6" r="0.9" fill="var(--color-ink)" />
	{/each}
</g>
