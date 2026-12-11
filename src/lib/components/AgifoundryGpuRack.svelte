<!--
	A GPU rack for the foundry floor: a dark chassis with three trays of blinking LEDs, an
	exhaust fan and a cable looping out of the back. Drawn as an SVG group with its feet at the
	origin, so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let {
		index = 0,
		hot = false
	}: {
		/** Shifts the LED and fan timing so a row of racks does not blink in lockstep */
		index?: number;
		hot?: boolean;
	} = $props();

	const trays = [-92, -72, -52];
	const leds = [0, 1, 2];
</script>

<g class="gpu-rack" class:gpu-rack-hot={hot} aria-hidden="true">
	<!-- the hard shadow -->
	<rect
		x="-22"
		y="-100"
		width="60"
		height="104"
		rx="8"
		fill="var(--color-ink)"
		opacity="0.22"
		transform="translate(4 4)"
	/>

	<!-- feet -->
	<rect
		x="-24"
		y="-6"
		width="64"
		height="8"
		rx="3"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>

	<!-- chassis -->
	<rect
		x="-28"
		y="-104"
		width="64"
		height="100"
		rx="7"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="4"
	/>
	<rect
		x="-24"
		y="-100"
		width="56"
		height="92"
		rx="4"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.2"
		opacity="0.12"
	/>

	<!-- the GPU trays -->
	{#each trays as y, row (y)}
		<g transform="translate(0 {y})">
			<rect
				x="-21"
				y="0"
				width="50"
				height="16"
				rx="3"
				fill="#3b4450"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-16"
				y="3.5"
				width="24"
				height="9"
				rx="1.5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path
				d="M-14 6 H-8 M-14 9 H-11 M-6 6 H0"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.7"
			/>
			{#each leds as led (led)}
				<circle
					class="rack-led"
					cx={18 + led * 5}
					cy="8"
					r="2"
					fill={hot
						? 'var(--color-tie-red)'
						: led === 1
							? 'var(--color-explosion-yellow)'
							: 'var(--color-khaki)'}
					stroke="var(--color-ink)"
					stroke-width="0.8"
					style:animation-delay="{-(index * 0.37 + row * 0.19 + led * 0.23)}s"
				/>
			{/each}
		</g>
	{/each}

	<!-- the exhaust fan -->
	<g transform="translate(4 -22)">
		<circle r="10" fill="var(--color-ink)" stroke="var(--color-ink)" stroke-width="2" />
		<g class="rack-fan">
			<path d="M0 0 C-2 -4 -1 -8 1 -9 C3 -7 3 -3 0 0 Z" fill="var(--color-banner-slate)" />
			<path d="M0 0 C4 -1 8 0 8 2 C6 5 2 4 0 0 Z" fill="var(--color-banner-slate)" />
			<path d="M0 0 C-3 3 -7 4 -8 2 C-7 -1 -3 -2 0 0 Z" fill="var(--color-banner-slate)" />
		</g>
		<circle r="2" fill="var(--color-paper)" />
	</g>

	<!-- a cable looping out of the back -->
	<path
		d="M-28 -96 C-40 -94 -40 -80 -30 -78"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="4"
		stroke-linecap="round"
	/>
	<path
		d="M-28 -96 C-40 -94 -40 -80 -30 -78"
		fill="none"
		stroke="var(--color-banner-slate)"
		stroke-width="2"
		stroke-linecap="round"
	/>
</g>

<style>
	.rack-led {
		animation: rack-blink 1.6s steps(1) infinite;
	}

	.rack-fan {
		transform-box: fill-box;
		transform-origin: center;
		animation: rack-spin 2.4s linear infinite;
	}

	.gpu-rack-hot .rack-led {
		animation-duration: 0.5s;
	}

	@keyframes rack-blink {
		0%,
		45% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0.25;
		}
	}

	@keyframes rack-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rack-led,
		.rack-fan {
			animation: none;
		}
	}
</style>
