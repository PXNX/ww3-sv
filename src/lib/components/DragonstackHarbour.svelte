<!--
	The harbour at dusk behind the crane: the Pudong skyline across the water with the Oriental
	Pearl tower and its neighbours, gulls and a dragon kite over the basin, the far bank with its
	gantry cranes and lamps, and the river with its light streaks, anchored ships and tugs.
	Purely decorative: hidden from screen readers, and every ambient loop stops under reduced
	motion. The dusk palette is fixed so the port reads the same in both themes.
-->
<script lang="ts">
	import {
		BANK_LIGHTS,
		CLOUDS,
		FAR_CRANES,
		GLINT_TONES,
		GULLS,
		HORIZON,
		SKY,
		STARS,
		TOWERS,
		WATER_BOTTOM,
		WATER_GLINTS,
		WINDOWS,
		WINDOW_TONES
	} from '#lib/game/dragonstack/scene.js';

	let { class: className = '', reduced = false }: { class?: string; reduced?: boolean } = $props();

	const uid = $props.id();

	/** Harbour tugs crossing the basin, heading opposite ways */
	const TUGS = [
		{ x: 30, y: 68, s: 1, dir: -1, delay: 0 },
		{ x: 72, y: 77.5, s: 0.85, dir: 1, delay: -2.4 },
		{ x: 12, y: 62.5, s: 0.6, dir: 1, delay: -4.1 }
	] as const;

	/** The paper hoops of the dragon kite, tail end shrinking away */
	const KITE_BODY = [
		{ x: 6.6, y: -1.2, r: 1.15 },
		{ x: 10.5, y: -0.5, r: 1.02 },
		{ x: 14.3, y: 1.1, r: 0.9 },
		{ x: 17.7, y: 3.3, r: 0.8 },
		{ x: 20.5, y: 5.9, r: 0.7 }
	] as const;
	const kiteFin = (hoop: (typeof KITE_BODY)[number]) =>
		`M${hoop.x - 0.45} ${hoop.y - hoop.r} L${hoop.x} ${hoop.y - hoop.r - 0.9} L${hoop.x + 0.45} ${hoop.y - hoop.r} Z`;
	const kiteBelly = (hoop: (typeof KITE_BODY)[number]) =>
		`M${hoop.x - hoop.r * 0.5} ${hoop.y + hoop.r * 0.6} Q${hoop.x} ${hoop.y + hoop.r + 0.7} ${hoop.x + hoop.r * 0.5} ${hoop.y + hoop.r * 0.6}`;

	/** Thin masts on the towers, each with its warning lamp */
	const MASTS = [
		{ x: 13.2, y: 49.5, h: 4 },
		{ x: 39.6, y: 44.8, h: 5.2 },
		{ x: 57.2, y: 41.8, h: 3.4 },
		{ x: 89.4, y: 40.8, h: 5.8 }
	] as const;
</script>

<g class="harbour {className}" class:reduced aria-hidden="true" focusable="false">
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={SKY.top} />
			<stop offset="0.44" stop-color={SKY.mid} />
			<stop offset="0.78" stop-color={SKY.low} />
			<stop offset="1" stop-color={SKY.horizon} />
		</linearGradient>
		<radialGradient id="{uid}-sun" cx="0.5" cy="0.5" r="0.5">
			<stop offset="0" stop-color={SKY.sun} stop-opacity="0.9" />
			<stop offset="0.4" stop-color="#ffb56b" stop-opacity="0.5" />
			<stop offset="1" stop-color="#ffb56b" stop-opacity="0" />
		</radialGradient>
		<linearGradient id="{uid}-water" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#5a5a7e" />
			<stop offset="0.22" stop-color="#3b4266" />
			<stop offset="0.65" stop-color="#232a44" />
			<stop offset="1" stop-color="#151a2a" />
		</linearGradient>
		<linearGradient id="{uid}-streak" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#ffd27a" stop-opacity="0.5" />
			<stop offset="1" stop-color="#ffd27a" stop-opacity="0" />
		</linearGradient>
		<mask id="{uid}-moon-cut">
			<rect width="100" height="120" fill="#ffffff" />
			<circle cx="87.2" cy="18.8" r="2.1" fill="#000000" />
		</mask>
	</defs>

	<!-- the dusk sky, the last of the sun and a thin crescent -->
	<rect x="0" y="0" width="100" height={HORIZON} fill="url(#{uid}-sky)" />
	<circle cx="26" cy="57" r="15" fill="url(#{uid}-sun)" />
	{#each STARS as star, i (i)}
		<circle cx={star.x} cy={star.y} r={star.r} fill="#fff4d8" opacity={star.o} />
	{/each}
	<circle cx="86" cy="20" r="2.6" fill="#f7e6bd" mask="url(#{uid}-moon-cut)" />
	{#each CLOUDS as cloud, i (i)}
		<rect
			class="cloud"
			x={cloud.x}
			y={cloud.y}
			width={cloud.w}
			height="1"
			rx="0.5"
			fill="#f4b07a"
			opacity={cloud.o}
			style="animation-delay: {i * -4}s"
		/>
	{/each}

	<!-- a paper dragon kite drifting over the basin, its string lost in the dusk -->
	<g class="kite" transform="translate(17 12) rotate(-7)">
		<path
			d="M-0.6 1.8 Q-7 6.5 -13.5 16"
			fill="none"
			stroke="#f3a55f"
			stroke-width="0.14"
			opacity="0.4"
		/>
		<path
			d="M-0.6 2.3 Q-1.5 0.6 0.2 -0.4 Q2.2 -1.5 4.1 -0.6 L5.3 0.4 Q4.5 2.3 2.4 2.7 Q0.8 2.9 -0.6 2.3 Z"
			fill="#f5c83a"
			stroke="#1b2036"
			stroke-width="0.3"
			stroke-linejoin="round"
		/>
		<path
			d="M1.5 -1.1 L2.7 -2.5 L3.2 -0.9"
			fill="#e5484d"
			stroke="#1b2036"
			stroke-width="0.18"
			stroke-linejoin="round"
		/>
		<circle cx="2.5" cy="0.3" r="0.34" fill="#1b2036" />
		<path
			d="M0.3 2.1 Q-0.7 3.5 0.4 4.3 M4.7 1.7 Q6.1 2.7 5.7 4.1"
			fill="none"
			stroke="#1b2036"
			stroke-width="0.16"
			stroke-linecap="round"
		/>
		{#each KITE_BODY as hoop, i (i)}
			<g>
				<path
					d={kiteFin(hoop)}
					fill="#e5484d"
					stroke="#1b2036"
					stroke-width="0.14"
					stroke-linejoin="round"
				/>
				<circle
					cx={hoop.x}
					cy={hoop.y}
					r={hoop.r}
					fill={i % 2 === 0 ? '#f5c83a' : '#e5484d'}
					stroke="#1b2036"
					stroke-width="0.24"
				/>
				<path d={kiteBelly(hoop)} fill="none" stroke="#1b2036" stroke-width="0.14" />
			</g>
		{/each}
		<path
			d="M21 6.6 Q23.4 9 22.2 12.2 Q24.6 10.6 26.4 12"
			fill="none"
			stroke="#e5484d"
			stroke-width="0.3"
			stroke-linecap="round"
		/>
	</g>

	<!-- the skyline across the water: plain blocks, then the landmarks -->
	<g>
		{#each TOWERS as tower, i (i)}
			<rect x={tower.x} y={tower.top} width={tower.w} height={HORIZON - tower.top} fill="#252a44" />
		{/each}
		{#each WINDOWS as window, i (i)}
			<rect
				x={window.x}
				y={window.y}
				width={window.w}
				height={window.h}
				fill={WINDOW_TONES[window.tone]}
				opacity="0.7"
			/>
		{/each}
		<!-- the twisted tower -->
		<path d="M17 58 L17.9 41 Q18.5 32 21.2 27.5 Q23.4 31.5 23.6 40 L24.2 58 Z" fill="#1b2036" />
		<path
			d="M21.2 27.5 Q23.4 31.5 23.6 40 L24.2 58"
			fill="none"
			stroke={SKY.horizon}
			stroke-width="0.25"
			opacity="0.55"
		/>
		<path
			d="M18.2 40 L23.2 41 M18.6 46 L23.4 47 M19 52 L23.8 53"
			stroke="#0f1326"
			stroke-width="0.35"
			opacity="0.8"
		/>
		<circle cx="21.2" cy="27.3" r="0.35" fill="#ff6b5a" class="beacon" />
		<!-- the bottle-opener tower -->
		<path
			fill-rule="evenodd"
			d="M29 58 L29 33.5 L36 33.5 L36 58 Z M31 43.5 L31 35.5 L34 35.5 L34 43.5 Z"
			fill="#1b2036"
		/>
		<line x1="32.5" y1="33.5" x2="32.5" y2="30.6" stroke="#1b2036" stroke-width="0.4" />
		<circle cx="32.5" cy="30.4" r="0.35" fill="#ff6b5a" class="beacon" />
		<!-- a tiered pagoda tucked between the towers -->
		<g fill="#1b2036">
			<path d="M50.2 58 L50.2 50.6 L54.8 50.6 L54.8 58 Z" />
			<path d="M49.2 51.2 Q52.5 48.4 55.8 51.2 L55 49.6 L50 49.6 Z" />
			<path d="M50.6 49.6 L54.4 49.6 L54.4 46.4 L50.6 46.4 Z" />
			<path d="M49.8 47 Q52.5 44.8 55.2 47 L54.6 45.6 L50.4 45.6 Z" />
			<path d="M51.4 45.6 L53.6 45.6 L53.6 43.4 L51.4 43.4 Z" />
			<path d="M50.9 43.8 Q52.5 42.2 54.1 43.8 L52.5 41.8 Z" />
			<line x1="52.5" y1="41.8" x2="52.5" y2="40.2" stroke="#1b2036" stroke-width="0.3" />
		</g>
		<rect x="51" y="52" width="0.6" height="0.9" fill="#ffd27a" opacity="0.8" />
		<rect x="53.2" y="52" width="0.6" height="0.9" fill="#ffd27a" opacity="0.6" />
		<rect x="51" y="54.6" width="0.6" height="0.9" fill="#ffd27a" opacity="0.5" />
		<!-- the stepped tower -->
		<path
			d="M46.5 58 L46.5 46 L48 46 L48 41 L49.4 41 L49.4 36 L50.6 36 L50.6 41 L52 41 L52 46 L53.5 46 L53.5 58 Z"
			fill="#1b2036"
		/>
		<rect x="49.4" y="32.6" width="1.2" height="3.4" fill="#1b2036" />
		<circle cx="50" cy="32.4" r="0.3" fill="#ffd27a" class="beacon" />
		<!-- the pearl tower -->
		<path d="M72.5 58 L75.4 44 M79.5 58 L76.6 44" fill="none" stroke="#1b2036" stroke-width="0.8" />
		<line x1="76" y1="58" x2="76" y2="27" stroke="#1b2036" stroke-width="0.5" />
		<circle cx="76" cy="51" r="1.4" fill="#1b2036" />
		<circle cx="76" cy="43" r="2.4" fill="#1b2036" />
		<circle cx="76" cy="35" r="1.1" fill="#1b2036" />
		<circle
			cx="76"
			cy="43"
			r="2.4"
			fill="none"
			stroke={SKY.horizon}
			stroke-width="0.2"
			opacity="0.5"
		/>
		<circle
			cx="76"
			cy="35"
			r="1.1"
			fill="none"
			stroke={SKY.horizon}
			stroke-width="0.2"
			opacity="0.5"
		/>
		<line x1="76" y1="27" x2="76" y2="24.2" stroke="#1b2036" stroke-width="0.3" />
		<circle cx="76" cy="24" r="0.3" fill="#ff6b5a" class="beacon" />
		<!-- rooftop masts and their warning lamps -->
		{#each MASTS as mast, i (i)}
			<line
				x1={mast.x}
				y1={mast.y}
				x2={mast.x}
				y2={mast.y - mast.h}
				stroke="#1b2036"
				stroke-width="0.3"
			/>
			<circle cx={mast.x} cy={mast.y - mast.h} r="0.28" fill="#ff6b5a" class="beacon" />
		{/each}
		<!-- a billboard glowing on a rooftop -->
		<g transform="translate(57.5 36.6) rotate(-1.5)">
			<rect
				x="-2.6"
				y="-2.2"
				width="5.2"
				height="3.2"
				fill="#2c3150"
				stroke="#1b2036"
				stroke-width="0.25"
			/>
			<rect x="-2.1" y="-1.7" width="4.2" height="2.2" fill="#f3a55f" opacity="0.25" />
			<path
				d="M-1.6 0.1 L-0.6 -1 L0.2 0.1 L0.9 -0.7 L1.6 0.1"
				fill="none"
				stroke="#ffd27a"
				stroke-width="0.22"
				opacity="0.8"
			/>
			<line x1="-2" y1="1" x2="-2" y2="2.2" stroke="#1b2036" stroke-width="0.2" />
			<line x1="2" y1="1" x2="2" y2="2.2" stroke="#1b2036" stroke-width="0.2" />
		</g>
	</g>

	<!-- seagulls over the harbour -->
	<g fill="none" stroke="#1b2036" stroke-width="0.35" stroke-linecap="round">
		{#each GULLS as gull, i (i)}
			<path
				class="gull"
				d={gull.d}
				style="animation-duration: {gull.speed}s; animation-delay: {gull.delay}s"
			/>
		{/each}
	</g>

	<!-- the far bank, its cranes and lamps, and the harbour water -->
	<g>
		<rect x="0" y={HORIZON - 1.2} width="100" height="1.4" fill="#161a2c" />
		<g stroke="#161a2c" fill="none" stroke-width="0.35">
			{#each FAR_CRANES as crane, i (i)}
				<path d={crane.d} />
				<circle cx={crane.x} cy={HORIZON - 8} r="0.3" fill="#ff6b5a" stroke="none" class="beacon" />
			{/each}
		</g>
		<!-- low sheds and a harbour-master clock on the waterfront -->
		<g fill="#141a2e">
			<path d="M0 58 L0 54.6 L9 54.6 L9 58 Z" />
			<path d="M86 58 L86 55 L97 55 L97 58 Z" />
			<rect x="35.2" y="51.4" width="3.6" height="6.6" />
			<path d="M34.4 51.6 L38.8 49.6 L39.6 51.6 Z" />
			<line x1="37" y1="49.6" x2="37" y2="48" stroke="#141a2e" stroke-width="0.25" />
		</g>
		<circle cx="37" cy="53.6" r="0.55" fill="#ffd27a" opacity="0.8" />
		<rect x="1.2" y="55.4" width="0.8" height="0.7" fill="#ffd27a" opacity="0.6" />
		<rect x="3" y="55.4" width="0.8" height="0.7" fill="#ffd27a" opacity="0.4" />
		<rect x="88" y="55.8" width="0.8" height="0.6" fill="#ffd27a" opacity="0.5" />
		<rect x="90.2" y="55.8" width="0.8" height="0.6" fill="#8fd8e8" opacity="0.4" />
		{#each BANK_LIGHTS as light, i (i)}
			<circle
				cx={light.x}
				cy={HORIZON - 0.5}
				r={light.r}
				fill={WINDOW_TONES[light.tone]}
				opacity="0.9"
			/>
		{/each}
		<rect x="0" y={HORIZON} width="100" height={WATER_BOTTOM - HORIZON} fill="url(#{uid}-water)" />
		<!-- the skyline's lights running down the water -->
		<g fill="url(#{uid}-streak)" opacity="0.5">
			{#each [6, 14, 22, 40, 63, 77, 90] as x, i (i)}
				<rect {x} y={HORIZON} width={i % 3 === 0 ? 1 : 0.55} height={6 + (i % 4) * 3} />
			{/each}
		</g>
		<ellipse cx="26" cy="63" rx="10" ry="3" fill="#f3a55f" opacity="0.12" />
		<g class="waves" stroke="#aebfe0" fill="none" stroke-width="0.22" opacity="0.18">
			<path d="M0 64 Q10 63.4 20 64 T40 64 T60 64 T80 64 T100 64" stroke-dasharray="3 3" />
			<path d="M0 72 Q12 71.2 24 72 T48 72 T72 72 T96 72 T120 72" stroke-dasharray="4 4" />
			<path d="M0 83 Q14 82.2 28 83 T56 83 T84 83 T112 83" stroke-dasharray="5 5" />
		</g>
		{#each WATER_GLINTS as glint, i (i)}
			<rect
				class="glint"
				x={glint.x}
				y={glint.y}
				width={glint.w}
				height={glint.h}
				rx={glint.w / 2}
				fill={GLINT_TONES[glint.tone]}
				opacity="0.3"
				style="animation-delay: {-glint.delay}s"
			/>
		{/each}
		<!-- the far ships riding at anchor -->
		<g fill="#141a2e">
			<path d="M6 59 L24 59 L22 61 L8 61 Z" />
			<rect x="13" y="57" width="5" height="2" />
			<circle cx="15" cy="57" r="0.25" fill="#ffd27a" />
			<path d="M66 60 L80 60 L78.6 61.4 L67.4 61.4 Z" />
			<circle cx="73" cy="59.8" r="0.25" fill="#ffd27a" />
		</g>
		<!-- harbour tugs crossing the basin, each with its wake -->
		{#each TUGS as tug, i (i)}
			<g transform="translate({tug.x} {tug.y}) scale({tug.dir * tug.s} {tug.s})">
				<g class="tug" style="animation-delay: {tug.delay}s">
					<path
						class="wake"
						d="M-15 1.2 Q-9 0.4 -3.8 1.1 M-13 2.2 Q-8 1.7 -4.2 2"
						fill="none"
						stroke="#aebfe0"
						stroke-width="0.28"
						stroke-linecap="round"
						opacity="0.35"
					/>
					<path
						d="M-4.6 0 L4.8 0 L3.6 2.1 L-3.6 2.1 Z"
						fill="#1f2a44"
						stroke="#0d1220"
						stroke-width="0.35"
					/>
					<path d="M-4.2 1.5 L4.4 1.5 L3.6 2.1 L-3.6 2.1 Z" fill="#a83c3c" />
					<rect
						x="-3.1"
						y="-2.5"
						width="4.4"
						height="2.5"
						fill="#ddd6c4"
						stroke="#0d1220"
						stroke-width="0.3"
					/>
					<rect x="-2.5" y="-2" width="1.1" height="0.8" fill="#ffd27a" opacity="0.9" />
					<rect x="-1" y="-2" width="1.1" height="0.8" fill="#ffd27a" opacity="0.7" />
					<rect
						x="0.9"
						y="-2"
						width="1.1"
						height="2"
						fill="#a83c3c"
						stroke="#0d1220"
						stroke-width="0.25"
					/>
					<line x1="-0.9" y1="-2.5" x2="-0.9" y2="-4.1" stroke="#0d1220" stroke-width="0.25" />
					<circle cx="-0.9" cy="-4.2" r="0.25" fill="#ffd27a" class="beacon" />
					<circle cx="-3.9" cy="0.7" r="0.35" fill="#f5c83a" stroke="#0d1220" stroke-width="0.15" />
					<circle cx="4.1" cy="0.7" r="0.35" fill="#f5c83a" stroke="#0d1220" stroke-width="0.15" />
				</g>
			</g>
		{/each}
		<!-- mooring buoys swinging on the tide -->
		<g fill="#1a2036">
			<circle cx="9" cy="73" r="0.55" />
			<line x1="9" y1="73" x2="9" y2="71.4" stroke="#1a2036" stroke-width="0.2" />
			<circle cx="9" cy="71.2" r="0.22" fill="#ffd27a" class="beacon" />
			<circle cx="93" cy="80" r="0.5" />
			<line x1="93" y1="80" x2="93" y2="78.6" stroke="#1a2036" stroke-width="0.2" />
			<circle cx="93" cy="78.4" r="0.2" fill="#ffd27a" class="beacon" />
		</g>
	</g>
</g>

<style>
	.cloud {
		animation: cloud-drift 16s ease-in-out infinite alternate;
	}
	@keyframes cloud-drift {
		from {
			transform: translateX(-1.6px);
		}
		to {
			transform: translateX(1.6px);
		}
	}

	.kite {
		animation: kite-sway 6.5s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: 40% 10%;
	}
	@keyframes kite-sway {
		0%,
		100% {
			transform: translate(0, 0) rotate(-1.2deg);
		}
		50% {
			transform: translate(0.4px, -0.8px) rotate(1.4deg);
		}
	}

	.gull {
		animation: gull-glide 20s ease-in-out infinite alternate;
	}
	@keyframes gull-glide {
		from {
			transform: translate(-2px, 1px);
		}
		to {
			transform: translate(2px, -1.4px);
		}
	}

	.glint {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: glint-shimmer 4.5s ease-in-out infinite;
	}
	@keyframes glint-shimmer {
		0%,
		100% {
			opacity: 0.1;
			transform: scaleY(0.55);
		}
		50% {
			opacity: 0.45;
			transform: scaleY(1);
		}
	}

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

	.tug {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: tug-bob 3.6s ease-in-out infinite;
	}
	@keyframes tug-bob {
		0%,
		100% {
			transform: translateY(0) rotate(-0.6deg);
		}
		50% {
			transform: translateY(0.35px) rotate(0.6deg);
		}
	}
	.wake {
		animation: wake-flow 2.8s linear infinite;
	}
	@keyframes wake-flow {
		to {
			stroke-dashoffset: -6;
		}
	}

	.waves path {
		animation: wave-drift 12s linear infinite;
	}
	@keyframes wave-drift {
		to {
			stroke-dashoffset: -24;
		}
	}

	/* The motion setting the page read at mount, as well as the media query below */
	.reduced .cloud,
	.reduced .kite,
	.reduced .gull,
	.reduced .glint,
	.reduced .beacon,
	.reduced .tug,
	.reduced .wake,
	.reduced .waves path {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.cloud,
		.kite,
		.gull,
		.glint,
		.beacon,
		.tug,
		.wake,
		.waves path {
			animation: none;
		}
	}
</style>
