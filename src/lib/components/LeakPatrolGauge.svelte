<!--
	Leak Patrol press-pressure dial: a chunky gauge with a paper face, ink ticks, a three-zone arc
	and a needle that leans into the red as the leak pressure rises. A little microphone and two
	headline rules on the face mark it as the press room's dial. Purely decorative: hidden from
	screen readers, and under reduced motion the needle settles without a spring or a wobble.
-->
<script lang="ts">
	let {
		level = 0,
		class: className = ''
	}: {
		/** Leak pressure, 0 to 1: drives the needle */
		level?: number;
		class?: string;
	} = $props();

	const clamped = $derived(Math.max(0, Math.min(1, level)));
	const angle = $derived(-120 + clamped * 240);
	const ticks = Array.from({ length: 9 }, (_, index) => -120 + index * 30);

	/** A point on the dial, degrees counted clockwise from straight up */
	function point(degrees: number, radius: number): { x: number; y: number } {
		const rad = (degrees * Math.PI) / 180;
		return { x: Math.sin(rad) * radius, y: -Math.cos(rad) * radius };
	}

	const zoneStart = point(-120, 13.5);
	const zoneLow = point(-30, 13.5);
	const zoneMid = point(60, 13.5);
	const zoneEnd = point(120, 13.5);
</script>

<svg
	class="leak-gauge {className}"
	viewBox="-22 -22 44 44"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- the metal bezel and the paper face -->
	<circle r="19" fill="var(--color-banner-slate)" stroke="var(--color-ink)" stroke-width="2.5" />
	<circle r="16" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.5" />

	<!-- the three pressure zones: safe, watch it, flooding -->
	<path
		d="M{zoneStart.x} {zoneStart.y} A13.5 13.5 0 0 1 {zoneLow.x} {zoneLow.y}"
		fill="none"
		stroke="var(--color-khaki)"
		stroke-width="3"
	/>
	<path
		d="M{zoneLow.x} {zoneLow.y} A13.5 13.5 0 0 1 {zoneMid.x} {zoneMid.y}"
		fill="none"
		stroke="var(--color-mustard)"
		stroke-width="3"
	/>
	<path
		d="M{zoneMid.x} {zoneMid.y} A13.5 13.5 0 0 1 {zoneEnd.x} {zoneEnd.y}"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="3"
	/>

	<!-- the tick marks around the face -->
	{#each ticks as tick (tick)}
		{@const from = point(tick, 10.5)}
		{@const to = point(tick, 13)}
		<line
			x1={from.x}
			y1={from.y}
			x2={to.x}
			y2={to.y}
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linecap="round"
			opacity="0.7"
		/>
	{/each}

	<!-- the glass shine -->
	<path
		d="M-11 -8 A13 13 0 0 1 2 -14"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2.5"
		stroke-linecap="round"
		opacity="0.7"
	/>

	<!-- the press pass on the face: headline rules and a little microphone -->
	<path
		d="M-9 8.6 H9 M-6 11 H6"
		stroke="var(--color-ink)"
		stroke-width="0.9"
		stroke-linecap="round"
		opacity="0.45"
	/>
	<g transform="translate(0 5)">
		<rect
			x="-1.8"
			y="-4.2"
			width="3.6"
			height="5"
			rx="1.8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<path
			d="M0 0.8 V2.2 M-2 2.2 H2"
			stroke="var(--color-ink)"
			stroke-width="0.8"
			stroke-linecap="round"
		/>
	</g>

	<!-- the needle: an invisible circle keeps the rotation centred on the dial -->
	<g class="gauge-wobble">
		<circle r="13" fill="none" />
		<g class="gauge-needle" style:--angle="{angle}deg">
			<circle r="12" fill="none" />
			<path
				d="M0 -12 L1.7 0 L0 3.6 L-1.7 0 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
				stroke-linejoin="round"
			/>
		</g>
	</g>
	<circle r="2.6" fill="var(--color-ink)" />
	<circle r="1" fill="var(--color-paper)" />
</svg>

<style>
	.leak-gauge {
		display: block;
		overflow: visible;
	}

	.gauge-wobble {
		transform-box: fill-box;
		transform-origin: center;
		animation: gauge-wobble 4.2s ease-in-out infinite;
	}

	.gauge-needle {
		transform-box: fill-box;
		transform-origin: center;
		transform: rotate(var(--angle, -120deg));
		transition: transform 500ms var(--ease-spring);
	}

	@keyframes gauge-wobble {
		50% {
			transform: rotate(1.6deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gauge-wobble {
			animation: none;
		}

		.gauge-needle {
			transition: none;
		}
	}
</style>
