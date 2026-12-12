<!--
	The chamber's pendant light: a brass ring under the ceiling with three frosted globes.
	Drawn as an SVG group hanging from its origin, so a parent <svg> places it under the ceiling.
	Purely decorative; the warm glow breathes unless reduced motion is asked for.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const GLOBES = [
		{ x: -14, y: 13 },
		{ x: 0, y: 17 },
		{ x: 14, y: 13 }
	];
</script>

<g class="veto-chandelier {className}" aria-hidden="true">
	<!-- the stem and its brass canopy -->
	<line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ink)" stroke-width="2.4" />
	<ellipse
		cx="0"
		cy="1.4"
		rx="4.4"
		ry="1.6"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
	<circle cx="0" cy="7" r="2" fill="#c9a24a" stroke="var(--color-ink)" stroke-width="1.4" />

	<!-- the brass ring -->
	<path d="M-16 12 Q0 5 16 12" fill="none" stroke="var(--color-ink)" stroke-width="2.6" />
	<path d="M-16 12 Q0 5 16 12" fill="none" stroke="#c9a24a" stroke-width="1.3" />
	<circle cx="-16" cy="12" r="1.6" fill="#c9a24a" stroke="var(--color-ink)" stroke-width="1" />
	<circle cx="16" cy="12" r="1.6" fill="#c9a24a" stroke="var(--color-ink)" stroke-width="1" />

	<!-- three frosted globes -->
	{#each GLOBES as globe (globe.x)}
		<circle
			class="globe-glow"
			cx={globe.x}
			cy={globe.y + 3}
			r="8.5"
			fill="var(--color-explosion-yellow)"
			opacity="0.28"
		/>
		<rect
			x={globe.x - 2.2}
			y={globe.y - 2.4}
			width="4.4"
			height="3.2"
			rx="1"
			fill="#c9a24a"
			stroke="var(--color-ink)"
			stroke-width="1.1"
		/>
		<circle
			cx={globe.x}
			cy={globe.y + 3}
			r="5.2"
			fill="#f7f0da"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle cx={globe.x - 1.6} cy={globe.y + 1.4} r="1.5" fill="var(--color-paper)" />
	{/each}
</g>

<style>
	.globe-glow {
		animation: globe-breathe 4.6s ease-in-out infinite;
	}

	@keyframes globe-breathe {
		0%,
		100% {
			opacity: 0.2;
		}
		50% {
			opacity: 0.36;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.globe-glow {
			animation: none;
		}
	}
</style>
