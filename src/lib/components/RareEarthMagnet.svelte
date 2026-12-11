<!--
	The magnetic separator of the processing plant: a hopper on top, a drum with magnetised arcs
	and a few glowing ore chunks in the three crate colours, and a chute underneath. Drawn as an
	SVG group with its feet on the origin, so a parent <svg> places it with a transform. Purely
	decorative; the glow and the arcs stop under reduced motion.
-->
<script lang="ts">
	let { element = 'neodymium' }: { element?: 'neodymium' | 'dysprosium' | 'europium' } = $props();

	/** The glow takes the colour of the element the drum is separating right now */
	let glow = $derived(
		{
			neodymium: 'var(--color-flag-blue)',
			dysprosium: 'var(--color-mustard)',
			europium: 'var(--color-khaki)'
		}[element]
	);
</script>

<g aria-hidden="true">
	<!-- the glow behind the drum -->
	<circle class="magnet-glow" cx="0" cy="-52" r="22" fill={glow} opacity="0.22" />

	<!-- feet and frame -->
	<g stroke="var(--color-ink)" stroke-linecap="round">
		<path d="M-15 0 V-34 M15 0 V-34" stroke-width="3.5" />
		<path d="M-20 0 H-10 M10 0 H20" stroke-width="2.5" />
		<rect
			x="-24"
			y="-38"
			width="48"
			height="6"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke-width="2"
		/>
	</g>

	<!-- the hopper feeding the drum -->
	<path
		d="M-14 -82 H14 L5 -68 H-5 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<path d="M-14 -82 H14" stroke="var(--color-ink)" stroke-width="2.5" stroke-linecap="round" />
	<!-- a bit of ore waiting in the hopper -->
	<circle
		cx="-4"
		cy="-74"
		r="2.4"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>
	<rect
		x="2"
		y="-77"
		width="4.5"
		height="4.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1"
	/>

	<!-- the drum -->
	<circle
		cx="0"
		cy="-52"
		r="15"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<circle
		class="magnet-arcs"
		cx="0"
		cy="-52"
		r="10"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="2.4"
		stroke-dasharray="4 3"
	/>
	<path d="M-14 -52 H-9 M9 -52 H14" stroke="var(--color-ink)" stroke-width="2" />

	<!-- the trapped ore, one shape per element -->
	<circle
		cx="-5"
		cy="-56"
		r="3"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<rect
		x="1"
		y="-58"
		width="5.5"
		height="5.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<polygon
		points="6,-50 10,-46 6,-42 2,-46"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="1.1"
	/>

	<!-- the chute underneath -->
	<path
		d="M-5 -37 H5 L3 -28 H-3 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>

	<!-- the crank wheel on the side -->
	<circle
		cx="21"
		cy="-40"
		r="5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M21 -40 L24 -43" stroke="var(--color-ink)" stroke-width="1.5" stroke-linecap="round" />
</g>

<style>
	.magnet-arcs {
		transform-box: fill-box;
		transform-origin: center;
		animation: magnet-arcs 2.4s ease-in-out infinite;
	}

	.magnet-glow {
		animation: magnet-glow 2.4s ease-in-out infinite;
	}

	@keyframes magnet-arcs {
		0%,
		100% {
			opacity: 0.9;
			transform: rotate(0deg);
		}
		50% {
			opacity: 0.4;
			transform: rotate(24deg);
		}
	}

	@keyframes magnet-glow {
		0%,
		100% {
			opacity: 0.16;
		}
		50% {
			opacity: 0.34;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.magnet-arcs,
		.magnet-glow {
			animation: none;
		}
	}
</style>
