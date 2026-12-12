<!--
	The Petrobras offshore scene: a semi-submersible rig on the Atlantic with its derrick,
	helipad, flare boom and crane, a supply boat working the swell below, gulls over the water and
	the Rio shoreline far off (Sugarloaf, Corcovado and the city blocks). Purely decorative art
	for the start card, hidden from screen readers; every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	// Hard-hat workers on the deck, each a head and a hi-vis vest
	const crew = [
		{ x: 148, vest: 'var(--color-explosion-yellow)' },
		{ x: 322, vest: 'var(--color-tie-red)' }
	];
</script>

<svg
	class="pointer-events-none block w-full {className}"
	viewBox="0 0 420 210"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="206" rx="10" />
		</clipPath>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-paper)" />
			<stop offset="62%" stop-color="var(--color-sand)" />
			<stop offset="100%" stop-color="var(--color-mustard)" stop-opacity="0.45" />
		</linearGradient>
		<linearGradient id="{uid}-sea" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-flag-blue)" stop-opacity="0.5" />
			<stop offset="55%" stop-color="var(--color-flag-blue)" stop-opacity="0.72" />
			<stop offset="100%" stop-color="var(--color-banner-slate)" stop-opacity="0.85" />
		</linearGradient>
		<radialGradient id="{uid}-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.55" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
		<pattern id="{uid}-hatch" width="8" height="8" patternUnits="userSpaceOnUse">
			<rect width="8" height="8" fill="var(--color-mustard)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="2.5" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the Atlantic sky, the sun and a couple of fat sticker clouds -->
		<rect width="420" height="210" fill="url(#{uid}-sky)" />
		<circle cx="340" cy="40" r="30" fill="url(#{uid}-glow)" />
		<g class="scene-sun">
			<circle
				cx="340"
				cy="40"
				r="15"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			{#each [-150, -120, -90, -60, -30, 0, 30] as angle (angle)}
				<line
					x1={340 + Math.cos((angle * Math.PI) / 180) * 21}
					y1={40 + Math.sin((angle * Math.PI) / 180) * 21}
					x2={340 + Math.cos((angle * Math.PI) / 180) * 27}
					y2={40 + Math.sin((angle * Math.PI) / 180) * 27}
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linecap="round"
					opacity="0.55"
				/>
			{/each}
		</g>

		<g transform="translate(66 34)">
			<path
				d="M-30 10 Q-36 0 -24 -3 Q-24 -13 -12 -11 Q-6 -19 4 -12 Q14 -14 14 -3 Q24 -1 20 8 Q10 12 -30 10 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>
		<g transform="translate(262 24) scale(0.8)">
			<path
				d="M-26 9 Q-32 0 -21 -2 Q-21 -11 -10 -9 Q-5 -16 4 -10 Q12 -12 12 -2 Q21 0 17 7 Q8 11 -26 9 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>

		<!-- gulls hanging over the water -->
		{#each [{ x: 112, y: 75, s: 1, d: 0 }, { x: 150, y: 62, s: 0.8, d: -1.6 }, { x: 294, y: 78, s: 0.9, d: -3.1 }] as gull (gull.x)}
			<g
				class="scene-gull"
				transform="translate({gull.x} {gull.y}) scale({gull.s})"
				style:animation-delay="{gull.d}s"
			>
				<path
					d="M-10 0 Q-5 -6 0 0 Q5 -6 10 0"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linecap="round"
				/>
			</g>
		{/each}

		<!-- the Rio shoreline far off: Sugarloaf, the city and Christ on Corcovado -->
		<g opacity="0.7">
			<path
				d="M0 128 Q8 128 14 116 Q20 100 34 98 Q48 98 54 114 Q60 126 70 128 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M60 128 Q68 126 72 118 Q78 106 86 108 Q94 110 96 128 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<line
				x1="36"
				y1="100"
				x2="80"
				y2="110"
				stroke="var(--color-ink)"
				stroke-width="1"
				stroke-dasharray="2 2"
			/>
			{#each [[92, 10], [104, 14], [116, 8], [128, 16], [140, 11], [152, 7], [164, 13], [176, 9], [188, 15], [200, 8], [212, 12], [224, 6], [236, 14], [248, 10]] as [x, h] (x)}
				<rect
					{x}
					y={128 - h}
					width="9"
					height={h}
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
				<rect
					x={x + 2}
					y={131 - h}
					width="2"
					height="2"
					fill="var(--color-explosion-yellow)"
					opacity="0.8"
				/>
			{/each}
			<path
				d="M336 128 Q348 118 358 112 Q370 106 382 112 Q394 118 404 128 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<g transform="translate(370 106)">
				<path d="M0 0 V-14" stroke="var(--color-paper)" stroke-width="2" />
				<path d="M-5 -10 H5" stroke="var(--color-paper)" stroke-width="2" />
				<circle cx="0" cy="-15" r="1.8" fill="var(--color-paper)" />
				<path d="M-2 -6 Q0 -8 2 -6" fill="none" stroke="var(--color-paper)" stroke-width="1.5" />
			</g>
			{#each [[318, 8], [326, 5], [410, 7]] as [x, h] (x)}
				<rect {x} y={128 - h} width="7" height={h} fill="var(--color-banner-slate)" opacity="0.8" />
			{/each}
		</g>

		<!-- the Atlantic -->
		<rect y="128" width="420" height="82" fill="url(#{uid}-sea)" />
		<line
			x1="0"
			y1="128"
			x2="420"
			y2="128"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			opacity="0.5"
		/>
		<g
			class="scene-swell"
			stroke="var(--color-paper)"
			stroke-width="1.6"
			fill="none"
			opacity="0.45"
		>
			<path d="M-10 142 Q6 137 22 142 T54 142 T86 142 T118 142 T150 142 T182 142" />
			<path d="M60 156 Q76 151 92 156 T124 156 T156 156 T188 156 T220 156 T252 156" />
			<path d="M-20 170 Q-4 165 12 170 T44 170 T76 170 T108 170 T140 170 T172 170" />
			<path d="M180 184 Q196 179 212 184 T244 184 T276 184 T308 184 T340 184 T372 184" />
		</g>

		<!-- the rig: pontoons and columns under the deck -->
		<g>
			<g stroke="var(--color-ink)" stroke-width="2.5">
				{#each [132, 172, 250, 290] as x (x)}
					<rect {x} y="122" width="10" height="34" fill="var(--color-paper)" stroke-width="2.5" />
				{/each}
				<rect x="122" y="150" width="70" height="13" rx="5" fill="var(--color-banner-slate)" />
				<rect x="238" y="150" width="70" height="13" rx="5" fill="var(--color-banner-slate)" />
				<path
					d="M137 126 L167 146 M167 126 L137 146 M255 126 L285 146 M285 126 L255 146"
					stroke-width="1.8"
					opacity="0.75"
				/>
			</g>
			<rect x="128" y="153" width="58" height="4" fill="url(#{uid}-hatch)" opacity="0.9" />
			<rect x="244" y="153" width="58" height="4" fill="url(#{uid}-hatch)" opacity="0.9" />
		</g>

		<!-- the deck slab and its underside -->
		<rect
			x="96"
			y="104"
			width="244"
			height="16"
			rx="3"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<rect
			x="102"
			y="120"
			width="232"
			height="7"
			rx="2.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M102 116 H334" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />

		<!-- the derrick and its travelling block -->
		<g>
			<path
				d="M184 104 L196 34 M216 104 L204 34"
				stroke="var(--color-ink)"
				stroke-width="3"
				fill="none"
			/>
			<path
				d="M188 96 L212 90 M186 86 L210 78 M192 68 L206 62 M190 54 L208 48 M196 40 L204 36"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				opacity="0.8"
			/>
			<path d="M184 104 L216 104" stroke="var(--color-ink)" stroke-width="3" />
			<rect
				x="193"
				y="27"
				width="14"
				height="7"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="200"
				cy="34"
				r="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<line x1="200" y1="37" x2="200" y2="72" stroke="var(--color-ink)" stroke-width="1.2" />
			<rect
				x="195"
				y="72"
				width="10"
				height="6"
				rx="1.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				class="scene-beacon"
				cx="200"
				cy="24"
				r="2.4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>

		<!-- the flare boom and its flame -->
		<g>
			<path
				d="M100 102 L48 62 M96 96 L44 56"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				fill="none"
			/>
			<path
				d="M96 99 L52 63 M92 92 L54 74 M82 82 L72 78 M76 72 L66 68"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.7"
			/>
			<g transform="translate(44 54)">
				<g class="scene-flare">
					<path
						d="M0 2 Q-8 -8 -2 -18 Q0 -12 3 -16 Q8 -6 0 2 Z"
						fill="var(--color-explosion-yellow)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<path
						d="M0 0 Q-4 -7 0 -12 Q4 -6 0 0 Z"
						fill="var(--color-tie-red)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
				</g>
				<g
					class="scene-smoke"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				>
					<circle cx="4" cy="-24" r="4" opacity="0.8" />
					<circle cx="10" cy="-34" r="3" opacity="0.6" />
					<circle cx="4" cy="-43" r="2.4" opacity="0.4" />
				</g>
			</g>
		</g>

		<!-- the accommodation block, its radar and a row of lit windows -->
		<g>
			<rect
				x="220"
				y="84"
				width="32"
				height="20"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M220 90 H252 M220 96 H252"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.6"
			/>
			{#each [224, 231, 238, 245] as x (x)}
				<rect
					{x}
					y="86"
					width="4"
					height="3"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
				<rect
					{x}
					y="92"
					width="4"
					height="3"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
			{/each}
			<rect x="234" y="99" width="5" height="5" fill="var(--color-ink)" />
			<line x1="236" y1="84" x2="236" y2="72" stroke="var(--color-ink)" stroke-width="2" />
			<g transform="translate(236 72)">
				<g class="scene-radar">
					<path d="M-7 0 Q0 -7 7 0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
					<line x1="0" y1="0" x2="0" y2="-6" stroke="var(--color-ink)" stroke-width="1.5" />
					<circle cx="0" cy="0" r="1.5" fill="var(--color-tie-red)" />
				</g>
			</g>
		</g>

		<!-- the helipad with its painted H -->
		<g>
			<circle
				cx="292"
				cy="100"
				r="17"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<circle
				cx="292"
				cy="100"
				r="12"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-dasharray="3 2"
			/>
			<path
				d="M286 93 V107 M298 93 V107 M286 100 H298"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linecap="round"
			/>
			<circle
				class="scene-beacon"
				cx="292"
				cy="82"
				r="2.2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>

		<!-- the crane, boom out over the water with a hook and a crate -->
		<g>
			<rect
				x="308"
				y="86"
				width="8"
				height="18"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M312 86 L346 58" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M312 88 L344 62" stroke="var(--color-mustard)" stroke-width="1.5" />
			<path d="M312 86 L312 62 L346 58" fill="none" stroke="var(--color-ink)" stroke-width="1.2" />
			<line x1="346" y1="58" x2="346" y2="74" stroke="var(--color-ink)" stroke-width="1.2" />
			<path d="M342 74 H350" stroke="var(--color-ink)" stroke-width="1.5" />
			<rect
				x="338"
				y="76"
				width="16"
				height="10"
				rx="1"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M341 79 H351 M341 82 H351"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.6"
			/>
			<rect x="306" y="100" width="12" height="4" fill="var(--color-ink)" />
		</g>

		<!-- deck clutter: containers, pipes, a lifeboat and the crew -->
		<g>
			<rect
				x="160"
				y="95"
				width="14"
				height="9"
				rx="1"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M164 95 V104 M170 95 V104"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.5"
			/>
			<rect
				x="330"
				y="94"
				width="10"
				height="10"
				rx="1"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M118 112 H156 M258 112 H282"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linecap="round"
			/>
			<path
				d="M118 112 H156 M258 112 H282"
				stroke="var(--color-mustard)"
				stroke-width="1.4"
				stroke-linecap="round"
			/>
			<g transform="translate(108 104)">
				<ellipse
					cx="0"
					cy="0"
					rx="7"
					ry="3.5"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path d="M-7 0 H7" stroke="var(--color-ink)" stroke-width="1" />
			</g>
			{#each crew as member (member.x)}
				<g transform="translate({member.x} 104)">
					<circle
						cx="0"
						cy="-8"
						r="3"
						fill="var(--color-skin)"
						stroke="var(--color-ink)"
						stroke-width="1.3"
					/>
					<path
						d="M-3 -10 Q0 -13 3 -10"
						fill="var(--color-explosion-yellow)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
					<path
						d="M-3 -4 Q0 -6 3 -4 L3 0 H-3 Z"
						fill={member.vest}
						stroke="var(--color-ink)"
						stroke-width="1.2"
					/>
				</g>
			{/each}
			<!-- the railing along the deck edge -->
			{#each Array.from({ length: 19 }, (_, index) => 102 + index * 13) as x (x)}
				<line x1={x} y1="98" x2={x} y2="104" stroke="var(--color-ink)" stroke-width="1.2" />
			{/each}
			<line x1="102" y1="98" x2="334" y2="98" stroke="var(--color-ink)" stroke-width="1.5" />
		</g>

		<!-- the supply boat working the swell -->
		<g class="scene-boat" transform="translate(70 178)">
			<path
				d="M-40 0 Q-44 10 -30 14 H28 Q42 10 38 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M-40 0 H38" stroke="var(--color-ink)" stroke-width="2.5" />
			<rect
				x="-8"
				y="-16"
				width="26"
				height="16"
				rx="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-3"
				y="-12"
				width="5"
				height="4"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<rect
				x="5"
				y="-12"
				width="5"
				height="4"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<path d="M-3 -4 H13" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
			<rect
				x="20"
				y="-8"
				width="8"
				height="8"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="-34"
				y="-8"
				width="9"
				height="8"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<line x1="-8" y1="-16" x2="-8" y2="-24" stroke="var(--color-ink)" stroke-width="1.5" />
			<path
				d="M-8 -24 L2 -20 L-8 -18"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path
				d="M-46 8 Q-54 4 -60 8 M42 6 Q50 2 56 6"
				stroke="var(--color-paper)"
				stroke-width="2"
				fill="none"
				opacity="0.7"
			/>
		</g>

		<!-- foreground swell and foam -->
		<g class="scene-wave">
			<path
				d="M-20 192 Q0 184 20 192 T60 192 T100 192 T140 192 T180 192 T220 192 T260 192 T300 192 T340 192 T380 192 T420 192 T460 192"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2"
				opacity="0.45"
			/>
			<path
				d="M-20 192 Q0 184 20 192 T60 192 T100 192 T140 192 T180 192 T220 192 T260 192 T300 192 T340 192 T380 192 T420 192 T460 192"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.2"
				opacity="0.7"
				transform="translate(0 3)"
			/>
			<path
				d="M-10 203 Q8 197 26 203 T62 203 T98 203 T134 203 T170 203 T206 203 T242 203 T278 203 T314 203 T350 203 T386 203 T422 203"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				opacity="0.35"
			/>
			{#each [24, 72, 124, 186, 238, 296, 352, 402] as x (x)}
				<path
					d="M{x} 186 Q{x + 6} 182 {x + 12} 186"
					fill="none"
					stroke="var(--color-paper)"
					stroke-width="1.6"
					opacity="0.8"
				/>
			{/each}
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="207"
			rx="10.5"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.scene-gull {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-gull 6.5s ease-in-out infinite alternate;
	}

	.scene-swell {
		animation: scene-swell 9s ease-in-out infinite alternate;
	}

	.scene-wave {
		animation: scene-wave 11s linear infinite alternate;
	}

	.scene-flare {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-flare 1.1s ease-in-out infinite;
	}

	.scene-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: scene-smoke 3.4s ease-out infinite;
	}

	.scene-radar {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-radar 2.6s linear infinite;
	}

	.scene-beacon {
		animation: scene-beacon 1.4s steps(1) infinite;
	}

	.scene-boat {
		transform-box: fill-box;
		transform-origin: center;
		animation: scene-boat 4.2s ease-in-out infinite alternate;
	}

	@keyframes scene-gull {
		from {
			translate: -4px 2px;
		}
		to {
			translate: 6px -3px;
		}
	}

	@keyframes scene-swell {
		from {
			translate: -6px 0;
		}
		to {
			translate: 6px 1px;
		}
	}

	@keyframes scene-wave {
		from {
			translate: -8px 0;
		}
		to {
			translate: 8px 0;
		}
	}

	@keyframes scene-flare {
		0%,
		100% {
			transform: scaleY(1) scaleX(1);
		}
		40% {
			transform: scaleY(1.18) scaleX(0.92);
		}
		70% {
			transform: scaleY(0.92) scaleX(1.08);
		}
	}

	@keyframes scene-smoke {
		0% {
			transform: translateY(4px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-10px) scale(1.15);
			opacity: 0;
		}
	}

	@keyframes scene-radar {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes scene-beacon {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@keyframes scene-boat {
		from {
			rotate: -1.2deg;
			translate: 0 2px;
		}
		to {
			rotate: 1.2deg;
			translate: 0 -2px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-gull,
		.scene-swell,
		.scene-wave,
		.scene-flare,
		.scene-smoke,
		.scene-radar,
		.scene-beacon,
		.scene-boat {
			animation: none;
		}
	}
</style>
