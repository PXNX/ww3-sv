<!--
	The gantry crane the container hangs from: two lattice legs on their rail trucks, the boom with
	its zig-zag web, the machinery house, an operator cabin, a ladder, work lamps and the aircraft
	warning lights. Purely decorative - the trolley and the swinging spreader are drawn by the page
	because they are gameplay; every ambient loop here stops under reduced motion.
-->
<script lang="ts">
	import { BOOM_LATTICE, LEFT_LEG, RIGHT_LEG, WATER_BOTTOM } from '#lib/game/dragonstack/scene.js';

	let { class: className = '', reduced = false }: { class?: string; reduced?: boolean } = $props();

	const uid = $props.id();
	/** Rungs of the access ladder between the left legs */
	const RUNGS = Array.from({ length: 17 }, (_, index) => 24 + index * 4.6);
</script>

<g class="crane {className}" class:reduced aria-hidden="true" focusable="false">
	<defs>
		<pattern id="{uid}-hazard" width="3" height="1.5" patternUnits="userSpaceOnUse">
			<rect width="3" height="1.5" fill="#f5c83a" />
			<path d="M-0.8 1.5 L0.7 0 M1.5 1.5 L3 0" stroke="#111111" stroke-width="0.7" />
		</pattern>
	</defs>

	<!-- the lattice legs, ink outline then the red paint -->
	<path d={LEFT_LEG} fill="none" stroke="#111111" stroke-width="0.75" />
	<path d={LEFT_LEG} fill="none" stroke="#c0492f" stroke-width="0.3" />
	<path d={RIGHT_LEG} fill="none" stroke="#111111" stroke-width="0.75" />
	<path d={RIGHT_LEG} fill="none" stroke="#c0492f" stroke-width="0.3" />

	<!-- the access ladder up the left leg -->
	<g stroke="#232733" stroke-width="0.22" opacity="0.75">
		<line x1="7.4" y1="102" x2="6.4" y2="20" />
		<line x1="8.4" y1="102" x2="7.4" y2="20" />
		{#each RUNGS as y (y)}
			<line x1={6.4 + (y - 20) / 82} y1={y} x2={7.4 + (y - 20) / 82} y2={y} />
		{/each}
	</g>

	<!-- hazard bands above the rail trucks -->
	<rect
		x="1.4"
		y="107.6"
		width="13.4"
		height="1.5"
		fill="url(#{uid}-hazard)"
		stroke="#111111"
		stroke-width="0.3"
	/>
	<rect
		x="85.2"
		y="107.6"
		width="13.4"
		height="1.5"
		fill="url(#{uid}-hazard)"
		stroke="#111111"
		stroke-width="0.3"
	/>

	<!-- rail trucks -->
	<rect
		x="1"
		y="109.6"
		width="14.5"
		height="2.4"
		fill="#3a3f52"
		stroke="#111111"
		stroke-width="0.4"
	/>
	<rect
		x="84.5"
		y="109.6"
		width="14.5"
		height="2.4"
		fill="#3a3f52"
		stroke="#111111"
		stroke-width="0.4"
	/>
	<circle cx="4" cy={WATER_BOTTOM} r="0.7" fill="#111111" />
	<circle cx="12.5" cy={WATER_BOTTOM} r="0.7" fill="#111111" />
	<circle cx="87.5" cy={WATER_BOTTOM} r="0.7" fill="#111111" />
	<circle cx="96" cy={WATER_BOTTOM} r="0.7" fill="#111111" />

	<!-- the machinery house on the right leg -->
	<rect x="85" y="20" width="12" height="7" fill="#b4433a" stroke="#111111" stroke-width="0.45" />
	<rect x="86" y="21.4" width="4" height="2.2" fill="#ffd27a" opacity="0.85" />
	<rect x="86" y="24.8" width="4" height="1.2" fill="#ffd27a" opacity="0.35" />
	<rect
		x="91.4"
		y="21.4"
		width="4.4"
		height="4.2"
		fill="#2b2f3a"
		stroke="#111111"
		stroke-width="0.3"
	/>
	<path
		d="M91.4 24 L95.8 22.6 M91.4 26 L95.8 24.6"
		stroke="#111111"
		stroke-width="0.2"
		opacity="0.6"
	/>
	<circle
		cx="93.6"
		cy="27.5"
		r="0.9"
		fill="#f5c83a"
		stroke="#111111"
		stroke-width="0.2"
		class="beacon"
	/>
	<rect x="84.4" y="19.4" width="13.2" height="1" fill="#111111" opacity="0.5" />

	<!-- the operator cabin hanging under the boom, clear of the trolley's travel -->
	<g transform="translate(91 12)">
		<line x1="-2" y1="-2.6" x2="-2" y2="0" stroke="#111111" stroke-width="0.3" />
		<line x1="2" y1="-2.6" x2="2" y2="0" stroke="#111111" stroke-width="0.3" />
		<rect
			x="-4"
			y="0"
			width="8"
			height="4.6"
			rx="0.5"
			fill="#f5c83a"
			stroke="#111111"
			stroke-width="0.4"
		/>
		<rect
			x="-3.3"
			y="0.7"
			width="3.4"
			height="2"
			fill="#8fd8e8"
			stroke="#111111"
			stroke-width="0.25"
		/>
		<circle cx="-1.8" cy="1.8" r="0.55" fill="#1b2036" opacity="0.7" />
		<rect x="0.8" y="0.7" width="2.4" height="1" fill="#ffd27a" opacity="0.8" />
		<rect x="-3.3" y="3.3" width="6.6" height="0.6" fill="#111111" opacity="0.3" />
		<path d="M-4 4.6 L4 4.6" stroke="#111111" stroke-width="0.3" />
	</g>

	<!-- the boom -->
	<line x1="0" y1="3.4" x2="100" y2="3.4" stroke="#111111" stroke-width="1.1" />
	<line x1="0" y1="8.6" x2="100" y2="8.6" stroke="#111111" stroke-width="0.9" />
	<path d={BOOM_LATTICE} fill="none" stroke="#111111" stroke-width="0.32" />
	<line x1="0" y1="3.4" x2="100" y2="3.4" stroke="#c0492f" stroke-width="0.35" />
	<line x1="0" y1="8.6" x2="100" y2="8.6" stroke="#c0492f" stroke-width="0.3" />
	<rect x="0" y="2.6" width="2" height="7" fill="#c0492f" stroke="#111111" stroke-width="0.3" />
	<rect x="98" y="2.6" width="2" height="7" fill="#c0492f" stroke="#111111" stroke-width="0.3" />

	<!-- work lamps under the boom, outside the trolley's run -->
	{#each [12, 88] as x (x)}
		<g transform="translate({x} 8.6)">
			<rect
				x="-0.7"
				y="0"
				width="1.4"
				height="0.9"
				rx="0.2"
				fill="#232733"
				stroke="#111111"
				stroke-width="0.2"
			/>
			<circle cx="0" cy="1.2" r="1.6" fill="#ffd27a" opacity="0.12" />
			<circle cx="0" cy="1.1" r="0.42" fill="#ffd27a" class="beacon" />
		</g>
	{/each}

	<!-- a wind sock and a pennant on the boom -->
	<g transform="translate(30 3.4)">
		<line x1="0" y1="0" x2="0" y2="-2.6" stroke="#111111" stroke-width="0.25" />
		<path d="M0 -2.5 L2.4 -2.1 L0 -1.4 Z" fill="#e5484d" stroke="#111111" stroke-width="0.18" />
	</g>
	<g transform="translate(70 3.4)">
		<line x1="0" y1="0" x2="0" y2="-2.4" stroke="#111111" stroke-width="0.25" />
		<path d="M0 -2.3 L2.2 -1.9 L0 -1.3 Z" fill="#f5c83a" stroke="#111111" stroke-width="0.18" />
	</g>

	<!-- a gull resting on the top chord -->
	<g transform="translate(46 3.4) scale(0.8)">
		<path
			d="M-1.3 0 Q-1.6 -1.3 -0.3 -1.6 Q1 -1.8 1.3 -0.7 L1 0 Z"
			fill="#f4ecd0"
			stroke="#111111"
			stroke-width="0.3"
		/>
		<circle cx="0.8" cy="-1.8" r="0.62" fill="#f4ecd0" stroke="#111111" stroke-width="0.3" />
		<path
			d="M1.35 -1.85 L2.2 -1.65 L1.35 -1.45 Z"
			fill="#e8a33c"
			stroke="#111111"
			stroke-width="0.12"
		/>
	</g>

	<!-- aircraft warning lights -->
	<circle cx="50" cy="2.4" r="1.5" fill="#ff5a4a" opacity="0.22" class="beacon-glow" />
	<circle cx="50" cy="2.4" r="0.5" fill="#ff5a4a" class="beacon" />
</g>

<style>
	.beacon {
		animation: beacon-blink 2.6s steps(2, end) infinite;
	}
	@keyframes beacon-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.15;
		}
	}

	.beacon-glow {
		animation: beacon-glow 2.6s ease-in-out infinite;
	}
	@keyframes beacon-glow {
		0%,
		55% {
			opacity: 0.35;
		}
		56%,
		100% {
			opacity: 0.05;
		}
	}

	.reduced .beacon,
	.reduced .beacon-glow {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.beacon,
		.beacon-glow {
			animation: none;
		}
	}
</style>
