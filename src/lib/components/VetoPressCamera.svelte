<!--
	A press camera on its tripod for the chamber's press row, with a big round flash reflector
	that pops now and then. Drawn as an SVG group with the tripod's feet at the origin. Purely
	decorative; a parent can stagger two cameras with --flash-delay, and the pop stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="veto-press {className}" aria-hidden="true">
	<ellipse cx="2" cy="1" rx="16" ry="2.8" fill="var(--color-ink)" opacity="0.16" />

	<!-- the tripod -->
	<path
		d="M0 -17 L-12 0 M0 -17 L12 0 M0 -17 V0"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linecap="round"
	/>
	<path d="M0 -17 V-26" stroke="var(--color-ink)" stroke-width="2.4" />

	<!-- the camera body -->
	<rect
		x="-11"
		y="-38"
		width="22"
		height="14"
		rx="2.5"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	/>
	<rect
		x="-4"
		y="-41"
		width="8"
		height="4"
		rx="1"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<rect x="-8" y="-35.5" width="16" height="3" rx="1" fill="var(--color-paper)" opacity="0.35" />

	<!-- the lens -->
	<circle
		cx="0"
		cy="-31"
		r="5.4"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.9"
	/>
	<circle cx="0" cy="-31" r="2.4" fill="var(--color-ink)" />
	<circle cx="-1" cy="-32" r="0.9" fill="var(--color-paper)" />

	<!-- the flash reflector on its arm -->
	<path d="M11 -37 L16 -43" stroke="var(--color-ink)" stroke-width="1.9" />
	<g transform="translate(17 -47)">
		<circle
			r="6.4"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.9"
		/>
		<circle r="2.6" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.1" />
		<g class="camera-pop">
			<path
				d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-linejoin="round"
			/>
			<circle r="2.6" fill="var(--color-paper)" />
		</g>
	</g>

	<!-- the press card tucked into the camera -->
	<g transform="translate(-10 -27) rotate(-6)">
		<rect
			width="7"
			height="9"
			rx="0.8"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.1"
		/>
		<rect x="1" y="1" width="5" height="3" fill="var(--color-tie-red)" />
		<path d="M1.6 6 H5.4 M1.6 7.6 H4.4" stroke="var(--color-ink)" stroke-width="0.7" />
	</g>
</g>

<style>
	.camera-pop {
		transform-box: fill-box;
		transform-origin: center;
		opacity: 0;
		animation: camera-pop 6.2s ease-out infinite;
		animation-delay: var(--flash-delay, 0s);
	}

	@keyframes camera-pop {
		0%,
		82%,
		100% {
			opacity: 0;
			transform: scale(0.3);
		}
		84% {
			opacity: 1;
			transform: scale(1.25);
		}
		88% {
			opacity: 0.9;
			transform: scale(1);
		}
		92% {
			opacity: 0;
			transform: scale(0.65);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.camera-pop {
			animation: none;
		}
	}
</style>
