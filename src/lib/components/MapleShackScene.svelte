<!--
	The sugar shack diner: a plank wall under a maple leaf garland, a frosty window onto the snowy
	forest, snowshoes on a peg, the hockey trophy on its shelf, a wood stove with its kettle
	steaming, the moose host in a toque behind the counter, and pancakes, syrup and coffee on the
	counter. Purely decorative: hidden from screen readers, no pointer events, and every ambient
	loop stops under reduced motion.
-->
<script lang="ts">
	import MapleHockeyTrophy from '#lib/components/MapleHockeyTrophy.svelte';
	import MapleLeaf from '#lib/components/MapleLeaf.svelte';
	import MapleLeafGarland from '#lib/components/MapleLeafGarland.svelte';
	import MapleMooseDiner from '#lib/components/MapleMooseDiner.svelte';
	import MaplePancakeStack from '#lib/components/MaplePancakeStack.svelte';
	import MapleSnowWindow from '#lib/components/MapleSnowWindow.svelte';
	import MapleSnowshoes from '#lib/components/MapleSnowshoes.svelte';
	import MapleSugarStove from '#lib/components/MapleSugarStove.svelte';
	import MapleSyrupBarrel from '#lib/components/MapleSyrupBarrel.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** Little knots in the plank wall */
	const KNOTS = [
		{ x: 70, y: 152 },
		{ x: 214, y: 150 },
		{ x: 322, y: 74 },
		{ x: 452, y: 152 }
	];
</script>

<svg
	class="maple-shack {className}"
	viewBox="0 0 480 230"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-planks" width="480" height="26" patternUnits="userSpaceOnUse">
			<path d="M0 25.5 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.18" />
			<path d="M0 24.5 H480" stroke="var(--color-paper)" stroke-width="1" opacity="0.5" />
		</pattern>
		<pattern id="{uid}-counter" width="46" height="34" patternUnits="userSpaceOnUse">
			<path d="M0 0 V34" stroke="var(--color-ink)" stroke-width="1" opacity="0.18" />
			<path
				d="M6 0 Q14 17 6 34"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.14"
			/>
		</pattern>
	</defs>

	<!-- the warm plank wall -->
	<rect width="480" height="230" fill="var(--color-sand)" />
	<rect width="480" height="230" fill="var(--color-paper)" opacity="0.35" />
	<rect width="480" height="230" fill="url(#{uid}-planks)" />
	{#each KNOTS as knot (knot.x)}
		<ellipse cx={knot.x} cy={knot.y} rx="5" ry="2.4" fill="var(--color-ink)" opacity="0.12" />
		<ellipse cx={knot.x} cy={knot.y} rx="2.4" ry="1" fill="var(--color-ink)" opacity="0.14" />
	{/each}

	<!-- the ceiling beam -->
	<rect
		width="480"
		height="14"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path d="M0 7 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
	<path d="M0 11 H480" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.15" />

	<!-- the garland -->
	<g transform="translate(0 10)">
		<MapleLeafGarland />
	</g>

	<!-- the window onto the snowy pines -->
	<g transform="translate(16 44)">
		<MapleSnowWindow />
	</g>

	<!-- snowshoes on their peg -->
	<g transform="translate(146 46) rotate(-3 24 40)">
		<MapleSnowshoes />
	</g>

	<!-- the trophy shelf -->
	<g>
		<rect
			x="292"
			y="108"
			width="84"
			height="7"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path d="M300 115 L296 124 M368 115 L372 124" stroke="var(--color-ink)" stroke-width="2.2" />
		<g transform="translate(302 30)">
			<MapleHockeyTrophy />
		</g>
		<!-- a little framed maple leaf on the wall -->
		<g transform="translate(268 58) rotate(-3 10 12)">
			<rect
				width="20"
				height="24"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g transform="translate(2 2) scale(0.66)" style:color="var(--color-tie-red)">
				<MapleLeaf />
			</g>
		</g>
	</g>

	<!-- the hanging lamp over the counter -->
	<g>
		<path d="M246 14 V42" stroke="var(--color-ink)" stroke-width="2" />
		<path
			d="M232 42 H260 L266 56 H226 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M226 56 H266" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			cx="246"
			cy="59"
			r="4.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			class="lamp-glow"
			d="M237 61 L206 132 H286 L255 61 Z"
			fill="var(--color-explosion-yellow)"
			opacity="0.1"
		/>
	</g>

	<!-- the stove -->
	<g transform="translate(384 20)">
		<MapleSugarStove />
	</g>

	<!-- the moose host -->
	<g transform="translate(192 78)">
		<MapleMooseDiner />
	</g>

	<!-- the counter -->
	<g>
		<rect
			x="0"
			y="184"
			width="480"
			height="11"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect x="0" y="195" width="480" height="35" fill="var(--color-sand)" />
		<rect x="0" y="195" width="480" height="35" fill="url(#{uid}-counter)" />
		<rect
			x="0"
			y="195"
			width="480"
			height="6"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 224 H480" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M0 228 H480" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />
		<!-- kick plate shadows -->
		<path d="M0 206 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.18" />
	</g>

	<!-- what sits on the counter -->
	<g transform="translate(44 136) scale(0.82)">
		<MapleSyrupBarrel />
	</g>
	<g transform="translate(104 146) scale(0.66)">
		<MapleSyrupBarrel golden />
	</g>
	<g transform="translate(156 133) scale(0.95)">
		<MaplePancakeStack />
	</g>

	<!-- the syrup jug -->
	<g
		transform="translate(296 184)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	>
		<path d="M-10 -18 H8 L6 -2 H-8 Z" fill="var(--color-explosion-yellow)" />
		<rect x="-9" y="-4" width="14" height="4" rx="1.5" fill="var(--color-mustard)" />
		<path d="M8 -14 Q16 -14 16 -8 Q16 -4 8 -4" fill="none" />
		<rect x="-6" y="-22" width="10" height="5" rx="1.5" fill="var(--color-tie-red)" />
		<path d="M-6 -12 H4" stroke="var(--color-paper)" stroke-width="1.6" opacity="0.6" />
	</g>

	<!-- the coffee mug -->
	<g
		transform="translate(340 184)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	>
		<path d="M-10 -14 H8 V0 H-10 Z" fill="var(--color-paper)" />
		<path d="M8 -11 Q16 -11 16 -6 Q16 0 8 0" fill="none" />
		<ellipse cx="-1" cy="-14" rx="9" ry="2.4" fill="#8a5a2b" />
		<g
			class="mug-steam"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
			opacity="0.3"
		>
			<path d="M-4 -18 Q-7 -22 -4 -26" fill="none" />
		</g>
		<g
			class="mug-steam"
			style:animation-delay="-1.4s"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
			opacity="0.25"
		>
			<path d="M3 -18 Q6 -21 3 -25" fill="none" />
		</g>
	</g>

	<!-- a pancake on a plate at the far end -->
	<g transform="translate(412 184)">
		<ellipse
			cx="0"
			cy="-1"
			rx="17"
			ry="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="-10"
			y="-8"
			width="20"
			height="5"
			rx="2.5"
			fill="#d9a05b"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<ellipse cx="0" cy="-8" rx="10" ry="1.6" fill="#efc384" />
		<rect
			x="-3"
			y="-12"
			width="6"
			height="4"
			rx="1"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
	</g>
</svg>

<style>
	.maple-shack {
		display: block;
	}

	.lamp-glow {
		animation: lamp-glow 3.8s ease-in-out infinite alternate;
	}

	.mug-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: mug-steam 3.2s ease-out infinite;
	}

	@keyframes lamp-glow {
		from {
			opacity: 0.06;
		}
		to {
			opacity: 0.14;
		}
	}

	@keyframes mug-steam {
		0% {
			transform: translateY(3px) scale(0.7);
			opacity: 0;
		}
		40% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-6px) scale(1.1);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp-glow,
		.mug-steam {
			animation: none;
		}
	}
</style>
