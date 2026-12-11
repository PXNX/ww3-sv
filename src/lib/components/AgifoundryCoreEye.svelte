<!--
	The AGI's eye: a machined paper ring around a blue iris that grows with the AGI level,
	with a slow blink and a scanning ring while training. It is drawn as an SVG group around
	its own origin, so the parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let {
		level = 0,
		training = false
	}: {
		level?: number;
		training?: boolean;
	} = $props();

	const bolts = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
	const lvl = $derived(Math.max(0, Math.min(8, Math.round(level))));
	const iris = $derived(15 + lvl * 2.4);
	const pupil = $derived(5.5 + lvl * 0.55);
</script>

<g class="core-eye" class:core-eye-training={training} aria-hidden="true">
	<!-- the hard offset shadow, then the machined ring -->
	<circle cx="4" cy="5" r="46" fill="var(--color-ink)" opacity="0.22" />
	<circle r="46" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="5" />
	<circle
		r="38"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
		opacity="0.5"
	/>

	<!-- bolts around the rim -->
	{#each bolts as angle (angle)}
		<circle
			cx={Math.cos(angle) * 42}
			cy={Math.sin(angle) * 42}
			r="2.4"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
	{/each}

	<!-- the glass reflection across the top-left -->
	<path
		d="M-30 -20 A37 37 0 0 1 -8 -35"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="4"
		stroke-linecap="round"
		opacity="0.8"
	/>

	<g class="core-eye-blink">
		<circle r={iris} fill="var(--color-flag-blue)" stroke="var(--color-ink)" stroke-width="3.5" />
		<circle
			r={iris * 0.72}
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="2.5"
			stroke-dasharray="3 5"
			opacity="0.8"
		/>
		<ellipse rx={pupil} ry={pupil * 1.2} fill="var(--color-ink)" />
		<circle
			cx={-iris * 0.34}
			cy={-iris * 0.42}
			r={Math.max(2.5, iris * 0.16)}
			fill="var(--color-paper)"
			opacity="0.85"
		/>
		<circle
			cx={iris * 0.3}
			cy={iris * 0.34}
			r={Math.max(1.4, iris * 0.08)}
			fill="var(--color-paper)"
			opacity="0.6"
		/>
	</g>

	{#if training}
		<circle
			class="core-eye-scan"
			r={iris + 6}
			fill="none"
			stroke="var(--color-explosion-yellow)"
			stroke-width="2.5"
			stroke-dasharray="7 9"
		/>
	{/if}
</g>

<style>
	.core-eye-blink {
		transform-box: fill-box;
		transform-origin: center;
		animation: core-blink 7.5s infinite;
	}

	.core-eye-scan {
		transform-box: fill-box;
		transform-origin: center;
		animation: core-spin 5s linear infinite;
	}

	@keyframes core-blink {
		0%,
		91%,
		100% {
			transform: scaleY(1);
		}
		93%,
		95% {
			transform: scaleY(0.08);
		}
	}

	@keyframes core-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.core-eye-blink,
		.core-eye-scan {
			animation: none;
		}
	}
</style>
