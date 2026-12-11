<!--
	A chunky pressure gauge dial for the Pipeline Panic control room: paper face, ink ticks with a
	red danger zone, and a needle that swings to the value and shivers while the line is under
	pressure. Purely decorative unless a label is passed.
-->
<script lang="ts">
	let {
		value = 0.4,
		active = false,
		reducedMotion = false,
		label,
		class: className = ''
	}: {
		/** Needle position, 0 (empty) to 1 (red line) */
		value?: number;
		/** Under pressure: the needle shivers */
		active?: boolean;
		reducedMotion?: boolean;
		/** Accessible name; without one the gauge is hidden from assistive tech */
		label?: string;
		class?: string;
	} = $props();

	const angle = $derived(-120 + Math.min(1, Math.max(0, value)) * 240);
	const ticks = Array.from({ length: 13 }, (_, index) => index);
</script>

<svg
	viewBox="0 0 100 100"
	class={className}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
	focusable="false"
>
	<circle
		cx="50"
		cy="50"
		r="45"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="7"
	/>
	<circle
		cx="50"
		cy="50"
		r="35"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-opacity="0.2"
	/>
	{#each ticks as tick (tick)}
		{@const sweep = -120 + tick * 20}
		{@const danger = tick >= 10}
		<line
			x1="50"
			y1="12"
			x2="50"
			y2={tick % 2 === 0 ? 20 : 17}
			stroke={danger ? 'var(--color-tie-red)' : 'var(--color-ink)'}
			stroke-width={tick % 2 === 0 ? 3 : 2}
			stroke-linecap="round"
			stroke-opacity={danger ? 0.9 : 0.65}
			transform="rotate({sweep} 50 50)"
		/>
	{/each}
	<g class="gauge-turn" style:transform="rotate({angle}deg)">
		<g class="gauge-needle" class:jitter={active && !reducedMotion}>
			<path
				d="M 45 54 L 50 15 L 55 54 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>
	</g>
	<circle cx="50" cy="50" r="8" fill="var(--color-ink)" />
	<circle cx="50" cy="50" r="3.5" fill="var(--color-mustard)" />
	<ellipse
		cx="38"
		cy="34"
		rx="14"
		ry="8"
		fill="var(--color-paper)"
		opacity="0.28"
		transform="rotate(-28 38 34)"
	/>
</svg>

<style>
	.gauge-turn {
		transform-box: view-box;
		transform-origin: 50px 50px;
		transition: transform 500ms var(--ease-spring);
	}

	.gauge-needle {
		transform-box: view-box;
		transform-origin: 50px 50px;
	}

	.jitter {
		animation: gauge-shiver 1.4s ease-in-out infinite;
	}

	@keyframes gauge-shiver {
		0%,
		100% {
			transform: rotate(0deg);
		}
		28% {
			transform: rotate(-2.4deg);
		}
		55% {
			transform: rotate(1.8deg);
		}
		78% {
			transform: rotate(-1.2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.jitter {
			animation: none;
		}
		.gauge-turn {
			transition: none;
		}
	}
</style>
