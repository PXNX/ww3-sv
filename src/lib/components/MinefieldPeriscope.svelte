<!--
	A submarine periscope poking out of the swell: tube, head with its lens, a pennant and a
	blinking beacon. Drawn as an SVG group with the waterline at the origin. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="periscope {className}" aria-hidden="true">
	<!-- the wake at the waterline -->
	<ellipse
		cx="0"
		cy="0"
		rx="30"
		ry="7"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.6"
		opacity="0.45"
	/>
	<ellipse
		cx="0"
		cy="0"
		rx="17"
		ry="4"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		opacity="0.85"
	/>

	<!-- the tube -->
	<path d="M-4 0 V-34" stroke="var(--color-ink)" stroke-width="9" stroke-linecap="round" />
	<path
		d="M-4 0 V-34"
		stroke="var(--color-banner-slate)"
		stroke-width="4.5"
		stroke-linecap="round"
	/>
	<path
		d="M-6 -6 V-28"
		stroke="var(--color-paper)"
		stroke-width="1.2"
		opacity="0.35"
		stroke-linecap="round"
	/>

	<!-- the head, its lens facing right -->
	<path
		d="M-12 -48 H6 Q14 -48 14 -40 V-36 Q14 -32 6 -32 H-12 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.6"
		stroke-linejoin="round"
	/>
	<rect
		x="6"
		y="-44"
		width="9"
		height="6"
		rx="1.5"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
	/>
	<circle cx="10.5" cy="-41" r="1.2" fill="var(--color-paper)" />

	<!-- antenna, beacon and pennant -->
	<path d="M-12 -48 V-60" stroke="var(--color-ink)" stroke-width="2" />
	<circle
		class="peri-beacon"
		cx="-12"
		cy="-62"
		r="2.4"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path
		d="M-12 -56 L-25 -52 L-12 -48 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
		stroke-linejoin="round"
	/>
</g>

<style>
	.peri-beacon {
		animation: peri-blink 1.8s steps(1) infinite;
	}

	@keyframes peri-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.25;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.peri-beacon {
			animation: none;
		}
	}
</style>
