<!--
	The harbor control tower on the eastern cliff: a lookout cabin, a sweeping radar and a
	blinking beacon. Drawn as an SVG group with its base at the origin. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="control-tower {className}" aria-hidden="true">
	<!-- hard offset shadow -->
	<path
		d="M-16 4 V-66 H18 V4 Z"
		fill="var(--color-ink)"
		opacity="0.18"
		transform="translate(4 4)"
	/>

	<!-- the concrete shaft and its window rows -->
	<rect
		x="-14"
		y="-64"
		width="28"
		height="68"
		rx="2"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.8"
	/>
	{#each [-52, -38, -24] as y (y)}
		<rect
			x="-9"
			{y}
			width="18"
			height="7"
			rx="1.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path
			d="M-3 {y} V{y + 7} M3 {y} V{y + 7}"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.5"
		/>
	{/each}
	<rect x="-4" y="-8" width="8" height="12" fill="var(--color-ink)" />

	<!-- the lookout cabin -->
	<rect
		x="-20"
		y="-84"
		width="40"
		height="20"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.8"
	/>
	<rect
		x="-15"
		y="-79"
		width="30"
		height="8"
		rx="1"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<path d="M-5 -79 V-71 M5 -79 V-71" stroke="var(--color-ink)" stroke-width="1" opacity="0.6" />
	<path d="M-20 -84 H20" stroke="var(--color-ink)" stroke-width="2" />

	<!-- roof, mast and the sweeping radar -->
	<path
		d="M-22 -84 H22 L14 -92 H-14 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<path d="M0 -92 V-112" stroke="var(--color-ink)" stroke-width="2.6" />
	<g class="ct-radar">
		<path
			d="M0 -108 Q-10 -112 -12 -104 Q-6 -102 0 -106 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path
			d="M0 -108 Q10 -112 12 -104 Q6 -102 0 -106 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
	</g>
	<circle
		class="ct-beacon"
		cx="0"
		cy="-114"
		r="2.6"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- a signal pennant -->
	<path
		d="M14 -92 V-104 L26 -100 L14 -96 Z"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
		stroke-linejoin="round"
	/>
</g>

<style>
	.ct-radar {
		transform-box: fill-box;
		transform-origin: center;
		animation: ct-sweep 3.6s linear infinite;
	}

	.ct-beacon {
		animation: ct-blink 1.6s steps(1) infinite;
	}

	@keyframes ct-sweep {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes ct-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.2;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ct-radar,
		.ct-beacon {
			animation: none;
		}
	}
</style>
