<!--
	A striped lighthouse on its rock, beam sweeping, lantern glowing. Drawn as an SVG group with
	the base at the origin. Purely decorative, and all loops stop under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<g class="lighthouse {className}" aria-hidden="true">
	<!-- the rock it stands on -->
	<path
		d="M-40 6 Q-34 -6 -22 -2 Q-16 -12 -4 -6 Q4 -12 12 -4 Q24 -8 30 2 Q38 0 42 8 Z"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<path
		d="M-28 2 Q-20 -2 -12 1"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="1.6"
		opacity="0.4"
		stroke-linecap="round"
	/>

	<!-- the beam, sweeping across the strait -->
	<g class="lh-beam">
		<path d="M0 -62 L-104 -82 L-104 -40 Z" fill="var(--color-explosion-yellow)" opacity="0.18" />
		<path d="M0 -62 L104 -82 L104 -40 Z" fill="var(--color-explosion-yellow)" opacity="0.18" />
		<path
			d="M0 -62 L-104 -82 L-104 -40 Z"
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="1"
			opacity="0.4"
		/>
		<path
			d="M0 -62 L104 -82 L104 -40 Z"
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="1"
			opacity="0.4"
		/>
	</g>

	<clipPath id="{uid}-tower">
		<path d="M-11 0 L-6 -54 H6 L11 0 Z" />
	</clipPath>

	<!-- the tower, its red bands clipped inside -->
	<path d="M-11 0 L-6 -54 H6 L11 0 Z" fill="var(--color-paper)" />
	<g clip-path="url(#{uid}-tower)">
		<rect x="-12" y="-16" width="24" height="9" fill="var(--color-tie-red)" />
		<rect x="-12" y="-36" width="24" height="9" fill="var(--color-tie-red)" />
		<path d="M-12 0 V-20" stroke="var(--color-ink)" stroke-width="1" opacity="0.15" />
	</g>
	<path
		d="M-11 0 L-6 -54 H6 L11 0 Z"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.8"
		stroke-linejoin="round"
	/>

	<!-- door and portholes -->
	<path d="M-4 0 V-9 Q0 -12 4 -9 V0 Z" fill="var(--color-ink)" />
	<circle
		cx="0"
		cy="-26"
		r="2"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<circle
		cx="0"
		cy="-45"
		r="1.8"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>

	<!-- gallery, lantern room and roof -->
	<rect
		x="-10"
		y="-58"
		width="20"
		height="5"
		rx="1.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M-8 -58 V-54 M8 -58 V-54" stroke="var(--color-ink)" stroke-width="1.2" />
	<rect
		x="-6"
		y="-70"
		width="12"
		height="12"
		rx="1.5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<path d="M0 -70 V-58" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
	<path
		d="M-9 -70 L0 -80 L9 -70 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<circle class="lh-glow" cx="0" cy="-64" r="3" fill="var(--color-paper)" />
</g>

<style>
	.lh-beam {
		transform-box: fill-box;
		transform-origin: 50% 45%;
		animation: lh-sweep 8s ease-in-out infinite alternate;
	}

	.lh-glow {
		animation: lh-glow 2.4s ease-in-out infinite;
	}

	@keyframes lh-sweep {
		from {
			transform: rotate(-6deg);
		}
		to {
			transform: rotate(6deg);
		}
	}

	@keyframes lh-glow {
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lh-beam,
		.lh-glow {
			animation: none;
		}
	}
</style>
