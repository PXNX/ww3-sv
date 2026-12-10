<!--
	The Black Sea chart under the Fleet Hunt grid: land around the sea, the Crimean coast with
	the Sevastopol harbor, depth contours of the deep basin, shipping lanes, soundings, a compass
	rose and a scale bar. It is purely decorative and never takes a pointer event; the board's
	cells sit on top of it.
-->
<script lang="ts">
	import {
		AZOV,
		COMPASS,
		CONTOURS,
		GRATICULE,
		HARBOR,
		ISLANDS,
		ROUTES,
		SCALE_BAR,
		SEA,
		SOUNDINGS,
		STRAIT
	} from '#lib/game/fleethunt/chart.js';

	let {
		uid = 'fleethunt-chart',
		class: className = ''
	}: {
		/** Prefix for the gradient and clip ids, so two charts on one page do not share definitions */
		uid?: string;
		class?: string;
	} = $props();

	const rose = [0, 90, 180, 270];
	const roseDiagonals = [45, 135, 225, 315];
	const segment = SCALE_BAR.width / SCALE_BAR.segments;
</script>

<svg
	class="pointer-events-none absolute inset-0 size-full {className}"
	viewBox="0 0 100 100"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-land" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#1c3a3b" />
			<stop offset="1" stop-color="#122a30" />
		</linearGradient>
		<radialGradient id="{uid}-sea" cx="50%" cy="46%" r="72%">
			<stop offset="0" stop-color="#14506e" />
			<stop offset="0.55" stop-color="#0d334c" />
			<stop offset="1" stop-color="#071c2b" />
		</radialGradient>
		<radialGradient id="{uid}-light">
			<stop offset="0" stop-color="#f5c83a" stop-opacity="0.5" />
			<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
		</radialGradient>
		<clipPath id="{uid}-sea-clip">
			<path d={SEA} />
		</clipPath>
	</defs>

	<!-- Land, then the water in front of it -->
	<rect width="100" height="100" fill="url(#{uid}-land)" />
	<path
		d={AZOV}
		fill="url(#{uid}-sea)"
		stroke="#5fb7ad"
		stroke-opacity="0.35"
		stroke-width="0.25"
	/>
	<path
		d={SEA}
		fill="url(#{uid}-sea)"
		stroke="#5fb7ad"
		stroke-opacity="0.45"
		stroke-width="0.3"
		stroke-linejoin="round"
	/>
	<path
		d={STRAIT}
		fill="none"
		stroke="#5fb7ad"
		stroke-opacity="0.4"
		stroke-width="0.18"
		stroke-dasharray="0.5 0.4"
	/>

	<!-- The chart's own grid -->
	<g stroke="#9fd8d0" stroke-opacity="0.07" stroke-width="0.1">
		{#each GRATICULE as line (line)}
			<line x1={line} y1="0" x2={line} y2="100" />
			<line x1="0" y1={line} x2="100" y2={line} />
		{/each}
	</g>

	<!-- Depth contours of the basin -->
	<g
		clip-path="url(#{uid}-sea-clip)"
		fill="none"
		stroke="#7fb8d8"
		stroke-opacity="0.2"
		stroke-width="0.16"
		stroke-dasharray="0.7 1.1"
	>
		{#each CONTOURS as contour (contour.rx)}
			<ellipse
				cx="50"
				cy="52"
				rx={contour.rx}
				ry={contour.ry}
				transform="rotate({contour.rotate} 50 52)"
			/>
		{/each}
	</g>

	<!-- Faint shipping lanes -->
	<g
		fill="none"
		stroke="#f5c83a"
		stroke-opacity="0.18"
		stroke-width="0.18"
		stroke-dasharray="1 1.4"
	>
		{#each ROUTES as route (route)}
			<path d={route} />
		{/each}
	</g>

	<!-- Soundings -->
	<g fill="#9fd8d0" fill-opacity="0.32">
		{#each SOUNDINGS as sounding (sounding.x + '-' + sounding.y)}
			<circle cx={sounding.x} cy={sounding.y} r="0.16" />
		{/each}
	</g>

	<!-- Islands -->
	<g fill="#1c3a3b" stroke="#5fb7ad" stroke-opacity="0.5" stroke-width="0.14">
		{#each ISLANDS as island (island.x + '-' + island.y)}
			<circle cx={island.x} cy={island.y} r={island.r} />
		{/each}
	</g>

	<!-- The harbor: a bay, piers, a breakwater and the light at its mouth -->
	<g stroke-linecap="round">
		<path
			d={HARBOR.bay}
			fill="url(#{uid}-sea)"
			stroke="#5fb7ad"
			stroke-opacity="0.6"
			stroke-width="0.2"
		/>
		<g stroke="#f5c83a" stroke-opacity="0.55" stroke-width="0.22" fill="none">
			{#each HARBOR.piers as pier (pier)}
				<path d={pier} />
			{/each}
			<path d={HARBOR.breakwater} />
		</g>
		<circle cx={HARBOR.light.x} cy={HARBOR.light.y} r="2.6" fill="url(#{uid}-light)" />
		<circle
			cx={HARBOR.light.x}
			cy={HARBOR.light.y}
			r="0.34"
			fill="#f5c83a"
			stroke="#111111"
			stroke-width="0.1"
		/>
	</g>

	<!-- Compass rose -->
	<g
		transform="translate({COMPASS.x} {COMPASS.y})"
		stroke="#9fd8d0"
		stroke-opacity="0.4"
		stroke-width="0.12"
	>
		<circle r={COMPASS.r} fill="none" />
		<circle r={COMPASS.r * 0.78} fill="none" stroke-opacity="0.2" />
		{#each roseDiagonals as angle (angle)}
			<g transform="rotate({angle})">
				<path
					d="M 0 {-COMPASS.r * 0.48} L {COMPASS.r * 0.09} 0 L 0 {COMPASS.r * 0.06} Z"
					fill="#9fd8d0"
					fill-opacity="0.3"
					stroke="none"
				/>
				<path
					d="M 0 {-COMPASS.r * 0.48} L {-COMPASS.r * 0.09} 0 L 0 {COMPASS.r * 0.06} Z"
					fill="#9fd8d0"
					fill-opacity="0.12"
					stroke="none"
				/>
			</g>
		{/each}
		{#each rose as angle (angle)}
			<g transform="rotate({angle})">
				<path
					d="M 0 {-COMPASS.r * 0.85} L {COMPASS.r * 0.14} 0 L 0 {COMPASS.r * 0.1} Z"
					fill="#9fd8d0"
					fill-opacity="0.5"
					stroke="none"
				/>
				<path
					d="M 0 {-COMPASS.r * 0.85} L {-COMPASS.r * 0.14} 0 L 0 {COMPASS.r * 0.1} Z"
					fill="#9fd8d0"
					fill-opacity="0.2"
					stroke="none"
				/>
			</g>
		{/each}
		<circle r="0.55" fill="#f5c83a" fill-opacity="0.7" stroke="none" />
	</g>

	<!-- Scale bar -->
	<g
		transform="translate({SCALE_BAR.x} {SCALE_BAR.y})"
		stroke="#9fd8d0"
		stroke-opacity="0.45"
		stroke-width="0.12"
	>
		{#each Array.from({ length: SCALE_BAR.segments }, (_, index) => index) as index (index)}
			<rect
				x={index * segment}
				y="0"
				width={segment}
				height="0.8"
				fill="#9fd8d0"
				fill-opacity={index % 2 === 0 ? 0.35 : 0.08}
			/>
		{/each}
	</g>

	<!-- A chart frame just inside the board's edge -->
	<rect
		x="0.7"
		y="0.7"
		width="98.6"
		height="98.6"
		fill="none"
		stroke="#9fd8d0"
		stroke-opacity="0.18"
		stroke-width="0.16"
		stroke-dasharray="2.4 1.2"
	/>
</svg>
