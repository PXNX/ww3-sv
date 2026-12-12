<!--
	A duckboard walkway over the mud: two runners, cross slats, nails and a hard ink
	shadow. Purely decorative and hidden from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const planks = Array.from({ length: 16 }, (_, index) => index);
</script>

<svg
	class="tug-duckboards {className}"
	viewBox="0 0 200 28"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
>
	<g class="duck-shadow" transform="translate(2 3)">
		<rect x="0" y="4" width="200" height="5" rx="2.5" />
		<rect x="0" y="20" width="200" height="5" rx="2.5" />
		{#each planks as plank (plank)}
			<rect x={plank * 12.5 + 1.5} y="1" width="8" height="26" rx="1.6" />
		{/each}
	</g>

	<g class="duck-beams">
		<rect x="0" y="4" width="200" height="5" rx="2.5" />
		<rect x="0" y="20" width="200" height="5" rx="2.5" />
	</g>

	{#each planks as plank, index (plank)}
		<rect
			class="duck-plank"
			class:duck-plank-alt={index % 3 === 1}
			x={plank * 12.5 + 1.5}
			y="1"
			width="8"
			height="26"
			rx="1.6"
		/>
		<path class="duck-shine" d="M{plank * 12.5 + 3} 4 v20" />
		<path class="duck-nail" d="M{plank * 12.5 + 4.4} 6 h1.5 M{plank * 12.5 + 4.4} 21 h1.5" />
	{/each}

	<g class="duck-mud">
		<ellipse cx="26" cy="25" rx="9" ry="2.6" />
		<ellipse cx="96" cy="24" rx="14" ry="2.2" />
		<ellipse cx="164" cy="25.5" rx="11" ry="2.8" />
	</g>
</svg>

<style>
	.tug-duckboards {
		/* The yard's fixed daylight tones (set on the play field), with the theme tokens as fallback */
		--duck-ink: var(--scene-ink, var(--color-ink));
		--duck-sand: var(--scene-sand, var(--color-sand));
		--duck-paper: var(--scene-paper, var(--color-paper));
	}

	.duck-shadow rect {
		fill: var(--duck-ink);
		opacity: 0.4;
	}

	.duck-beams rect {
		fill: color-mix(in srgb, var(--duck-sand) 42%, var(--duck-ink));
		stroke: var(--duck-ink);
		stroke-width: 1.2;
		vector-effect: non-scaling-stroke;
	}

	.duck-plank {
		fill: color-mix(in srgb, var(--duck-sand) 72%, var(--color-mustard));
		stroke: var(--duck-ink);
		stroke-width: 1.1;
		vector-effect: non-scaling-stroke;
	}

	.duck-plank-alt {
		fill: color-mix(in srgb, var(--duck-sand) 54%, var(--color-mustard));
	}

	.duck-shine {
		fill: none;
		stroke: var(--duck-paper);
		stroke-width: 1;
		opacity: 0.45;
		vector-effect: non-scaling-stroke;
	}

	.duck-nail {
		fill: none;
		stroke: var(--duck-ink);
		stroke-width: 1;
		opacity: 0.65;
		vector-effect: non-scaling-stroke;
	}

	.duck-mud ellipse {
		fill: color-mix(in srgb, var(--duck-sand) 26%, var(--duck-ink));
		opacity: 0.75;
	}
</style>
