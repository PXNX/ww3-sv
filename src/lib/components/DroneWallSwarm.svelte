<!--
	A swarm of enemy quadcopters hanging over the horizon, the nearest one probing the ground
	with its searchlight. Purely decorative: a `<g>` meant to be dropped inside another SVG
	(DroneWallOutpost, DroneWallDebrief), with every bobbing and blinking loop off under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** x/y is where the drone hangs, s its size, the delays stagger the bob and the blinking LED */
	const DRONES = [
		{ x: 0, y: 0, s: 1, bob: 0, led: 0, beam: true },
		{ x: -52, y: -12, s: 0.62, bob: -1.1, led: -0.5, beam: false },
		{ x: 46, y: -16, s: 0.52, bob: -2.1, led: -1.1, beam: false },
		{ x: -26, y: 12, s: 0.46, bob: -0.6, led: -1.5, beam: false },
		{ x: 60, y: 7, s: 0.4, bob: -1.7, led: -2.1, beam: false }
	];
</script>

<g class={className} aria-hidden="true">
	{#each DRONES as drone, index (index)}
		<g transform="translate({drone.x} {drone.y}) scale({drone.s})">
			{#if drone.beam}
				<!-- the searchlight of the lead drone, falling toward the ground -->
				<path d="M0 7 L-30 44 L30 44 Z" fill="var(--color-explosion-yellow)" opacity="0.14" />
			{/if}
			<g class="dw-drone" style:animation-delay="{drone.bob}s">
				<!-- rotors -->
				{#each [[-12, -5], [12, -5], [-12, 5], [12, 5]] as [rx, ry] (rx + '-' + ry)}
					<ellipse
						cx={rx}
						cy={ry}
						rx="7"
						ry="2"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<path
						d="M{rx} {ry} L{rx * 0.35} {ry * 0.2}"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
				{/each}
				<!-- body and camera eye -->
				<ellipse
					cx="0"
					cy="0"
					rx="6"
					ry="4"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle cx="0" cy="0.5" r="1.7" fill="var(--color-tie-red)" />
				<circle
					class="dw-led"
					cx="0"
					cy="-4.5"
					r="1.3"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
					style:animation-delay="{drone.led}s"
				/>
			</g>
		</g>
	{/each}
</g>

<style>
	.dw-drone {
		animation: dw-hover 3.4s ease-in-out infinite;
	}
	.dw-led {
		animation: dw-blink 1.8s steps(1) infinite;
	}
	@keyframes dw-hover {
		50% {
			transform: translateY(-3px);
		}
	}
	@keyframes dw-blink {
		0%,
		45% {
			opacity: 1;
		}
		46%,
		100% {
			opacity: 0.15;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dw-drone,
		.dw-led {
			animation: none;
		}
	}
</style>
