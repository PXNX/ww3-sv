<!--
	A frosty window onto the snowy maple forest: pines under a pale sky, a cardinal on a branch,
	snow drifting down the glass and a warm wooden frame. Purely decorative: the parent SVG hides
	it from screen readers, and the snowfall stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const FLAKES = [
		{ x: 18, y: 16, r: 1.7, delay: 0 },
		{ x: 40, y: 30, r: 1.2, delay: -1.2 },
		{ x: 62, y: 10, r: 1.5, delay: -2.4 },
		{ x: 84, y: 26, r: 1.1, delay: -3.1 },
		{ x: 102, y: 14, r: 1.6, delay: -0.7 },
		{ x: 30, y: 52, r: 1.2, delay: -2.9 },
		{ x: 74, y: 46, r: 1.8, delay: -1.7 },
		{ x: 96, y: 58, r: 1.2, delay: -3.8 },
		{ x: 50, y: 64, r: 1.4, delay: -0.4 }
	];
</script>

<g class="maple-window {className}">
	<defs>
		<clipPath id="{uid}-glass">
			<rect x="7" y="7" width="108" height="72" rx="2" />
		</clipPath>
	</defs>

	<!-- the wooden frame -->
	<rect
		x="1.5"
		y="1.5"
		width="119"
		height="87"
		rx="5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path d="M12 5 H110 M12 85 H110" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />

	<!-- the glass: pale winter sky over snow -->
	<g clip-path="url(#{uid}-glass)">
		<rect x="7" y="7" width="108" height="72" fill="var(--color-flag-blue)" opacity="0.3" />
		<rect x="7" y="7" width="108" height="72" fill="var(--color-paper)" opacity="0.35" />
		<circle
			cx="94"
			cy="20"
			r="7"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>

		<!-- the pine ridge -->
		<g stroke="var(--color-ink)" stroke-width="1.8" stroke-linejoin="round">
			<path d="M6 64 L18 38 L30 64 Z" fill="var(--color-khaki)" />
			<path d="M10 53 L18 32 L26 53 Z" fill="var(--color-khaki)" />
			<path d="M30 64 L46 28 L62 64 Z" fill="var(--color-khaki)" />
			<path d="M35 51 L46 20 L57 51 Z" fill="var(--color-khaki)" />
			<path d="M62 64 L76 40 L90 64 Z" fill="var(--color-khaki)" />
			<path d="M84 64 L98 34 L112 64 Z" fill="var(--color-khaki)" />
			<path d="M89 51 L98 26 L107 51 Z" fill="var(--color-khaki)" />
			<!-- snow caps -->
			<path d="M13 51 L18 40 L23 51 Q18 48 13 51 Z" fill="var(--color-paper)" stroke-width="1.2" />
			<path d="M41 50 L46 37 L51 50 Q46 47 41 50 Z" fill="var(--color-paper)" stroke-width="1.2" />
			<path d="M93 50 L98 38 L103 50 Q98 47 93 50 Z" fill="var(--color-paper)" stroke-width="1.2" />
			<!-- trunks -->
			<path d="M18 64 V72 M46 64 V72 M98 64 V72" stroke-width="2.4" />
		</g>

		<!-- a cardinal on the middle pine -->
		<g transform="translate(52 34)" stroke="var(--color-ink)" stroke-width="1.2">
			<ellipse cx="0" cy="0" rx="4.4" ry="3.4" fill="var(--color-tie-red)" />
			<circle cx="-3" cy="-2.4" r="2.6" fill="var(--color-tie-red)" />
			<path d="M-5 -2 L-8 -1 L-5 -0.2 Z" fill="var(--color-mustard)" />
			<circle cx="-3.6" cy="-3" r="0.7" fill="var(--color-ink)" stroke="none" />
			<path d="M3 1 L7 3 L3 3.6 Z" fill="var(--color-tie-red)" />
		</g>

		<!-- the snow bank -->
		<path
			d="M7 66 Q28 58 50 64 T92 62 T115 66 V79 H7 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M20 72 Q34 68 48 71" fill="none" stroke="var(--color-flag-blue)" stroke-width="1.4" />

		<!-- falling snow -->
		{#each FLAKES as flake (flake.x + ':' + flake.y)}
			<circle
				class="window-flake"
				cx={flake.x}
				cy={flake.y}
				r={flake.r}
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
				style:animation-delay="{flake.delay}s"
			/>
		{/each}
	</g>

	<!-- the cross bars and the sill -->
	<path
		d="M61 7 V79 M7 44 H115"
		stroke="var(--color-ink)"
		stroke-width="6"
		stroke-linecap="round"
	/>
	<path
		d="M61 7 V79 M7 44 H115"
		stroke="var(--color-mustard)"
		stroke-width="3"
		stroke-linecap="round"
	/>
	<rect
		x="-2"
		y="84"
		width="126"
		height="7"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		d="M2 4 Q10 0 18 4 T36 4 T54 4 T72 4 T90 4 T108 4 T120 4"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
</g>

<style>
	.maple-window {
		overflow: visible;
	}

	.window-flake {
		animation: window-snow 5.5s linear infinite;
	}

	@keyframes window-snow {
		from {
			transform: translateY(-14px);
			opacity: 0;
		}
		15% {
			opacity: 1;
		}
		to {
			transform: translateY(46px);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.window-flake {
			animation: none;
		}
	}
</style>
