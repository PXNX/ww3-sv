<!--
	The morning after a wave: the rampart is torn open, smoke drifts off the gap, the antenna is
	bent and the drone swarm is still out there. A purely decorative strip for the result
	sheet, hidden from screen readers, with its loops off under reduced motion.
-->
<script lang="ts">
	import DroneWallSwarm from './DroneWallSwarm.svelte';
	import DroneWallWire from './DroneWallWire.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** The broken wall: bags left and right of the gap, then a few thrown clear */
	const WALL = [
		...Array.from({ length: 5 }, (_, i) => ({ x: 6 + i * 30, y: 74, o: 1 })),
		...Array.from({ length: 4 }, (_, i) => ({ x: 14 + i * 30, y: 82, o: 1 })),
		...Array.from({ length: 5 }, (_, i) => ({ x: 276 + i * 30, y: 74, o: 1 })),
		...Array.from({ length: 4 }, (_, i) => ({ x: 282 + i * 30, y: 82, o: 1 })),
		{ x: 172, y: 88, o: 0.85 },
		{ x: 220, y: 91, o: 0.7 },
		{ x: 246, y: 87, o: 0.8 }
	];
</script>

<svg
	class="dw-debrief {className}"
	viewBox="0 0 420 110"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="var(--color-paper)" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0.28" />
		</linearGradient>
	</defs>

	<rect width="420" height="64" fill="url(#{uid}-sky)" />
	<!-- a searchlight still combing the sky -->
	<path d="M414 66 L330 0 L356 -4 L420 58 Z" fill="var(--color-explosion-yellow)" opacity="0.16" />
	<!-- the swarm is still out there -->
	<g transform="translate(332 12) scale(0.55)">
		<DroneWallSwarm />
	</g>

	<rect y="64" width="420" height="46" fill="var(--color-sand)" />
	<path d="M0 64 H420" stroke="var(--color-ink)" stroke-width="2.5" />
	<g fill="var(--color-ink)" opacity="0.07">
		<rect y="72" width="420" height="5" />
		<rect y="84" width="420" height="5" />
	</g>

	<!-- the bent antenna, still blinking -->
	<g>
		<path
			d="M42 104 L44 72 L34 46"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
			stroke-linecap="round"
		/>
		<path d="M44 72 L44 60" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M37 64 H51" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			class="dw-beacon"
			cx="34"
			cy="44"
			r="2.6"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path
			d="M42 104 L36 108 M42 104 L48 108"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linecap="round"
		/>
	</g>

	<!-- the fallen dish -->
	<g transform="translate(76 100) rotate(18)">
		<ellipse rx="11" ry="5" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 0 V5" stroke="var(--color-ink)" stroke-width="2" />
		<circle cx="0" cy="-1" r="1.6" fill="var(--color-tie-red)" />
	</g>

	<!-- the wall, with the gap the wave tore open -->
	{#each WALL as bag, index (index)}
		<ellipse
			cx={bag.x}
			cy={bag.y}
			rx="15.5"
			ry="7"
			opacity={bag.o}
			fill={index % 3 === 0 ? 'var(--color-mustard)' : 'var(--color-sand)'}
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
	{/each}

	<!-- the smoke off the breach -->
	{#each [0, 1, 2] as puff (puff)}
		<circle
			class="dw-smoke"
			cx={196 + puff * 14}
			cy="70"
			r={6 + puff * 2}
			fill="var(--color-ink)"
			opacity="0.2"
			style:animation-delay="{-puff * 1.4}s"
		/>
	{/each}

	<!-- supply crates, one knocked over -->
	<g transform="translate(356 80)">
		<rect
			x="-20"
			y="-13"
			width="30"
			height="16"
			rx="2"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M-20 -5 H10 M-10 -13 V3" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.45" />
		<g transform="rotate(-14 22 2)">
			<rect
				x="14"
				y="-4"
				width="18"
				height="11"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
		</g>
	</g>

	<DroneWallWire y={88} width={420} height={22} />

	<!-- a helmet in the dirt, in front of the wire -->
	<g transform="translate(120 102)">
		<path
			d="M-8 0 a8 7 0 0 1 16 0 z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-10"
			y="-1"
			width="20"
			height="3.2"
			rx="1.6"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
	</g>
</svg>

<style>
	.dw-beacon {
		animation: dw-blink 1.8s steps(1) infinite;
	}
	.dw-smoke {
		transform-box: fill-box;
		transform-origin: center;
		animation: dw-smoke 4.4s ease-out infinite;
	}
	@keyframes dw-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.15;
		}
	}
	@keyframes dw-smoke {
		0% {
			transform: translateY(4px) scale(0.6);
			opacity: 0;
		}
		30% {
			opacity: 0.25;
		}
		100% {
			transform: translateY(-22px) scale(1.25);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dw-beacon,
		.dw-smoke {
			animation: none;
		}
	}
</style>
