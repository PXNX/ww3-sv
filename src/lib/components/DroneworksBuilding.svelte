<!--
	One station on the shop floor, drawn as a flat ink-and-colour illustration: a mine with its
	winding wheel and ore heap, a foundry with a glowing tap hole, a clean room, a machine shop
	with a turning gear, an airframe jig, the assembly hangar with the half-built drone, and the
	flak battery with its sweeping radar. Damage adds cracks, scorch and smoke; a running repair
	adds a progress ring and welding sparks; a supply bottleneck rings the station amber.
	Animations are CSS only and stop under reduced motion.
-->
<script lang="ts">
	import type { BuildingId, DroneId } from '#lib/game/droneworks/config.js';
	import type { Condition } from '#lib/game/droneworks/state.js';
	import { BUILDING_ACCENT } from '#lib/game/droneworks/visuals.js';
	import DroneworksDrone from './DroneworksDrone.svelte';

	let {
		id,
		condition = 'ok',
		repair = 0,
		slowed = false,
		assembly = 0,
		drone = 'flamingo',
		reducedMotion = false,
		class: className = ''
	}: {
		id: BuildingId;
		condition?: Condition;
		/** Share of a running repair, 0 to 1 */
		repair?: number;
		slowed?: boolean;
		/** Share of the drone on the assembly line, 0 to 1 */
		assembly?: number;
		drone?: DroneId;
		reducedMotion?: boolean;
		class?: string;
	} = $props();

	const ink = 'var(--color-ink)';
	const accent = $derived(BUILDING_ACCENT[id]);
</script>

<svg
	viewBox="0 0 80 56"
	class="building {className}"
	class:building-calm={reducedMotion}
	class:building-wreck={condition === 'destroyed'}
	aria-hidden="true"
>
	<!-- the shadow every station casts on the floor, warmed by its own accent -->
	<ellipse cx="40" cy="50.5" rx="29" ry="3.2" fill={ink} opacity="0.14" />
	<ellipse cx="40" cy="50" rx="20" ry="2.4" fill={accent} opacity="0.18" />

	{#if id === 'mine'}
		<!-- ore heap and a cart on its rails -->
		<path
			d="M4 49 Q10 41 17 47 Q21 40 27 47 L27 49 Z"
			fill="#a06a3a"
			stroke={ink}
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<circle cx="10" cy="47" r="1.5" fill="#ddb93c" stroke={ink} stroke-width="1" />
		<circle cx="18" cy="46" r="1.2" fill="#c8ced6" stroke={ink} stroke-width="1" />
		<path d="M7 52.5 H30" stroke={ink} stroke-width="1.4" stroke-dasharray="3 2" />
		<path
			d="M14 52.5 V47 H24 V52.5"
			fill="#4a4f5a"
			stroke={ink}
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<circle cx="16" cy="52.5" r="1.5" fill={ink} />
		<circle cx="22" cy="52.5" r="1.5" fill={ink} />
		<!-- winding tower -->
		<path
			d="M32 49 L38 21 L44 49 Z"
			fill="#6a5038"
			stroke={ink}
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path d="M34 42 H42 M35 34 H41" stroke={ink} stroke-width="1.4" />
		<g transform="translate(38 17)">
			<circle r="6.4" fill="#4a4f5a" stroke={ink} stroke-width="2.2" />
			<g class="spin-slow">
				<circle r="1.5" fill="#f5c83a" stroke={ink} stroke-width="1.2" />
				<path
					d="M0 -5 V5 M-5 0 H5 M-3.6 -3.6 L3.6 3.6 M3.6 -3.6 L-3.6 3.6"
					stroke="#c8ced6"
					stroke-width="1"
				/>
			</g>
		</g>
		<!-- workshop with a saw-tooth roof -->
		<path
			d="M48 49 V35 L54 31 L60 35 L66 31 L72 35 V49 Z"
			fill="#8a6a4a"
			stroke={ink}
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<rect x="53" y="40" width="6" height="9" fill="#3a2a1c" stroke={ink} stroke-width="1.2" />
		<rect x="63" y="38" width="4" height="3.4" fill="#f5c83a" stroke={ink} stroke-width="1" />
		<path d="M48 49 H72" stroke={ink} stroke-width="2.4" />
	{:else if id === 'smelter'}
		<!-- the furnace -->
		<path
			d="M12 49 V27 Q12 23 16 23 H30 Q34 23 34 27 V49 Z"
			fill="#8a4a3a"
			stroke={ink}
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path
			d="M17 25 V47 M22 25 V47 M27 25 V47 M32 25 V47"
			stroke={ink}
			stroke-width="0.7"
			opacity="0.3"
		/>
		<rect
			x="14"
			y="19"
			width="18"
			height="5"
			rx="1"
			fill="#4a4f5a"
			stroke={ink}
			stroke-width="1.6"
		/>
		<rect
			x="18"
			y="37"
			width="9"
			height="6"
			rx="1.5"
			fill="#f5c83a"
			stroke={ink}
			stroke-width="1.4"
			class="furnace-glow"
		/>
		<path d="M23 43 q2 3 5 3.4" stroke="#f5a623" stroke-width="2.6" stroke-linecap="round" />
		<ellipse cx="30" cy="48" rx="4.4" ry="1.7" fill="#f5c83a" stroke={ink} stroke-width="1.2" />
		<!-- chimney and smoke -->
		<path
			d="M44 49 V16 H53 V49"
			fill="#6a7078"
			stroke={ink}
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<rect
			x="42"
			y="12"
			width="13"
			height="5"
			rx="1"
			fill="#e5484d"
			stroke={ink}
			stroke-width="1.8"
		/>
		<g class="smoke" fill="#c8ced6">
			<circle cx="48" cy="6" r="3.4" />
			<circle cx="54" cy="2.6" r="2.2" />
		</g>
		<!-- feed pipe with its valve -->
		<path d="M34 30 H44" stroke={ink} stroke-width="3.4" stroke-linecap="round" />
		<path d="M34 30 H44" stroke="#9aa3aa" stroke-width="1.6" stroke-linecap="round" />
		<path d="M40 30 v-4" stroke={ink} stroke-width="2" />
		<circle cx="40" cy="23.6" r="2.1" fill="#e5484d" stroke={ink} stroke-width="1.2" />
	{:else if id === 'chipfab'}
		<!-- clean room -->
		<rect
			x="6"
			y="28"
			width="62"
			height="21"
			rx="2.5"
			fill="#d8e3ea"
			stroke={ink}
			stroke-width="2.2"
		/>
		<rect
			x="10"
			y="32"
			width="40"
			height="11"
			rx="1.5"
			fill="#7dd3fc"
			fill-opacity="0.45"
			stroke={ink}
			stroke-width="1.4"
		/>
		<path d="M20 32 V43 M30 32 V43 M40 32 V43" stroke={ink} stroke-width="0.8" opacity="0.5" />
		<!-- the pick-and-place arm behind the glass -->
		<path d="M14 42 V37 L20 34" stroke="#4a4f5a" stroke-width="1.8" stroke-linecap="round" />
		<circle cx="20" cy="34" r="1.2" fill="#e5484d" />
		<!-- roof units -->
		<rect
			x="16"
			y="22"
			width="15"
			height="6"
			rx="1.5"
			fill="#9aa3aa"
			stroke={ink}
			stroke-width="1.6"
		/>
		<circle cx="23.5" cy="25" r="1.8" fill="#4a4f5a" stroke={ink} stroke-width="1" />
		<rect
			x="42"
			y="24"
			width="11"
			height="4"
			rx="1"
			fill="#9aa3aa"
			stroke={ink}
			stroke-width="1.4"
		/>
		<!-- wafer dish and antenna -->
		<ellipse cx="60" cy="24" rx="6.5" ry="2.6" fill="#c8ced6" stroke={ink} stroke-width="1.4" />
		<path d="M60 26.5 V32" stroke={ink} stroke-width="1.4" />
		<path d="M70 28 V18" stroke={ink} stroke-width="1.6" />
		<circle cx="70" cy="17" r="2" fill="#e5484d" stroke={ink} stroke-width="1.2" class="blink" />
		<!-- vents and a loose cable -->
		<path d="M68 40 h8 M68 44 h8" stroke={ink} stroke-width="1.2" opacity="0.5" />
		<path d="M6 45 q-4 2 -2 5" stroke={ink} stroke-width="1.2" fill="none" />
	{:else if id === 'engine'}
		<!-- machine hall -->
		<rect
			x="6"
			y="30"
			width="48"
			height="19"
			rx="2"
			fill="#8b95a1"
			stroke={ink}
			stroke-width="2.2"
		/>
		<path d="M6 36 H54" stroke={ink} stroke-width="1.2" opacity="0.45" />
		<!-- the turning gear -->
		<g transform="translate(25 40)">
			<g class="spin-slow">
				{#each [0, 45, 90, 135] as angle (angle)}
					<rect
						x="-1.6"
						y="-9"
						width="3.2"
						height="3.4"
						rx="0.7"
						fill="#4a4f5a"
						stroke={ink}
						stroke-width="1"
						transform="rotate({angle})"
					/>
				{/each}
				<circle r="6.4" fill="#4a4f5a" stroke={ink} stroke-width="2" />
				<circle r="1.8" fill="#f5c83a" stroke={ink} stroke-width="1.2" />
			</g>
		</g>
		<!-- exhaust stack -->
		<path d="M58 49 V18" stroke={ink} stroke-width="5.4" stroke-linecap="round" />
		<path d="M58 49 V18" stroke="#6a7078" stroke-width="2.6" stroke-linecap="round" />
		<rect
			x="55"
			y="13"
			width="6"
			height="4"
			rx="1"
			fill="#e5484d"
			stroke={ink}
			stroke-width="1.2"
		/>
		<g class="steam" fill="#c8ced6">
			<circle cx="58" cy="8" r="2.8" />
			<circle cx="63" cy="4.4" r="1.8" />
		</g>
		<!-- control box -->
		<rect
			x="10"
			y="20"
			width="16"
			height="9"
			rx="1"
			fill="#3a3f4a"
			stroke={ink}
			stroke-width="1.6"
		/>
		<circle cx="14.5" cy="24.5" r="1.5" fill="#7ff0a0" />
		<circle cx="19" cy="24.5" r="1.5" fill="#f5c83a" class="blink" />
		<path d="M23 24.5 h1.5" stroke={ink} stroke-width="1.2" />
	{:else if id === 'airframe'}
		<!-- gantry over the jig -->
		<path d="M8 49 V24 M72 49 V30" stroke={ink} stroke-width="2.6" stroke-linecap="round" />
		<path
			d="M8 24 L40 9 L72 30"
			fill="none"
			stroke={ink}
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path d="M8 30 L40 15 L72 36" fill="none" stroke={ink} stroke-width="1" opacity="0.4" />
		<!-- hoist -->
		<path d="M40 9 V20" stroke={ink} stroke-width="1.4" />
		<rect
			x="36"
			y="20"
			width="8"
			height="4"
			rx="1"
			fill="#f5c83a"
			stroke={ink}
			stroke-width="1.2"
		/>
		<!-- the wing on its jig -->
		<path
			d="M10 43 Q30 31 60 39 Q42 43 32 46 Q18 46 10 43 Z"
			fill="#4fa8d8"
			stroke={ink}
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<path d="M16 42 Q32 35 52 39" fill="none" stroke={ink} stroke-width="0.9" opacity="0.5" />
		<path
			d="M12 47 H64 M20 44 V48 M54 44 V48"
			stroke={ink}
			stroke-width="1.8"
			stroke-linecap="round"
		/>
		<!-- rivet sparks -->
		<g transform="translate(36 37)">
			<g class="spark">
				<circle r="1.4" fill="#f5c83a" />
				<path
					d="M0 0 l-3 -3 M0 0 l3 -2 M0 0 l0 -4 M0 0 l-2 3"
					stroke="#f5c83a"
					stroke-width="1"
					stroke-linecap="round"
				/>
			</g>
		</g>
	{:else if id === 'assembly'}
		<!-- hangar shell -->
		<path
			d="M5 49 V21 L40 8 L75 21 V49 Z"
			fill="#6a7078"
			stroke={ink}
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path
			d="M5 21 L40 8 L75 21"
			fill="#9aa3aa"
			stroke={ink}
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<!-- roof windows -->
		<path
			d="M18 18 h8 v4.5 h-8 z M34 15 h8 v4.5 h-8 z M50 18 h8 v4.5 h-8 z"
			fill="#f5c83a"
			stroke={ink}
			stroke-width="1"
		/>
		<!-- the big door -->
		<rect x="31" y="31" width="18" height="18" fill="#2b3037" stroke={ink} stroke-width="1.8" />
		<path d="M31 37 H49 M31 43 H49" stroke="#f5c83a" stroke-width="0.9" opacity="0.5" />
		<!-- gantry crane -->
		<path d="M10 27 H70" stroke={ink} stroke-width="2.2" />
		<path d="M56 27 V32" stroke={ink} stroke-width="1.2" />
		<rect
			x="52"
			y="32"
			width="8"
			height="4"
			rx="1"
			fill="#f5c83a"
			stroke={ink}
			stroke-width="1.2"
		/>
		<!-- pedestal and the drone taking shape -->
		<rect
			x="28"
			y="44"
			width="24"
			height="4"
			rx="1"
			fill="#4a4f5a"
			stroke={ink}
			stroke-width="1.4"
		/>
		<DroneworksDrone {drone} progress={assembly} x={40} y={40} scale={0.55} {reducedMotion} />
	{:else}
		<!-- flak battery: sandbags, mount, radar and searchlight -->
		{#each [10, 18, 26, 34, 42, 50, 58, 66] as x, index (index)}
			<ellipse
				cx={x}
				cy="47"
				rx="5.2"
				ry="2.8"
				fill={index % 2 === 0 ? '#b8a888' : '#a89878'}
				stroke={ink}
				stroke-width="1.3"
			/>
		{/each}
		<rect
			x="24"
			y="37"
			width="32"
			height="9"
			rx="1.5"
			fill="#5a6250"
			stroke={ink}
			stroke-width="1.8"
		/>
		<path d="M40 37 V25" stroke={ink} stroke-width="3" />
		<g transform="translate(40 22)">
			<g class="sweep">
				<path
					d="M-2 0 Q-9 -8 0 -11 Q9 -8 2 0 Z"
					fill="#c8ced6"
					stroke={ink}
					stroke-width="1.8"
					stroke-linejoin="round"
				/>
				<path d="M0 0 V-10" stroke={ink} stroke-width="1.1" />
			</g>
			<circle r="1.5" fill="#e5484d" stroke={ink} stroke-width="1" />
		</g>
		<rect
			x="56"
			y="35"
			width="9"
			height="6"
			rx="1.5"
			fill="#4a4f5a"
			stroke={ink}
			stroke-width="1.5"
		/>
		<path d="M65 36 L79 22 V30 Z" fill="#f5c83a" opacity="0.3" class="beam" />
		<circle cx="60.5" cy="38" r="1.6" fill="#f5c83a" class="blink" />
		<path d="M12 47 V30" stroke={ink} stroke-width="1.6" />
		<path d="M12 30 l-4 -4 M12 30 l4 -4 M12 30 v-6" stroke={ink} stroke-width="1.1" />
	{/if}

	<!-- damage: cracks, scorch and, when it is a wreck, smoke -->
	{#if condition !== 'ok'}
		<g stroke={ink} fill="none" stroke-linecap="round">
			<path d="M54 20 l-3.5 6 4 3.5 -2 6.5" stroke-width="1.8" />
			<path d="M28 30 l-4 4 3 4 -1.5 4" stroke-width="1.5" opacity="0.8" />
			<path d="M60 36 l3 3 -2 4" stroke-width="1.3" opacity="0.7" />
		</g>
		<ellipse cx="58" cy="42" rx="10" ry="5.5" fill="#1a1208" opacity="0.35" />
		<ellipse cx="24" cy="44" rx="6" ry="3.4" fill="#1a1208" opacity="0.25" />
		{#if condition === 'destroyed'}
			<g class="wreck-smoke" fill="#4a4f5a" opacity="0.75">
				<circle cx="52" cy="26" r="4" />
				<circle cx="60" cy="18" r="3" />
				<circle cx="46" cy="18" r="2.4" />
			</g>
			<path d="M48 46 l6 -10 3 10" fill="#2b3037" stroke={ink} stroke-width="1.6" />
		{/if}
	{/if}

	{#if slowed}
		<circle
			cx="40"
			cy="28"
			r="24"
			fill="none"
			stroke="#ddb93c"
			stroke-width="1.6"
			stroke-dasharray="3 5"
			class="slow-ring"
		/>
	{/if}

	{#if repair > 0}
		<g class="repair">
			<circle
				cx="40"
				cy="28"
				r="26"
				pathLength="1"
				fill="none"
				stroke="#6f8d4b"
				stroke-width="2.4"
				stroke-linecap="round"
				stroke-dasharray="1"
				stroke-dashoffset={1 - repair}
				transform="rotate(-90 40 28)"
			/>
			<g transform="translate(56 30)">
				<g class="weld">
					<path
						d="M0 0 l-4 -7 M0 0 l4 -6 M0 0 l-1 -8"
						stroke="#f5c83a"
						stroke-width="1.3"
						stroke-linecap="round"
					/>
					<circle r="1.6" fill="#fff6c9" />
				</g>
			</g>
		</g>
	{/if}
</svg>

<style>
	.building-wreck {
		filter: saturate(0.55) brightness(0.92);
	}

	.spin-slow {
		transform-box: fill-box;
		transform-origin: center;
		animation: turn 6s linear infinite;
	}

	.sweep {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: sweep 5s ease-in-out infinite alternate;
	}

	.beam {
		transform-box: fill-box;
		transform-origin: left center;
		animation: beam 6s ease-in-out infinite alternate;
	}

	.blink {
		animation: blink 2.2s steps(1) infinite;
	}

	.furnace-glow {
		animation: glow 2.4s ease-in-out infinite;
	}

	.smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: smoke 3.4s ease-out infinite;
	}

	.steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: smoke 2.6s ease-out infinite;
	}

	.spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: spark 1.1s ease-out infinite;
	}

	.weld {
		transform-box: fill-box;
		transform-origin: center;
		animation: weld 0.45s ease-in-out infinite;
	}

	.wreck-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: smoke 4s ease-in-out infinite;
	}

	.slow-ring {
		animation: slow 1.8s ease-in-out infinite;
	}

	.building-calm .spin-slow,
	.building-calm .sweep,
	.building-calm .beam,
	.building-calm .blink,
	.building-calm .furnace-glow,
	.building-calm .smoke,
	.building-calm .steam,
	.building-calm .spark,
	.building-calm .weld,
	.building-calm .wreck-smoke,
	.building-calm .slow-ring {
		animation: none;
	}

	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes sweep {
		from {
			transform: rotate(-24deg);
		}
		to {
			transform: rotate(24deg);
		}
	}

	@keyframes beam {
		from {
			transform: rotate(-8deg);
		}
		to {
			transform: rotate(10deg);
		}
	}

	@keyframes blink {
		0%,
		70% {
			opacity: 1;
		}
		71%,
		100% {
			opacity: 0.15;
		}
	}

	@keyframes glow {
		50% {
			opacity: 0.55;
		}
	}

	@keyframes smoke {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.7;
		}
		100% {
			transform: translateY(-7px) scale(1.2);
			opacity: 0;
		}
	}

	@keyframes spark {
		0%,
		100% {
			opacity: 0.2;
			transform: scale(0.7);
		}
		35% {
			opacity: 1;
			transform: scale(1.1);
		}
		60% {
			opacity: 0.4;
			transform: scale(0.85);
		}
	}

	@keyframes weld {
		50% {
			transform: rotate(14deg) scale(1.1);
		}
	}

	@keyframes slow {
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spin-slow,
		.sweep,
		.beam,
		.blink,
		.furnace-glow,
		.smoke,
		.steam,
		.spark,
		.weld,
		.wreck-smoke,
		.slow-ring {
			animation: none;
		}
	}
</style>
