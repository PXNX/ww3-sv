<!--
	The stormy minelaying strait: a lighthouse on the western cliff and a harbor control tower on
	the eastern one, a periscope in the swell with sonar rings, mines bobbing on their chains, a
	sweeper dragging its net and tankers queueing along the channel. Purely decorative: hidden
	from screen readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import MinefieldControlTower from './MinefieldControlTower.svelte';
	import MinefieldDepthMarks from './MinefieldDepthMarks.svelte';
	import MinefieldLighthouse from './MinefieldLighthouse.svelte';
	import MinefieldMine from './MinefieldMine.svelte';
	import MinefieldPeriscope from './MinefieldPeriscope.svelte';
	import MinefieldSonarRings from './MinefieldSonarRings.svelte';
	import MinefieldSweeper from './MinefieldSweeper.svelte';
	import MinefieldTanker from './MinefieldTanker.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** A long hand-drawn swell line */
	function swell(y: number, step: number, amp: number): string {
		let d = `M-8 ${y}`;
		for (let x = -8; x < 728; x += step) d += ` Q${x + step / 2} ${y - amp} ${x + step} ${y}`;
		return d;
	}

	const rain: [number, number][] = [
		[58, 34],
		[96, 66],
		[148, 92],
		[206, 30],
		[248, 72],
		[302, 96],
		[356, 38],
		[398, 84],
		[448, 22],
		[498, 64],
		[542, 94],
		[590, 38],
		[632, 76],
		[678, 28]
	];

	const foam: [number, number, number][] = [
		[64, 190, 1],
		[210, 196, 0.8],
		[356, 188, 0.9],
		[520, 198, 1],
		[640, 190, 0.7],
		[120, 214, 0.8],
		[300, 220, 1],
		[450, 212, 0.7],
		[600, 222, 0.9],
		[40, 238, 0.9],
		[230, 242, 0.7],
		[500, 240, 0.8],
		[670, 244, 0.7]
	];

	const CLOUD =
		'M-52 12 Q-58 0 -44 -4 Q-44 -18 -28 -16 Q-22 -28 -6 -20 Q8 -26 14 -14 Q30 -14 28 0 Q36 4 30 12 Z';
</script>

<svg
	class="strait-scene {className}"
	viewBox="0 0 720 260"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-stage)" />
			<stop offset="0.55" stop-color="var(--color-banner-slate)" />
			<stop offset="1" stop-color="var(--color-sky)" />
		</linearGradient>
		<linearGradient id="{uid}-sea" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-banner-slate)" />
			<stop offset="1" stop-color="var(--color-stage)" />
		</linearGradient>
	</defs>

	<!-- the stormy sky -->
	<rect width="720" height="172" fill="url(#{uid}-sky)" />

	<!-- the moon behind the clouds -->
	<g transform="translate(432 54)">
		<circle r="24" fill="var(--color-sand)" stroke="var(--color-ink)" stroke-width="2.2" />
		<circle cx="-7" cy="-5" r="4" fill="var(--color-mustard)" opacity="0.7" />
		<circle cx="5" cy="7" r="3" fill="var(--color-mustard)" opacity="0.7" />
		<circle cx="9" cy="-8" r="2" fill="var(--color-mustard)" opacity="0.7" />
	</g>

	<!-- clouds -->
	<g transform="translate(150 46)">
		<path d={CLOUD} fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.4" />
	</g>
	<g transform="translate(536 34) scale(0.78)">
		<path d={CLOUD} fill="var(--color-sand)" stroke="var(--color-ink)" stroke-width="2.6" />
	</g>
	<g transform="translate(320 24) scale(0.6)">
		<path
			d={CLOUD}
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="3"
			opacity="0.8"
		/>
	</g>

	<!-- lightning -->
	<path
		d="M4 -20 L-8 2 H2 L-6 24 L14 -2 H4 L12 -20 Z"
		transform="translate(352 46)"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>

	<!-- rain -->
	{#each rain as [x, y], index (index)}
		<path
			class="rain-drop"
			style:animation-delay="{-index * 0.19}s"
			d="M{x} {y} l-4 12"
			stroke="var(--color-paper)"
			stroke-width="1.5"
			stroke-linecap="round"
			opacity="0.35"
		/>
	{/each}

	<!-- gulls riding the wind -->
	<g stroke="var(--color-ink)" stroke-width="2" fill="none" stroke-linecap="round">
		<path d="M248 84 Q254 78 260 84 Q266 78 272 84" />
		<path d="M282 66 Q286 62 290 66 Q294 62 298 66" stroke-width="1.6" />
	</g>

	<!-- the western cliff and its lighthouse -->
	<g>
		<path
			d="M0 170 V112 L20 106 L44 116 L62 108 L86 118 L104 112 L126 126 L146 140 L162 170 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
			stroke-linejoin="round"
		/>
		<path
			d="M0 170 V138 L30 134 L58 146 L88 142 L112 154 L128 170 Z"
			fill="var(--color-banner-slate)"
			opacity="0.5"
		/>
		<path
			d="M18 106 l3 -7 M22 105 l1 -5 M96 112 l3 -6 M100 111 l0 -5"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
		/>
		<g transform="translate(70 112)">
			<MinefieldLighthouse />
		</g>
	</g>

	<!-- the eastern cliff and its harbor control tower -->
	<g>
		<path
			d="M720 170 V108 L700 102 L680 112 L662 104 L642 118 L624 112 L606 128 L590 144 L578 170 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
			stroke-linejoin="round"
		/>
		<path
			d="M720 170 V136 L694 132 L668 144 L642 138 L618 152 L604 170 Z"
			fill="var(--color-banner-slate)"
			opacity="0.5"
		/>
		<g transform="translate(662 106) scale(0.82)">
			<MinefieldControlTower />
		</g>
	</g>

	<!-- the sea -->
	<rect y="170" width="720" height="90" fill="url(#{uid}-sea)" />
	<rect y="170" width="720" height="9" fill="var(--color-flag-blue)" opacity="0.25" />
	<path d="M0 170 H720" stroke="var(--color-ink)" stroke-width="2" />

	<!-- the swells and their foam -->
	<path
		d={swell(184, 64, 5)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.6"
		opacity="0.4"
	/>
	<path
		d={swell(202, 80, 6)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.5"
		opacity="0.3"
	/>
	<path
		d={swell(224, 72, 7)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.4"
		opacity="0.25"
	/>
	<path
		d={swell(246, 88, 8)}
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.3"
		opacity="0.2"
	/>
	{#each foam as [x, y, scale], index (index)}
		<g transform="translate({x} {y}) scale({scale})">
			<path
				d="M0 0 q8 -7 18 -1"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2.4"
				stroke-linecap="round"
				opacity="0.5"
			/>
		</g>
	{/each}

	<!-- the dark wave rolling in the foreground -->
	<path
		d="M0 260 V246 Q24 240 48 246 T96 246 T144 246 T192 246 T240 246 T288 246 T336 246 T384 246 T432 246 T480 246 T528 246 T576 246 T624 246 T672 246 T720 246 V260 Z"
		fill="var(--color-stage)"
		opacity="0.55"
	/>

	<!-- the depth scale -->
	<g transform="translate(16 182)">
		<MinefieldDepthMarks length={68} />
	</g>

	<!-- the submarine below the surface -->
	<g opacity="0.16" fill="none" stroke="var(--color-paper)" stroke-width="2" stroke-dasharray="6 5">
		<path d="M232 228 Q270 218 310 222 Q350 226 372 234 Q340 242 300 240 Q260 238 232 228 Z" />
		<path d="M372 234 L388 231 M372 234 L388 237" />
	</g>

	<!-- the periscope in the swell -->
	<g transform="translate(300 198)">
		<MinefieldSonarRings rings={3} />
		<MinefieldPeriscope />
	</g>

	<!-- the sweeper and its net -->
	<g transform="translate(150 210)">
		<MinefieldSweeper />
	</g>

	<!-- mines bobbing on their chains -->
	<g transform="translate(392 190)">
		<MinefieldMine chain={56} />
	</g>
	<g transform="translate(528 222)">
		<MinefieldMine chain={34} delay={-1.2} />
	</g>
	<g transform="translate(684 240)">
		<MinefieldMine chain={22} delay={-2.1} />
	</g>

	<!-- the tanker queue on the water -->
	<g transform="translate(462 218) scale(0.9)">
		<MinefieldTanker />
	</g>
	<g transform="translate(596 244) scale(0.72)">
		<MinefieldTanker delay={-2.2} />
	</g>
</svg>

<style>
	.rain-drop {
		animation: rain-fall 1.6s linear infinite;
	}

	@keyframes rain-fall {
		0% {
			transform: translate(4px, -8px);
			opacity: 0;
		}
		25% {
			opacity: 0.5;
		}
		100% {
			transform: translate(-4px, 12px);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rain-drop {
			animation: none;
			opacity: 0.3;
		}
	}
</style>
