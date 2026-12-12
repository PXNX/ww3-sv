<!--
	A press camera on a tripod with a flash bulb, for the hearing room's press row. Drawn as an
	SVG group with the tripod's feet at the origin. Purely decorative; the flash pops now and
	then unless reduced motion is asked for. A parent can stagger two cameras with --flash-delay.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="press-camera {className}" aria-hidden="true">
	<ellipse cx="3" cy="1" rx="17" ry="3" fill="var(--color-ink)" opacity="0.16" />

	<!-- the tripod -->
	<path
		d="M0 -17 L-13 0 M0 -17 L13 0 M0 -17 V0"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linecap="round"
	/>

	<!-- the camera body -->
	<rect
		x="-12"
		y="-31"
		width="24"
		height="15"
		rx="2.5"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-4"
		y="-34"
		width="8"
		height="4"
		rx="1"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the lens -->
	<circle
		cx="0"
		cy="-23.5"
		r="5.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle cx="0" cy="-23.5" r="2.2" fill="var(--color-ink)" />

	<!-- the flash bulb on its arm -->
	<path d="M12 -30 L17 -35" stroke="var(--color-ink)" stroke-width="2" />
	<g transform="translate(18 -39)">
		<circle
			r="6.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle r="2.6" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.2" />
		<g class="camera-flash">
			<path
				d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<circle r="2.5" fill="var(--color-paper)" />
		</g>
	</g>
</g>

<style>
	.camera-flash {
		transform-box: fill-box;
		transform-origin: center;
		opacity: 0;
		animation: camera-flash 5.4s ease-out infinite;
		animation-delay: var(--flash-delay, 0s);
	}

	@keyframes camera-flash {
		0%,
		84%,
		100% {
			opacity: 0;
			transform: scale(0.3);
		}
		86% {
			opacity: 1;
			transform: scale(1.2);
		}
		90% {
			opacity: 0.9;
			transform: scale(1);
		}
		94% {
			opacity: 0;
			transform: scale(0.7);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.camera-flash {
			animation: none;
		}
	}
</style>
