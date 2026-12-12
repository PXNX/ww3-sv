<!--
	The Silicon Grove: a forest of silicon pines with circuit-board bark and glowing GPU fruit,
	capacitor mushrooms, a data stream full of drifting bits, the soldering cabin and a moose
	built from heatsinks. Purely decorative: hidden from screen readers, no pointer events, and
	every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** The pines: where they stand, how big, and whether a GPU fruit hangs from them */
	const PINES = [
		{ x: 62, y: 152, s: 1.12, fruit: true, delay: 0 },
		{ x: 118, y: 154, s: 0.78, fruit: false, delay: 0 },
		{ x: 158, y: 152, s: 0.6, fruit: false, delay: 0 },
		{ x: 458, y: 151, s: 0.95, fruit: true, delay: -1.1 }
	];

	/** Capacitor mushrooms on the bank */
	const MUSHROOMS = [
		{ x: 106, y: 160, s: 1, stripe: true },
		{ x: 300, y: 158, s: 0.85, stripe: false },
		{ x: 426, y: 154, s: 0.75, stripe: true }
	];

	/** Fireflies over the clearing */
	const FIREFLIES = [
		{ x: 82, y: 92, delay: 0 },
		{ x: 148, y: 118, delay: -0.7 },
		{ x: 205, y: 72, delay: -1.3 },
		{ x: 252, y: 48, delay: -0.3 },
		{ x: 286, y: 102, delay: -1.8 },
		{ x: 322, y: 128, delay: -1 },
		{ x: 362, y: 62, delay: -2.1 },
		{ x: 430, y: 98, delay: -0.5 }
	];

	/** Data bits drifting in the stream */
	const BITS = [
		{ x: 34, y: 171, bit: '1', delay: 0 },
		{ x: 92, y: 176, bit: '0', delay: -1.2 },
		{ x: 152, y: 170, bit: '1', delay: -2.4 },
		{ x: 214, y: 177, bit: '0', delay: -0.6 },
		{ x: 268, y: 171, bit: '1', delay: -1.8 },
		{ x: 330, y: 178, bit: '0', delay: -3 },
		{ x: 392, y: 171, bit: '1', delay: -0.9 },
		{ x: 444, y: 176, bit: '0', delay: -2.1 }
	];
</script>

<svg
	class="grove-silicon-scene {className}"
	viewBox="0 0 480 190"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-grass" width="22" height="10" patternUnits="userSpaceOnUse">
			<path
				d="M2 10 Q4 5 7 10 M12 10 Q14 4 17 10"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.18"
			/>
		</pattern>
	</defs>

	<!-- the warm paper sky and the sun -->
	<rect width="480" height="190" fill="var(--color-paper)" />
	<circle
		cx="398"
		cy="36"
		r="21"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<circle cx="398" cy="36" r="13" fill="var(--color-mustard)" opacity="0.45" />
	<g stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round">
		<path d="M398 7 V1 M398 71 V65 M369 36 H363 M433 36 H427" opacity="0.5" />
	</g>

	<!-- two paper clouds -->
	<g fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2">
		<path d="M72 44 q4 -12 16 -8 q6 -10 18 -3 q12 -2 12 9 q0 8 -10 8 H80 q-12 0 -8 -6 Z" />
		<path d="M286 30 q4 -10 14 -7 q5 -8 15 -2 q10 -1 10 8 q0 6 -8 6 H294 q-10 0 -8 -5 Z" />
	</g>

	<!-- the far hills -->
	<path
		d="M0 124 Q70 92 150 118 Q220 90 300 116 Q380 88 480 120 V190 H0 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path
		d="M0 138 Q90 116 180 134 Q270 112 360 132 Q420 118 480 134 V190 H0 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<rect y="146" width="480" height="44" fill="url(#{uid}-grass)" />

	<!-- the data stream winding through the clearing -->
	<path
		d="M0 166 C60 158 110 176 170 168 C230 160 260 178 320 170 C380 162 420 176 480 166 L480 184 C420 192 380 178 320 186 C260 194 230 176 170 184 C110 192 60 174 0 182 Z"
		fill="var(--color-flag-blue)"
		opacity="0.55"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
	<path
		d="M8 171 C70 164 120 180 180 172 C240 164 270 181 330 173 C390 165 430 178 472 170"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.6"
	/>
	{#each BITS as entry (entry.x)}
		<text
			class="scene-bit"
			style:animation-delay="{entry.delay}s"
			x={entry.x}
			y={entry.y}
			text-anchor="middle"
			font-size="10"
			font-weight="700"
			font-family="ui-monospace, monospace"
			fill="var(--color-paper)"
			opacity="0.85">{entry.bit}</text
		>
	{/each}

	<!-- the cabin: log walls, a warm soldering window and a puffing chimney -->
	<g transform="translate(372 116)">
		<ellipse cx="0" cy="16" rx="46" ry="8" fill="var(--color-ink)" opacity="0.16" />
		<rect
			x="-36"
			y="-18"
			width="72"
			height="34"
			rx="3"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.8"
		/>
		<g stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4">
			<path d="M-35 -11 H35 M-35 -4 H35 M-35 3 H35 M-35 10 H35" />
		</g>
		<path
			d="M-45 -18 L0 -47 L45 -18 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.8"
			stroke-linejoin="round"
		/>
		<path
			d="M-38 -21 L0 -43"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2"
			opacity="0.35"
		/>
		<rect
			x="17"
			y="-50"
			width="11"
			height="20"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<g class="scene-smoke">
			<circle
				cx="23"
				cy="-58"
				r="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<circle
				class="scene-smoke"
				style:animation-delay="-1.4s"
				cx="28"
				cy="-66"
				r="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
		<!-- the window over the soldering bench -->
		<rect
			x="-25"
			y="-11"
			width="25"
			height="18"
			rx="2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<g class="scene-glow">
			<ellipse cx="-12" cy="-2" rx="22" ry="14" fill="var(--color-explosion-yellow)" opacity="0.3"
			></ellipse>
		</g>
		<path
			d="M-24 1 H-1 M-18 1 V5 M-6 1 V5"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			fill="none"
		/>
		<path d="M-16 -1 L-10 -5" stroke="var(--color-paper)" stroke-width="1.6" />
		<circle cx="-17" cy="0" r="2" fill="var(--color-tie-red)" />
		<circle cx="-9.5" cy="-5.5" r="1.4" fill="var(--color-explosion-yellow)" />
		<!-- the door -->
		<rect
			x="8"
			y="-8"
			width="17"
			height="24"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<circle cx="21" cy="5" r="1.4" fill="var(--color-explosion-yellow)" />
		<!-- the porch bench with the soldering iron -->
		<rect
			x="-62"
			y="8"
			width="38"
			height="6"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-58 14 V20 M-28 14 V20" stroke="var(--color-ink)" stroke-width="2" fill="none" />
		<path d="M-52 8 L-48 -4 L-44 -9" fill="none" stroke="var(--color-ink)" stroke-width="2.4" />
		<g class="scene-tip">
			<circle cx="-43" cy="-10" r="3.2" fill="var(--color-explosion-yellow)" />
			<circle cx="-43" cy="-10" r="6.5" fill="var(--color-explosion-yellow)" opacity="0.25" />
		</g>
		<circle
			cx="-36"
			cy="5"
			r="4"
			fill="var(--color-sky)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
	</g>

	<!-- the silicon pines -->
	{#each PINES as pine (pine.x)}
		<g transform="translate({pine.x} {pine.y}) scale({pine.s})">
			<ellipse cx="0" cy="4" rx="18" ry="4" fill="var(--color-ink)" opacity="0.16" />
			<!-- the trunk with its copper traces -->
			<rect
				x="-6"
				y="-24"
				width="12"
				height="28"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
			/>
			<path
				d="M-3 -20 V-2 M-3 -12 H3 M3 -16 V-6"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.1"
				opacity="0.6"
			/>
			<circle
				cx="-3"
				cy="-20"
				r="1.4"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
			/>
			<circle
				cx="3"
				cy="-6"
				r="1.4"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
			/>
			<!-- three needle layers -->
			<path
				d="M0 -84 L26 -47 L-26 -47 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<path d="M0 -84 L26 -47 H0 Z" fill="var(--color-ink)" opacity="0.12" />
			<path
				d="M0 -73 L31 -31 L-31 -31 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<path d="M0 -73 L31 -31 H0 Z" fill="var(--color-ink)" opacity="0.12" />
			<path
				d="M0 -62 L37 -14 L-37 -14 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<path d="M0 -62 L37 -14 H0 Z" fill="var(--color-ink)" opacity="0.12" />
			<!-- the board traces running through the needles -->
			<g
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1"
				opacity="0.5"
				stroke-linecap="round"
			>
				<path d="M0 -78 V-55 M0 -70 H10 M0 -64 H-8" />
				<path d="M0 -66 V-40 M0 -60 H14 M0 -52 H-12" />
				<path d="M0 -55 V-24 M0 -48 H18 M0 -38 H-16" />
			</g>
			<g fill="var(--color-explosion-yellow)" stroke="var(--color-ink)" stroke-width="0.6">
				<circle cx="10" cy="-70" r="1.3" />
				<circle cx="-8" cy="-64" r="1.3" />
				<circle cx="14" cy="-60" r="1.3" />
				<circle cx="-12" cy="-52" r="1.3" />
				<circle cx="18" cy="-48" r="1.3" />
			</g>
			<!-- the GPU fruit -->
			{#if pine.fruit}
				<g transform="translate(16 -30)">
					<g class="scene-fruit" style:animation-delay="{pine.delay}s">
						<path
							d="M-10 -14 Q-5 -8 -1 -5"
							fill="none"
							stroke="var(--color-ink)"
							stroke-width="1.5"
						/>
						<circle cx="0" cy="0" r="12" fill="var(--color-flag-blue)" opacity="0.22" />
						<rect
							x="-10"
							y="-6"
							width="20"
							height="11"
							rx="2"
							fill="var(--color-banner-slate)"
							stroke="var(--color-ink)"
							stroke-width="1.8"
						/>
						<circle
							cx="-4"
							cy="-1"
							r="3"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="1"
						/>
						<path d="M-4 -4 V2 M-7 -1 H-1" stroke="var(--color-ink)" stroke-width="0.8" />
						<path d="M2 -1 H7" stroke="var(--color-ink)" stroke-width="1.2" />
						<rect
							x="-7"
							y="5"
							width="14"
							height="3"
							fill="var(--color-explosion-yellow)"
							stroke="var(--color-ink)"
							stroke-width="0.8"
						/>
					</g>
				</g>
			{/if}
		</g>
	{/each}

	<!-- capacitor mushrooms -->
	{#each MUSHROOMS as mushroom (mushroom.x)}
		<g transform="translate({mushroom.x} {mushroom.y}) scale({mushroom.s})">
			<path
				d="M-3 7 L-4 13 M3 7 L4 13"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<rect
				x="-7"
				y="-7"
				width="14"
				height="14"
				rx="3"
				fill={mushroom.stripe ? 'var(--color-banner-slate)' : 'var(--color-khaki)'}
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#if mushroom.stripe}
				<rect x="-7" y="-1" width="5" height="7" fill="var(--color-sand)" />
				<path d="M-5.5 1.5 H-2.5 M-5.5 4 H-2.5" stroke="var(--color-ink)" stroke-width="0.8" />
			{/if}
			<ellipse
				cx="0"
				cy="-7"
				rx="8"
				ry="3.5"
				fill="var(--color-sky)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M-3 -7 H3 M0 -9 V-5" stroke="var(--color-ink)" stroke-width="1" />
		</g>
	{/each}

	<!-- the moose built from heatsinks, drinking at the stream -->
	<g transform="translate(238 156)">
		<g class="scene-moose">
			<ellipse cx="0" cy="16" rx="26" ry="5" fill="var(--color-ink)" opacity="0.16" />
			<path
				d="M-14 0 V13 M-8 0 V14 M9 0 V13 M15 0 V14"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			<rect
				x="-22"
				y="-14"
				width="44"
				height="16"
				rx="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
			/>
			<g stroke="var(--color-ink)" stroke-width="1" opacity="0.45">
				<path
					d="M-17 -11 V-1 M-12 -11 V-1 M-7 -11 V-1 M-2 -11 V-1 M3 -11 V-1 M8 -11 V-1 M13 -11 V-1"
				/>
			</g>
			<rect
				x="-4"
				y="-10"
				width="12"
				height="7"
				rx="1.5"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<circle cx="-1" cy="-6.5" r="2" fill="var(--color-flag-blue)" />
			<g transform="translate(24 -13)">
				<rect
					x="-7"
					y="-8"
					width="15"
					height="13"
					rx="3"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2.2"
				/>
				<rect
					x="6"
					y="-3"
					width="10"
					height="7"
					rx="2"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle cx="2" cy="-4" r="1.4" fill="var(--color-ink)" />
				<path
					d="M-3 -8 Q-8 -18 -16 -18 M1 -8 Q6 -20 14 -20"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<g>
					<circle
						cx="-16"
						cy="-18"
						r="4.5"
						fill="var(--color-sand)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<path d="M-19 -18 H-13 M-16 -21 V-15" stroke="var(--color-ink)" stroke-width="1" />
				</g>
				<g>
					<circle
						cx="14"
						cy="-20"
						r="4.5"
						fill="var(--color-sand)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<path d="M11 -20 H17 M14 -23 V-17" stroke="var(--color-ink)" stroke-width="1" />
				</g>
			</g>
		</g>
	</g>

	<!-- fireflies -->
	{#each FIREFLIES as fly (fly.x)}
		<g class="scene-firefly" style:animation-delay="{fly.delay}s">
			<circle cx={fly.x} cy={fly.y} r="6" fill="var(--color-explosion-yellow)" opacity="0.25" />
			<circle
				cx={fly.x}
				cy={fly.y}
				r="1.8"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.7"
			/>
		</g>
	{/each}

	<!-- foreground grass -->
	<g fill="none" stroke="var(--color-ink)" stroke-width="1.6" stroke-linecap="round" opacity="0.5">
		<path d="M18 188 Q20 178 24 174 M26 188 Q28 180 32 176" />
		<path d="M202 188 Q204 180 208 176 M210 188 Q212 181 216 178" />
		<path d="M406 188 Q408 179 412 175 M414 188 Q416 181 420 177" />
	</g>
</svg>

<style>
	.grove-silicon-scene {
		display: block;
		/* Never squashed by a scrolling flex panel around it */
		flex: none;
	}

	.scene-fruit {
		transform-box: fill-box;
		transform-origin: top center;
		animation: fruit-sway 5.2s ease-in-out infinite alternate;
	}

	.scene-firefly {
		transform-box: fill-box;
		transform-origin: center;
		animation: firefly-blink 3.4s ease-in-out infinite;
	}

	.scene-bit {
		animation: bit-drift 6s ease-in-out infinite alternate;
	}

	.scene-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: smoke-puff 3.6s ease-out infinite;
	}

	.scene-glow {
		animation: window-glow 2.8s ease-in-out infinite alternate;
	}

	.scene-tip {
		animation: tip-glow 1.6s ease-in-out infinite alternate;
	}

	.scene-moose {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: moose-bob 4s ease-in-out infinite;
	}

	@keyframes fruit-sway {
		from {
			transform: rotate(-3deg);
		}
		to {
			transform: rotate(3deg);
		}
	}

	@keyframes firefly-blink {
		0%,
		100% {
			opacity: 0.25;
			transform: scale(0.8);
		}
		50% {
			opacity: 1;
			transform: scale(1.1);
		}
	}

	@keyframes bit-drift {
		from {
			transform: translateX(-3px);
			opacity: 0.4;
		}
		to {
			transform: translateX(4px);
			opacity: 0.95;
		}
	}

	@keyframes smoke-puff {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		30% {
			opacity: 0.7;
		}
		100% {
			transform: translateY(-12px) scale(1.2);
			opacity: 0;
		}
	}

	@keyframes window-glow {
		from {
			opacity: 0.5;
		}
		to {
			opacity: 0.95;
		}
	}

	@keyframes tip-glow {
		from {
			opacity: 0.6;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes moose-bob {
		50% {
			transform: translateY(-2px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-fruit,
		.scene-firefly,
		.scene-bit,
		.scene-smoke,
		.scene-glow,
		.scene-tip,
		.scene-moose {
			animation: none;
		}
	}
</style>
