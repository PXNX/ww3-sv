<!--
	The container ship berthed below the quay: a dark hull with its red boot stripe, two tiers of
	bright containers, the accommodation block, funnel and masts, and a lazy puff of smoke.
	Purely decorative: hidden from screen readers, and the bob, smoke and beacons stop under
	reduced motion.
-->
<script lang="ts">
	import {
		SHIP_BOXES,
		SHIP_COLORS,
		SHIP_DECK,
		SHIP_WATERLINE
	} from '#lib/game/dragonstack/scene.js';

	let { class: className = '', reduced = false }: { class?: string; reduced?: boolean } = $props();

	/** Smoke drifting off the funnel, one puff per delay */
	const SMOKE = [0, -1.6, -3.2] as const;
</script>

<g class="ship {className}" class:reduced aria-hidden="true" focusable="false">
	<ellipse cx="48" cy={SHIP_WATERLINE + 2.5} rx="50" ry="2.6" fill="#0a0f1e" opacity="0.5" />

	<!-- hull, red boot stripe and the foam along the waterline -->
	<path
		d="M-2 {SHIP_DECK} L86 {SHIP_DECK} Q97 {SHIP_DECK} 101 {SHIP_DECK - 4} L101 {SHIP_WATERLINE +
			1.4} Q97 {SHIP_WATERLINE + 4.2} 86 {SHIP_WATERLINE + 4.2} L-2 {SHIP_WATERLINE + 4.2} Z"
		fill="#1e2a44"
		stroke="#111111"
		stroke-width="0.5"
	/>
	<path
		d="M-2 {SHIP_WATERLINE - 2.4} L86 {SHIP_WATERLINE - 2.4} Q97 {SHIP_WATERLINE -
			2.4} 101 {SHIP_WATERLINE - 4.6} L101 {SHIP_WATERLINE + 1.4} Q97 {SHIP_WATERLINE +
			4.2} 86 {SHIP_WATERLINE + 4.2} L-2 {SHIP_WATERLINE + 4.2} Z"
		fill="#a83c3c"
	/>
	<path
		d="M-2 104.7 Q20 105.2 48 105.1 T101 104.9"
		fill="none"
		stroke="#d8d2c2"
		stroke-width="0.3"
		stroke-dasharray="1.4 1.2"
		opacity="0.5"
	/>
	<line x1="-2" y1={SHIP_DECK} x2="101" y2={SHIP_DECK} stroke="#111111" stroke-width="0.5" />
	<path
		d="M86 {SHIP_DECK} Q97 {SHIP_DECK} 101 {SHIP_DECK - 4}"
		fill="none"
		stroke="#d8d2c2"
		stroke-width="0.35"
		opacity="0.6"
	/>
	<!-- portholes and draft marks -->
	{#each [6, 14, 22, 30, 38, 46, 54, 62] as x (x)}
		<circle cx={x} cy="99.2" r="0.32" fill="#ffd27a" opacity="0.55" />
	{/each}
	<g stroke="#d8d2c2" stroke-width="0.18" opacity="0.45">
		<line x1="90" y1="99" x2="92" y2="99" />
		<line x1="90" y1="101" x2="92" y2="101" />
		<line x1="90" y1="103" x2="92" y2="103" />
	</g>

	<!-- the deck and its container stacks -->
	<rect x="-2" y={SHIP_DECK - 1} width="72" height="1" fill="#2c3a58" />
	{#each SHIP_BOXES as box, i (i)}
		<rect
			x={box.x}
			y={box.y}
			width={box.w}
			height={box.h}
			fill={SHIP_COLORS[box.tone]}
			stroke="#111111"
			stroke-width="0.25"
		/>
		<rect
			x={box.x + 0.25}
			y={box.y + 0.25}
			width={box.w - 0.5}
			height="0.5"
			fill="#ffffff"
			opacity="0.25"
		/>
		<line
			x1={box.x + box.w / 2}
			y1={box.y + 0.4}
			x2={box.x + box.w / 2}
			y2={box.y + box.h - 0.3}
			stroke="#111111"
			stroke-width="0.12"
			opacity="0.35"
		/>
	{/each}

	<!-- the accommodation block, bridge, funnel and masts -->
	<rect x="72" y="84" width="14" height="12" fill="#ddd6c4" stroke="#111111" stroke-width="0.45" />
	<rect x="73" y="86" width="12" height="1.4" fill="#ffd27a" opacity="0.9" />
	<rect x="73" y="89" width="12" height="1.4" fill="#ffd27a" opacity="0.65" />
	<rect x="73" y="92" width="12" height="1.4" fill="#ffd27a" opacity="0.8" />
	<rect
		x="70.6"
		y="86.6"
		width="1.4"
		height="3"
		fill="#ddd6c4"
		stroke="#111111"
		stroke-width="0.25"
	/>
	<rect
		x="86"
		y="86.6"
		width="1.4"
		height="3"
		fill="#ddd6c4"
		stroke="#111111"
		stroke-width="0.25"
	/>
	<rect x="78" y="79" width="4.4" height="5" fill="#ddd6c4" stroke="#111111" stroke-width="0.4" />
	<rect
		x="78.4"
		y="77.6"
		width="3.6"
		height="2"
		fill="#a83c3c"
		stroke="#111111"
		stroke-width="0.3"
	/>
	<line x1="80.2" y1="77.6" x2="80.2" y2="75.8" stroke="#111111" stroke-width="0.25" />
	<circle cx="80.2" cy="75.6" r="0.3" fill="#ffd27a" class="beacon" />

	<!-- the funnel smoke -->
	{#each SMOKE as delay, i (i)}
		<circle
			class="smoke"
			cx="80.4"
			cy="76.8"
			r={1.2 + i * 0.2}
			fill="#d8d2c2"
			opacity="0.22"
			style="animation-delay: {delay}s"
		/>
	{/each}

	<!-- the mast lights fore and aft -->
	<line x1="74" y1="84" x2="74" y2="74" stroke="#111111" stroke-width="0.3" />
	<line x1="72" y1="78" x2="76" y2="78" stroke="#111111" stroke-width="0.25" />
	<circle cx="74" cy="73.7" r="0.4" fill="#ffd27a" class="beacon" />
	<line x1="8" y1={SHIP_DECK} x2="8" y2="86.5" stroke="#111111" stroke-width="0.3" />
	<line x1="6.6" y1="89" x2="9.4" y2="89" stroke="#111111" stroke-width="0.22" />
	<circle cx="8" cy="86.2" r="0.35" fill="#ffd27a" class="beacon" />
	<line x1="99" y1={SHIP_DECK} x2="99" y2="91" stroke="#111111" stroke-width="0.3" />
	<circle cx="99" cy="90.8" r="0.35" fill="#ffd27a" class="beacon" />

	<!-- her flag at the stern -->
	<line x1="1.5" y1={SHIP_DECK} x2="1.5" y2="90.5" stroke="#111111" stroke-width="0.25" />
	<path d="M1.5 90.6 L5.4 91.6 L1.5 92.9 Z" fill="#4fa8d8" stroke="#111111" stroke-width="0.2" />

	<!-- mooring lines to the quay -->
	<path d="M2 96 Q0 104 4 112" fill="none" stroke="#0d1220" stroke-width="0.22" opacity="0.7" />
	<path d="M96 96 Q98 104 94 112" fill="none" stroke="#0d1220" stroke-width="0.22" opacity="0.7" />

	<!-- its lights on the water -->
	<g opacity="0.22">
		<rect x="73" y="105.6" width="12" height="4" fill="#ffd27a" />
		<rect x="2" y="105.6" width="70" height="1.6" fill="#2c3a58" />
	</g>
</g>

<style>
	.ship {
		animation: ship-bob 7s ease-in-out infinite;
	}
	@keyframes ship-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(0.35px);
		}
	}

	.smoke {
		transform-box: fill-box;
		transform-origin: center;
		animation: smoke-drift 5.2s ease-out infinite;
	}
	@keyframes smoke-drift {
		0% {
			transform: translate(0, 0) scale(0.6);
			opacity: 0;
		}
		25% {
			opacity: 0.28;
		}
		100% {
			transform: translate(5px, -6px) scale(1.6);
			opacity: 0;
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

	.reduced .ship,
	.reduced .smoke,
	.reduced .beacon {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.ship,
		.smoke,
		.beacon {
			animation: none;
		}
	}
</style>
