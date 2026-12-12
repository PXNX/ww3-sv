<!--
	A minesweeper launch dragging its net: hull, cabin, funnel and a mesh net with floats and a
	caught mine astern. Drawn as an SVG group with the waterline at the origin. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="sweeper {className}" aria-hidden="true">
	<g class="sweeper-bob">
		<!-- the net, trailing behind the stern -->
		<path
			d="M-26 2 L-66 20 L-50 34 L-30 12 Z"
			fill="var(--color-paper)"
			fill-opacity="0.18"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-dasharray="3 3"
		/>
		<path
			d="M-36 8 L-52 26 M-46 12 L-58 22"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.55"
		/>
		<!-- floats along the net and a caught mine -->
		{#each [[-26, 2], [-40, 12], [-54, 21], [-50, 34]] as [fx, fy] (fx + '-' + fy)}
			<circle
				cx={fx}
				cy={fy}
				r="2.6"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}
		<g transform="translate(-46 23)">
			<circle r="4" fill="var(--color-banner-slate)" stroke="var(--color-ink)" stroke-width="1.4" />
			<path
				d="M-6 -3 L-4 -1 M6 -3 L4 -1 M-6 3 L-4 1 M6 3 L4 1 M0 -6 V-4 M0 6 V4"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linecap="round"
			/>
		</g>

		<!-- wake -->
		<path
			d="M-32 7 Q-20 11 -8 9"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.6"
			opacity="0.5"
			stroke-linecap="round"
		/>
		<path
			d="M26 9 Q36 11 44 9"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.6"
			opacity="0.5"
			stroke-linecap="round"
		/>

		<!-- hull -->
		<path
			d="M-28 0 Q-30 10 -18 11 H20 Q30 9 28 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
			stroke-linejoin="round"
		/>
		<path d="M-22 4 H24" stroke="var(--color-flag-blue)" stroke-width="3" opacity="0.6" />

		<!-- cabin -->
		<rect
			x="-8"
			y="-14"
			width="20"
			height="14"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<rect
			x="-4"
			y="-11"
			width="12"
			height="5"
			rx="1"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>

		<!-- funnel and mast -->
		<rect
			x="14"
			y="-10"
			width="6"
			height="10"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path d="M4 -14 V-28" stroke="var(--color-ink)" stroke-width="1.6" />
		<path
			d="M4 -28 L15 -25 L4 -22 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
	</g>
</g>

<style>
	.sweeper-bob {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: sweeper-ride 4.2s ease-in-out infinite;
	}

	@keyframes sweeper-ride {
		50% {
			transform: translateY(-1.5px) rotate(-1deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sweeper-bob {
			animation: none;
		}
	}
</style>
