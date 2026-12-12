<!--
	A delegate's arm raised over the table, holding up a red veto card with a crossed-out circle.
	Drawn as an SVG group standing on the table line at the origin, about 58 units tall, so a
	parent can scale it. Purely decorative; the card sways gently unless reduced motion is asked
	for.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="veto-hand {className}" aria-hidden="true">
	<!-- the sleeve -->
	<path
		d="M-9 0 C-10 -10 -9 -18 -6 -23 L7 -23 C9 -16 9 -8 10 0 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<path d="M-4 -4 V-18 M0 -4 V-19" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />

	<!-- the cuff -->
	<rect
		x="-7.5"
		y="-29"
		width="16"
		height="6.5"
		rx="1.6"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		transform="rotate(-4 0 -26)"
	/>

	<!-- the hand -->
	<path
		d="M-6 -28 C-9.5 -33 -5.5 -39 0.5 -38 C6.5 -37 8.5 -31.5 5 -27.5 Z"
		fill="var(--color-skin)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linejoin="round"
	/>
	<path
		d="M-4.5 -32.5 H1.5 M-4 -30 H1.5"
		stroke="var(--color-ink)"
		stroke-width="1"
		stroke-linecap="round"
	/>

	<!-- the card, swaying -->
	<g class="card-sway">
		<line x1="0" y1="-37" x2="0" y2="-43" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(0 -51) rotate(-7)">
			<rect
				x="-12.5"
				y="-9"
				width="25"
				height="18"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-10"
				y="-6.6"
				width="20"
				height="13.2"
				rx="1"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1"
				opacity="0.7"
			/>
			<circle
				cx="0"
				cy="0.2"
				r="4.8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<line
				x1="-3.4"
				y1="-3.2"
				x2="3.4"
				y2="3.6"
				stroke="var(--color-tie-red)"
				stroke-width="2.2"
				stroke-linecap="round"
			/>
		</g>
	</g>
</g>

<style>
	.card-sway {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: card-sway 4.8s ease-in-out infinite;
	}

	@keyframes card-sway {
		0%,
		100% {
			transform: rotate(-1.6deg) translateY(0);
		}
		50% {
			transform: rotate(2deg) translateY(-1.6px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card-sway {
			animation: none;
		}
	}
</style>
