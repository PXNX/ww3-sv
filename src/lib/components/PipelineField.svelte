<!--
	The Pipeline Panic oil field: a wide, purely decorative refinery skyline with derricks, a
	nodding pumpjack, storage tanks, a fractioning column, a burning flare and a foreground pipe
	rack with oil running through it. Used as the hero strip of the start screen. Every motion
	stops under reduced motion; the scene never takes pointer events.
-->
<script lang="ts">
	let {
		uid = 'pipeline-field',
		reducedMotion = false,
		class: className = ''
	}: {
		/** Prefix for the gradient ids, so two scenes on one page do not share definitions */
		uid?: string;
		reducedMotion?: boolean;
		class?: string;
	} = $props();

	const tanks = [0, 1, 2];
	const supports = [28, 92, 156, 220, 284];
	const drums = [0, 1, 2];
</script>

<svg
	viewBox="0 0 320 120"
	preserveAspectRatio="xMidYMid slice"
	class="pointer-events-none {className}"
	class:calm={reducedMotion}
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" style="stop-color: var(--color-banner-slate)" />
			<stop offset="0.62" style="stop-color: var(--color-sand)" />
		</linearGradient>
		<linearGradient id="{uid}-ground" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" style="stop-color: var(--color-sand)" />
			<stop offset="1" style="stop-color: var(--color-khaki)" stop-opacity="0.55" />
		</linearGradient>
		<radialGradient id="{uid}-sun">
			<stop offset="0" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.9" />
			<stop offset="0.6" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.35" />
			<stop offset="1" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0" />
		</radialGradient>
	</defs>

	<rect width="320" height="120" fill="url(#{uid}-sky)" />
	<circle cx="262" cy="34" r="34" fill="url(#{uid}-sun)" />
	<circle
		cx="262"
		cy="34"
		r="14"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<g fill="var(--color-paper)" opacity="0.45">
		<rect x="30" y="24" width="42" height="7" rx="3.5" />
		<rect x="44" y="17" width="26" height="7" rx="3.5" />
		<rect x="196" y="18" width="34" height="6" rx="3" />
		<rect x="208" y="12" width="20" height="6" rx="3" />
	</g>

	<!-- Distant mesa line -->
	<path
		d="M0 86 L34 68 L62 86 L104 72 L140 86 L186 64 L226 86 L268 70 L300 86 L320 78 V120 H0 Z"
		fill="var(--color-banner-slate)"
		opacity="0.28"
	/>

	<!-- Ground -->
	<rect y="84" width="320" height="36" fill="url(#{uid}-ground)" />
	<path d="M0 84 H320" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.4" />

	<!-- Oil derricks -->
	{#each [26, 74] as x, index (x)}
		<g
			transform="translate({x} 84)"
			stroke="var(--color-ink)"
			stroke-width="2"
			fill="none"
			stroke-linejoin="round"
			opacity={index === 0 ? 0.85 : 0.55}
		>
			<path d="M-13 0 L0 -48 L13 0" />
			<path d="M-9 -12 L7 -18 M-5 -24 L4 -30 M-2 -36 L2 -40" />
			<path d="M0 -48 V-55" />
			<rect
				x="-8"
				y="-63"
				width="16"
				height="8"
				rx="2"
				fill="var(--color-khaki)"
				stroke-width="2"
			/>
			<circle cx="0" cy="-67" r="2" fill="var(--color-tie-red)" stroke="none" />
		</g>
	{/each}

	<!-- A nodding pumpjack -->
	<g transform="translate(116 84)" stroke="var(--color-ink)" stroke-width="2.5" fill="none">
		<ellipse cx="0" cy="1" rx="22" ry="3" fill="var(--color-ink)" opacity="0.18" stroke="none" />
		<path d="M-12 0 L0 -22 L12 0 Z" fill="var(--color-khaki)" stroke-linejoin="round" />
		<g class="beam">
			<path d="M-24 -22 H18" stroke-width="5" stroke-linecap="round" />
			<circle cx="-26" cy="-22" r="7" fill="var(--color-paper)" stroke-width="2.5" />
			<path d="M-32 -22 q2 8 8 8" stroke-width="2" />
			<circle cx="20" cy="-22" r="6" fill="var(--color-mustard)" stroke-width="2.5" />
		</g>
		<circle cx="0" cy="-22" r="2.5" fill="var(--color-ink)" />
	</g>

	<!-- Tank farm -->
	<g transform="translate(158 84)">
		{#each tanks as tank (tank)}
			<g transform="translate({tank * 23} 0)">
				<rect
					x="-9"
					y="-25"
					width="18"
					height="25"
					rx="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M-9 -23 Q0 -35 9 -23"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path d="M-9 -16 H9 M-9 -8 H9" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
				<circle cx="0" cy="-29" r="1.5" fill="var(--color-tie-red)" />
			</g>
		{/each}
	</g>

	<!-- Fractioning column and its side pipe -->
	<g
		transform="translate(238 84)"
		stroke="var(--color-ink)"
		stroke-width="2"
		fill="none"
		stroke-linejoin="round"
	>
		<rect
			x="-10"
			y="-64"
			width="20"
			height="64"
			rx="4"
			fill="var(--color-paper)"
			stroke-width="2.5"
		/>
		<path d="M-10 -50 H10 M-10 -38 H10 M-10 -26 H10 M-10 -14 H10" opacity="0.45" />
		<path d="M0 -64 V-72" />
		<path d="M6 -58 Q20 -54 20 -38 V0" />
		<rect x="14" y="-38" width="12" height="38" rx="2" fill="var(--color-sky)" stroke-width="2.5" />
	</g>

	<!-- Flare stack -->
	<g transform="translate(292 84)" stroke="var(--color-ink)" stroke-width="2" fill="none">
		<path d="M-4 0 L-2 -56 H2 L4 0 Z" fill="var(--color-sky)" stroke-linejoin="round" />
		<path d="M-8 0 H8" stroke-width="2.5" />
		<g class="flare">
			<path d="M0 -74 Q10 -64 4 -56 Q0 -52 -4 -56 Q-10 -64 0 -74 Z" fill="var(--color-mustard)" />
			<path d="M0 -68 Q5 -62 2 -57 Q0 -55 -2 -57 Q-5 -62 0 -68 Z" fill="var(--color-tie-red)" />
		</g>
		<g class="flare-smoke" fill="var(--color-sky)" stroke="none">
			{#each [0, 1] as puff (puff)}
				<circle cx="2" cy="-76" r={3 + puff} class="puff" style:animation-delay="{puff * 900}ms" />
			{/each}
		</g>
	</g>

	<!-- Oil drums near the pumpjack -->
	{#each drums as drum (drum)}
		<g transform="translate({146 + drum * 10} 96)">
			<rect
				x="-3.5"
				y="-10"
				width="7"
				height="10"
				rx="1.5"
				fill={drum === 1 ? 'var(--color-tie-red)' : 'var(--color-khaki)'}
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path
				d="M-3.5 -6.5 H3.5 M-3.5 -3.5 H3.5"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.5"
			/>
		</g>
	{/each}

	<!-- Foreground pipe rack with oil running through it -->
	<g stroke="var(--color-ink)" stroke-width="2" fill="none" opacity="0.9">
		<path d="M0 101 H320" stroke-width="5" />
		<path d="M0 109 H320" stroke-width="3" opacity="0.5" />
		{#each supports as x (x)}
			<path d="M{x} 101 V114 M{x} 109 V114" />
			<rect x={x - 3} y="98" width="6" height="6" rx="1" fill="var(--color-sky)" />
		{/each}
	</g>
	<line
		x1="0"
		y1="101"
		x2="320"
		y2="101"
		stroke="var(--color-explosion-yellow)"
		stroke-width="2.5"
		stroke-dasharray="7 11"
		class="field-flow"
	/>

	<!-- Birds over the field -->
	<g fill="none" stroke="var(--color-ink)" stroke-width="1.6" stroke-linecap="round" opacity="0.6">
		<path d="M182 22 q4 -4 8 0 q4 -4 8 0" class="bird" />
		<path d="M204 34 q3 -3 6 0 q3 -3 6 0" class="bird" style:animation-delay="-2.4s" />
	</g>
</svg>

<style>
	.beam {
		transform-box: fill-box;
		transform-origin: 50% 50%;
		animation: pump-nod 2.6s ease-in-out infinite alternate;
	}

	.flare {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: flare-flicker 780ms ease-in-out infinite alternate;
	}

	.flare-smoke .puff {
		opacity: 0;
		transform-box: fill-box;
		transform-origin: center;
		animation: flare-smoke 2.4s ease-out infinite;
	}

	.field-flow {
		animation: field-flow 1.1s linear infinite;
	}

	.bird {
		animation: bird-drift 9s ease-in-out infinite alternate;
	}

	@keyframes pump-nod {
		from {
			transform: rotate(-3.5deg);
		}
		to {
			transform: rotate(4.5deg);
		}
	}

	@keyframes flare-flicker {
		from {
			transform: scale(1, 0.84);
			opacity: 0.8;
		}
		to {
			transform: scale(0.86, 1.12);
			opacity: 1;
		}
	}

	@keyframes flare-smoke {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.5);
		}
		35% {
			opacity: 0.4;
		}
		100% {
			opacity: 0;
			transform: translate(6px, -18px) scale(1.8);
		}
	}

	@keyframes field-flow {
		to {
			stroke-dashoffset: -18;
		}
	}

	@keyframes bird-drift {
		from {
			transform: translate(0, 0);
		}
		to {
			transform: translate(10px, -4px);
		}
	}

	.calm .beam,
	.calm .flare,
	.calm .flare-smoke .puff,
	.calm .field-flow,
	.calm .bird {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.beam,
		.flare,
		.flare-smoke .puff,
		.field-flow,
		.bird {
			animation: none;
		}
	}
</style>
