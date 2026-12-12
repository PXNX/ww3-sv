<!--
	The bunker's war table: a chunky wooden table with a big map spread over it, a dashed route,
	coloured pins, map tokens, a compass, a pencil, a ruler and a steaming mug. Drawn as an SVG
	group with the floor at the origin so a parent <svg> places it with a transform. Purely
	decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="raid-war-table {className}" aria-hidden="true">
	<!-- the hard shadow on the floor -->
	<ellipse cx="2" cy="2" rx="102" ry="8" fill="var(--color-ink)" opacity="0.2" />

	<!-- the legs and the cross bar -->
	<g stroke="var(--color-ink)" stroke-width="3">
		<rect x="-76" y="-56" width="15" height="56" rx="3" fill="var(--color-mustard)" />
		<rect x="61" y="-56" width="15" height="56" rx="3" fill="var(--color-mustard)" />
		<rect x="-70" y="-30" width="140" height="9" rx="3" fill="var(--color-khaki)" />
	</g>

	<!-- the table top -->
	<rect
		x="-96"
		y="-82"
		width="192"
		height="28"
		rx="9"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3.5"
	/>
	<rect x="-90" y="-78" width="180" height="9" rx="4" fill="var(--color-sand)" opacity="0.55" />
	<rect x="-92" y="-56" width="184" height="9" rx="4" fill="var(--color-ink)" opacity="0.16" />

	<!-- the map spread over the table -->
	<g class="war-map" transform="translate(-4 -72) rotate(-2.5)">
		<rect
			x="-82"
			y="-24"
			width="164"
			height="52"
			rx="2"
			fill="var(--color-ink)"
			opacity="0.2"
			transform="translate(3 3)"
		/>
		<rect
			x="-82"
			y="-24"
			width="164"
			height="52"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<!-- folds -->
		<path d="M-28 -24 V28 M26 -24 V28" stroke="var(--color-ink)" stroke-width="1" opacity="0.12" />

		<!-- contours and the river -->
		<path
			d="M-74 8 Q-52 -2 -34 8 Q-16 18 4 6 Q24 -6 46 4 Q62 10 74 2"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="3"
			opacity="0.8"
		/>
		<g fill="none" stroke="var(--color-khaki)" stroke-width="1.4" opacity="0.8">
			<path d="M-72 -14 Q-50 -20 -30 -12 Q-8 -4 12 -12 Q34 -20 56 -12" />
			<path d="M-66 20 Q-44 12 -22 20 Q0 28 24 18 Q46 10 68 16" />
		</g>
		<!-- the route -->
		<path
			d="M-64 14 L-38 -4 L-10 4 L18 -10 L52 -2"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2.5"
			stroke-dasharray="5 4"
		/>
		<!-- objective ring and X marks -->
		<circle
			cx="18"
			cy="-10"
			r="7"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2"
			stroke-dasharray="3 2"
		/>
		<path d="M42 12 L50 20 M50 12 L42 20" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M-52 -12 h7 M-48.5 -15.5 v7" stroke="var(--color-ink)" stroke-width="1.8" />
		<!-- a hatched target zone -->
		<path
			d="M-20 14 L-8 14 L-14 24 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.6"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>

		<!-- the compass -->
		<g transform="translate(64 -12)">
			<circle r="8" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.8" />
			<path
				d="M0 -6 L3 2 L0 0 L-3 2 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>

		<!-- the pins -->
		{#each [{ x: -38, y: -4, color: 'var(--color-tie-red)' }, { x: 18, y: -10, color: 'var(--color-flag-blue)' }, { x: 52, y: -2, color: 'var(--color-explosion-yellow)' }] as pin, index (index)}
			<g transform="translate({pin.x} {pin.y})">
				<ellipse cx="1.5" cy="5" rx="4" ry="2" fill="var(--color-ink)" opacity="0.25" />
				<circle
					class:pin-pulse={index === 1}
					r="4"
					fill={pin.color}
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle cx="-1.2" cy="-1.2" r="1.2" fill="var(--color-paper)" opacity="0.8" />
			</g>
		{/each}

		<!-- two map tokens -->
		<g transform="translate(-8 16)">
			<rect
				x="-7"
				y="-5"
				width="14"
				height="10"
				rx="2"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<path d="M-3 -1 L0 -4 L3 -1 L0 3 Z" fill="var(--color-paper)" />
		</g>
		<g transform="translate(32 16) rotate(6)">
			<rect
				x="-7"
				y="-5"
				width="14"
				height="10"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<circle r="2.5" fill="none" stroke="var(--color-paper)" stroke-width="1.4" />
		</g>
	</g>

	<!-- a pencil -->
	<g transform="translate(-58 -60) rotate(8)">
		<rect
			x="-24"
			y="-3"
			width="44"
			height="6"
			rx="1.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path
			d="M20 -3 L27 0 L20 3 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path d="M25 -1 L27 0 L25 1 Z" fill="var(--color-ink)" />
		<rect
			x="-29"
			y="-3.5"
			width="6"
			height="7"
			rx="1.5"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>

	<!-- a ruler -->
	<g transform="translate(52 -58) rotate(-6)">
		<rect
			x="-22"
			y="-3.5"
			width="44"
			height="7"
			rx="1.5"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		{#each [0, 1, 2, 3, 4, 5] as tick (tick)}
			<path d="M{-16 + tick * 6.5} -3.5 v3" stroke="var(--color-ink)" stroke-width="1.1" />
		{/each}
	</g>

	<!-- the mug with its steam -->
	<g transform="translate(76 -62)">
		<rect
			x="-9"
			y="-13"
			width="18"
			height="16"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M9 -9 q7 0 7 5 q0 5 -7 4" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
		<ellipse cx="0" cy="-13" rx="9" ry="3" fill="var(--color-ink)" />
		<g
			class="mug-steam"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			fill="none"
			stroke-linecap="round"
			opacity="0.55"
		>
			<path d="M-4 -17 q-3 -5 0 -9" />
		</g>
		<g
			class="mug-steam steam-2"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			fill="none"
			stroke-linecap="round"
			opacity="0.55"
		>
			<path d="M4 -17 q3 -5 0 -9" />
		</g>
	</g>
</g>

<style>
	.pin-pulse {
		transform-box: fill-box;
		transform-origin: center;
		animation: pin-pulse 3.2s ease-in-out infinite;
	}

	.mug-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: mug-steam 3.4s ease-in-out infinite;
	}

	.mug-steam.steam-2 {
		animation-delay: -1.7s;
	}

	@keyframes pin-pulse {
		50% {
			transform: scale(1.18);
		}
	}

	@keyframes mug-steam {
		50% {
			transform: translateY(-2px) scaleX(1.1);
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pin-pulse,
		.mug-steam {
			animation: none;
		}
	}
</style>
