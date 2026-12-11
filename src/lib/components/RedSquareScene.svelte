<!--
	The square behind the parade: a dusk sky with stars, the searchlights of the air defence
	(fewer every wave), the Kremlin wall with its brick merlons and a clock tower, the crowd along
	the wall, and the granite tribune where the general watches the column. Purely decorative -
	the whole layer is hidden from screen readers and takes no pointer events; the game itself is
	the button in front of it. Everything that loops stops under reduced motion.
-->
<script lang="ts">
	import {
		generalPose,
		ONLOOKERS,
		searchlightCount,
		searchlights,
		STARS,
		type Searchlight
	} from '#lib/game/redsquare/scene.js';
	import type { CueResult, RedSquarePhase } from '#lib/game/redsquare/state.js';
	import RedSquareGeneral from './RedSquareGeneral.svelte';

	let {
		mood,
		last = null,
		phase = 'march',
		interceptors,
		alert = false,
		reducedMotion = false
	}: {
		mood: number;
		last?: CueResult | null;
		phase?: RedSquarePhase;
		interceptors: number;
		/** An air target is up: the searchlights brighten and turn to the alert tone */
		alert?: boolean;
		reducedMotion?: boolean;
	} = $props();

	const beams = $derived(searchlights(searchlightCount(interceptors)));
	const pose = $derived(generalPose(mood, last, phase));
	const merlons = Array.from({ length: 26 }, (_, index) => index * 8);
	const cobbleRows = [55, 58.5, 62.5, 67, 72, 77.5, 84, 91].map((y, row) => ({
		y,
		joints: Array.from({ length: 9 }, (_, joint) => (joint * 12 + (row % 2) * 6) % 100)
	}));

	/** One searchlight cone: a narrow foot at the wall widening as it climbs and leaning by its tilt */
	function beamPoints(beam: Searchlight): string {
		const topX = beam.x + Math.tan((beam.tilt * Math.PI) / 180) * 52;
		return `${beam.x - 0.5},52 ${topX - beam.spread},0 ${topX + beam.spread},0 ${beam.x + 0.5},52`;
	}
</script>

<div
	class="scene pointer-events-none absolute inset-0 overflow-hidden"
	class:calm={reducedMotion}
	class:air-alert={alert}
	aria-hidden="true"
>
	<!-- The dusk sky -->
	<div class="sky absolute inset-x-0 top-0 h-[55%]"></div>

	<!-- Stars over the square -->
	{#each STARS as star, index (index)}
		<span
			class="star absolute rounded-full bg-[#fff1cf]"
			style:left="{star.x}%"
			style:top="{star.y * 0.55}%"
			style:width="{star.size}px"
			style:height="{star.size}px"
			style:animation-delay="{star.delay}s"
		></span>
	{/each}

	<!-- Air defence searchlights: as many as the intercepted sky still has -->
	<svg
		class="lights absolute inset-x-0 top-0 h-[55%] w-full"
		viewBox="0 0 100 52"
		preserveAspectRatio="none"
		focusable="false"
	>
		<defs>
			<linearGradient id="rs-beam" x1="0" y1="1" x2="0" y2="0">
				<stop offset="0" stop-color="#fff6c9" stop-opacity="0.5" />
				<stop offset="1" stop-color="#fff6c9" stop-opacity="0" />
			</linearGradient>
			<linearGradient id="rs-beam-alert" x1="0" y1="1" x2="0" y2="0">
				<stop offset="0" stop-color="#ffd2b0" stop-opacity="0.6" />
				<stop offset="1" stop-color="#ffb36b" stop-opacity="0" />
			</linearGradient>
		</defs>
		{#each beams as beam, index (index)}
			<polygon
				points={beamPoints(beam)}
				fill="url(#rs-beam)"
				class="beam"
				style:animation-delay="{beam.delay}s"
				style:animation-duration="{beam.duration}s"
			/>
		{/each}
	</svg>

	<!-- The Kremlin wall with its brick merlons -->
	<svg
		class="wall absolute inset-x-0 top-[45%] h-[10%] w-full"
		viewBox="0 0 200 20"
		preserveAspectRatio="none"
		focusable="false"
	>
		<defs>
			<pattern id="rs-brick" width="10" height="4" patternUnits="userSpaceOnUse">
				<rect width="10" height="4" fill="#8a3a34" />
				<path d="M0 0 H10 M0 2 H10 M0 4 H10" stroke="#5e2622" stroke-width="0.5" />
				<path d="M5 0 V2 M0 2 V4 M10 2 V4" stroke="#5e2622" stroke-width="0.5" />
			</pattern>
		</defs>
		<rect y="5" width="200" height="15" fill="url(#rs-brick)" />
		{#each merlons as x (x)}
			<rect {x} y="1" width="4" height="5" fill="url(#rs-brick)" />
		{/each}
		<rect y="5" width="200" height="1.2" fill="#5e2622" />
	</svg>

	<!-- The clock tower at the end of the wall -->
	<div class="tower absolute bottom-[45%] left-[5%] w-[13%] min-w-7">
		<svg
			viewBox="0 0 40 72"
			class="block w-full"
			preserveAspectRatio="xMidYMax meet"
			focusable="false"
		>
			<g stroke="#2b2622" stroke-width="2" stroke-linejoin="round">
				<rect x="7" y="48" width="26" height="24" fill="#7a3a32" />
				<rect x="10" y="32" width="20" height="17" fill="#8a3a34" />
				<rect x="12" y="19" width="16" height="14" fill="#7a3a32" />
				<path d="M7 19 L20 4 L33 19 Z" fill="#3f6b4a" />
				<path d="M20 4 V72" stroke-width="0.8" opacity="0.25" />
				<!-- clock -->
				<circle cx="20" cy="39" r="6" fill="#f5e9c8" />
				<circle cx="20" cy="39" r="6" fill="none" stroke-width="1.6" />
				<path d="M20 35 V39 H23" fill="none" stroke-width="1.4" stroke-linecap="round" />
				<!-- windows -->
				<rect x="17" y="24" width="6" height="6" rx="1" fill="#2b2622" />
				<rect x="17" y="54" width="6" height="9" rx="2" fill="#2b2622" />
				<!-- the star -->
				<path
					d="M20 0 L21 3 L24 3 L21.6 4.6 L22.6 7.6 L20 5.8 L17.4 7.6 L18.4 4.6 L16 3 L19 3 Z"
					fill="#c8322e"
					stroke-width="1"
				/>
			</g>
		</svg>
	</div>

	<!-- The cobbled square -->
	<div class="plaza absolute inset-x-0 top-[55%] bottom-0"></div>
	<svg
		class="cobbles absolute inset-x-0 top-[55%] bottom-0 w-full"
		viewBox="0 0 100 48"
		preserveAspectRatio="none"
		focusable="false"
	>
		{#each cobbleRows as row (row.y)}
			<path d="M0 {row.y} H100" stroke="#1d1916" stroke-opacity="0.16" stroke-width="0.4" />
			{#each row.joints as x (x)}
				<path d="M{x} {row.y} v2.2" stroke="#1d1916" stroke-opacity="0.12" stroke-width="0.4" />
			{/each}
		{/each}
	</svg>

	<!-- The crowd along the wall -->
	<div class="crowd absolute inset-x-0 bottom-[45%] h-[5%]">
		{#each ONLOOKERS as person, index (index)}
			<span
				class="onlooker"
				class:hat={person.hat}
				style:left="{person.x}%"
				style:--scale={person.scale}
				style:animation-delay="{person.delay}s"
			></span>
		{/each}
	</div>

	<!-- The tribune and the general -->
	<div class="tribune absolute bottom-[45%] left-[60%] w-[34%] -translate-x-1/2">
		<div class="absolute inset-x-0 bottom-full flex justify-center">
			<RedSquareGeneral {pose} {reducedMotion} />
		</div>
		<svg
			viewBox="0 0 120 30"
			class="block w-full"
			preserveAspectRatio="xMidYMax meet"
			focusable="false"
		>
			<g stroke="#241f1c" stroke-width="2" stroke-linejoin="round">
				<rect x="2" y="20" width="116" height="10" fill="#5b4a42" />
				<rect x="12" y="10" width="96" height="10" fill="#6b5750" />
				<rect x="24" y="2" width="72" height="8" fill="#7a645a" />
				<path d="M50 30 L50 23 Q60 16 70 23 L70 30 Z" fill="#3b2f2a" />
				<path d="M14 20 V10 M30 20 V10 M90 20 V10 M106 20 V10" stroke-width="1.6" />
				<rect x="24" y="0" width="72" height="3" fill="#8a6f5e" stroke-width="1.4" />
				<path d="M28 2 H92" stroke="#a68a74" stroke-width="0.8" />
			</g>
		</svg>
	</div>
</div>

<style>
	.scene {
		background: #223252;
	}

	.sky {
		background:
			radial-gradient(90% 70% at 60% 100%, rgb(240 170 110 / 0.55), transparent 70%),
			linear-gradient(180deg, #223252 0%, #465079 46%, #82688a 74%, #d99a72 100%);
	}

	.plaza {
		background:
			radial-gradient(80% 60% at 60% 0%, rgb(245 200 58 / 0.12), transparent 70%),
			linear-gradient(180deg, #6b6156 0%, #4e4740 45%, #38332e 100%);
	}

	.star {
		animation: twinkle 3.6s ease-in-out infinite;
	}

	.beam {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation-name: sweep;
		animation-timing-function: ease-in-out;
		animation-iteration-count: infinite;
		animation-direction: alternate;
	}

	.onlooker {
		position: absolute;
		bottom: 0;
		width: calc(7px * var(--scale));
		height: calc(9px * var(--scale));
		translate: -50% 0;
		border-radius: 45% 45% 0 0;
		background: #2a2622;
		transform-origin: center bottom;
		animation: crowd-sway 2.6s ease-in-out infinite;
	}

	.onlooker::before {
		content: '';
		position: absolute;
		left: 50%;
		top: calc(-5px * var(--scale));
		width: calc(5px * var(--scale));
		height: calc(5px * var(--scale));
		translate: -50% 0;
		border-radius: 50%;
		background: #2a2622;
	}

	.onlooker.hat::after {
		content: '';
		position: absolute;
		left: 50%;
		top: calc(-7px * var(--scale));
		width: calc(8px * var(--scale));
		height: calc(2px * var(--scale));
		translate: -50% 0;
		border-radius: 1px;
		background: #2a2622;
	}

	/* An air target is up: the beams brighten and turn warm */
	.air-alert .beam {
		fill: url(#rs-beam-alert);
		opacity: 1;
	}

	@keyframes twinkle {
		0%,
		100% {
			opacity: 0.25;
		}
		50% {
			opacity: 0.9;
		}
	}

	@keyframes sweep {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(6deg);
		}
	}

	@keyframes crowd-sway {
		0%,
		100% {
			translate: -50% 0;
		}
		50% {
			translate: -50% -1px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.star,
		.beam,
		.onlooker {
			animation: none;
		}
	}

	.calm .star,
	.calm .beam,
	.calm .onlooker {
		animation: none;
	}
</style>
