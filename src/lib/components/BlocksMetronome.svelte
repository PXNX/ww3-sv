<!--
	A toy metronome for the block workshop: a painted wooden pyramid with a swinging arm
	and its tempo weight. Drawn as an SVG group with its feet at the origin, so a parent
	<svg> can place it with a transform. Purely decorative; the swing stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="metronome {className}" aria-hidden="true">
	<!-- the soft shadow under the base -->
	<ellipse cx="1" cy="1" rx="15" ry="2.6" fill="var(--color-ink)" opacity="0.18" />

	<!-- the body: a painted wooden pyramid -->
	<path
		d="M-14 0 L-5 -37 L5 -37 L14 0 Z"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>

	<!-- the inset front face with its tempo scale -->
	<path
		d="M-9 -2.5 L-3.2 -32 L3.2 -32 L9 -2.5 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
	/>
	<path
		d="M-6 -10 H6 M-5 -16 H5 M-4.2 -22 H4.2 M-3.4 -28 H3.4"
		stroke="var(--color-ink)"
		stroke-width="1"
		opacity="0.45"
	/>

	<!-- the plinth -->
	<rect
		x="-16"
		y="-4"
		width="32"
		height="6"
		rx="2"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	/>

	<!-- the arm, pivoting where it disappears into the body -->
	<circle cx="0" cy="-8" r="2.2" fill="var(--color-ink)" />
	<g class="metronome-arm">
		<path d="M0 -8 V-33" stroke="var(--color-ink)" stroke-width="2.4" stroke-linecap="round" />
		<rect
			x="-3.2"
			y="-26"
			width="6.4"
			height="7"
			rx="1.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
	</g>
</g>

<style>
	.metronome-arm {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: metronome-swing 800ms ease-in-out infinite alternate;
	}

	@keyframes metronome-swing {
		from {
			transform: rotate(-13deg);
		}
		to {
			transform: rotate(13deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.metronome-arm {
			animation: none;
		}
	}
</style>
