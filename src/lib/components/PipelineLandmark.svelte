<!--
	Placeholder art for the pumping station (above the grid, pipe pointing down into it) and the
	export terminal (below the grid, pipe coming down from it). The station has a pump wheel, a
	pressure gauge, a valve wheel, a blinking roof lamp and a chimney; the terminal is a storage
	tank with a gauge, ladder and a lit vent, its oil level following the tanker that is filling up.
	No names, no flags.
-->
<script lang="ts">
	let {
		kind,
		active,
		label,
		level = 0,
		reducedMotion = false
	}: {
		kind: 'station' | 'terminal';
		active: boolean;
		label: string;
		/** Terminal only: how full the tank is, from 0 to 1 */
		level?: number;
		reducedMotion?: boolean;
	} = $props();

	const uid = $props.id();
	const clipId = `pipeline-tank-${uid}`;
	const pipeFill = $derived(active ? '#343941' : '#e9edf1');
	const moving = $derived(active && !reducedMotion);
	// The tank interior runs from y=84 (floor) up to about y=44 (where the roof curves in)
	const surface = $derived(84 - Math.min(Math.max(level, 0), 1) * 38);
</script>

<svg viewBox="0 0 100 100" class="size-full" role="img" aria-label={label}>
	<g stroke="var(--color-ink)" stroke-width="5" stroke-linejoin="round">
		{#if kind === 'station'}
			<!-- Pipe stub leading down into the first tile, with a bolted flange -->
			<rect x="38" y="56" width="24" height="44" fill={pipeFill} />
			<rect x="29" y="78" width="42" height="10" rx="2.5" fill="var(--color-sky)" />
			<circle cx="34" cy="83" r="2" fill="var(--color-ink)" stroke="none" />
			<circle cx="66" cy="83" r="2" fill="var(--color-ink)" stroke="none" />

			<!-- Pump house: a riveted shed with a hazard stripe along its base -->
			<path d="M8 62 V27 L50 9 L92 27 V62 Z" fill="var(--color-khaki)" />
			<path d="M4 62 H96 V70 H4 Z" fill="var(--color-mustard)" stroke-width="4" />
			<path d="M8 27 L50 9 L92 27" fill="none" />
			<path
				d="M14 56 H86"
				stroke="var(--color-explosion-yellow)"
				stroke-width="5"
				stroke-dasharray="9 7"
			/>
			<rect
				x="41"
				y="46"
				width="18"
				height="16"
				rx="2"
				fill="var(--color-stage)"
				stroke-width="3.5"
			/>

			<!-- The big pump wheel, spinning while the station is pumping -->
			<circle cx="50" cy="36" r="17" fill="var(--color-paper)" />
			<g class="spin" class:running={moving}>
				<path d="M50 20 V52 M34 36 H66 M39 25 L61 47 M61 25 L39 47" stroke-width="4" />
				<circle cx="50" cy="36" r="5" fill="var(--color-ink)" />
			</g>

			<!-- Pressure gauge on the left wall, its needle shivering under load -->
			<g class="gauge" class:live={moving}>
				<circle cx="22" cy="36" r="9" fill="var(--color-paper)" stroke-width="3.5" />
				<circle cx="22" cy="36" r="5.5" fill="none" stroke-width="1.4" opacity="0.4" />
				<g
					class="needle"
					style:transform-origin="22px 36px"
					style:transform="rotate({active ? 38 : -42}deg)"
				>
					<line
						x1="22"
						y1="36"
						x2="22"
						y2="30"
						stroke="var(--color-tie-red)"
						stroke-width="2.4"
						stroke-linecap="round"
					/>
				</g>
				<circle cx="22" cy="36" r="1.8" fill="var(--color-ink)" stroke="none" />
			</g>

			<!-- Valve wheel on the right wall -->
			<g class="valve" class:turning={moving}>
				<circle cx="78" cy="38" r="8" fill="none" stroke="var(--color-mustard)" stroke-width="4" />
				<path
					d="M78 30 V46 M70 38 H86 M72.5 32.5 L83.5 43.5 M83.5 32.5 L72.5 43.5"
					stroke="var(--color-mustard)"
					stroke-width="1.8"
				/>
			</g>
			<circle cx="78" cy="38" r="2.4" fill="var(--color-ink)" stroke="none" />

			<!-- Roof warning lamp and a little chimney with smoke -->
			<circle
				cx="50"
				cy="14"
				r="4.5"
				fill={active ? 'var(--color-tie-red)' : 'var(--color-mustard)'}
			/>
			<g class="lamp" class:live={moving}>
				<circle cx="50" cy="14" r="9" fill="var(--color-tie-red)" opacity="0.25" stroke="none" />
			</g>
			<path d="M80 20 V8 H88 V24" fill="var(--color-sky)" stroke-width="4" />
			<g class="smoke" class:moving>
				{#each [0, 1, 2] as puff (puff)}
					<circle
						cx="84"
						cy="6"
						r={3 + puff}
						fill="#eef2f6"
						stroke-width="1.4"
						class="puff"
						style:animation-delay="{puff * 420}ms"
					/>
				{/each}
			</g>

			{#if active}
				<line
					x1="50"
					y1="68"
					x2="50"
					y2="100"
					class="beads"
					class:moving
					stroke="#ddb93c"
					stroke-width="7"
					stroke-linecap="round"
					stroke-dasharray="0.1 16"
				/>
			{/if}
		{:else}
			<defs>
				<clipPath id={clipId}>
					<path d="M16 84 V44 Q50 28 84 44 V84 Z" />
				</clipPath>
			</defs>

			<!-- Pipe coming down from the grid, with a bolted flange -->
			<rect x="38" y="0" width="24" height="36" fill={pipeFill} />
			<rect x="29" y="18" width="42" height="10" rx="2.5" fill="var(--color-sky)" />
			<circle cx="34" cy="23" r="2" fill="var(--color-ink)" stroke="none" />
			<circle cx="66" cy="23" r="2" fill="var(--color-ink)" stroke="none" />

			<!-- Squat storage tank on a jetty -->
			<rect x="4" y="84" width="92" height="12" fill="var(--color-mustard)" />
			<path d="M16 84 V44 Q50 28 84 44 V84 Z" fill="var(--color-paper)" />
			<g clip-path="url(#{clipId})" stroke="none">
				<!-- Oil level with a rippling surface -->
				<rect x="0" y={surface + 3} width="100" height="90" fill="#2b2f36" />
				<g class="ripple" class:running={moving} style:translate="0 {surface}px">
					<path
						d="M-24 3 Q-18 -2 -12 3 T0 3 T12 3 T24 3 T36 3 T48 3 T60 3 T72 3 T84 3 T96 3 T108 3 V10 H-24 Z"
						fill="#2b2f36"
					/>
				</g>
			</g>
			<path d="M16 44 Q50 60 84 44" fill="none" />
			<path d="M26 84 V52 M74 84 V52" stroke-width="2.5" opacity="0.35" />

			<!-- Ladder and a gauge on the tank front -->
			<path d="M20 84 V48 M28 82 V50 M20 56 H28 M20 66 H28 M20 76 H28" stroke-width="2" />
			<g class="gauge" class:live={moving}>
				<circle cx="66" cy="64" r="9" fill="var(--color-paper)" stroke-width="3.5" />
				<g
					class="needle"
					style:transform-origin="66px 64px"
					style:transform="rotate({level * 220 - 110}deg)"
				>
					<line
						x1="66"
						y1="64"
						x2="66"
						y2="58"
						stroke="var(--color-tie-red)"
						stroke-width="2.4"
						stroke-linecap="round"
					/>
				</g>
				<circle cx="66" cy="64" r="1.8" fill="var(--color-ink)" stroke="none" />
			</g>

			<!-- Vent pipe with a little flame while the terminal is loading -->
			<path d="M78 40 V18" fill="none" stroke-width="3.5" />
			<g class="vent-flame" class:burning={moving}>
				<path
					d="M78 6 Q85 13 81 18 Q78 21 75 18 Q71 13 78 6 Z"
					fill="var(--color-mustard)"
					stroke-width="2.5"
				/>
			</g>

			{#if active}
				<line
					x1="50"
					y1="2"
					x2="50"
					y2="36"
					class="beads"
					class:moving
					stroke="#ddb93c"
					stroke-width="7"
					stroke-linecap="round"
					stroke-dasharray="0.1 16"
				/>
				<!-- Oil falling from the pipe into the tank -->
				{#each [0, 1, 2] as drop (drop)}
					<circle
						cx={44 + drop * 6}
						cy="40"
						r="2.6"
						fill="#2b2f36"
						stroke-width="1.5"
						class="drop"
						class:running={moving}
						style:animation-delay="{drop * 160}ms"
					/>
				{/each}
			{/if}
		{/if}
	</g>
</svg>

<style>
	.spin {
		transform-origin: 50px 36px;
	}

	.spin.running {
		animation: spin 1800ms linear infinite;
	}

	.beads.moving {
		animation: beads 600ms linear infinite;
	}

	.ripple.running {
		animation: ripple 1400ms linear infinite;
	}

	.drop {
		opacity: 0;
	}

	.drop.running {
		animation: drop 560ms ease-in infinite;
	}

	.valve {
		transform-box: view-box;
		transform-origin: 78px 38px;
	}

	.valve.turning {
		animation: spin 16s linear infinite;
	}

	.lamp.live {
		animation: lamp 1.1s steps(2, jump-none) infinite;
	}

	.needle {
		transform-box: view-box;
		transition: transform 500ms var(--ease-spring);
	}

	.gauge.live .needle {
		animation: shiver 1.2s ease-in-out infinite;
	}

	.smoke .puff {
		opacity: 0;
		transform-box: fill-box;
		transform-origin: center;
	}

	.smoke.moving .puff {
		animation: smoke 1.7s ease-out infinite;
	}

	.vent-flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.vent-flame.burning {
		animation: flicker 800ms ease-in-out infinite alternate;
	}

	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}

	@keyframes beads {
		to {
			stroke-dashoffset: -16.1;
		}
	}

	/* One wave length is 24 units, so the loop is seamless */
	@keyframes ripple {
		to {
			transform: translateX(24px);
		}
	}

	@keyframes drop {
		0% {
			transform: translateY(-4px);
			opacity: 0.9;
		}
		100% {
			transform: translateY(26px);
			opacity: 0;
		}
	}

	@keyframes lamp {
		50% {
			opacity: 0.15;
		}
	}

	@keyframes shiver {
		0%,
		100% {
			rotate: 0deg;
		}
		40% {
			rotate: 3deg;
		}
		70% {
			rotate: -2deg;
		}
	}

	@keyframes smoke {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.6);
		}
		30% {
			opacity: 0.6;
		}
		100% {
			opacity: 0;
			transform: translate(8px, -16px) scale(1.5);
		}
	}

	@keyframes flicker {
		from {
			transform: scale(1, 0.85);
			opacity: 0.85;
		}
		to {
			transform: scale(0.86, 1.1);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spin.running,
		.beads.moving,
		.ripple.running,
		.drop.running,
		.valve.turning,
		.lamp.live,
		.gauge.live .needle,
		.smoke.moving .puff,
		.vent-flame.burning {
			animation: none;
		}
	}
</style>
