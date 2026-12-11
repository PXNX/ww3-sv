<!--
	A shipyard dry dock: riveted walls with a hazard stripe, a tanker hull resting on keel
	blocks, a scaffold, a ladder and the gate wheel. Drawn as an SVG group with its top-left
	corner at the origin, so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	const uid = $props.id();

	const wallRivets = [9, 17, 25, 33, 41];
	const portholes = [46, 60, 74, 88, 102, 116, 130, 144];
	const domes = [50, 70, 90];
	const blocks = [50, 76, 102, 128, 154];
	const scaffoldRungs = [10, 20, 30];
	const ladderRungs = [14, 20, 26, 32];
</script>

<g aria-hidden="true">
	<defs>
		<pattern id="{uid}-hazard" width="12" height="6" patternUnits="userSpaceOnUse">
			<rect width="12" height="6" fill="var(--color-explosion-yellow)" />
			<path d="M-2 6 L4 0 M4 6 L10 0 M10 6 L16 0" stroke="var(--color-ink)" stroke-width="2.2" />
		</pattern>
	</defs>

	<!-- the basin floor and the two riveted walls -->
	<rect
		x="0"
		y="0"
		width="222"
		height="48"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect x="14" y="5" width="194" height="35" fill="var(--color-sand)" opacity="0.55" />
	<path d="M14 38 H208" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
	<rect
		x="0"
		y="0"
		width="14"
		height="48"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="208"
		y="0"
		width="14"
		height="48"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect x="0" y="0" width="14" height="5" fill="url(#{uid}-hazard)" />
	<rect x="208" y="0" width="14" height="5" fill="url(#{uid}-hazard)" />

	<!-- the hull on its keel blocks -->
	<ellipse cx="104" cy="40" rx="74" ry="3" fill="var(--color-ink)" opacity="0.16" />
	{#each blocks as x (x)}
		<rect
			x={x - 6}
			y="32"
			width="12"
			height="7"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
	{/each}
	<path
		d="M30 16 H178 L170 33 H38 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path d="M40 27 H168" stroke="var(--color-paper)" stroke-width="1.6" opacity="0.4" />
	<path d="M36 22 H172" stroke="var(--color-paper)" stroke-width="1" opacity="0.25" />
	{#each portholes as x (x)}
		<circle
			cx={x}
			cy="23"
			r="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
	{/each}
	{#each domes as x (x)}
		<path
			d="M{x - 6} 16 A6 6 0 0 1 {x + 6} 16 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
	{/each}
	<rect
		x="146"
		y="3"
		width="22"
		height="14"
		rx="1.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="150"
		y="6"
		width="14"
		height="4"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="0.9"
	/>
	<rect
		x="118"
		y="2"
		width="8"
		height="15"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path d="M116 2 H128" stroke="var(--color-ink)" stroke-width="2" />

	<!-- the scaffold hugging the bow -->
	<g stroke="var(--color-ink)" stroke-linecap="round">
		<path d="M22 38 V6 M28 38 V6" stroke-width="2" />
		{#each scaffoldRungs as y (y)}
			<path d="M20 {y} H30" stroke-width="1.6" opacity="0.75" />
		{/each}
		<path d="M22 6 L28 12 M28 6 L22 12" stroke-width="1.2" opacity="0.6" />
	</g>

	<!-- the ladder down the stern wall -->
	<g stroke="var(--color-ink)" stroke-linecap="round">
		<path d="M186 8 V38 M192 8 V38" stroke-width="1.8" />
		{#each ladderRungs as y (y)}
			<path d="M186 {y} H192" stroke-width="1.4" />
		{/each}
	</g>

	<!-- the gate wheel on the seaward wall -->
	<g transform="translate(215 24)">
		<circle r="7" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
		<circle r="2" fill="var(--color-ink)" />
		<path d="M-7 0 H7 M0 -7 V7" stroke="var(--color-ink)" stroke-width="1.6" />
	</g>

	<!-- wall rivets -->
	{#each wallRivets as y (y)}
		<circle cx="7" cy={y} r="1.2" fill="var(--color-ink)" opacity="0.6" />
		<circle cx="215" cy={y} r="1.2" fill="var(--color-ink)" opacity="0.6" />
	{/each}

	<!-- a welding spark at the keel -->
	<g transform="translate(70 37)">
		<path
			class="merge-dock-spark"
			d="M0 -4 L1.4 -1.4 L4 0 L1.4 1.4 L0 4 L-1.4 1.4 L-4 0 L-1.4 -1.4 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>
</g>

<style>
	.merge-dock-spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: merge-dock-spark 2.2s steps(2) infinite;
	}

	@keyframes merge-dock-spark {
		0%,
		40% {
			opacity: 0;
			transform: scale(0.4);
		}
		45%,
		65% {
			opacity: 1;
			transform: scale(1);
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(0.5);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.merge-dock-spark {
			animation: none;
			opacity: 0.8;
		}
	}
</style>
