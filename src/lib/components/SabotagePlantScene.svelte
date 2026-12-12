<!--
	The plant at night, seen from the yard: a saw-toothed factory hall and a banded chimney under
	a paper moon, a long pipe run with a hand valve, a gauge and a hissing vent, a storage tank
	behind a chain-link fence, a security camera sweeping its beam over the yard and the getaway
	van waiting by the open gate. Purely decorative: hidden from screen readers, no pointer
	events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	const STARS = [
		{ x: 16, y: 18, r: 1.2 },
		{ x: 48, y: 40, r: 0.9 },
		{ x: 86, y: 14, r: 1.1 },
		{ x: 128, y: 30, r: 0.8 },
		{ x: 170, y: 12, r: 1.2 },
		{ x: 208, y: 36, r: 0.9 },
		{ x: 246, y: 18, r: 1.1 },
		{ x: 286, y: 32, r: 0.8 },
		{ x: 330, y: 12, r: 1 },
		{ x: 356, y: 44, r: 0.9 },
		{ x: 398, y: 56, r: 1.1 },
		{ x: 24, y: 54, r: 0.9 },
		{ x: 140, y: 52, r: 0.8 },
		{ x: 270, y: 52, r: 1 }
	];

	const WINDOWS = [64, 92, 120];
	const POSTS = [8, 84, 160, 236, 312];
	const FLANGES = [88, 270];
</script>

<svg
	class="plant-scene {className}"
	viewBox="0 0 420 160"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="420" height="160" rx="2" />
		</clipPath>
		<pattern id="{uid}-mesh" width="11" height="11" patternUnits="userSpaceOnUse">
			<path d="M0 0 L11 11 M11 0 L0 11" stroke="var(--color-ink)" stroke-width="1" opacity="0.55" />
		</pattern>
		<pattern id="{uid}-hazard" width="14" height="8" patternUnits="userSpaceOnUse">
			<rect width="14" height="8" fill="var(--color-explosion-yellow)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="3" />
		</pattern>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="var(--color-mustard)" stop-opacity="0.18" />
			<stop offset="1" stop-color="var(--color-mustard)" stop-opacity="0" />
		</radialGradient>
		<radialGradient id="{uid}-beam">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.34" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the night sky, its stars and the paper moon -->
		<rect width="420" height="160" fill="var(--color-stage)" />
		<ellipse cx="200" cy="132" rx="240" ry="64" fill="url(#{uid}-glow)" />
		{#each STARS as star, index (index)}
			<circle cx={star.x} cy={star.y} r={star.r} fill="var(--color-paper)" opacity="0.8" />
		{/each}
		<circle cx="375" cy="27" r="11" fill="var(--color-ink)" opacity="0.35" />
		<circle
			cx="372"
			cy="24"
			r="11"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle cx="368" cy="20" r="2.2" fill="var(--color-sand)" />
		<circle cx="375" cy="28" r="1.6" fill="var(--color-sand)" />
		<circle cx="370" cy="29" r="1.1" fill="var(--color-sand)" />
		<path
			d="M296 38 Q312 32 326 37 Q336 33 346 38"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="3"
			stroke-linecap="round"
			opacity="0.5"
		/>

		<!-- the distant skyline, flat and far behind the plant -->
		<g fill="var(--color-banner-slate)" opacity="0.32">
			<path
				d="M0 132 V110 H20 V100 H38 V114 H58 V102 H78 V116 H98 V106 H118 V112 H140 V98 H160 V110 H182 V104 H202 V114 H224 V100 H244 V108 H266 V96 H286 V110 H308 V102 H330 V112 H352 V100 H374 V108 H396 V98 H420 V132 Z"
			/>
			<rect x="132" y="88" width="6" height="18" />
			<rect x="340" y="84" width="7" height="22" />
			<rect x="210" y="90" width="5" height="14" />
		</g>

		<!-- the yard -->
		<rect y="132" width="420" height="28" fill="var(--color-banner-slate)" opacity="0.2" />
		<path d="M0 132 H420" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the chimney and its drifting smoke -->
		<g transform="translate(41 34)">
			<circle
				class="scene-smoke"
				r="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				opacity="0.9"
			/>
			<circle
				class="scene-smoke"
				style:animation-delay="-1.5s"
				cx="2"
				cy="-2"
				r="6.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				opacity="0.9"
			/>
			<circle
				class="scene-smoke"
				style:animation-delay="-3s"
				cx="-1"
				cy="-4"
				r="7.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				opacity="0.9"
			/>
		</g>
		<rect
			x="30"
			y="46"
			width="22"
			height="86"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="26"
			y="40"
			width="30"
			height="8"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M30 62 H52 M30 82 H52 M30 102 H52 M30 122 H52"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.3"
		/>

		<!-- crates by the wall -->
		<g stroke="var(--color-ink)" stroke-linejoin="round">
			<rect x="6" y="114" width="22" height="18" fill="var(--color-mustard)" stroke-width="2" />
			<path d="M6 114 L28 132 M28 114 L6 132" stroke-width="1.4" opacity="0.6" />
			<rect x="24" y="120" width="16" height="12" fill="var(--color-mustard)" stroke-width="2" />
			<path d="M24 120 L40 132 M40 120 L24 132" stroke-width="1.2" opacity="0.6" />
		</g>

		<!-- the factory hall, its windows, door and roof vents -->
		<path
			d="M54 132 V92 H166 V132 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<rect
			x="50"
			y="84"
			width="120"
			height="10"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="64"
			y="76"
			width="8"
			height="9"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="112"
			y="74"
			width="10"
			height="11"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		{#each WINDOWS as x (x)}
			<rect
				{x}
				y="100"
				width="18"
				height="16"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M{x + 9} 100 V116 M{x} 108 H{x + 18}" stroke="var(--color-ink)" stroke-width="1.2" />
		{/each}
		<rect
			x="146"
			y="96"
			width="14"
			height="30"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle cx="149" cy="112" r="1.2" fill="var(--color-explosion-yellow)" />
		<circle
			cx="153"
			cy="90"
			r="2.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M153 93 V96" stroke="var(--color-ink)" stroke-width="1.5" />

		<!-- the pipe run with its supports, flanges, hand valve, gauge and vent -->
		<g fill="none" stroke-linecap="round">
			<path d="M0 124 H300" stroke="var(--color-ink)" stroke-width="9" />
			<path d="M0 124 H300" stroke="var(--color-khaki)" stroke-width="5" />
			<path d="M0 121.5 H300" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.35" />
		</g>
		{#each [40, 120, 200, 280] as x (x)}
			<rect
				x={x - 2}
				y="128"
				width="4"
				height="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}
		{#each FLANGES as x (x)}
			<rect
				x={x - 4.5}
				y="116"
				width="9"
				height="16"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle cx={x} cy="119.5" r="1.2" fill="var(--color-ink)" />
			<circle cx={x} cy="128.5" r="1.2" fill="var(--color-ink)" />
		{/each}
		<g>
			<rect
				x="183"
				y="114"
				width="6"
				height="10"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle cx="186" cy="110" r="8" fill="none" stroke="var(--color-ink)" stroke-width="4" />
			<circle cx="186" cy="110" r="8" fill="none" stroke="var(--color-tie-red)" stroke-width="2" />
			<path d="M178 110 H194 M186 102 V118" stroke="var(--color-ink)" stroke-width="1.5" />
			<circle cx="186" cy="110" r="2" fill="var(--color-ink)" />
		</g>
		<g transform="translate(216 108)">
			<path d="M0 8 V12" stroke="var(--color-ink)" stroke-width="2" />
			<circle r="6.5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M0 0 L3.5 -3" stroke="var(--color-tie-red)" stroke-width="1.6" />
			<circle r="1.2" fill="var(--color-ink)" />
			<path d="M-4 -2.5 L-2.6 -1.6 M4 -2.5 L2.6 -1.6" stroke="var(--color-ink)" stroke-width="1" />
		</g>
		<g transform="translate(238 114)">
			<path d="M0 10 V0" stroke="var(--color-ink)" stroke-width="4" />
			<g class="scene-steam">
				<circle r="4" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2" />
			</g>
			<g class="scene-steam" style:animation-delay="-1.6s">
				<circle
					cx="3"
					cy="-2"
					r="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		</g>

		<!-- the storage tank with its hazard band and ladder -->
		<path
			d="M252 132 V98 Q252 88 264 88 H282 Q294 88 294 98 V132 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M252 104 H294" stroke="var(--color-ink)" stroke-width="2" />
		<rect
			x="252"
			y="104"
			width="42"
			height="10"
			fill="url(#{uid}-hazard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M266 90 V132 M276 90 V132 M266 100 H276 M266 110 H276 M266 120 H276 M266 130 H276"
			stroke="var(--color-ink)"
			stroke-width="1.3"
		/>
		<path d="M273 88 V80 H294" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<path d="M273 88 V80 H294" fill="none" stroke="var(--color-khaki)" stroke-width="1.5" />

		<!-- the security camera on its pole, sweeping the yard -->
		<rect
			x="297"
			y="66"
			width="6"
			height="66"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="292"
			y="128"
			width="16"
			height="5"
			rx="1"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<g transform="translate(298 68)">
			<g class="scene-sweep">
				<path
					d="M-4 0 L-88 32 L-88 -32 Z"
					fill="url(#{uid}-beam)"
					stroke="var(--color-explosion-yellow)"
					stroke-width="1"
					opacity="0.5"
				/>
			</g>
			<rect
				x="-18"
				y="-5"
				width="20"
				height="10"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="-14"
				cy="0"
				r="3"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				class="scene-beacon"
				cx="-4"
				cy="0"
				r="1.8"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path d="M2 0 H6" stroke="var(--color-ink)" stroke-width="3" />
		</g>

		<!-- the getaway van waiting by the open gate -->
		<g transform="translate(326 92)">
			<ellipse cx="38" cy="41" rx="38" ry="4" fill="var(--color-ink)" opacity="0.3" />
			<path
				d="M68 26 L102 18 L102 40 L68 32 Z"
				fill="var(--color-explosion-yellow)"
				opacity="0.14"
			/>
			<path
				d="M2 34 V16 Q2 10 9 10 H50 Q60 10 65 18 L70 25 V34 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M2 26 H70" stroke="var(--color-tie-red)" stroke-width="4" />
			<path d="M2 26 H70" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />
			<path
				d="M6 14 H26 V22 H4 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path
				d="M30 14 H44 V22 H30 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path
				d="M48 14 H58 L63 22 H48 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M28 12 V34" stroke="var(--color-ink)" stroke-width="1.5" />
			<circle cx="16" cy="34" r="7" fill="var(--color-ink)" />
			<circle
				cx="16"
				cy="34"
				r="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle cx="56" cy="34" r="7" fill="var(--color-ink)" />
			<circle
				cx="56"
				cy="34"
				r="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				cx="68"
				cy="28"
				r="2.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M66 32 H72" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M14 10 V6" stroke="var(--color-ink)" stroke-width="1.5" />
			<circle cx="14" cy="5" r="1.2" fill="var(--color-tie-red)" />
		</g>

		<!-- a sagging wire from the hall to the pole, sparking where it frays -->
		<path
			d="M166 86 Q233 108 297 68"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			opacity="0.8"
		/>
		<g class="scene-spark" transform="translate(232 92)">
			<circle r="3.5" fill="var(--color-explosion-yellow)" opacity="0.5" />
			<path
				d="M0 -7 V-2 M0 2 V7 M-7 0 H-2 M2 0 H7 M-5 -5 L-1.5 -1.5 M1.5 1.5 L5 5 M5 -5 L1.5 -1.5 M-1.5 1.5 L-5 5"
				stroke="var(--color-explosion-yellow)"
				stroke-width="1.6"
				stroke-linecap="round"
			/>
		</g>

		<!-- the ground: puddles, stains and a manhole -->
		<ellipse cx="210" cy="148" rx="26" ry="3.5" fill="var(--color-flag-blue)" opacity="0.35" />
		<ellipse
			cx="210"
			cy="148"
			rx="26"
			ry="3.5"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.4"
		/>
		<ellipse cx="80" cy="152" rx="12" ry="2" fill="var(--color-ink)" opacity="0.2" />
		<circle cx="240" cy="152" r="5" fill="var(--color-ink)" opacity="0.3" />
		<path d="M236 152 H244 M240 148.5 V155.5" stroke="var(--color-stage)" stroke-width="1" />

		<!-- the chain-link fence across the yard, with its warning sign -->
		<path
			d="M8 133 Q160 126 312 133"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.7"
		/>
		<rect x="8" y="138" width="304" height="20" fill="url(#{uid}-mesh)" />
		<path d="M8 138 H312 M8 158 H312" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(120 146) rotate(-4)">
			<rect
				x="-9"
				y="-9"
				width="18"
				height="18"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
				transform="rotate(45)"
			/>
			<path d="M1 -6 L-3 0 H0 L-1 5 L3 -1 H0 Z" fill="var(--color-ink)" />
		</g>
		{#each POSTS as x (x)}
			<rect
				x={x - 3}
				y="134"
				width="6"
				height="26"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx={x}
				cy="133"
				r="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		{/each}
		<rect
			x="309"
			y="130"
			width="6"
			height="30"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="312"
			cy="129"
			r="3.5"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
	</g>
</svg>

<style>
	.plant-scene {
		display: block;
	}

	.scene-smoke {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-smoke 3.6s ease-out infinite;
	}

	.scene-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-steam 3s ease-out infinite;
	}

	.scene-sweep {
		transform-box: fill-box;
		transform-origin: 100% 50%;
		animation: scene-sweep 7s ease-in-out infinite alternate;
	}

	.scene-beacon {
		animation: scene-blink 1.8s steps(1) infinite;
	}

	.scene-spark {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-spark 2.4s steps(2) infinite;
	}

	@keyframes scene-smoke {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		25% {
			opacity: 0.85;
		}
		100% {
			transform: translateY(-26px) scale(1.5);
			opacity: 0;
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
			transform: translateY(-16px) scale(1.25);
			opacity: 0;
		}
	}

	@keyframes scene-sweep {
		from {
			transform: rotate(-11deg);
		}
		to {
			transform: rotate(12deg);
		}
	}

	@keyframes scene-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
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

	@media (prefers-reduced-motion: reduce) {
		.scene-smoke,
		.scene-steam,
		.scene-sweep,
		.scene-beacon,
		.scene-spark {
			animation: none;
		}
	}
</style>
