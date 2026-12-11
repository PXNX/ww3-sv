<!--
	The shadow-fleet harbor at night: a container quay with a gantry crane and a radar mast, the
	sanctioned tanker riding at its moorings, bobbing buoys, and a customs watchtower sweeping its
	spotlight over the water. Purely decorative: hidden from screen readers, no pointer events, and
	every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const stars: [number, number, number][] = [
		[26, 14, 1.6],
		[64, 30, 1],
		[104, 12, 1.2],
		[150, 24, 0.9],
		[196, 10, 1.4],
		[238, 30, 1],
		[286, 16, 1.2],
		[332, 28, 0.8],
		[368, 12, 1.5],
		[442, 24, 1],
		[486, 10, 1.2],
		[528, 30, 0.9],
		[576, 14, 1.4],
		[612, 26, 1],
		[676, 12, 1.2],
		[702, 30, 0.8]
	];

	const containers = [
		{ x: 34, y: 66, w: 30, h: 16, color: 'var(--color-tie-red)' },
		{ x: 66, y: 66, w: 24, h: 16, color: 'var(--color-flag-blue)' },
		{ x: 92, y: 66, w: 28, h: 16, color: 'var(--color-explosion-yellow)' },
		{ x: 40, y: 50, w: 26, h: 16, color: 'var(--color-khaki)' },
		{ x: 68, y: 50, w: 30, h: 16, color: 'var(--color-mustard)' },
		{ x: 100, y: 50, w: 20, h: 16, color: 'var(--color-tie-red)' }
	];

	const ribs = [42, 50, 58, 74, 82, 100, 108, 116];
	const deckCargo = [
		{ x: 268, y: 74, w: 24, h: 12, color: 'var(--color-tie-red)' },
		{ x: 294, y: 74, w: 20, h: 12, color: 'var(--color-explosion-yellow)' },
		{ x: 316, y: 74, w: 26, h: 12, color: 'var(--color-flag-blue)' },
		{ x: 274, y: 62, w: 22, h: 12, color: 'var(--color-khaki)' },
		{ x: 298, y: 62, w: 26, h: 12, color: 'var(--color-mustard)' }
	];
	const portholes = [270, 292, 314, 336, 358, 380, 402, 424];
	const bollards = [34, 96, 160, 220];
	const stones = [16, 44, 72, 100, 128, 156, 184, 212];
</script>

<svg
	class="harbor-scene {className}"
	viewBox="0 0 720 116"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-stage)" />
			<stop offset="0.68" stop-color="var(--color-stage)" />
			<stop offset="1" stop-color="var(--color-banner-slate)" />
		</linearGradient>
		<linearGradient id="{uid}-water" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-banner-slate)" stop-opacity="0.55" />
			<stop offset="1" stop-color="var(--color-stage)" />
		</linearGradient>
		<pattern id="{uid}-ripple" width="44" height="14" patternUnits="userSpaceOnUse">
			<path
				d="M2 10 q9 -4 18 0 t18 0"
				fill="none"
				stroke="var(--color-flag-blue)"
				stroke-width="1.3"
				opacity="0.35"
			/>
		</pattern>
	</defs>

	<!-- the night sky, its stars and the moon -->
	<rect width="720" height="116" fill="url(#{uid}-sky)" />
	{#each stars as [x, y, r], index (index)}
		<circle
			class="harbor-twinkle"
			style:animation-delay="{-index * 0.4}s"
			cx={x}
			cy={y}
			{r}
			fill="var(--color-paper)"
			opacity={index % 3 === 0 ? 0.85 : 0.45}
		/>
	{/each}
	<g transform="translate(394 22)">
		<circle r="11" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
		<circle cx="-3" cy="-2" r="2.4" fill="var(--color-sand)" />
		<circle cx="3" cy="4" r="1.6" fill="var(--color-sand)" />
		<circle cx="4" cy="-4" r="1" fill="var(--color-sand)" />
	</g>

	<!-- the far shore: warehouses, a distant crane and their lit windows -->
	<g fill="var(--color-banner-slate)" opacity="0.5">
		<rect x="246" y="68" width="58" height="18" />
		<rect x="300" y="62" width="30" height="24" />
		<rect x="336" y="72" width="46" height="14" />
		<rect x="452" y="70" width="62" height="16" />
		<path
			d="M520 86 V56 H534 V86"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="4"
		/>
	</g>
	<g fill="var(--color-explosion-yellow)" opacity="0.7">
		<rect x="254" y="74" width="4" height="4" />
		<rect x="264" y="74" width="4" height="4" />
		<rect x="308" y="68" width="4" height="4" />
		<rect x="460" y="76" width="4" height="4" />
		<rect x="470" y="76" width="4" height="4" />
		<rect x="480" y="76" width="4" height="4" />
	</g>

	<!-- the water and its ripples -->
	<rect y="86" width="720" height="30" fill="url(#{uid}-water)" />
	<rect x="240" y="88" width="480" height="28" fill="url(#{uid}-ripple)" />

	<!-- the quay: stone wall, bollards and the containers stacked on it -->
	<g>
		<rect
			x="-4"
			y="82"
			width="242"
			height="36"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M-4 90 H238" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
		<path d="M-4 99 H238" stroke="var(--color-ink)" stroke-width="1" opacity="0.15" />
		{#each stones as x (x)}
			<path d="M{x} 82 V88" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.35" />
		{/each}
		{#each bollards as x (x)}
			<g transform="translate({x} 82)">
				<path
					d="M-4 0 V-5 H4 V0"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<ellipse
					cy="-6"
					rx="5"
					ry="2"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>
		{/each}
	</g>

	<!-- the harbor radar mast, sweeping for shadow ships -->
	<g transform="translate(14 82)">
		<path d="M0 0 V-48" stroke="var(--color-ink)" stroke-width="3" />
		<path d="M-7 -12 H7 M-5 -30 H5" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(0 -58)">
			<circle r="10" fill="var(--color-stage)" stroke="var(--color-paper)" stroke-width="2.5" />
			<circle r="6" fill="none" stroke="var(--color-khaki)" stroke-width="0.8" opacity="0.7" />
			<g class="harbor-radar-sweep">
				<path d="M0 0 H9.5" stroke="var(--color-khaki)" stroke-width="1.8" />
			</g>
			<circle class="harbor-blip" cx="3.5" cy="-3" r="1.3" fill="var(--color-explosion-yellow)" />
			<circle r="1" fill="var(--color-paper)" />
		</g>
	</g>

	<g stroke="var(--color-ink)" stroke-width="2.2">
		{#each containers as box (box.x + '-' + box.y)}
			<rect x={box.x} y={box.y} width={box.w} height={box.h} fill={box.color} />
		{/each}
	</g>
	<g stroke="var(--color-ink)" stroke-width="1" opacity="0.4">
		{#each ribs as x (x)}
			<path d="M{x} 68 V80" />
		{/each}
		{#each ribs as x (x)}
			<path d="M{x + 8} 52 V64" />
		{/each}
	</g>

	<!-- the gantry crane, its cab and a container hanging over the water -->
	<g>
		<path d="M126 82 V26 M178 82 V26" stroke="var(--color-ink)" stroke-width="5" />
		<path d="M126 82 V26 M178 82 V26" stroke="var(--color-mustard)" stroke-width="2" />
		<path d="M126 44 L178 66 M178 44 L126 66" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M110 26 H236" stroke="var(--color-ink)" stroke-width="6" />
		<path d="M110 26 H236" stroke="var(--color-mustard)" stroke-width="2.5" />
		<rect
			x="128"
			y="30"
			width="20"
			height="14"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<rect
			x="132"
			y="33"
			width="12"
			height="5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="204"
			y="23"
			width="12"
			height="6"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M210 29 V44" stroke="var(--color-ink)" stroke-width="1.8" />
		<path d="M206 44 H214" stroke="var(--color-ink)" stroke-width="1.8" />
		<rect
			x="200"
			y="46"
			width="20"
			height="12"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect x="108" y="20" width="14" height="10" fill="var(--color-ink)" />
		<circle
			class="harbor-beacon"
			cx="236"
			cy="22"
			r="2.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>

	<!-- the sanctioned tanker at its moorings -->
	<g class="harbor-tanker">
		<path
			d="M250 92 H452 L476 102 L452 112 H258 Q248 112 248 102 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path d="M254 104 H458" stroke="var(--color-paper)" stroke-width="2" opacity="0.45" />
		<rect
			x="260"
			y="86"
			width="184"
			height="7"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<g stroke="var(--color-ink)" stroke-width="1.8">
			{#each deckCargo as box (box.x + '-' + box.y)}
				<rect x={box.x} y={box.y} width={box.w} height={box.h} fill={box.color} />
			{/each}
		</g>
		<rect
			x="360"
			y="68"
			width="30"
			height="19"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="364"
			y="72"
			width="22"
			height="5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path d="M360 68 H390" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="398"
			y="70"
			width="11"
			height="17"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M396 70 H411" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M458 86 V60" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			class="harbor-beacon"
			cx="458"
			cy="58"
			r="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<g fill="var(--color-explosion-yellow)" stroke="var(--color-ink)" stroke-width="0.8">
			{#each portholes as x (x)}
				<circle cx={x} cy="99" r="2" />
			{/each}
		</g>
	</g>

	<!-- mooring ropes, from the hull to a bollard and a buoy -->
	<path d="M248 94 Q232 88 222 78" fill="none" stroke="var(--color-sand)" stroke-width="1.6" />
	<path d="M474 104 Q496 110 506 106" fill="none" stroke="var(--color-sand)" stroke-width="1.6" />

	<!-- bobbing buoys -->
	<g transform="translate(512 108)">
		<g class="harbor-buoy">
			<path
				d="M-6 2 Q0 9 6 2 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M0 2 V-6" stroke="var(--color-ink)" stroke-width="1.6" />
			<circle
				class="harbor-beacon"
				cy="-8"
				r="2.2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>
	</g>
	<g transform="translate(548 103)">
		<g class="harbor-buoy harbor-buoy-2">
			<path
				d="M-4 2 Q0 7 4 2 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path d="M0 2 V-4" stroke="var(--color-ink)" stroke-width="1.4" />
			<circle
				cy="-5.5"
				r="1.6"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>
	</g>

	<!-- a customs launch idling off the pier -->
	<g transform="translate(592 104)">
		<path
			d="M-18 0 H18 L12 7 H-12 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-8"
			y="-7"
			width="14"
			height="7"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M-2 -7 V-12" stroke="var(--color-ink)" stroke-width="1.5" />
		<circle
			class="harbor-beacon"
			cy="-13"
			r="1.6"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>

	<!-- the customs watchtower, its spotlight sweeping the water -->
	<g transform="translate(664 86)">
		<rect
			x="-30"
			y="-4"
			width="60"
			height="7"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path d="M-18 3 V-12 M18 3 V-12" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M0 -12 V-52" stroke="var(--color-ink)" stroke-width="3.5" />
		<g class="harbor-beam">
			<path d="M0 -50 L-180 22 L-250 -6 Z" fill="var(--color-explosion-yellow)" opacity="0.16" />
			<path
				d="M0 -50 L-180 22 L-250 -6 Z"
				fill="none"
				stroke="var(--color-explosion-yellow)"
				stroke-width="1"
				opacity="0.4"
			/>
		</g>
		<rect
			x="-14"
			y="-70"
			width="28"
			height="18"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="-9"
			y="-65"
			width="18"
			height="6"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M-18 -70 H18 L0 -82 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<circle
			class="harbor-beacon"
			cy="-50"
			r="3.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
	</g>
</svg>

<style>
	.harbor-twinkle {
		animation: harbor-twinkle 3.6s ease-in-out infinite;
	}

	.harbor-radar-sweep {
		transform-box: fill-box;
		transform-origin: 0% 50%;
		animation: harbor-sweep 3.2s linear infinite;
	}

	.harbor-blip {
		animation: harbor-blip 3.2s steps(1) infinite;
	}

	.harbor-beacon {
		animation: harbor-blink 1.8s steps(1) infinite;
	}

	.harbor-buoy {
		animation: harbor-bob 3.4s ease-in-out infinite;
	}

	.harbor-buoy-2 {
		animation-delay: -1.6s;
	}

	.harbor-tanker {
		animation: harbor-ride 6s ease-in-out infinite;
	}

	.harbor-beam {
		transform-box: fill-box;
		transform-origin: 100% 0%;
		animation: harbor-sweep-light 9s ease-in-out infinite alternate;
	}

	@keyframes harbor-twinkle {
		50% {
			opacity: 0.25;
		}
	}

	@keyframes harbor-sweep {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes harbor-blip {
		0%,
		70% {
			opacity: 1;
		}
		71%,
		100% {
			opacity: 0.15;
		}
	}

	@keyframes harbor-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@keyframes harbor-bob {
		50% {
			transform: translateY(-2px);
		}
	}

	@keyframes harbor-ride {
		50% {
			transform: translateY(1.5px);
		}
	}

	@keyframes harbor-sweep-light {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.harbor-twinkle,
		.harbor-radar-sweep,
		.harbor-blip,
		.harbor-beacon,
		.harbor-buoy,
		.harbor-tanker,
		.harbor-beam {
			animation: none;
		}
	}
</style>
