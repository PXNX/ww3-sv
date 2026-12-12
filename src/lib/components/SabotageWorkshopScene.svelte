<!--
	The workshop wall behind the gigs: a fuse box with a sparking cable, a pegboard with a coiled
	cable, a hanging lamp over a wooden bench with a vise, a hammer, a wrench, a torn panel and a
	toolbox, a barred window with the getaway van outside, a warning sign and an oil drum on the
	floor. Purely decorative: hidden from screen readers, no pointer events, and every ambient
	loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const BREAKERS = [0, 1, 2, 3];
	const PLANKS = [70, 160, 250, 340];
</script>

<svg
	class="workshop-scene {className}"
	viewBox="0 0 420 140"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="420" height="140" rx="2" />
		</clipPath>
		<pattern id="{uid}-pegs" width="14" height="12" patternUnits="userSpaceOnUse">
			<circle cx="4" cy="4" r="1.1" fill="var(--color-ink)" opacity="0.1" />
		</pattern>
		<radialGradient id="{uid}-lamp">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.32" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the pegboard wall, its wainscot and the plank floor -->
		<rect width="420" height="140" fill="var(--color-paper)" />
		<rect width="420" height="106" fill="url(#{uid}-pegs)" />
		<rect y="100" width="420" height="12" fill="var(--color-sand)" />
		<path d="M0 100 H420" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 112 H420" stroke="var(--color-ink)" stroke-width="2" />
		<rect y="112" width="420" height="28" fill="var(--color-sand)" opacity="0.6" />
		<path d="M0 126 H420" stroke="var(--color-ink)" stroke-width="1" opacity="0.15" />
		{#each PLANKS as x (x)}
			<path d="M{x} 112 V140" stroke="var(--color-ink)" stroke-width="1" opacity="0.12" />
		{/each}

		<!-- the steam pipe in the corner -->
		<rect
			x="8"
			y="0"
			width="8"
			height="100"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M12 1 V99" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.3" />
		<circle cx="12" cy="52" r="6" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<circle cx="12" cy="52" r="6" fill="none" stroke="var(--color-tie-red)" stroke-width="1.5" />
		<path d="M6 52 H18 M12 46 V58" stroke="var(--color-ink)" stroke-width="1.2" />
		<g transform="translate(12 30)">
			<g class="scene-steam">
				<circle r="3.5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2" />
			</g>
			<g class="scene-steam" style:animation-delay="-1.5s">
				<circle
					cx="2"
					cy="-2"
					r="2.6"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		</g>

		<!-- the fuse box, its breakers and the sparking cable -->
		<g transform="translate(48 24)">
			<path d="M32 -24 V0" stroke="var(--color-ink)" stroke-width="4" />
			<rect
				width="64"
				height="56"
				rx="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="4"
				y="4"
				width="56"
				height="48"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			{#each BREAKERS as row (row)}
				<rect
					x="10"
					y={9 + row * 10}
					width="12"
					height="7"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<rect
					x="26"
					y={9 + row * 10}
					width="12"
					height="7"
					rx="1"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			{/each}
			<circle
				cx="52"
				cy="12"
				r="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<g transform="translate(54 44)">
				<path
					d="M0 -8 L8 6 H-8 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
					stroke-linejoin="round"
				/>
				<path d="M0 -3 V1 M0 3 V4" stroke="var(--color-ink)" stroke-width="1.4" />
			</g>
			<path d="M14 56 q-2 14 10 18" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M14 56 q-2 14 10 18" fill="none" stroke="var(--color-tie-red)" stroke-width="2.5" />
			<path d="M34 56 q0 12 8 20" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M34 56 q0 12 8 20" fill="none" stroke="var(--color-flag-blue)" stroke-width="2.5" />
			<path d="M50 56 q6 10 2 18" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M50 56 q6 10 2 18" fill="none" stroke="var(--color-mustard)" stroke-width="2.5" />
			<g class="scene-spark" transform="translate(24 76)">
				<circle r="3" fill="var(--color-explosion-yellow)" opacity="0.5" />
				<path
					d="M0 -6 V-2 M0 2 V6 M-6 0 H-2 M2 0 H6 M-4 -4 L-1.5 -1.5 M1.5 1.5 L4 4 M4 -4 L1.5 -1.5 M-1.5 1.5 L-4 4"
					stroke="var(--color-explosion-yellow)"
					stroke-width="1.5"
					stroke-linecap="round"
				/>
			</g>
		</g>

		<!-- a coiled cable hanging from the pegboard -->
		<g transform="translate(176 18)">
			<path d="M0 -6 V4" stroke="var(--color-ink)" stroke-width="1.5" />
			<circle cx="0" cy="12" r="8" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle cx="0" cy="12" r="8" fill="none" stroke="var(--color-mustard)" stroke-width="1" />
			<path d="M-4 6 q4 4 8 0" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
		</g>

		<!-- the hanging lamp and the pool of light under it -->
		<ellipse cx="210" cy="98" rx="68" ry="24" fill="url(#{uid}-lamp)" />
		<g class="scene-lamp">
			<path d="M210 0 V34" stroke="var(--color-ink)" stroke-width="2" />
			<path
				d="M192 52 L198 36 H222 L228 52 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M196 44 H224" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.4" />
			<circle
				cx="210"
				cy="55"
				r="4.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>

		<!-- the shelf with its jars -->
		<rect
			x="240"
			y="58"
			width="52"
			height="5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M246 63 V68 M286 63 V68" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(248 46)">
			<rect
				width="12"
				height="12"
				rx="2"
				fill="var(--color-flag-blue)"
				opacity="0.5"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="2"
				y="-3"
				width="8"
				height="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
		<g transform="translate(266 48)">
			<rect
				width="10"
				height="10"
				rx="2"
				fill="var(--color-tie-red)"
				opacity="0.5"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="2"
				y="-3"
				width="6"
				height="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>

		<!-- the barred window: the getaway van is waiting outside -->
		<g transform="translate(298 16)">
			<rect
				width="48"
				height="34"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="36"
				cy="10"
				r="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle cx="8" cy="8" r="1" fill="var(--color-paper)" />
			<circle cx="20" cy="14" r="0.8" fill="var(--color-paper)" />
			<path d="M28 27 L42 23 L42 31 Z" fill="var(--color-explosion-yellow)" opacity="0.25" />
			<g transform="translate(6 22)">
				<rect
					width="24"
					height="8"
					rx="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<rect x="3" y="2" width="6" height="4" fill="var(--color-flag-blue)" />
				<circle cx="5" cy="8" r="2" fill="var(--color-ink)" />
				<circle cx="18" cy="8" r="2" fill="var(--color-ink)" />
				<circle cx="24" cy="4" r="1.5" fill="var(--color-explosion-yellow)" />
			</g>
			<path
				d="M12 0 V34 M24 0 V34 M36 0 V34"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				opacity="0.85"
			/>
			<path d="M0 17 H48" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
		</g>

		<!-- the warning sign on the wall -->
		<g transform="translate(382 28) rotate(-3)">
			<path
				d="M0 -15 L17 13 H-17 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M0 -6 V3 M0 6 V8" stroke="var(--color-ink)" stroke-width="2.2" />
		</g>

		<!-- the workbench: vise, tools, a torn panel and the toolbox -->
		<g transform="translate(148 90)">
			<rect
				x="10"
				y="12"
				width="7"
				height="38"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="188"
				y="12"
				width="7"
				height="38"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="10"
				y="34"
				width="185"
				height="5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="0"
				y="0"
				width="205"
				height="12"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M0 4 H205" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />

			<!-- the vise -->
			<g transform="translate(6 0)">
				<rect
					x="-6"
					y="-10"
					width="14"
					height="10"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M8 -6 H18" stroke="var(--color-ink)" stroke-width="3" />
				<circle
					cx="20"
					cy="-6"
					r="2.5"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>

			<!-- the hammer -->
			<g transform="translate(46 -12) rotate(-14)">
				<rect
					width="20"
					height="4"
					rx="1"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<rect
					x="17"
					y="-4"
					width="8"
					height="12"
					rx="1.5"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
			</g>

			<!-- the wrench -->
			<g transform="translate(78 -8) rotate(8)">
				<path d="M0 4 H22" stroke="var(--color-ink)" stroke-width="5" stroke-linecap="round" />
				<path d="M0 4 H22" stroke="var(--color-sky)" stroke-width="2.5" stroke-linecap="round" />
				<path d="M0 0 V8" stroke="var(--color-ink)" stroke-width="2" />
				<circle cx="23" cy="4" r="4" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			</g>

			<!-- the screwdriver -->
			<g transform="translate(106 -5) rotate(-6)">
				<rect
					width="12"
					height="5"
					rx="2"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<path d="M12 2.5 H22" stroke="var(--color-ink)" stroke-width="2" />
			</g>

			<!-- the torn panel with its wires -->
			<g transform="translate(124 -16)">
				<rect
					width="42"
					height="16"
					rx="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect
					x="4"
					y="4"
					width="12"
					height="8"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<path d="M20 4 h8 M20 8 h12 M20 12 h6" stroke="var(--color-tie-red)" stroke-width="1.5" />
				<path
					d="M42 4 q10 -2 12 4 M42 12 q8 4 14 0"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M42 4 q10 -2 12 4 M42 12 q8 4 14 0"
					fill="none"
					stroke="var(--color-flag-blue)"
					stroke-width="1"
				/>
			</g>

			<!-- bolts -->
			<g fill="var(--color-ink)">
				<circle cx="100" cy="-3" r="1.6" />
				<circle cx="108" cy="-2" r="1.2" />
				<circle cx="104" cy="-6" r="1" />
			</g>

			<!-- the toolbox on the shelf -->
			<g transform="translate(126 22)">
				<rect
					width="34"
					height="12"
					rx="2"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M12 0 V-3 H22 V0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
				<path d="M0 5 H34" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
			</g>
		</g>

		<!-- the oil drum -->
		<g transform="translate(20 106)">
			<rect
				width="30"
				height="34"
				rx="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<ellipse
				cx="15"
				cy="0"
				rx="15"
				ry="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M0 10 H30 M0 24 H30" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.5" />
			<circle cx="24" cy="4" r="2" fill="var(--color-ink)" opacity="0.5" />
		</g>

		<!-- a coil of cable on the floor -->
		<g transform="translate(116 134)">
			<ellipse rx="16" ry="5" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
			<ellipse rx="10" ry="3" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />
			<path d="M16 0 q10 -2 14 -8" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		</g>

		<!-- a crate in the corner -->
		<g transform="translate(368 116)">
			<rect
				width="38"
				height="24"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M0 0 L38 24 M38 0 L0 24"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				opacity="0.6"
			/>
		</g>
	</g>
</svg>

<style>
	.workshop-scene {
		display: block;
	}

	.scene-lamp {
		transform-box: fill-box;
		transform-origin: 50% 0;
		animation: scene-swing 5s ease-in-out infinite;
	}

	.scene-spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-spark 2.2s steps(2) infinite;
	}

	.scene-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-steam 3.2s ease-out infinite;
	}

	@keyframes scene-swing {
		0%,
		100% {
			transform: rotate(-1.8deg);
		}
		50% {
			transform: rotate(1.8deg);
		}
	}

	@keyframes scene-spark {
		0%,
		100% {
			opacity: 0.15;
			transform: scale(0.7);
		}
		40%,
		60% {
			opacity: 1;
			transform: scale(1.1);
		}
	}

	@keyframes scene-steam {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-14px) scale(1.25);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-lamp,
		.scene-spark,
		.scene-steam {
			animation: none;
		}
	}
</style>
