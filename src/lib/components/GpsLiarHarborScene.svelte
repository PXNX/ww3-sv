<!--
	A harbor postcard for GPS Liar: the spoofing van parked on the quay with its cables running
	to a laptop, the constellation overhead, a container yard and gantry crane across the water,
	a puzzled taxi, a little ferry and a blinking buoy. Purely decorative: hidden from screen
	readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import GpsLiarSatelliteSky from './GpsLiarSatelliteSky.svelte';
	import GpsLiarSpoofVan from './GpsLiarSpoofVan.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const containers = [
		{ x: 300, y: 90, tone: 'var(--color-tie-red)' },
		{ x: 336, y: 90, tone: 'var(--color-flag-blue)' },
		{ x: 372, y: 90, tone: 'var(--color-mustard)' },
		{ x: 408, y: 90, tone: 'var(--color-khaki)' },
		{ x: 444, y: 90, tone: 'var(--color-tie-red)' },
		{ x: 318, y: 76, tone: 'var(--color-flag-blue)' },
		{ x: 354, y: 76, tone: 'var(--color-mustard)' },
		{ x: 390, y: 76, tone: 'var(--color-tie-red)' },
		{ x: 426, y: 76, tone: 'var(--color-khaki)' },
		{ x: 336, y: 62, tone: 'var(--color-mustard)' },
		{ x: 372, y: 62, tone: 'var(--color-flag-blue)' }
	];

	const stoneJoints = [
		12, 38, 64, 90, 116, 142, 168, 194, 220, 246, 272, 298, 324, 350, 376, 402, 428, 454, 478
	];
</script>

<svg
	class="gpsliar-harbor {className}"
	viewBox="0 0 480 230"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="476" height="226" rx="10" />
		</clipPath>
		<pattern id="{uid}-ripple" width="46" height="14" patternUnits="userSpaceOnUse">
			<path
				d="M2 10 q9 -4 18 0 t18 0"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.3"
				opacity="0.35"
			/>
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the warm sky -->
		<rect width="480" height="120" fill="var(--color-paper)" />
		<rect y="64" width="480" height="56" fill="var(--color-sand)" opacity="0.45" />
		<g class="gps-cloud" transform="translate(148 52)">
			<path
				d="M-16 6 q-1 -7 7 -7 q1 -6 8 -6 q5 -3 9 1 q7 -1 8 5 q6 1 4 7 z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
		</g>
		<g class="gps-cloud gps-cloud-late" transform="translate(424 64) scale(0.8)">
			<path
				d="M-16 6 q-1 -7 7 -7 q1 -6 8 -6 q5 -3 9 1 q7 -1 8 5 q6 1 4 7 z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the constellation, the sun and the satellites -->
		<GpsLiarSatelliteSky />

		<!-- the far shore: lighthouse, warehouse, containers and the gantry crane -->
		<rect y="102" width="480" height="16" fill="var(--color-sand)" />
		<path d="M0 102 H480" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 118 H480" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.4" />

		<g transform="translate(40 116)">
			<ellipse rx="18" ry="6" fill="var(--color-sky)" stroke="var(--color-ink)" stroke-width="2" />
			<path
				d="M-6 0 L-3 -28 H3 L6 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M-4.6 -19 H4.6 V-14 H-4.6 Z" fill="var(--color-tie-red)" />
			<path d="M-5.4 -9 H5.4 V-4 H-5.4 Z" fill="var(--color-tie-red)" />
			<rect
				x="-4"
				y="-36"
				width="8"
				height="8"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<path
				d="M-4 -36 L0 -44 L4 -36 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<g class="gps-light" fill="var(--color-explosion-yellow)" opacity="0.35">
				<path d="M-6 -33 L-26 -40 L-26 -26 Z" />
				<path d="M6 -33 L26 -40 L26 -26 Z" />
			</g>
			<circle cx="0" cy="-32" r="1.8" fill="var(--color-explosion-yellow)" />
		</g>

		<g transform="translate(205 102)">
			<path
				d="M0 0 V-14 H46 V0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M-4 -14 L23 -26 L50 -14 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<rect
				x="18"
				y="-11"
				width="10"
				height="11"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M4 -8 H12 M4 -4 H12" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5" />
		</g>

		<!-- the container yard -->
		{#each containers as box (box.x + '-' + box.y)}
			<g transform="translate({box.x} {box.y})">
				<rect
					width="30"
					height="14"
					rx="1.5"
					fill={box.tone}
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<path
					d="M5 0 V14 M10 0 V14 M15 0 V14 M20 0 V14 M25 0 V14"
					stroke="var(--color-ink)"
					stroke-width="0.8"
					opacity="0.35"
				/>
			</g>
		{/each}

		<!-- the gantry crane over the containers -->
		<g stroke="var(--color-ink)" stroke-linejoin="round">
			<path d="M310 102 V50 M456 102 V50" stroke-width="7" />
			<path d="M310 102 V50 M456 102 V50" stroke="var(--color-banner-slate)" stroke-width="4" />
			<path d="M302 50 H464 V56 H302 Z" fill="var(--color-banner-slate)" stroke-width="2" />
			<path
				d="M310 56 L330 102 M456 56 L436 102 M330 56 L350 102 M436 56 L416 102"
				stroke-width="2.5"
				opacity="0.75"
				fill="none"
			/>
			<path d="M380 56 V72" stroke-width="2" />
			<rect
				x="364"
				y="72"
				width="32"
				height="12"
				fill="var(--color-flag-blue)"
				stroke-width="1.8"
			/>
			<path d="M370 72 V84 M380 72 V84 M390 72 V84" stroke-width="0.9" opacity="0.4" />
			<path d="M306 44 H460" stroke-width="2" opacity="0.5" />
		</g>

		<!-- the water -->
		<rect y="118" width="480" height="60" fill="var(--color-flag-blue)" />
		<rect y="118" width="480" height="60" fill="url(#{uid}-ripple)" />
		<path d="M0 118 H480" stroke="var(--color-ink)" stroke-width="2" />
		<g stroke="var(--color-explosion-yellow)" stroke-width="2" stroke-linecap="round" opacity="0.5">
			<path d="M40 126 H62 M46 132 H58 M42 138 H54" />
		</g>

		<!-- the ferry -->
		<g class="gps-ferry" transform="translate(232 152)">
			<path
				d="M-24 0 H22 L15 10 H-18 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M-16 4 H16" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.5" />
			<rect
				x="-9"
				y="-11"
				width="20"
				height="11"
				rx="1"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-5"
				y="-8"
				width="12"
				height="4"
				rx="1"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.9"
			/>
			<rect
				x="13"
				y="-9"
				width="6"
				height="9"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<g class="gps-ferry-smoke">
				<circle
					cx="16"
					cy="-15"
					r="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
			</g>
			<g class="gps-ferry-smoke gps-ferry-smoke-late">
				<circle
					cx="20"
					cy="-20"
					r="2.2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="0.9"
				/>
			</g>
		</g>

		<!-- the blinking buoy -->
		<g class="gps-buoy" transform="translate(352 164)">
			<path
				d="M-7 -2 Q0 7 7 -2 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<path
				d="M-4 -1 Q0 3 4 -1"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.2"
				opacity="0.7"
			/>
			<path d="M0 -2 V-12" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				class="gps-buoy-light"
				cy="-14"
				r="2.6"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>

		<!-- gulls over the water -->
		<g
			class="gps-gull"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			stroke-linecap="round"
		>
			<path d="M190 134 q4 -4 8 0 q4 -4 8 0" />
		</g>
		<g
			class="gps-gull gps-gull-late"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
		>
			<path d="M296 128 q3 -3 6 0 q3 -3 6 0" />
		</g>

		<!-- the quay -->
		<rect y="176" width="480" height="54" fill="var(--color-sand)" />
		<path d="M0 176 H480" stroke="var(--color-ink)" stroke-width="2.5" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.18">
			<path d="M0 192 H480 M0 208 H480 M0 224 H480" />
			{#each stoneJoints as x (x)}
				<path d="M{x} 176 V182 M{x} 192 V198 M{x} 208 V214" />
			{/each}
		</g>
		<rect y="226" width="480" height="4" fill="var(--color-ink)" opacity="0.08" />

		<!-- bollards and a coil of rope -->
		{#each [20, 268, 458] as x (x)}
			<g transform="translate({x} 200)">
				<path
					d="M-5 0 V-7 H5 V0"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<ellipse
					cy="-8"
					rx="6"
					ry="2.4"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
			</g>
		{/each}
		<g transform="translate(292 205)">
			<ellipse rx="9" ry="4.5" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<ellipse rx="6" ry="3" fill="none" stroke="var(--color-mustard)" stroke-width="2" />
			<ellipse rx="3" ry="1.5" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>

		<!-- the laptop on its crate, fed by the van's cables -->
		<g transform="translate(58 208)">
			<rect
				x="-20"
				y="-22"
				width="40"
				height="22"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M-20 -16 H20" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.45" />
			<path d="M-10 -22 V0 M10 -22 V0" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />
			<g transform="translate(50 199) rotate(-10)">
				<path
					d="M0 -5 L1.3 -1.5 L5 -1.5 L2 0.7 L3.2 4.4 L0 2.2 L-3.2 4.4 L-2 0.7 L-5 -1.5 L-1.3 -1.5 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
					stroke-linejoin="round"
				/>
			</g>
			<g transform="translate(0 -22)">
				<path
					d="M-16 -14 L16 -14 L19 0 L-19 0 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<rect
					x="-13"
					y="-12"
					width="26"
					height="10"
					rx="1"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<path
					d="M-10 -4 L-4 -8 L2 -5 L8 -10 L10 -6"
					fill="none"
					stroke="var(--color-flag-blue)"
					stroke-width="1.2"
				/>
				<circle cx="8" cy="-10" r="1.6" fill="var(--color-tie-red)" />
				<path
					d="M-20 0 H20 L16 5 H-16 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
			</g>
		</g>
		<path
			d="M120 209 C102 205 94 214 78 210 C70 208 64 209 58 206"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<path
			d="M120 209 C102 205 94 214 78 210 C70 208 64 209 58 206"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.2"
			stroke-linecap="round"
		/>

		<!-- the spoofing van -->
		<g transform="translate(150 208) scale(0.95)">
			<GpsLiarSpoofVan />
		</g>

		<!-- the puzzled taxi -->
		<g class="gps-taxi" transform="translate(392 210) scale(0.85)">
			<ellipse cy="2" rx="38" ry="4" fill="var(--color-ink)" opacity="0.16" />
			<path
				d="M-38 -8 H-28 L-22 -22 H-8 L-4 -30 H12 L18 -22 H30 L36 -8 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path
				d="M-20 -20 H-9 L-6 -11 H-24 Z"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path
				d="M0 -20 H11 L15 -11 H-2 Z"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path d="M-30 -14 H32" stroke="var(--color-ink)" stroke-width="1.5" />
			{#each [-24, -16, -8, 0, 8, 16, 24] as square, index (square)}
				<rect
					x={square}
					y="-14"
					width="4"
					height="4"
					fill={index % 2 === 0 ? 'var(--color-ink)' : 'var(--color-paper)'}
				/>
			{/each}
			<rect
				x="-8"
				y="-35"
				width="16"
				height="6"
				rx="1.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<circle
				cx="34"
				cy="-14"
				r="3.2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			{#each [-24, 26] as wheel (wheel)}
				<g transform="translate({wheel} -8)">
					<circle r="8" fill="var(--color-ink)" />
					<circle r="3.4" fill="var(--color-paper)" />
				</g>
			{/each}
		</g>

		<!-- the taxi's puzzled bubble -->
		<g class="gps-taxi-bubble" transform="translate(402 168)">
			<path
				d="M-5 11 L-1 18 L5 10 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<circle r="14" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />
			<path
				d="M-4 -4 Q-4 -9 0 -9 Q4.5 -9 4.5 -4.5 Q4.5 -1 0 0 L0 3"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linecap="round"
			/>
			<circle cy="8" r="1.9" fill="var(--color-ink)" />
		</g>

		<!-- crates at the water's edge and a few stickers on the quay -->
		<g transform="translate(452 208)">
			<rect
				x="-14"
				y="-12"
				width="28"
				height="12"
				rx="1.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-10"
				y="-22"
				width="28"
				height="12"
				rx="1.5"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M-6 -12 H6 M-4 -22 H8" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
		</g>

		<g transform="translate(304 221) rotate(-8)">
			<path
				d="M0 -6 L1.5 -2 L6 -2 L2.5 0.5 L4 5 L0 2.5 L-4 5 L-2.5 0.5 L-6 -2 L-1.5 -2 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-linejoin="round"
			/>
		</g>
		<g transform="translate(352 223) rotate(10)">
			<path
				d="M0 6 C-6 0 -6 -5 0 -5 C6 -5 6 0 0 6 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-linejoin="round"
			/>
			<circle cy="-2" r="1.6" fill="var(--color-paper)" />
		</g>
		<g transform="translate(432 222) rotate(-10)">
			<circle r="6" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="1.4" />
			<path
				d="M-3 1 Q-1.5 -1 0 1 T3 1"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linecap="round"
			/>
		</g>

		<!-- the frame -->
		<rect
			x="1.5"
			y="1.5"
			width="477"
			height="227"
			rx="10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.gps-cloud {
		animation: gps-cloud-drift 16s ease-in-out infinite;
	}

	.gps-cloud-late {
		animation-delay: -7s;
	}

	.gps-ferry {
		animation: gps-ferry-bob 4.4s ease-in-out infinite;
	}

	.gps-ferry-smoke {
		transform-box: fill-box;
		transform-origin: center;
		animation: gps-ferry-puff 3.4s ease-out infinite;
	}

	.gps-ferry-smoke-late {
		animation-delay: -1.7s;
	}

	.gps-buoy {
		animation: gps-buoy-bob 3.6s ease-in-out infinite;
	}

	.gps-buoy-light {
		animation: gps-buoy-blink 1.8s steps(1) infinite;
	}

	.gps-gull {
		animation: gps-gull-drift 9s ease-in-out infinite;
	}

	.gps-gull-late {
		animation-delay: -4s;
	}

	.gps-taxi {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: gps-taxi-wobble 5s ease-in-out infinite;
	}

	.gps-taxi-bubble {
		animation: gps-taxi-bubble 3s ease-in-out infinite;
	}

	.gps-light {
		animation: gps-light-pulse 2.4s ease-in-out infinite;
	}

	@keyframes gps-cloud-drift {
		50% {
			translate: 8px -2px;
		}
	}

	@keyframes gps-ferry-bob {
		50% {
			translate: 0 -2px;
			rotate: -1deg;
		}
	}

	@keyframes gps-ferry-puff {
		0% {
			translate: 0 2px;
			scale: 0.6;
			opacity: 0;
		}
		30% {
			opacity: 0.9;
		}
		100% {
			translate: 0 -12px;
			scale: 1.3;
			opacity: 0;
		}
	}

	@keyframes gps-buoy-bob {
		50% {
			translate: 0 -2px;
		}
	}

	@keyframes gps-buoy-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@keyframes gps-gull-drift {
		50% {
			translate: 10px -3px;
		}
	}

	@keyframes gps-taxi-wobble {
		0%,
		100% {
			rotate: 0deg;
		}
		30% {
			rotate: -1.2deg;
		}
		62% {
			rotate: 1deg;
		}
	}

	@keyframes gps-taxi-bubble {
		50% {
			translate: 0 -3px;
		}
	}

	@keyframes gps-light-pulse {
		50% {
			opacity: 0.12;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gps-cloud,
		.gps-ferry,
		.gps-ferry-smoke,
		.gps-buoy,
		.gps-buoy-light,
		.gps-gull,
		.gps-taxi,
		.gps-taxi-bubble,
		.gps-light {
			animation: none;
		}
	}
</style>
