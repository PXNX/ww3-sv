<!--
	Expanding sonar rings, drawn as an SVG group around the origin so a parent <svg> can place
	them on a periscope or a radar blip. Purely decorative, and still under reduced motion.
-->
<script lang="ts">
	let { rings = 3, class: className = '' }: { rings?: number; class?: string } = $props();
</script>

<g class="sonar {className}" aria-hidden="true">
	{#each Array.from({ length: rings }, (_, index) => index) as ring (ring)}
		<ellipse
			class="sonar-ring"
			style:animation-delay="{ring * 0.9}s"
			rx="20"
			ry="6"
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="2"
		/>
	{/each}
</g>

<style>
	.sonar-ring {
		transform-box: fill-box;
		transform-origin: center;
		opacity: 0;
		animation: sonar-ping 2.8s ease-out infinite;
	}

	@keyframes sonar-ping {
		0% {
			transform: scale(0.3);
			opacity: 0.9;
		}
		60% {
			opacity: 0.35;
		}
		100% {
			transform: scale(2.4);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sonar-ring {
			animation: none;
			opacity: 0.35;
		}

		.sonar-ring:not(:first-child) {
			display: none;
		}
	}
</style>
