<!--
	The illuminated map table: a heavy wooden table with a glowing campaign map, pencilled
	arrows, markers, a ruler, a magnifier and a field telephone. Drawn as an SVG group around
	the middle of the tabletop. Purely decorative.
-->
<g class="wr-map-table" aria-hidden="true">
	<ellipse cx="0" cy="38" rx="106" ry="8" fill="var(--color-ink)" opacity="0.14" />

	<!-- legs and apron -->
	<path d="M-78 14 L-86 40" stroke="var(--color-ink)" stroke-width="7" stroke-linecap="round" />
	<path d="M78 14 L86 40" stroke="var(--color-ink)" stroke-width="7" stroke-linecap="round" />
	<path
		d="M-96 8 H96 V15 Q96 18 90 18 H-90 Q-96 18 -96 15 Z"
		fill="#7a4e2a"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>

	<!-- the tabletop -->
	<path
		d="M-104 -2 Q-104 -16 -84 -19 H84 Q104 -16 104 -2 Q104 8 84 11 H-84 Q-104 8 -104 -2 Z"
		fill="#b07a3f"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path
		d="M-92 -2 Q-92 -13 -76 -15 H76 Q92 -13 92 -2 Q92 6 76 8 H-76 Q-92 6 -92 -2 Z"
		fill="var(--color-sand)"
		opacity="0.35"
	/>

	<!-- the map sheet -->
	<g transform="rotate(-1.5)">
		<rect
			x="-82"
			y="-14"
			width="164"
			height="22"
			rx="1"
			fill="#dfe8cf"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		{#each [-60, -36, -12, 12, 36, 60] as x (x)}
			<path d="M{x} -13 V7" stroke="var(--color-ink)" stroke-width="0.5" opacity="0.12" />
		{/each}
		<path d="M-81 -3 H81" stroke="var(--color-ink)" stroke-width="0.5" opacity="0.12" />

		<!-- the coast -->
		<path
			d="M24 -14 Q 32 -8 28 -2 Q 25 3 34 8 H 82 V-14 Z"
			fill="var(--color-flag-blue)"
			opacity="0.18"
			stroke="var(--color-banner-slate)"
			stroke-width="0.8"
		/>
		<path
			d="M24 -14 Q 32 -8 28 -2 Q 25 3 34 8"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="0.9"
		/>

		<!-- contours -->
		<path
			d="M-70 4 Q -54 -2 -38 3 Q -20 8 -4 2"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="0.6"
			opacity="0.45"
		/>
		<path
			d="M-66 0 Q -50 -6 -34 -1 Q -16 4 0 -2"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="0.6"
			opacity="0.35"
		/>

		<!-- the planned pincer: a red arrow and a blue one -->
		<path
			d="M-66 4 Q -38 6 -10 -6"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="1.3"
			stroke-dasharray="3 1.6"
		/>
		<path
			d="M-10 -6 L-16 -6.2 M-10 -6 L-14.5 -2.8"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="1.3"
		/>
		<path
			d="M60 3 Q 40 6 20 -5"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.3"
			stroke-dasharray="3 1.6"
		/>
		<path
			d="M20 -5 L26 -5.4 M20 -5 L24.4 -1.8"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.3"
		/>

		<!-- markers -->
		<g transform="translate(-24 -4)">
			<path d="M0 0 V-7" stroke="var(--color-ink)" stroke-width="1" />
			<path
				d="M0 -7 L6 -5.5 L0 -4 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
		</g>
		<g transform="translate(44 1)">
			<path d="M0 0 V-7" stroke="var(--color-ink)" stroke-width="1" />
			<path
				d="M0 -7 L6 -5.5 L0 -4 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
		</g>
		<circle
			cx="6"
			cy="-2"
			r="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<circle
			class="wr-map-ping"
			cx="6"
			cy="-2"
			r="2"
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="1"
		/>

		<!-- the ruler along the bottom edge -->
		<g transform="translate(-64 3)">
			<rect
				width="44"
				height="3.4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.6"
			/>
			{#each [4, 8, 12, 16, 20, 24, 28, 32, 36, 40] as x (x)}
				<path d="M{x} 0 V{x % 8 === 0 ? 2.3 : 1.4}" stroke="var(--color-ink)" stroke-width="0.4" />
			{/each}
		</g>
	</g>

	<!-- the magnifier lying on the map -->
	<g transform="translate(18 -9)">
		<circle
			r="5.5"
			fill="var(--color-paper)"
			fill-opacity="0.4"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle r="4" fill="none" stroke="var(--color-flag-blue)" stroke-width="0.8" opacity="0.6" />
		<path d="M4 4 L9 9" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />
	</g>

	<!-- the pencil -->
	<g transform="translate(48 -8) rotate(8)">
		<rect
			width="22"
			height="3"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M22 0 L27 1.5 L22 3 Z"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path d="M27 1.5 L25.5 1.1 L25.5 1.9 Z" fill="var(--color-ink)" />
		<path d="M0 0 V3" stroke="var(--color-tie-red)" stroke-width="1.5" />
	</g>

	<!-- the field telephone on the corner -->
	<g transform="translate(90 -4)">
		<rect
			x="-7"
			y="-6"
			width="14"
			height="9"
			rx="1.5"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<rect
			x="-4"
			y="-4.5"
			width="8"
			height="3"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<path d="M-4 -6 Q 0 -9 4 -6" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			cx="0"
			cy="1"
			r="1.4"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.6"
		/>
	</g>

	<!-- a stack of dispatches -->
	<g transform="translate(-88 -6) rotate(-4)">
		<rect
			x="-10"
			y="-6"
			width="20"
			height="12"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="-11"
			y="-7"
			width="20"
			height="12"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
			transform="rotate(4)"
		/>
		<path d="M-6 -2 H5 M-6 1 H7" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.5" />
	</g>
</g>

<style>
	.wr-map-ping {
		transform-box: fill-box;
		transform-origin: center;
		animation: wr-map-ping 2.6s ease-out infinite;
	}

	@keyframes wr-map-ping {
		0% {
			opacity: 1;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(3.2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-map-ping {
			animation: none;
			opacity: 0;
		}
	}
</style>
