<!--
	The near trench lip: a jagged mud bank with sandbags, a periscope, a helmet left on the
	parapet and coils of barbed wire, all in the sticker style with ink outlines and hard
	shadows. The bottom of the strip is plain mud, so a wider field can crop it. Purely
	decorative and hidden from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();

	/** The sandbag rows on each parapet: [x, y] pairs, mirrored for the other side */
	const bags = [
		[8, 15],
		[30, 15],
		[52, 15],
		[18, 7],
		[40, 7]
	];
</script>

<svg
	class="tug-trench {className}"
	viewBox="0 0 400 60"
	preserveAspectRatio="xMidYMin slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<rect id="{uid}-bag" width="26" height="11" rx="5.5" />
	</defs>

	<!-- the bank, with a lighter lip along its broken edge -->
	<path
		class="bank"
		d="M0 22 L12 18 L20 22 L32 16 L44 20 L56 15 L68 19 L80 14 L92 18 L104 15 L116 20 L128 16 L140 21 L152 18 L164 22 L176 19 L188 23 L200 20 L212 24 L224 21 L236 24 L248 21 L260 23 L272 20 L284 24 L296 21 L308 24 L320 20 L332 23 L344 18 L356 21 L368 16 L380 20 L392 17 L400 21 L400 60 L0 60 Z"
	/>
	<path
		class="bank-lip"
		d="M0 22 L12 18 L20 22 L32 16 L44 20 L56 15 L68 19 L80 14 L92 18 L104 15 L116 20 L128 16 L140 21 L152 18 L164 22 L176 19 L188 23 L200 20 L212 24 L224 21 L236 24 L248 21 L260 23 L272 20 L284 24 L296 21 L308 24 L320 20 L332 23 L344 18 L356 21 L368 16 L380 20 L392 17 L400 21"
	/>
	<ellipse class="puddle" cx="196" cy="34" rx="46" ry="4" />
	<ellipse class="puddle-shine" cx="186" cy="33.2" rx="18" ry="1.4" />

	<!-- sandbags piled at both ends, each with its hard ink shadow -->
	<g class="bag-shadow" transform="translate(1.6 2.2)">
		{#each bags as [x, y] (x + '-' + y)}
			<use href="#{uid}-bag" {x} {y} />
			<use href="#{uid}-bag" x={392 - x - 26} {y} />
		{/each}
	</g>
	<g class="bags">
		{#each bags as [x, y], index (x + '-' + y)}
			<use class="bag" class:bag-alt={index % 2 === 1} href="#{uid}-bag" {x} {y} />
			<use class="bag" class:bag-alt={index % 2 === 1} href="#{uid}-bag" x={392 - x - 26} {y} />
		{/each}
	</g>

	<!-- the periscope peeking over the left parapet -->
	<g class="periscope">
		<rect class="peri-pole" x="82" y="2" width="5" height="18" />
		<rect class="peri-head" x="76" y="0" width="18" height="8" rx="2" />
		<rect class="peri-lens" x="79" y="2" width="5" height="4" rx="1" />
		<path class="peri-grip" d="M83 8 h3 M83 12 h3" />
	</g>

	<!-- a helmet left on the right parapet -->
	<g class="helmet">
		<path class="helmet-dome" d="M288 13 C288 5 298 1 305 2 C313 3 318 8 318 13 Z" />
		<path class="helmet-brim" d="M284 13 L322 13 L319 16 L287 16 Z" />
		<path class="helmet-line" d="M292 10 C296 6 304 5 311 8" />
	</g>

	<!-- concertina wire coiled along the lip -->
	<g class="wire">
		<path d="M104 12 C110 4 118 4 124 12 C130 20 138 20 144 12 C150 4 158 4 164 12" />
		<path d="M104 17 C110 9 118 9 124 17 C130 25 138 25 144 17 C150 9 158 9 164 17" />
		<path d="M232 12 C238 4 246 4 252 12 C258 20 266 20 272 12 C278 4 286 4 292 12" />
		<path d="M232 17 C238 9 246 9 252 17 C258 25 266 25 272 17 C278 9 286 9 292 17" />
		<g class="barbs">
			<path d="M112 6 l-4 -4 M112 6 l4 -4 M136 6 l-4 -4 M136 6 l4 -4 M160 6 l-4 -4 M160 6 l4 -4" />
			<path d="M240 6 l-4 -4 M240 6 l4 -4 M264 6 l-4 -4 M264 6 l4 -4 M288 6 l-4 -4 M288 6 l4 -4" />
		</g>
	</g>

	<!-- a bully-beef tin and its spoon, half sunk in the mud -->
	<g class="tin">
		<rect x="300" y="20" width="16" height="10" rx="2" />
		<ellipse class="tin-top" cx="308" cy="20" rx="8" ry="2.4" />
		<path class="tin-spoon" d="M316 23 l10 5" />
		<ellipse
			class="tin-spoon-bowl"
			cx="327"
			cy="29"
			rx="2.2"
			ry="1.3"
			transform="rotate(24 327 29)"
		/>
	</g>

	<!-- mud flecks on the bank -->
	<g class="flecks">
		<ellipse cx="70" cy="26" rx="4" ry="1.2" />
		<ellipse cx="150" cy="28" rx="6" ry="1.4" />
		<ellipse cx="250" cy="27" rx="5" ry="1.2" />
		<ellipse cx="330" cy="27" rx="7" ry="1.5" />
	</g>
</svg>

<style>
	.tug-trench {
		/* The yard's fixed daylight tones (set on the play field), with the theme tokens as fallback */
		--trench-ink: var(--scene-ink, var(--color-ink));
		--trench-sand: var(--scene-sand, var(--color-sand));
		--trench-paper: var(--scene-paper, var(--color-paper));
		--trench-slate: var(--scene-slate, var(--color-banner-slate));
	}

	.bank {
		fill: color-mix(in srgb, var(--color-mustard) 24%, var(--trench-ink));
		stroke: var(--trench-ink);
		stroke-width: 2.4;
		stroke-linejoin: round;
	}

	.bank-lip {
		fill: none;
		stroke: color-mix(in srgb, var(--trench-sand) 70%, var(--trench-ink));
		stroke-width: 1.6;
		opacity: 0.65;
	}

	.puddle {
		fill: var(--trench-slate);
		opacity: 0.4;
	}

	.puddle-shine {
		fill: var(--trench-paper);
		opacity: 0.45;
	}

	.bag-shadow use {
		fill: var(--trench-ink);
		opacity: 0.45;
	}

	.bag {
		fill: color-mix(in srgb, var(--trench-sand) 78%, var(--color-mustard));
		stroke: var(--trench-ink);
		stroke-width: 1.6;
	}

	.bag-alt {
		fill: color-mix(in srgb, var(--trench-sand) 58%, var(--color-mustard));
	}

	.peri-pole {
		fill: var(--trench-slate);
		stroke: var(--trench-ink);
		stroke-width: 1.6;
	}

	.peri-head {
		fill: color-mix(in srgb, var(--trench-slate) 70%, var(--trench-paper));
		stroke: var(--trench-ink);
		stroke-width: 1.6;
	}

	.peri-lens {
		fill: var(--color-flag-blue);
		stroke: var(--trench-ink);
		stroke-width: 1.2;
	}

	.peri-grip {
		fill: none;
		stroke: var(--trench-ink);
		stroke-width: 1.2;
	}

	.helmet-dome {
		fill: var(--color-khaki);
		stroke: var(--trench-ink);
		stroke-width: 1.8;
	}

	.helmet-brim {
		fill: color-mix(in srgb, var(--color-khaki) 70%, var(--trench-ink));
		stroke: var(--trench-ink);
		stroke-width: 1.6;
	}

	.helmet-line {
		fill: none;
		stroke: var(--trench-paper);
		stroke-width: 1.1;
		opacity: 0.5;
	}

	.wire path {
		fill: none;
		stroke: var(--trench-ink);
		stroke-width: 1.4;
		stroke-linecap: round;
	}

	.barbs path {
		stroke-width: 1.1;
	}

	.tin rect,
	.tin-top {
		fill: color-mix(in srgb, var(--trench-slate) 56%, var(--trench-paper));
		stroke: var(--trench-ink);
		stroke-width: 1.4;
	}

	.tin-spoon {
		fill: none;
		stroke: var(--trench-ink);
		stroke-width: 1.4;
		stroke-linecap: round;
	}

	.tin-spoon-bowl {
		fill: color-mix(in srgb, var(--trench-slate) 56%, var(--trench-paper));
		stroke: var(--trench-ink);
		stroke-width: 1;
	}

	.flecks ellipse {
		fill: color-mix(in srgb, var(--color-mustard) 30%, var(--trench-ink));
		opacity: 0.85;
	}
</style>
