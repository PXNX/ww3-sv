<!--
	A mug of coffee on the control desk, with two curls of steam. Drawn around the base of the
	cup, so the scene places it on the desk. Decorative: hidden from screen readers, and the
	steam stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="feed-coffee {className}" aria-hidden="true">
	<ellipse cx="3" cy="0" rx="17" ry="3" fill="var(--color-ink)" opacity="0.15" />
	<!-- the saucer -->
	<ellipse
		cx="0"
		cy="-1"
		rx="15"
		ry="3.5"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<!-- the handle -->
	<path
		d="M9 -12 Q17 -13 15 -7 Q14 -3.5 9 -5"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<!-- the cup and the coffee -->
	<path
		d="M-10 -2 L-8 -16 H8 L10 -2 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<ellipse cx="0" cy="-16" rx="8" ry="2" fill="var(--color-ink)" opacity="0.65" />
	<!-- the mustard band -->
	<path d="M-9 -8 H9" stroke="var(--color-mustard)" stroke-width="3" />
	<path d="M-9 -8 H9" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.3" />
	<!-- the steam -->
	<path
		class="steam steam-a"
		d="M-3 -19 C-6 -23 0 -25 -3 -29"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linecap="round"
	/>
	<path
		class="steam steam-b"
		d="M3 -19 C6 -23 0 -25 3 -29"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-linecap="round"
	/>
</g>

<style>
	.steam {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: steam-rise 3.4s ease-in-out infinite;
	}

	.steam-b {
		animation-delay: 1.7s;
	}

	@keyframes steam-rise {
		0% {
			opacity: 0;
			transform: translateY(2px) scaleY(0.8);
		}
		35% {
			opacity: 0.8;
		}
		100% {
			opacity: 0;
			transform: translateY(-5px) scaleY(1.2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.steam {
			animation: none;
			opacity: 0.5;
		}
	}
</style>
