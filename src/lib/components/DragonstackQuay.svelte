<!--
	The quay in front of the ship: the painted stone face with its safety line, bollards and lamps,
	mooring ropes running up to the ship, a bright container yard on the left and the little
	customs office on the right, with a gull perched on the tallest stack. Purely decorative:
	hidden from screen readers, and the lamp flicker stops under reduced motion.
-->
<script lang="ts">
	import {
		BOLLARDS,
		QUAY_LIGHTS,
		WATER_BOTTOM,
		WINDOW_TONES
	} from '#lib/game/dragonstack/scene.js';

	let { class: className = '', reduced = false }: { class?: string; reduced?: boolean } = $props();

	const uid = $props.id();

	/** Shipping-line liveries for the yard containers */
	const LIVERY = ['#d9564a', '#e8b33c', '#3f7fae', '#4f9a63', '#c9c08d', '#c9752f', '#8a5a9e'];
	const YARD_H = 2.5;
	/** Left yard, two stacks of containers waiting for the crane; level 1 sits on the quay */
	const YARD = [
		{ x: 14.6, w: 5.9, tone: 2, level: 4 },
		{ x: 14.6, w: 5.9, tone: 0, level: 3 },
		{ x: 14.6, w: 5.9, tone: 4, level: 2 },
		{ x: 14.6, w: 5.9, tone: 1, level: 1 },
		{ x: 21, w: 5.2, tone: 5, level: 2 },
		{ x: 21, w: 5.2, tone: 3, level: 1 }
	];
	const yardY = (level: number) => WATER_BOTTOM - YARD_H * level;
</script>

<g class="quay {className}" class:reduced aria-hidden="true" focusable="false">
	<defs>
		<linearGradient id="{uid}-face" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#8a8168" />
			<stop offset="1" stop-color="#4c483d" />
		</linearGradient>
	</defs>

	<!-- the quay face -->
	<rect x="0" y={WATER_BOTTOM} width="100" height={120 - WATER_BOTTOM} fill="url(#{uid}-face)" />
	<line x1="0" y1={WATER_BOTTOM} x2="100" y2={WATER_BOTTOM} stroke="#111111" stroke-width="0.7" />
	<rect x="0" y={WATER_BOTTOM} width="100" height="1" fill="#b0a482" />
	<line
		x1="0"
		y1={WATER_BOTTOM + 1.8}
		x2="100"
		y2={WATER_BOTTOM + 1.8}
		stroke="#111111"
		stroke-width="0.2"
		opacity="0.3"
	/>
	<line
		x1="0"
		y1={WATER_BOTTOM + 2.4}
		x2="100"
		y2={WATER_BOTTOM + 2.4}
		stroke="#f5c83a"
		stroke-width="0.45"
		stroke-dasharray="2.4 1.6"
		opacity="0.75"
	/>
	{#each [10, 25, 40, 55, 70, 85] as x, i (i)}
		<line
			x1={x}
			y1={WATER_BOTTOM + 2.8}
			x2={x - 2}
			y2="120"
			stroke="#111111"
			stroke-width="0.2"
			opacity="0.18"
		/>
	{/each}
	<line
		x1="0"
		y1={WATER_BOTTOM + 5.4}
		x2="100"
		y2={WATER_BOTTOM + 5.4}
		stroke="#111111"
		stroke-width="0.18"
		opacity="0.2"
	/>
	<!-- rust streaks and a service ladder down the face -->
	{#each [8, 31, 62, 91] as x, i (i)}
		<rect
			{x}
			y={WATER_BOTTOM + 1.2}
			width={0.5 + (i % 2) * 0.4}
			height={3 + (i % 3)}
			fill="#6d5a3e"
			opacity="0.25"
		/>
	{/each}
	<g stroke="#232733" stroke-width="0.3" opacity="0.7">
		<line x1="44" y1={WATER_BOTTOM + 1.4} x2="44" y2="119" />
		<line x1="46" y1={WATER_BOTTOM + 1.4} x2="46" y2="119" />
		{#each [2.6, 4.2, 5.8] as dy (dy)}
			<line x1="44" y1={WATER_BOTTOM + dy} x2="46" y2={WATER_BOTTOM + dy} />
		{/each}
	</g>

	<!-- the mooring ropes running up to the ship -->
	<g fill="none" stroke="#0d1220" stroke-width="0.22" opacity="0.65">
		<path d="M21 111.4 Q18 104 12 97" />
		<path d="M36 111.4 Q33 105 27 99" />
		<path d="M64 111.4 Q67 105 73 99" />
		<path d="M79 111.4 Q82 104 88 97" />
	</g>

	<!-- bollards along the edge -->
	{#each BOLLARDS as x, i (i)}
		<g transform="translate({x} {WATER_BOTTOM})">
			<rect
				x="-1.1"
				y="-1.2"
				width="2.2"
				height="1.5"
				rx="0.5"
				fill="#232733"
				stroke="#111111"
				stroke-width="0.25"
			/>
			<rect x="-1.5" y="0.2" width="3" height="0.5" fill="#232733" />
		</g>
	{/each}

	<!-- quay lamps and their warm pools -->
	{#each QUAY_LIGHTS as light, i (i)}
		<circle
			cx={light.x}
			cy={WATER_BOTTOM - 0.8}
			r={light.r * 3.2}
			fill={WINDOW_TONES[light.tone]}
			opacity="0.14"
		/>
		<circle
			cx={light.x}
			cy={WATER_BOTTOM - 0.8}
			r={light.r}
			fill={WINDOW_TONES[light.tone]}
			class="lamp"
		/>
	{/each}
	{#each [3.5, 96.5] as x (x)}
		<g transform="translate({x} {WATER_BOTTOM})">
			<line x1="0" y1="0" x2="0" y2="-6.4" stroke="#111111" stroke-width="0.45" />
			<line x1="0" y1="-6.4" x2="2.6" y2="-6.4" stroke="#111111" stroke-width="0.4" />
			<path
				d="M1.5 -6.4 L3.6 -6.4 L3.2 -5.5 L1.9 -5.5 Z"
				fill="#232733"
				stroke="#111111"
				stroke-width="0.25"
			/>
			<circle cx="2.6" cy="-5.9" r="1.4" fill="#ffd27a" opacity="0.16" />
			<circle cx="2.6" cy="-5.9" r="0.45" fill="#ffd27a" class="lamp" />
		</g>
	{/each}

	<!-- the container yard on the left, leaning like a paper sticker -->
	<g transform="rotate(-1.4 17.5 {WATER_BOTTOM})">
		{#each YARD as box, i (i)}
			{@const y = yardY(box.level)}
			<g>
				<rect
					x={box.x + 0.35}
					y={y + 0.35}
					width={box.w}
					height={YARD_H}
					rx="0.2"
					fill="#0b0f1e"
					opacity="0.4"
				/>
				<rect
					x={box.x}
					{y}
					width={box.w}
					height={YARD_H}
					rx="0.2"
					fill={LIVERY[box.tone]}
					stroke="var(--color-ink)"
					stroke-width="0.35"
				/>
				<rect
					x={box.x + 0.35}
					y={y + 0.3}
					width={box.w - 0.7}
					height="0.45"
					fill="#ffffff"
					opacity="0.3"
				/>
				{#each Array.from({ length: Math.max(1, Math.floor(box.w / 1.8)) }, (_, rib) => rib) as rib (rib)}
					<line
						x1={box.x + 1 + rib * 1.8}
						y1={y + 0.7}
						x2={box.x + 1 + rib * 1.8}
						y2={y + YARD_H - 0.5}
						stroke="var(--color-ink)"
						stroke-width="0.12"
						opacity="0.35"
					/>
				{/each}
				<rect x={box.x} {y} width="0.5" height="0.5" fill="var(--color-ink)" opacity="0.55" />
				<rect
					x={box.x + box.w - 0.5}
					{y}
					width="0.5"
					height="0.5"
					fill="var(--color-ink)"
					opacity="0.55"
				/>
				<rect
					x={box.x}
					y={y + YARD_H - 0.5}
					width="0.5"
					height="0.5"
					fill="var(--color-ink)"
					opacity="0.55"
				/>
				<rect
					x={box.x + box.w - 0.5}
					y={y + YARD_H - 0.5}
					width="0.5"
					height="0.5"
					fill="var(--color-ink)"
					opacity="0.55"
				/>
			</g>
		{/each}
	</g>

	<!-- a gull perched on the tallest container -->
	<g transform="translate(17.5 102.4)">
		<path
			d="M-1.5 0 Q-1.9 -1.5 -0.4 -1.9 Q1.1 -2.2 1.5 -0.9 L1.2 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.3"
			stroke-linejoin="round"
		/>
		<circle
			cx="0.85"
			cy="-2.15"
			r="0.75"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.3"
		/>
		<path
			d="M1.5 -2.2 L2.5 -2 L1.5 -1.75 Z"
			fill="#e8a33c"
			stroke="var(--color-ink)"
			stroke-width="0.14"
			stroke-linejoin="round"
		/>
		<circle cx="1.05" cy="-2.3" r="0.15" fill="var(--color-ink)" />
		<path d="M-0.4 0 V0.6 M0.4 0 V0.6" stroke="#e8a33c" stroke-width="0.2" />
	</g>

	<!-- pallets waiting by the stack -->
	<g transform="translate(27.4 112)">
		<rect
			x="-1.6"
			y="-1.2"
			width="3.2"
			height="1.2"
			fill="#b08a55"
			stroke="#111111"
			stroke-width="0.25"
		/>
		<line
			x1="-1.6"
			y1="-0.6"
			x2="1.6"
			y2="-0.6"
			stroke="#111111"
			stroke-width="0.15"
			opacity="0.5"
		/>
		<rect
			x="-1.2"
			y="-2.3"
			width="2.4"
			height="1.1"
			fill="#d8c9a4"
			stroke="#111111"
			stroke-width="0.22"
		/>
	</g>

	<!-- the customs office: a lit little booth with its sign and flag -->
	<g transform="translate(78 {WATER_BOTTOM}) rotate(1.1)">
		<rect x="-4.9" y="-7.3" width="10" height="7.4" rx="0.4" fill="#0b0f1e" opacity="0.38" />
		<rect
			x="-5.2"
			y="-7.2"
			width="10"
			height="7.2"
			rx="0.3"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="0.5"
		/>
		<path
			d="M-6.2 -7.2 L0 -9.6 L6.2 -7.2 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.5"
			stroke-linejoin="round"
		/>
		<rect
			x="-5.6"
			y="-6.9"
			width="11.2"
			height="1.2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.3"
		/>
		{#each [-4.5, -2.7, -0.9, 0.9, 2.7, 4.5] as x (x)}
			<path
				d="M{x} -6.9 L{x + 0.9} -5.7"
				stroke="var(--color-ink)"
				stroke-width="0.18"
				opacity="0.55"
			/>
		{/each}
		<!-- the sign board -->
		<rect
			x="-4.1"
			y="-4.9"
			width="8.2"
			height="1.9"
			rx="0.25"
			fill="#1d3a2a"
			stroke="var(--color-ink)"
			stroke-width="0.3"
		/>
		<text
			x="0"
			y="-3.5"
			text-anchor="middle"
			font-size="1.35"
			font-weight="700"
			letter-spacing="0.12"
			fill="#f4ecd0"
			style="font-family: var(--font-display)">SHANGHAI</text
		>
		<!-- the window and the door -->
		<rect
			x="-3.9"
			y="-2.7"
			width="3"
			height="2"
			fill="#ffd27a"
			stroke="var(--color-ink)"
			stroke-width="0.3"
		/>
		<line x1="-2.4" y1="-2.7" x2="-2.4" y2="-0.7" stroke="var(--color-ink)" stroke-width="0.18" />
		<rect
			x="0.6"
			y="-2.9"
			width="2.1"
			height="2.9"
			fill="#4a3c2c"
			stroke="var(--color-ink)"
			stroke-width="0.3"
		/>
		<circle cx="2.2" cy="-1.4" r="0.14" fill="#f5c83a" />
		<rect
			x="-5.6"
			y="-0.5"
			width="11.2"
			height="0.5"
			fill="#b0a482"
			stroke="#111111"
			stroke-width="0.2"
		/>
		<!-- the flag on the roof -->
		<line x1="0" y1="-9.6" x2="0" y2="-12" stroke="var(--color-ink)" stroke-width="0.28" />
		<path
			d="M0 -12 L2.8 -11.3 L0 -10.5 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="0.2"
		/>
	</g>
</g>

<style>
	.lamp {
		animation: lamp-flicker 5.4s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	@keyframes lamp-flicker {
		0%,
		100% {
			opacity: 1;
		}
		47% {
			opacity: 0.75;
		}
		52% {
			opacity: 0.95;
		}
	}

	.reduced .lamp {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp {
			animation: none;
		}
	}
</style>
