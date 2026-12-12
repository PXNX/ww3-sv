<!--
	The GPU Grid hall: a monitoring wall, two humming racks, a hot aisle with rising heat, a
	cooling unit plumbed to the ceiling, cable trays overhead, a raised tiled floor and a fallen
	GPU crate. Purely decorative: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const blades = [0, 1, 2, 3, 4, 5, 6];
	const bars = [10, 16, 8, 20, 13, 18];
	const grille = [0, 1, 2, 3, 4, 5];
</script>

{#snippet fan(x: number, y: number, scale: number, duration: string)}
	<g transform="translate({x} {y}) scale({scale})">
		<circle r="10" fill="var(--color-ink)" stroke="var(--color-ink)" stroke-width="2" />
		<g class="dc-fan" style="animation-duration: {duration}">
			<path d="M0 0C-3 -4 -2 -8 0 -9C3 -8 3 -4 0 0Z" fill="var(--color-sky)" />
			<path d="M0 0C5 -2 8 0 8 2C5 4 2 3 0 0Z" fill="var(--color-sky)" />
			<path d="M0 0C-3 3 -6 4 -8 2C-7 -1 -3 -2 0 0Z" fill="var(--color-sky)" />
		</g>
		<circle r="2" fill="var(--color-paper)" />
	</g>
{/snippet}

{#snippet frost(x: number, y: number, scale: number, delay: string)}
	<g
		class="dc-frost"
		style="animation-delay: {delay}"
		transform="translate({x} {y}) scale({scale})"
	>
		<path
			d="M0 -5 V5 M-5 -2 L5 2 M-5 2 L5 -2"
			stroke="var(--color-flag-blue)"
			stroke-width="1.7"
			stroke-linecap="round"
		/>
	</g>
{/snippet}

<svg
	class="gpugrid-dc {className}"
	viewBox="0 0 440 170"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="436" height="166" rx="8" />
		</clipPath>
		<pattern id="{uid}-floor" width="44" height="24" patternUnits="userSpaceOnUse">
			<rect width="44" height="24" fill="var(--color-sand)" />
			<path
				d="M0 0 V24 M22 0 V24 M0 12 H44"
				stroke="var(--color-ink)"
				stroke-width="0.9"
				opacity="0.22"
			/>
			<path d="M44 0 V24 M0 24 H44" stroke="var(--color-ink)" stroke-width="1.1" opacity="0.42" />
		</pattern>
		<pattern id="{uid}-hazard" width="14" height="8" patternUnits="userSpaceOnUse">
			<rect width="14" height="8" fill="var(--color-explosion-yellow)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="3" />
		</pattern>
		<pattern id="{uid}-grille" width="7" height="7" patternUnits="userSpaceOnUse">
			<path d="M0 7 L7 0" stroke="var(--color-ink)" stroke-width="1.3" opacity="0.55" />
		</pattern>
		<pattern id="{uid}-cable-a" width="30" height="8" patternUnits="userSpaceOnUse">
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-mustard)" stroke-width="2.4" />
		</pattern>
		<pattern id="{uid}-cable-b" width="30" height="8" patternUnits="userSpaceOnUse">
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-flag-blue)" stroke-width="2.4" />
		</pattern>
		<pattern id="{uid}-cable-c" width="30" height="8" patternUnits="userSpaceOnUse">
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-ink)" stroke-width="5" />
			<path d="M0 2 q15 6 30 0" fill="none" stroke="var(--color-tie-red)" stroke-width="2.4" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the hall wall -->
		<rect width="440" height="126" fill="var(--color-paper)" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.1">
			<path d="M0 44 H440 M0 96 H440" />
			{#each [44, 88, 132, 176, 220, 264, 308, 352, 396] as x (x)}
				<path d="M{x} 0 V126" />
			{/each}
		</g>

		<!-- ceiling and its lamp cones -->
		<rect
			width="440"
			height="16"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 9 H440" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />
		{#each [110, 330] as x (x)}
			<path
				d="M{x} 16 L{x - 24} 62 H{x + 24} Z"
				fill="var(--color-explosion-yellow)"
				opacity="0.08"
			/>
			<rect
				x={x - 8}
				y="13"
				width="16"
				height="5"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		{/each}

		<!-- the cable trays running the length of the hall -->
		<path d="M0 20 H440" stroke="var(--color-ink)" stroke-width="2.5" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.2">
			<path d="M0 24 H440 M0 34 H440" />
		</g>
		<rect x="0" y="22" width="440" height="8" fill="url(#{uid}-cable-a)" />
		<rect x="0" y="27" width="440" height="8" fill="url(#{uid}-cable-b)" />
		<rect x="0" y="32" width="440" height="8" fill="url(#{uid}-cable-c)" />
		{#each [20, 80, 140, 200, 260, 320, 380, 434] as x (x)}
			<rect
				x={x - 2}
				y="16"
				width="4"
				height="9"
				rx="1"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M{x - 1} 23 V40" stroke="var(--color-ink)" stroke-width="2" opacity="0.6" />
		{/each}

		<!-- the monitoring wall -->
		<g transform="translate(146 40)">
			<rect
				width="164"
				height="52"
				rx="5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<!-- the load waveform -->
			<rect
				x="6"
				y="6"
				width="96"
				height="40"
				rx="3"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g stroke="var(--color-paper)" stroke-width="0.7" opacity="0.12">
				<path d="M12 16 H96 M12 26 H96 M12 36 H96 M36 10 V42 M60 10 V42 M84 10 V42" />
			</g>
			<path
				class="dc-wave"
				d="M12 32 H24 L28 20 L32 38 L36 24 L40 32 H52 L56 16 L60 36 L64 32 H76 L80 24 L84 34 L88 32 H96"
				fill="none"
				stroke="var(--color-flag-blue)"
				stroke-width="2"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
			<circle class="dc-led" cx="92" cy="12" r="2" fill="var(--color-tie-red)" />
			<!-- the load bars -->
			<rect
				x="108"
				y="6"
				width="22"
				height="40"
				rx="3"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#each bars as height, index (index)}
				<rect
					x={111 + index * 3}
					y={42 - height}
					width="2.2"
					{height}
					fill={index > 3 ? 'var(--color-explosion-yellow)' : 'var(--color-khaki)'}
				/>
			{/each}
			<!-- the fan tachometer -->
			<circle
				cx="145"
				cy="26"
				r="11"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M145 17 V20 M152 22 L149.5 23.5 M152 30 L149.5 28.5 M138 22 L140.5 23.5 M138 30 L140.5 28.5"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-linecap="round"
			/>
			<path
				d="M145 26 L151 21"
				stroke="var(--color-tie-red)"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<circle cx="145" cy="26" r="2" fill="var(--color-ink)" />
			<circle class="dc-led" cx="112" cy="51" r="1.6" fill="var(--color-khaki)" />
			<circle
				class="dc-led"
				style="animation-delay: -0.7s"
				cx="120"
				cy="51"
				r="1.6"
				fill="var(--color-explosion-yellow)"
			/>
			<circle
				class="dc-led"
				style="animation-delay: -1.2s"
				cx="128"
				cy="51"
				r="1.6"
				fill="var(--color-tie-red)"
			/>
		</g>

		<!-- the hot aisle warning sign -->
		<g transform="translate(330 84)">
			<path
				d="M0 -12 L12 10 H-12 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M0 -4 V3" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />
			<circle cy="7" r="1.5" fill="var(--color-ink)" />
		</g>

		<!-- the two humming racks -->
		<g transform="translate(18 130)">
			<g>
				<rect
					x="0"
					y="-76"
					width="34"
					height="76"
					rx="3"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<rect
					x="4"
					y="-72"
					width="26"
					height="68"
					rx="2"
					fill="var(--color-banner-slate)"
					opacity="0.25"
				/>
				{#each blades.slice(0, 5) as blade (blade)}
					<rect
						x="6"
						y={-68 + blade * 9}
						width="22"
						height="6"
						rx="1"
						fill={blade % 3 === 0
							? 'var(--color-khaki)'
							: blade % 3 === 1
								? 'var(--color-mustard)'
								: 'var(--color-banner-slate)'}
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
					<circle
						class="dc-led"
						style="animation-delay: {-blade * 0.27}s"
						cx="24"
						cy={-65 + blade * 9}
						r="1.4"
						fill={blade % 2 === 0 ? 'var(--color-explosion-yellow)' : 'var(--color-khaki)'}
					/>
				{/each}
				{@render fan(17, -12, 0.8, '3.6s')}
			</g>
			<g transform="translate(42 4)">
				<rect
					x="0"
					y="-66"
					width="30"
					height="66"
					rx="3"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<rect
					x="4"
					y="-62"
					width="22"
					height="58"
					rx="2"
					fill="var(--color-banner-slate)"
					opacity="0.25"
				/>
				{#each blades.slice(0, 5) as blade (blade)}
					<rect
						x="6"
						y={-58 + blade * 9}
						width="18"
						height="6"
						rx="1"
						fill={blade % 2 === 0 ? 'var(--color-banner-slate)' : 'var(--color-khaki)'}
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
					<circle
						class="dc-led"
						style="animation-delay: {-blade * 0.19 - 0.4}s"
						cx="20"
						cy={-55 + blade * 9}
						r="1.3"
						fill={blade % 2 === 0 ? 'var(--color-khaki)' : 'var(--color-explosion-yellow)'}
					/>
				{/each}
				{@render fan(15, -8, 0.65, '4.2s')}
			</g>
		</g>

		<!-- the hot aisle: a floor grate and the heat rising off it -->
		<g transform="translate(312 130)">
			{#each [0, 9, 18] as dx, index (dx)}
				<path
					class="dc-heat"
					style="animation-delay: {-index * 0.75}s"
					d="M{dx} 0 C{dx - 8} -14 {dx + 8} -24 {dx} -42"
					fill="none"
					stroke="var(--color-mustard)"
					stroke-width="2.5"
					stroke-linecap="round"
					opacity="0.8"
				/>
			{/each}
			<rect
				x="-8"
				y="-5"
				width="34"
				height="7"
				rx="1.5"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g stroke="var(--color-sky)" stroke-width="1" opacity="0.6">
				<path d="M-4 -2 H22 M-4 0 H22" />
			</g>
		</g>

		<!-- the cooling unit -->
		<g transform="translate(348 130)">
			<path d="M32 -84 V16" stroke="var(--color-ink)" stroke-width="9" stroke-linecap="round" />
			<path d="M32 -84 V16" stroke="var(--color-banner-slate)" stroke-width="5" />
			<path d="M30 -84 V16" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.35" />
			<circle
				cx="32"
				cy="-34"
				r="7"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M25 -34 H39 M32 -41 V-27" stroke="var(--color-ink)" stroke-width="2" />

			<rect
				x="0"
				y="-84"
				width="64"
				height="84"
				rx="6"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="5"
				y="-78"
				width="54"
				height="50"
				rx="4"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<g stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4">
				{#each grille as line (line)}
					<path d="M10 {-72 + line * 7} H54" />
				{/each}
			</g>
			{@render fan(32, -54, 1.15, '3.4s')}

			<!-- the frost on the coils -->
			{@render frost(9, -74, 1, '0s')}
			{@render frost(56, -66, 0.8, '-0.9s')}
			{@render frost(12, -60, 0.7, '-1.5s')}
			{@render frost(52, -44, 0.9, '-0.4s')}

			<!-- the snowflake badge -->
			<circle
				cx="32"
				cy="-17"
				r="10"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<g stroke="var(--color-paper)" stroke-width="1.8" stroke-linecap="round">
				<path d="M32 -25 V-9 M24 -17 H40 M26.5 -22.5 L37.5 -11.5 M37.5 -22.5 L26.5 -11.5" />
			</g>

			<!-- the vent at the bottom -->
			<rect
				x="5"
				y="-12"
				width="54"
				height="9"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect x="7" y="-10.5" width="50" height="6" fill="url(#{uid}-grille)" opacity="0.5" />

			<!-- steam off the pipe joint -->
			<g class="dc-steam" transform="translate(52 -84)">
				<circle r="4" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2" />
			</g>
			<g class="dc-steam" style="animation-delay: -1.8s" transform="translate(58 -88)">
				<circle r="3" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2" />
			</g>

			<!-- a drip from the valve -->
			<g class="dc-drip" transform="translate(40 -26)">
				<path
					d="M0 0 C3 4 3 7 0 8 C-3 7 -3 4 0 0Z"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
			</g>
		</g>

		<!-- floor, hazard skirt and raised tiles -->
		<rect
			y="122"
			width="440"
			height="8"
			fill="url(#{uid}-hazard)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<rect y="130" width="440" height="40" fill="url(#{uid}-floor)" />
		<path d="M0 130 H440" stroke="var(--color-ink)" stroke-width="2" />

		<!-- a floor tile lifted, cables showing underneath -->
		<g transform="translate(214 138)">
			<rect
				width="36"
				height="22"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M4 18 C10 8 16 20 22 10 S30 12 33 6"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="2"
			/>
			<path
				d="M4 12 C12 18 18 6 26 16 S31 14 33 18"
				fill="none"
				stroke="var(--color-flag-blue)"
				stroke-width="1.6"
			/>
			<circle cx="8" cy="6" r="1.4" fill="var(--color-tie-red)" />
			<g transform="translate(38 2) rotate(12)">
				<rect
					width="22"
					height="16"
					rx="1.5"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M4 12 L18 4" stroke="var(--color-ink)" stroke-width="1" opacity="0.4" />
			</g>
		</g>

		<!-- the fallen GPU crate and the cards that spilled out -->
		<g transform="translate(48 140) rotate(-8)">
			<ellipse cx="26" cy="21" rx="32" ry="4" fill="var(--color-ink)" opacity="0.12" />
			<rect
				width="50"
				height="24"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M0 6 H50 M0 18 H50" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.45" />
			<rect
				x="8"
				y="5"
				width="18"
				height="14"
				rx="1.5"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<g stroke="var(--color-khaki)" stroke-width="1.2">
				<path d="M11 3 V5 M15 3 V5 M19 3 V5 M23 3 V5 M11 19 V21 M15 19 V21 M19 19 V21 M23 19 V21" />
				<path d="M6 9 H8 M6 13 H8 M6 17 H8 M26 9 H28 M26 13 H28 M26 17 H28" />
			</g>
			<path d="M30 8 H42 M30 12 H42 M30 16 H38" stroke="var(--color-ink)" stroke-width="1.8" />
			<g transform="translate(34 19) rotate(13)">
				<rect
					width="27"
					height="9"
					rx="1.5"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle
					cx="6"
					cy="4.5"
					r="3"
					fill="var(--color-banner-slate)"
					stroke="var(--color-paper)"
					stroke-width="0.8"
				/>
				<path d="M13 3 H23 M13 6 H20" stroke="var(--color-khaki)" stroke-width="1.2" />
			</g>
			<g transform="translate(10 22) rotate(-6)">
				<rect
					width="25"
					height="8"
					rx="1.5"
					fill="var(--color-stage)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<path d="M13 2 L16 5 L14 7" fill="none" stroke="var(--color-tie-red)" stroke-width="1.4" />
				<path d="M18 2 H22" stroke="var(--color-khaki)" stroke-width="1.2" />
			</g>
		</g>

		<!-- stray floor cables and a coiled spare -->
		<path
			d="M110 166 C150 156 180 170 214 160"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M110 166 C150 156 180 170 214 160"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.8"
		/>
		<g transform="translate(404 158)">
			<circle r="9" fill="none" stroke="var(--color-ink)" stroke-width="4" />
			<circle r="9" fill="none" stroke="var(--color-mustard)" stroke-width="2" />
			<circle r="4" fill="none" stroke="var(--color-ink)" stroke-width="3" />
			<circle r="4" fill="none" stroke="var(--color-flag-blue)" stroke-width="1.5" />
			<path
				d="M9 0 C17 4 19 10 14 14"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linecap="round"
			/>
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="437"
			height="167"
			rx="9"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.dc-fan {
		transform-box: fill-box;
		transform-origin: center;
		animation: dc-spin 3.4s linear infinite;
	}

	.dc-led {
		animation: dc-blink 1.8s steps(1) infinite;
	}

	.dc-heat {
		animation: dc-rise 2.8s ease-in-out infinite;
	}

	.dc-frost {
		transform-box: fill-box;
		transform-origin: center;
		animation: dc-twinkle 2.6s ease-in-out infinite;
	}

	.dc-steam {
		transform-box: fill-box;
		transform-origin: center;
		animation: dc-puff 3.6s ease-out infinite;
	}

	.dc-drip {
		animation: dc-drip 2.4s ease-in infinite;
	}

	.dc-wave {
		stroke-dasharray: 8 5;
		animation: dc-dash 1.8s linear infinite;
	}

	@keyframes dc-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes dc-blink {
		0%,
		58% {
			opacity: 1;
		}
		59%,
		100% {
			opacity: 0.25;
		}
	}

	@keyframes dc-rise {
		0% {
			opacity: 0;
			transform: translateY(4px) scaleX(0.8);
		}
		35% {
			opacity: 0.85;
		}
		100% {
			opacity: 0;
			transform: translateY(-12px) scaleX(1.1);
		}
	}

	@keyframes dc-twinkle {
		50% {
			opacity: 0.35;
		}
	}

	@keyframes dc-puff {
		0% {
			opacity: 0;
			transform: translateY(2px) scale(0.6);
		}
		30% {
			opacity: 0.8;
		}
		100% {
			opacity: 0;
			transform: translateY(-16px) scale(1.2);
		}
	}

	@keyframes dc-drip {
		0% {
			opacity: 0;
			transform: translateY(0);
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(22px);
		}
	}

	@keyframes dc-dash {
		to {
			stroke-dashoffset: -26;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dc-fan,
		.dc-led,
		.dc-heat,
		.dc-frost,
		.dc-steam,
		.dc-drip,
		.dc-wave {
			animation: none;
		}
	}
</style>
