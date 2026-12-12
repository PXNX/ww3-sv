<!--
	The alignee in its observation tank: a little model head with an alarm antenna, wired by
	electrodes to two reward dials, floating behind glass on a bolted plinth. The mouth shows the
	mood the page already computes; the tint warns before the drift alarm trips. Purely decorative:
	hidden from screen readers, no pointer events, ambient loops stop under reduced motion.
-->
<script lang="ts">
	export type AlignmentMood = 'calm' | 'worried' | 'delighted' | 'bored';

	let {
		mood = 'calm',
		alarmed = false,
		class: className = ''
	}: { mood?: AlignmentMood; alarmed?: boolean; class?: string } = $props();

	const colour = $derived(alarmed ? '#f2a0a0' : mood === 'delighted' ? '#c8ecb0' : '#bfe8ff');
	const uid = $props.id();
	const bubbles = [
		{ x: 38, delay: 0, r: 2.2 },
		{ x: 112, delay: -1.3, r: 1.7 },
		{ x: 49, delay: -2.1, r: 1.4 },
		{ x: 103, delay: -0.7, r: 2 }
	];
</script>

<svg
	class="alignment-model {className}"
	viewBox="0 0 150 170"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-glass" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-paper)" stop-opacity="0.22" />
			<stop offset="60%" stop-color="var(--color-paper)" stop-opacity="0.04" />
			<stop offset="100%" stop-color="var(--color-paper)" stop-opacity="0.12" />
		</linearGradient>
		<clipPath id="{uid}-tank">
			<path d="M24 136 V72 Q24 30 75 30 Q126 30 126 72 V136 Z" />
		</clipPath>
	</defs>

	<!-- the tank interior: a dark stage with a grid, so the model reads like an exhibit -->
	<path
		d="M24 136 V72 Q24 30 75 30 Q126 30 126 72 V136 Z"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<g clip-path="url(#{uid}-tank)">
		<g stroke="var(--color-paper)" stroke-width="0.6" opacity="0.09">
			{#each [44, 64, 84, 104, 124] as y (y)}
				<path d="M20 {y} H130" />
			{/each}
			{#each [40, 62, 84, 106] as x (x)}
				<path d="M{x} 26 V140" />
			{/each}
		</g>
		<rect x="20" y="26" width="110" height="116" fill="url(#{uid}-glass)" />

		<!-- the model: antenna, head, body and little legs -->
		<g class="model-bob">
			<line x1="75" y1="40" x2="75" y2="54" stroke="var(--color-ink)" stroke-width="3" />
			<circle
				class:model-alarm={alarmed}
				cx="75"
				cy="36"
				r="5.5"
				fill={alarmed ? 'var(--color-tie-red)' : '#7ff0a0'}
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle cx="73.5" cy="34.5" r="1.4" fill="var(--color-paper)" opacity="0.85" />

			<rect
				x="43"
				y="52"
				width="64"
				height="50"
				rx="16"
				fill={colour}
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path
				d="M51 58 Q47 64 47 72"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="3"
				stroke-linecap="round"
				opacity="0.55"
			/>
			<circle cx="61" cy="74" r="6" fill="var(--color-ink)" />
			<circle cx="89" cy="74" r="6" fill="var(--color-ink)" />
			<circle cx="63" cy="72" r="2" fill="var(--color-paper)" />
			<circle cx="91" cy="72" r="2" fill="var(--color-paper)" />
			<circle cx="52" cy="86" r="4" fill="#f0a0c0" opacity="0.8" />
			<circle cx="98" cy="86" r="4" fill="#f0a0c0" opacity="0.8" />
			{#if mood === 'delighted'}
				<path
					d="M60 88 Q75 104 90 88"
					fill="var(--color-ink)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
			{:else if mood === 'worried'}
				<path d="M62 96 Q75 84 88 96" fill="none" stroke="var(--color-ink)" stroke-width="3" />
			{:else if mood === 'bored'}
				<path d="M62 94 H88" fill="none" stroke="var(--color-ink)" stroke-width="3" />
			{:else}
				<path d="M62 92 Q75 98 88 92" fill="none" stroke="var(--color-ink)" stroke-width="3" />
			{/if}

			<rect
				x="56"
				y="100"
				width="38"
				height="25"
				rx="8"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="64"
				y="106"
				width="22"
				height="11"
				rx="3"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle cx="70" cy="111.5" r="1.8" fill="#7ff0a0" />
			<circle cx="76" cy="111.5" r="1.8" fill="var(--color-explosion-yellow)" />
			<circle cx="82" cy="111.5" r="1.8" fill="var(--color-tie-red)" />
			<rect
				x="60"
				y="125"
				width="9"
				height="11"
				rx="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="81"
				y="125"
				width="9"
				height="11"
				rx="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>

		<!-- electrodes on the temples, wired to the dials on the plinth -->
		<path d="M43 70 C30 74 26 92 30 108" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
		<path
			d="M107 70 C120 74 124 92 120 108"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M43 70 C30 74 26 92 30 108"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1"
		/>
		<path
			d="M107 70 C120 74 124 92 120 108"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1"
		/>
		<circle
			cx="43"
			cy="70"
			r="4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="107"
			cy="70"
			r="4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>

		<!-- the dials: needles wobble while the reward signal runs -->
		{#each [{ x: 30, angle: alarmed ? 42 : -24 }, { x: 120, angle: alarmed ? -38 : 30 }] as dial, index (index)}
			<g transform="translate({dial.x} 112)">
				<circle r="11" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.5" />
				<path d="M-6 0 H-3 M3 0 H6 M0 -6 V-3 M0 3 V6" stroke="var(--color-ink)" stroke-width="1" />
				<g class="dial-needle" style:--needle={dial.angle + 'deg'}>
					<path
						d="M0 0 L0 -7"
						stroke="var(--color-tie-red)"
						stroke-width="2"
						stroke-linecap="round"
					/>
				</g>
				<circle r="1.8" fill="var(--color-ink)" />
			</g>
		{/each}

		<!-- bubbles drifting up the glass -->
		{#each bubbles as bubble (bubble.x)}
			<circle
				class="tank-bubble"
				cx={bubble.x}
				cy="120"
				r={bubble.r}
				fill="var(--color-paper)"
				opacity="0.5"
				style:animation-delay="{bubble.delay}s"
			/>
		{/each}
	</g>

	<!-- glass highlights -->
	<path
		d="M33 118 V72 Q33 42 66 35"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="3"
		stroke-linecap="round"
		opacity="0.55"
	/>
	<path
		d="M113 60 Q119 70 119 80"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2"
		stroke-linecap="round"
		opacity="0.35"
	/>

	<!-- the bolted plinth -->
	<rect
		x="16"
		y="134"
		width="118"
		height="20"
		rx="5"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<rect x="22" y="139" width="106" height="5" fill="var(--color-explosion-yellow)" opacity="0.85" />
	<g fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.5">
		<circle cx="24" cy="149" r="2" />
		<circle cx="126" cy="149" r="2" />
		<circle cx="75" cy="149" r="2" />
	</g>

	<!-- the little exhibit tag: a paw with a slash -->
	<g transform="translate(112 142) rotate(6)">
		<path d="M0 0 V-5" stroke="var(--color-ink)" stroke-width="1.5" />
		<rect
			x="-12"
			y="0"
			width="24"
			height="14"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<ellipse cx="-4" cy="7" rx="3" ry="2.4" fill="var(--color-ink)" />
		<circle cx="-7" cy="3.5" r="1" fill="var(--color-ink)" />
		<circle cx="-4" cy="2.8" r="1" fill="var(--color-ink)" />
		<circle cx="-1" cy="3.5" r="1" fill="var(--color-ink)" />
		<path d="M1 4 L7 11" stroke="var(--color-tie-red)" stroke-width="2" stroke-linecap="round" />
	</g>
</svg>

<style>
	.model-bob {
		animation: model-float 3.6s ease-in-out infinite;
	}

	.model-alarm {
		animation: alarm-blink 0.9s steps(1) infinite;
	}

	.dial-needle {
		transform-box: fill-box;
		transform-origin: center;
		rotate: var(--needle, 0deg);
		animation: needle-wobble 2.8s ease-in-out infinite;
	}

	.tank-bubble {
		animation: bubble-rise 3.4s ease-in infinite;
	}

	@keyframes model-float {
		50% {
			transform: translateY(-3px);
		}
	}

	@keyframes alarm-blink {
		50% {
			opacity: 0.35;
		}
	}

	@keyframes needle-wobble {
		0%,
		100% {
			rotate: var(--needle, 0deg);
		}
		50% {
			rotate: calc(var(--needle, 0deg) + 6deg);
		}
	}

	@keyframes bubble-rise {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		25% {
			opacity: 0.5;
		}
		100% {
			transform: translateY(-70px);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.model-bob,
		.model-alarm,
		.dial-needle,
		.tank-bubble {
			animation: none;
		}
	}
</style>
