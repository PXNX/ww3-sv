<!--
	The outpost at the edge of the base: a command bunker flying the flag, a radar post, a
	searchlight sweeping the dawn horizon, the enemy drone swarm hanging over it, a gun turret on
	the sandbag rampart, ammo crates and a barbed-wire line in front. Purely decorative: hidden
	from screen readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import DroneWallSwarm from './DroneWallSwarm.svelte';
	import DroneWallTurret from './DroneWallTurret.svelte';
	import DroneWallWire from './DroneWallWire.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const CLOUDS = [
		{ x: 58, y: 30, s: 1, o: 0.9 },
		{ x: 236, y: 52, s: 0.7, o: 0.7 },
		{ x: 334, y: 22, s: 0.55, o: 0.55 }
	];

	/** One row of the rampart: sandbags laid shoulder to shoulder */
	function rampartRow(from: number, to: number, row: number) {
		const bags: { x: number; y: number; rx: number; ry: number }[] = [];
		for (let x = from + (row % 2 === 0 ? 0 : 9); x < to; x += 30) {
			bags.push({ x, y: 165 + row * 8, rx: 16, ry: 7.5 });
		}
		return bags;
	}

	// The back of the wall goes behind the turret, the front row in front of it
	const WALL_BACK = [
		...rampartRow(-8, 194, 0),
		...rampartRow(-8, 194, 1),
		...rampartRow(290, 428, 0),
		...rampartRow(290, 428, 1)
	];
	const WALL_FRONT = [...rampartRow(-8, 194, 2), ...rampartRow(290, 428, 2)];
	const GRASS = [
		[38, 202],
		[92, 196],
		[128, 150],
		[178, 144],
		[262, 142],
		[318, 198],
		[392, 202]
	];
</script>

<svg
	class="dw-outpost {className}"
	viewBox="0 0 420 210"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-paper)" />
			<stop offset="0.55" stop-color="var(--color-paper)" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0.32" />
		</linearGradient>
		<linearGradient id="{uid}-ground" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-sand)" />
			<stop offset="1" stop-color="var(--color-mustard)" stop-opacity="0.35" />
		</linearGradient>
	</defs>

	<!-- the dawn sky -->
	<rect width="420" height="128" fill="url(#{uid}-sky)" />
	<g>
		<circle
			cx="318"
			cy="86"
			r="24"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M300 86 H336 M305 74 H331 M310 64 H326"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			opacity="0.18"
		/>
	</g>
	{#each CLOUDS as cloud (cloud.x)}
		<g transform="translate({cloud.x} {cloud.y}) scale({cloud.s})" opacity={cloud.o}>
			<path
				d="M0 0 q5 -8 15 -6 q7 -9 17 -3 q9 -2 10 9 z"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
		</g>
	{/each}

	<!-- the searchlight beams sweep across the sky -->
	<g class="dw-beam">
		<path d="M385 48 L276 2 L318 -6 L397 36 Z" fill="var(--color-explosion-yellow)" opacity="0.2" />
		<path
			d="M385 48 L310 20 L332 10 L392 38 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.18"
		/>
	</g>

	<!-- the drone swarm over the horizon -->
	<g transform="translate(200 68)">
		<DroneWallSwarm />
	</g>

	<!-- the hills and the ground of the base -->
	<path
		d="M0 128 V116 Q36 102 72 114 Q96 122 118 112 Q150 98 182 110 Q210 120 238 110 Q268 98 300 112 Q336 124 366 110 Q396 100 420 112 V128 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<rect y="128" width="420" height="82" fill="url(#{uid}-ground)" />
	<path d="M0 128 H420" stroke="var(--color-ink)" stroke-width="2.5" />
	<g fill="var(--color-ink)" opacity="0.07">
		<rect y="138" width="420" height="7" />
		<rect y="156" width="420" height="7" />
		<rect y="174" width="420" height="7" />
	</g>
	<path
		d="M-10 208 Q86 192 148 172"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="10"
		opacity="0.08"
	/>

	<!-- the radar post -->
	<g>
		<path
			d="M150 160 V104 M150 160 L136 168 M150 160 L164 168"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
			stroke-linecap="round"
		/>
		<g class="dw-sweep">
			<path
				d="M150 100 L150 62 A38 38 0 0 1 183 81 Z"
				fill="var(--color-flag-blue)"
				opacity="0.28"
			/>
			<path d="M150 100 L150 62" stroke="var(--color-flag-blue)" stroke-width="2" opacity="0.7" />
		</g>
		<g transform="translate(150 100) rotate(-22)">
			<ellipse
				rx="19"
				ry="8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<ellipse rx="11" ry="4.5" fill="var(--color-banner-slate)" opacity="0.45" />
			<path d="M0 0 V-9" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cy="-10"
				r="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
		<rect
			x="134"
			y="150"
			width="32"
			height="13"
			rx="2.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle
			class="dw-beacon"
			cx="160"
			cy="156.5"
			r="2.2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>

	<!-- the command bunker -->
	<g>
		<ellipse cx="62" cy="164" rx="58" ry="8" fill="var(--color-ink)" opacity="0.12" />
		<rect
			x="22"
			y="112"
			width="70"
			height="24"
			rx="4"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<rect
			x="10"
			y="126"
			width="104"
			height="38"
			rx="5"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path d="M10 150 H114" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.2" />
		<path d="M38 126 V164 M80 126 V164" stroke="var(--color-ink)" stroke-width="1" opacity="0.12" />
		<path
			d="M6 128 L118 128 L108 116 L16 116 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
			stroke-linejoin="round"
		/>
		<path
			d="M22 122 L30 122 M50 122 L58 122 M94 122 L102 122"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			opacity="0.3"
		/>
		<!-- the cupola and its lit slit -->
		<rect
			x="34"
			y="92"
			width="48"
			height="28"
			rx="4"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<rect
			class="dw-window"
			x="42"
			y="101"
			width="32"
			height="7"
			rx="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<!-- the antenna and its beacon -->
		<path
			d="M76 92 V64 M70 72 H82 M72 78 H80"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<circle
			class="dw-beacon"
			cx="76"
			cy="62"
			r="2.4"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<!-- the flag -->
		<g transform="translate(100 116)">
			<path d="M0 0 V-32" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
			<g class="dw-flag">
				<path
					d="M2 -32 H32 V-24 H2 Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M2 -24 H32 V-16 H2 Z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
			</g>
		</g>
		<!-- the door -->
		<rect
			x="86"
			y="140"
			width="16"
			height="24"
			rx="2"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<circle cx="98" cy="152" r="1.4" fill="var(--color-mustard)" />
		<path d="M120 128 L132 128" stroke="var(--color-ink)" stroke-width="2" opacity="0.2" />
	</g>

	<!-- the searchlight tower -->
	<g>
		<path
			d="M380 52 L368 128 M390 52 L402 128 M379 86 H392 M376 106 H394"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
			stroke-linecap="round"
		/>
		<path d="M380 52 L368 128" stroke="var(--color-banner-slate)" stroke-width="1.6" />
		<path d="M390 52 L402 128" stroke="var(--color-banner-slate)" stroke-width="1.6" />
		<g transform="translate(385 48) rotate(-6)">
			<rect
				x="-10"
				y="-8"
				width="20"
				height="15"
				rx="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M-10 -3 H-16 M-10 2 H-16" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cx="6"
				cy="-0.5"
				r="4.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>
	</g>

	<!-- the back of the rampart -->
	{#each WALL_BACK as bag, index (index)}
		<ellipse
			cx={bag.x}
			cy={bag.y}
			rx={bag.rx}
			ry={bag.ry}
			fill={index % 3 === 0 ? 'var(--color-mustard)' : 'var(--color-sand)'}
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
	{/each}

	<!-- the turret peeking over the wall, then the front row in front of it -->
	<g transform="translate(250 155)">
		<DroneWallTurret />
	</g>

	{#each WALL_FRONT as bag, index (index)}
		<ellipse
			cx={bag.x}
			cy={bag.y}
			rx={bag.rx}
			ry={bag.ry}
			fill={index % 3 === 0 ? 'var(--color-mustard)' : 'var(--color-sand)'}
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
	{/each}

	<!-- the ammo crates on the wall -->
	<g transform="translate(352 166)">
		<rect
			x="-24"
			y="-17"
			width="35"
			height="19"
			rx="2"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-24 -7.5 H11 M-14 -17 V2"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			opacity="0.45"
		/>
		<rect
			x="-16"
			y="-29"
			width="21"
			height="12"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M-6 -29 V-17" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.4" />
		<rect
			x="16"
			y="-14"
			width="14"
			height="16"
			rx="3"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M16 -7 H30" stroke="var(--color-ink)" stroke-width="1.8" />
		<rect
			x="14"
			y="-5"
			width="5"
			height="9"
			rx="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>

	<!-- grass tufts and pebbles -->
	{#each GRASS as [gx, gy] (gx)}
		<path
			d="M{gx} {gy} v-6 m0 6 l-4 -4 m4 4 l4 -4"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
			opacity="0.45"
			fill="none"
		/>
	{/each}
	<g fill="var(--color-ink)" opacity="0.25">
		<ellipse cx="70" cy="188" rx="3" ry="1.6" />
		<ellipse cx="210" cy="146" rx="2.6" ry="1.4" />
		<ellipse cx="300" cy="138" rx="3" ry="1.6" />
	</g>

	<!-- the barbed wire in front -->
	<DroneWallWire y={184} width={420} height={24} />

	<!-- a fallen helmet in the dirt -->
	<g transform="translate(178 196)">
		<path
			d="M-9 0 a9 8 0 0 1 18 0 z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-11"
			y="-1"
			width="22"
			height="3.5"
			rx="1.8"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-4 -4 a5 4 0 0 1 3 -3" stroke="var(--color-paper)" stroke-width="1.4" fill="none" />
	</g>
</svg>

<style>
	.dw-sweep {
		transform-box: view-box;
		transform-origin: 150px 100px;
		animation: dw-sweep 5s linear infinite;
	}
	.dw-beam {
		transform-box: view-box;
		transform-origin: 385px 48px;
		animation: dw-beam 7s ease-in-out infinite alternate;
	}
	.dw-beacon {
		animation: dw-blink 1.8s steps(1) infinite;
	}
	.dw-window {
		animation: dw-flicker 6s steps(1) infinite;
	}
	.dw-flag {
		transform-box: fill-box;
		transform-origin: left center;
		animation: dw-flag 2.8s ease-in-out infinite;
	}
	@keyframes dw-sweep {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes dw-beam {
		from {
			transform: rotate(-7deg);
		}
		to {
			transform: rotate(9deg);
		}
	}
	@keyframes dw-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.15;
		}
	}
	@keyframes dw-flicker {
		0%,
		92%,
		100% {
			opacity: 1;
		}
		93%,
		96% {
			opacity: 0.35;
		}
	}
	@keyframes dw-flag {
		50% {
			transform: skewY(-3deg) scaleX(0.97);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dw-sweep,
		.dw-beam,
		.dw-beacon,
		.dw-window,
		.dw-flag {
			animation: none;
		}
	}
</style>
