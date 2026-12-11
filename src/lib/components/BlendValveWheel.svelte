<!--
	A manifold hand-wheel for the blend terminal: a red rim, three spokes and a brass hub.
	Drawn around its own origin, so a parent svg or g places it with a transform. The wheel can
	be given an `angle` so it turns with a pump setting; purely decorative and hidden from
	screen readers.
-->
<script lang="ts">
	let { angle = 0, class: className = '' }: { angle?: number; class?: string } = $props();
</script>

<g class="blend-valve {className}" style:rotate="{angle}deg" aria-hidden="true">
	<circle cx="1.5" cy="2" r="12" fill="var(--color-ink)" opacity="0.15" />
	<circle r="12" fill="var(--color-tie-red)" stroke="var(--color-ink)" stroke-width="2.5" />
	<circle r="6.5" fill="none" stroke="var(--color-ink)" stroke-width="2" />
	<path
		d="M0 -9.5 V9.5 M-8.2 -4.7 L8.2 4.7 M-8.2 4.7 L8.2 -4.7"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		stroke-linecap="round"
	/>
	<circle r="3" fill="var(--color-mustard)" stroke="var(--color-ink)" stroke-width="1.8" />
</g>

<style>
	.blend-valve {
		transform-box: fill-box;
		transform-origin: center;
		transition: rotate 350ms var(--ease-spring);
	}

	@media (prefers-reduced-motion: reduce) {
		.blend-valve {
			transition-duration: 0ms;
		}
	}
</style>
