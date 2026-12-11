<!--
	The block workshop: a pegboard wall with a framed toy ship, a chalk scoreboard, bunting,
	a hanging lamp and a shelf of finished pieces, over a wooden workbench with a vise, a
	stack of painted blocks, a ticking metronome, a half-built castle, a toy boat and a paint
	pot. Purely decorative: hidden from screen readers, no pointer events, and every ambient
	loop stops under reduced motion.
-->
<script lang="ts">
	import BlocksMetronome from '#lib/components/BlocksMetronome.svelte';
	import BlocksShelf from '#lib/components/BlocksShelf.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** Bunting flags, hand-placed along the sagging string */
	const FLAGS = [
		{ x: 64, y: 9, color: 'var(--color-tie-red)' },
		{ x: 124, y: 11, color: 'var(--color-explosion-yellow)' },
		{ x: 182, y: 12.5, color: 'var(--color-flag-blue)' },
		{ x: 240, y: 13, color: 'var(--color-khaki)' },
		{ x: 298, y: 12, color: 'var(--color-mustard)' },
		{ x: 356, y: 11, color: 'var(--color-tie-red)' },
		{ x: 416, y: 8, color: 'var(--color-flag-blue)' }
	];

	/** Twinkling sparkles over the bench */
	const SPARKS = [
		{ x: 116, y: 36, delay: 0 },
		{ x: 330, y: 32, delay: 0.9 },
		{ x: 448, y: 52, delay: 1.7 }
	];

	/** Loose bits of confetti caught around the workshop */
	const CONFETTI = [
		{ x: 112, y: 47, turn: -18, color: 'var(--color-tie-red)' },
		{ x: 368, y: 29, turn: 14, color: 'var(--color-explosion-yellow)' },
		{ x: 456, y: 38, turn: -8, color: 'var(--color-flag-blue)' }
	];
</script>

<svg
	class="blocks-workshop {className}"
	viewBox="0 0 480 72"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-pegs" width="14" height="12" patternUnits="userSpaceOnUse">
			<circle cx="3" cy="3" r="1.1" fill="var(--color-ink)" opacity="0.07" />
		</pattern>
		<pattern id="{uid}-wood" width="26" height="7" patternUnits="userSpaceOnUse">
			<path
				d="M0 3 Q6 1 13 3 T26 3"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.3"
			/>
		</pattern>
	</defs>

	<!-- the pegboard wall and its wainscot -->
	<rect width="480" height="72" fill="var(--color-paper)" />
	<rect width="480" height="58" fill="url(#{uid}-pegs)" />
	<rect y="46" width="480" height="12" fill="var(--color-sand)" opacity="0.45" />
	<path d="M0 46 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />

	<!-- bunting along the top of the wall -->
	<g class="scene-bunting">
		<path d="M8 6 Q240 20 472 5" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />
		{#each FLAGS as flag (flag.x)}
			<path
				d="M{flag.x - 6} {flag.y} H{flag.x + 6} L{flag.x} {flag.y + 9} Z"
				fill={flag.color}
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linejoin="round"
			/>
		{/each}
	</g>

	<!-- a framed drawing of the toy ship the blocks build -->
	<g transform="translate(30 20) rotate(-1.5)">
		<rect
			width="70"
			height="24"
			rx="2"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect x="3.5" y="3.5" width="63" height="17" fill="var(--color-flag-blue)" opacity="0.35" />
		<path
			d="M8 16 H62 L56 20 H14 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<path d="M35 6 V16" stroke="var(--color-ink)" stroke-width="1.6" />
		<path
			d="M35 6 L45 9 L35 12 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<circle cx="16" cy="18" r="1.1" fill="var(--color-paper)" />
		<circle cx="24" cy="18" r="1.1" fill="var(--color-paper)" />
	</g>

	<!-- the chalk scoreboard: tally marks and a gold star -->
	<g transform="translate(124 17) rotate(1.5)">
		<rect
			width="68"
			height="26"
			rx="3"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="4"
			y="4"
			width="60"
			height="18"
			rx="1.5"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="0.8"
			opacity="0.4"
		/>
		<g stroke="var(--color-paper)" stroke-width="1.8" stroke-linecap="round">
			<path d="M10 9 V17 M14 9 V17 M18 9 V17 M22 9 V17 M8 16 L24 10" />
			<path d="M30 9 V17 M34 9 V17 M38 9 V17 M42 9 V17 M28 16 L44 10" />
		</g>
		<path
			d="M54 9 L56 13 L60 13.5 L57 16 L58 20 L54 18 L50 20 L51 16 L48 13.5 L52 13 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>

	<!-- a saw hanging from its peg -->
	<g transform="translate(322 22)">
		<circle cx="0" cy="0" r="2" fill="var(--color-ink)" />
		<path d="M0 2 V9" stroke="var(--color-ink)" stroke-width="1.5" />
		<path
			d="M-13 11 L13 11 L11 32 L-9 30 Z"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<path
			d="M-9 30 L-7 27 L-5 30 L-3 27 L-1 30 L1 27 L3 30 L5 27 L7 30 L9 27 L11 30"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
		<path d="M-13 11 L13 11" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
		<rect
			x="-4"
			y="4"
			width="8"
			height="5"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>

	<!-- the hanging lamp and its pool of light -->
	<g>
		<path d="M240 0 V18" stroke="var(--color-ink)" stroke-width="2" />
		<path
			d="M226 18 H254 L260 30 H220 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M220 30 H260" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			cx="240"
			cy="33"
			r="4.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			class="scene-glow"
			d="M234 35 L196 56 H284 L246 35 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.1"
		/>
	</g>

	<!-- the shelf of finished pieces -->
	<g transform="translate(400 45) scale(0.5)">
		<BlocksShelf />
	</g>

	<!-- the workbench top -->
	<rect y="56" width="480" height="12" fill="var(--color-mustard)" />
	<rect y="56" width="480" height="12" fill="url(#{uid}-wood)" />
	<path d="M0 56 H480" stroke="var(--color-ink)" stroke-width="2.5" />
	<rect y="67" width="480" height="5" fill="var(--color-sand)" />
	<path d="M0 67 H480" stroke="var(--color-ink)" stroke-width="1.6" />
	<path d="M0 71.5 H480" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />

	<!-- the vise clamped to the bench -->
	<g transform="translate(30 66)">
		<rect
			x="-13"
			y="-6"
			width="26"
			height="9"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="0"
			cy="-1.5"
			r="3.4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M13 -1.5 H25" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
		<circle
			cx="27"
			cy="-1.5"
			r="2.6"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>

	<!-- a stack of painted blocks -->
	<g transform="translate(52 56)">
		<rect x="-18" y="-2" width="40" height="4" fill="var(--color-ink)" opacity="0.15" />
		<rect
			x="-18"
			y="-14"
			width="34"
			height="12"
			rx="1.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="-9"
			cy="-8"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="1"
			cy="-8"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="11"
			cy="-8"
			r="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="-14"
			y="-26"
			width="26"
			height="12"
			rx="1.5"
			transform="rotate(-4 -1 -20)"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-8 -22 h14 M-8 -19 h14" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
		<rect
			x="-10"
			y="-39"
			width="20"
			height="13"
			rx="1.5"
			transform="rotate(3 0 -32)"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle cx="0" cy="-32.5" r="2.6" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
	</g>

	<!-- the metronome keeping time -->
	<g transform="translate(150 56) scale(0.62)">
		<BlocksMetronome />
	</g>

	<!-- a half-built castle -->
	<g transform="translate(212 56)">
		<rect
			x="-24"
			y="-16"
			width="20"
			height="16"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-2"
			y="-12"
			width="16"
			height="12"
			rx="1.5"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-14"
			y="-29"
			width="18"
			height="13"
			rx="1.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-5 -29 V-38" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M-5 -38 L5 -35 L-5 -32 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<rect
			x="-18"
			y="-11"
			width="4"
			height="4"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<rect
			x="3"
			y="-8"
			width="5"
			height="8"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>

	<!-- the toy boat being painted -->
	<g transform="translate(284 56)">
		<path
			d="M-26 -7 H26 L18 2 H-18 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path d="M-20 -3 H20" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.6" />
		<rect
			x="-9"
			y="-18"
			width="18"
			height="11"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<circle cx="-4" cy="-13" r="1.6" fill="var(--color-ink)" />
		<circle cx="4" cy="-13" r="1.6" fill="var(--color-ink)" />
		<path d="M0 -18 V-32" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M0 -32 L11 -28 L0 -24 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path
			d="M-30 3 Q-26 -1 -22 3 Q-18 7 -14 3"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
		<path
			d="M12 5 Q16 1 20 5 Q24 9 28 5"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
	</g>

	<!-- the paint pot and its brush -->
	<g transform="translate(342 56)">
		<rect
			x="-10"
			y="-13"
			width="20"
			height="13"
			rx="2"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<ellipse
			cx="0"
			cy="-13"
			rx="10"
			ry="3.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<ellipse cx="0" cy="-13" rx="6" ry="1.8" fill="var(--color-tie-red)" />
		<path d="M8 -15 L22 -35" stroke="var(--color-ink)" stroke-width="2" />
		<path
			d="M21 -33 L27 -41"
			stroke="var(--color-mustard)"
			stroke-width="4.5"
			stroke-linecap="round"
		/>
		<path d="M20 -32 L25 -38" stroke="var(--color-ink)" stroke-width="1.2" />
	</g>

	<!-- the toolbox, and a few spare pieces -->
	<g transform="translate(424 56)">
		<rect
			x="-16"
			y="-12"
			width="32"
			height="12"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-6 -12 V-15 H6 V-12" fill="none" stroke="var(--color-ink)" stroke-width="1.8" />
		<path d="M-16 -6 H16" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
		<rect
			x="-4"
			y="-9"
			width="8"
			height="3"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>
	<rect
		x="386"
		y="47"
		width="10"
		height="8"
		rx="1"
		transform="rotate(-8 391 51)"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
	/>

	<!-- wood shavings on the bench -->
	<path
		d="M118 58 q4 -5 8 -1 q3 3 6 0"
		fill="none"
		stroke="var(--color-mustard)"
		stroke-width="1.6"
	/>
	<path d="M252 58 q4 -4 7 0" fill="none" stroke="var(--color-mustard)" stroke-width="1.6" />
	<path d="M360 59 q5 -5 9 -1" fill="none" stroke="var(--color-mustard)" stroke-width="1.6" />

	<!-- loose confetti -->
	{#each CONFETTI as bit (bit.x)}
		<rect
			x={bit.x}
			y={bit.y}
			width="5"
			height="3"
			rx="0.5"
			transform="rotate({bit.turn} {bit.x + 2.5} {bit.y + 1.5})"
			fill={bit.color}
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	{/each}

	<!-- twinkles -->
	{#each SPARKS as spark (spark.x)}
		<path
			class="scene-sparkle"
			style:animation-delay="{spark.delay}s"
			transform="translate({spark.x} {spark.y})"
			d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	{/each}
</svg>

<style>
	.blocks-workshop {
		display: block;
	}

	.scene-bunting {
		transform-box: fill-box;
		transform-origin: top center;
		animation: bunting-sway 6s ease-in-out infinite alternate;
	}

	.scene-glow {
		animation: lamp-breathe 3.6s ease-in-out infinite alternate;
	}

	.scene-sparkle {
		transform-box: fill-box;
		transform-origin: center;
		animation: sparkle-twinkle 2.8s ease-in-out infinite;
	}

	@keyframes bunting-sway {
		from {
			transform: rotate(-0.6deg);
		}
		to {
			transform: rotate(0.6deg);
		}
	}

	@keyframes lamp-breathe {
		from {
			opacity: 0.06;
		}
		to {
			opacity: 0.14;
		}
	}

	@keyframes sparkle-twinkle {
		0%,
		100% {
			opacity: 0.25;
			scale: 0.7;
		}
		50% {
			opacity: 1;
			scale: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-bunting,
		.scene-glow,
		.scene-sparkle {
			animation: none;
		}
		.scene-sparkle {
			opacity: 0.7;
		}
	}
</style>
