<!--
	The hangar behind the shop floor: corrugated steel walls, roof trusses, high windows onto the
	night, hanging cone lamps, a pipe manifold with a valve and a pressure gauge, warning tape and
	a concrete floor with oil stains and a pallet of crates. Along the floor the five stock silos
	glow with their resource colour, so the wall of the plant mirrors the strip above it.
	Purely decorative: no pointer events, hidden from screen readers, and every motion stops
	under reduced motion.
-->
<script lang="ts">
	import { RESOURCES, type ResourceId } from '#lib/game/droneworks/config.js';
	import { RESOURCE_COLOR, siloLevel } from '#lib/game/droneworks/visuals.js';

	let {
		reducedMotion = false,
		stock
	}: { reducedMotion?: boolean; stock?: Partial<Record<ResourceId, number>> } = $props();

	const UID = 'dwbg';
	const windows = [
		{ x: 16, moon: false },
		{ x: 116, moon: true },
		{ x: 216, moon: false },
		{ x: 316, moon: false }
	];
	const lamps = [88, 188, 288];
	const silos = $derived(
		RESOURCES.map((resource, index) => ({
			resource,
			x: 64 + index * 52,
			level: siloLevel(stock?.[resource] ?? 0)
		}))
	);
</script>

<svg
	class="pointer-events-none absolute inset-0 size-full"
	class:hangar-calm={reducedMotion}
	viewBox="0 0 400 300"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{UID}-wall" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#242c37" />
			<stop offset="0.55" stop-color="#1a212b" />
			<stop offset="1" stop-color="#12171f" />
		</linearGradient>
		<linearGradient id="{UID}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#0b1530" />
			<stop offset="1" stop-color="#2a3a5a" />
		</linearGradient>
		<linearGradient id="{UID}-floor" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#3a3f47" />
			<stop offset="1" stop-color="#24282e" />
		</linearGradient>
		<radialGradient id="{UID}-lamp">
			<stop offset="0" stop-color="#f5c83a" stop-opacity="0.5" />
			<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
		</radialGradient>
		<pattern id="{UID}-ribs" width="12" height="10" patternUnits="userSpaceOnUse">
			<path d="M6 0 V10" stroke="#0e131a" stroke-width="2.4" />
			<path d="M7.8 0 V10" stroke="#2c3540" stroke-width="1" />
		</pattern>
		<pattern id="{UID}-hazard" width="16" height="10" patternUnits="userSpaceOnUse">
			<rect width="16" height="10" fill="#f5c83a" />
			<path d="M-2 10 L8 0 M6 10 L16 0" stroke="#111111" stroke-width="4" />
		</pattern>
	</defs>

	<!-- the wall -->
	<rect width="400" height="300" fill="url(#{UID}-wall)" />
	<rect width="400" height="268" fill="url(#{UID}-ribs)" opacity="0.45" />

	<!-- roof trusses -->
	<g stroke="#0c1016" stroke-linecap="round">
		<path d="M0 9 H400" stroke-width="6" />
		<path
			d="M0 9 L40 26 L80 9 L120 26 L160 9 L200 26 L240 9 L280 26 L320 9 L360 26 L400 9"
			fill="none"
			stroke-width="3"
		/>
	</g>
	<g fill="#3a4450">
		{#each [40, 120, 200, 280, 360] as x (x)}
			<circle cx={x} cy="9" r="2" />
			<circle cx={x - 20} cy="17.5" r="1.4" />
		{/each}
	</g>

	<!-- high windows onto the night -->
	{#each windows as pane (pane.x)}
		<g transform="translate({pane.x} 5)">
			<rect
				width="64"
				height="27"
				rx="1.5"
				fill="url(#{UID}-sky)"
				stroke="#0c1016"
				stroke-width="3.5"
			/>
			<path d="M32 0 V27" stroke="#0c1016" stroke-width="2" />
			<path d="M0 13.5 H64" stroke="#0c1016" stroke-width="1.6" />
			<!-- stars -->
			<circle cx="9" cy="6" r="0.9" fill="#f2ecda" opacity="0.8" />
			<circle cx="22" cy="10" r="0.6" fill="#f2ecda" opacity="0.6" />
			<circle cx="46" cy="5" r="0.8" fill="#f2ecda" opacity="0.7" />
			<circle cx="56" cy="12" r="0.6" fill="#f2ecda" opacity="0.5" />
			<circle cx="14" cy="17" r="0.5" fill="#f2ecda" opacity="0.5" />
			{#if pane.moon}
				<circle cx="48" cy="7.5" r="4.6" fill="#f2ecda" opacity="0.9" />
				<circle cx="50" cy="6" r="3.8" fill="url(#{UID}-sky)" opacity="0.9" />
			{/if}
			<!-- the skyline below -->
			<path
				d="M0 27 V22 h7 v-4 h6 v6 h5 v-8 h8 v9 h6 v-5 h9 v7 h7 v-6 h8 v4 h8 v-7 h6 v9 h5 v-4 h9 v7 h6 v4 Z"
				fill="#0d1524"
			/>
			<rect x="8" y="23" width="1.6" height="1.6" fill="#f5c83a" opacity="0.6" />
			<rect x="35" y="21" width="1.4" height="1.4" fill="#f5c83a" opacity="0.5" />
			<rect x="51" y="24" width="1.4" height="1.4" fill="#f5c83a" opacity="0.6" />
			<!-- a tiny radar tower on the skyline -->
			<path d="M43 27 V18" stroke="#0d1524" stroke-width="1.4" />
			<path d="M43 18 l4 -2" stroke="#0d1524" stroke-width="1" />
		</g>
	{/each}

	<!-- cone lamps between the windows -->
	{#each lamps as x, index (x)}
		<g class="hangar-lamp" style:animation-delay="{-index * 1.7}s">
			<path d="M{x} 0 V20" stroke="#0c1016" stroke-width="2" />
			<path
				d="M{x - 12} 28 L{x} 19 L{x + 12} 28 Z"
				fill="#4a4f5a"
				stroke="#0c1016"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<ellipse cx={x} cy="31" rx="27" ry="18" fill="url(#{UID}-lamp)" />
			<circle cx={x} cy="27.5" r="4" fill="#f5c83a" stroke="#0c1016" stroke-width="1.4" />
		</g>
	{/each}

	<!-- the pipe manifold under the wall band -->
	<g stroke-linecap="round">
		<path d="M-4 56 H404" stroke="#0c1016" stroke-width="9" />
		<path d="M-4 56 H404" stroke="#5a636e" stroke-width="5" />
		<path d="M-4 53.5 H404" stroke="#8b95a1" stroke-width="1.2" opacity="0.6" />
		{#each [28, 108, 188, 268, 348] as x (x)}
			<rect
				x={x - 5}
				y="50"
				width="10"
				height="12"
				rx="1.5"
				fill="#4a4f5a"
				stroke="#0c1016"
				stroke-width="1.6"
			/>
		{/each}
		<!-- a valve wheel and a pressure gauge -->
		<path d="M148 56 V64" stroke="#0c1016" stroke-width="4" />
		<circle cx="148" cy="67" r="5" fill="none" stroke="#e5484d" stroke-width="2" />
		<path d="M144 67 H152 M148 63 V71" stroke="#e5484d" stroke-width="1.4" />
		<path d="M308 56 V62" stroke="#0c1016" stroke-width="3" />
		<circle cx="308" cy="66" r="5.4" fill="#f2ecda" stroke="#0c1016" stroke-width="2" />
		<path d="M308 66 L311 63" stroke="#e5484d" stroke-width="1.4" stroke-linecap="round" />
		<path d="M305 69 a5 5 0 0 1 3 -6" fill="none" stroke="#6f8d4b" stroke-width="1.2" />
	</g>

	<!-- vertical service pipes down the sides -->
	{#each [7, 393] as x (x)}
		<path d="M{x} 56 V258" stroke="#0c1016" stroke-width="8" />
		<path d="M{x} 56 V258" stroke="#4a525c" stroke-width="4" />
		<path d="M{x - 1.2} 56 V258" stroke="#8b95a1" stroke-width="1" opacity="0.5" />
		<path
			d="M{x} 258 q0 10 {x < 200 ? 14 : -14} 10"
			fill="none"
			stroke="#0c1016"
			stroke-width="8"
		/>
		<path
			d="M{x} 258 q0 10 {x < 200 ? 14 : -14} 10"
			fill="none"
			stroke="#4a525c"
			stroke-width="4"
		/>
	{/each}

	<!-- a faded drone stencil painted on the wall, half lost between the pads -->
	<g transform="translate(200 158)" opacity="0.07" fill="none" stroke="#f2ecda" stroke-width="2.4">
		<ellipse rx="34" ry="12" />
		<path d="M-30 -6 L-52 -18 M30 -6 L52 -18 M-30 6 L-52 18 M30 6 L52 18" />
		<circle cx="-52" cy="-18" r="8" />
		<circle cx="52" cy="-18" r="8" />
		<circle cx="-52" cy="18" r="8" />
		<circle cx="52" cy="18" r="8" />
		<path d="M-20 10 L-12 24 H12 L20 10" />
	</g>

	<!-- the floor -->
	<rect y="268" width="400" height="32" fill="url(#{UID}-floor)" />
	<rect y="279" width="400" height="9" fill="url(#{UID}-hazard)" opacity="0.9" />
	<path d="M0 279 H400" stroke="#0c1016" stroke-width="2.5" />
	<g stroke="#0c1016" stroke-width="1.4" opacity="0.5">
		<path d="M0 290 H400" />
		<path d="M132 279 V300 M268 279 V300" />
	</g>
	<!-- oil stains and a dropped wrench -->
	<ellipse cx="180" cy="294" rx="16" ry="3.4" fill="#0c1016" opacity="0.4" />
	<ellipse cx="310" cy="288" rx="9" ry="2.2" fill="#0c1016" opacity="0.3" />
	<path
		d="M208 295 l10 -3 M218 292 l3 1"
		stroke="#8b95a1"
		stroke-width="2"
		stroke-linecap="round"
	/>

	<!-- a crate and a couple of barrels in the corners -->
	<g transform="translate(18 279)">
		<rect
			x="0"
			y="4"
			width="22"
			height="15"
			rx="1.5"
			fill="#8a6a4a"
			stroke="#0c1016"
			stroke-width="2"
		/>
		<path d="M0 9 H22 M11 4 V19" stroke="#0c1016" stroke-width="1.2" opacity="0.6" />
		<rect
			x="4"
			y="0"
			width="14"
			height="6"
			rx="1"
			fill="#6a5038"
			stroke="#0c1016"
			stroke-width="1.6"
		/>
	</g>
	<g transform="translate(370 282)">
		<rect
			x="0"
			y="2"
			width="9"
			height="14"
			rx="3"
			fill="#e5484d"
			stroke="#0c1016"
			stroke-width="1.8"
		/>
		<path d="M0 7 H9" stroke="#0c1016" stroke-width="1.2" opacity="0.6" />
		<rect
			x="12"
			y="4"
			width="9"
			height="12"
			rx="3"
			fill="#ddb93c"
			stroke="#0c1016"
			stroke-width="1.8"
		/>
		<path d="M12 8 H21" stroke="#0c1016" stroke-width="1.2" opacity="0.6" />
	</g>

	<!-- the five stock silos along the wall, glowing with what is in them -->
	{#each silos as silo (silo.resource)}
		<g transform="translate({silo.x} 0)">
			<path d="M0 272 V252" stroke="#0c1016" stroke-width="5" stroke-linecap="round" />
			<path d="M0 272 V252" stroke="#4a525c" stroke-width="2.4" stroke-linecap="round" />
			<rect
				x="-13"
				y="272"
				width="26"
				height="28"
				rx="3"
				fill="#4a525c"
				stroke="#0c1016"
				stroke-width="2"
			/>
			<rect
				x="-9"
				y="275"
				width="18"
				height="22"
				rx="2"
				fill="#12171f"
				stroke="#0c1016"
				stroke-width="1.4"
			/>
			<rect
				x="-9"
				y={297 - 22 * silo.level}
				width="18"
				height={22 * silo.level}
				rx="2"
				fill={RESOURCE_COLOR[silo.resource]}
				opacity="0.85"
			/>
			<rect x="-9" y={297 - 22 * silo.level} width="18" height="2" fill="#f2ecda" opacity="0.45" />
			<circle cx="0" cy="270" r="2.4" fill="#8b95a1" stroke="#0c1016" stroke-width="1.2" />
		</g>
	{/each}

	<!-- steam curling off the floor grate -->
	<g class="hangar-steam" fill="#c8ced6" opacity="0.5">
		<circle cx="240" cy="286" r="2.6" />
		<circle cx="246" cy="281" r="1.8" />
	</g>
	<g class="hangar-steam" fill="#c8ced6" opacity="0.5" style:animation-delay="-1.8s">
		<circle cx="96" cy="288" r="2.2" />
		<circle cx="101" cy="283" r="1.5" />
	</g>
</svg>

<style>
	.hangar-lamp {
		transform-box: fill-box;
		transform-origin: top center;
		animation: hangar-sway 6s ease-in-out infinite alternate;
	}

	.hangar-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: hangar-puff 3.6s ease-out infinite;
	}

	.hangar-calm .hangar-lamp,
	.hangar-calm .hangar-steam {
		animation: none;
	}

	@keyframes hangar-sway {
		from {
			transform: rotate(-1.6deg);
		}
		to {
			transform: rotate(1.6deg);
		}
	}

	@keyframes hangar-puff {
		0% {
			transform: translateY(3px) scale(0.7);
			opacity: 0;
		}
		35% {
			opacity: 0.55;
		}
		100% {
			transform: translateY(-8px) scale(1.15);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hangar-lamp,
		.hangar-steam {
			animation: none;
		}
	}
</style>
