<!--
	The centre marker planted where the line started: a striped survey pole with a pennant,
	a paper tag and a crow keeping watch. Purely decorative and hidden from screen readers;
	the pennant settles under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg class="tug-frontline {className}" viewBox="0 0 30 120" aria-hidden="true" focusable="false">
	<!-- the pole, its bands and its metal shoe -->
	<rect class="pole" x="13" y="7" width="4" height="113" rx="1.5" />
	<g class="bands">
		<rect x="13" y="24" width="4" height="9" />
		<rect x="13" y="52" width="4" height="9" />
		<rect x="13" y="80" width="4" height="9" />
		<rect x="13" y="108" width="4" height="9" />
	</g>
	<path class="pole-shoe" d="M13 118 L17 118 L15 120 Z" />

	<!-- the pennant -->
	<g class="pennant">
		<path class="pennant-cloth" d="M17 9 L29 14 L17 19 Z" />
		<path class="pennant-stripe" d="M18 11.2 L25 14 L18 16.8 Z" />
	</g>

	<!-- the tag tied to the pole -->
	<path class="twine" d="M16 56 C12 55 12 51 14 49" />
	<g class="tag" transform="rotate(-8 16 56)">
		<rect x="16" y="51" width="13" height="9" rx="1" />
		<path class="tag-line" d="M18 54 h8 M18 56.5 h6" />
	</g>

	<!-- a crow on the top -->
	<g class="crow" transform="translate(15 6)">
		<path class="crow-feather" d="M-3 1 C-3 -3 1 -5 4 -3 C6 -2 6 0 5 1 C3 3 -1 3 -3 1 Z" />
		<circle class="crow-feather" cx="4" cy="-3" r="1.8" />
		<path class="crow-beak" d="M5.5 -3 L8 -2.4 L5.5 -1.8 Z" />
		<path class="crow-feather" d="M-3 0 L-7 2 L-3 2 Z" />
		<circle class="crow-eye" cx="4.4" cy="-3.5" r="0.5" />
	</g>
</svg>

<style>
	.tug-frontline {
		/* The yard's fixed daylight tones (set on the play field), with the theme tokens as fallback */
		--front-ink: var(--scene-ink, var(--color-ink));
		--front-paper: var(--scene-paper, var(--color-paper));
		--front-slate: var(--scene-slate, var(--color-banner-slate));
	}

	.pole {
		fill: var(--front-paper);
		stroke: var(--front-ink);
		stroke-width: 1.4;
	}

	.bands rect {
		fill: var(--color-tie-red);
		stroke: var(--front-ink);
		stroke-width: 1;
	}

	.pole-shoe {
		fill: var(--front-slate);
		stroke: var(--front-ink);
		stroke-width: 1;
	}

	.pennant {
		transform-box: fill-box;
		transform-origin: left center;
		animation: pennant-wave 2.8s ease-in-out infinite alternate;
	}

	.pennant-cloth {
		fill: var(--color-tie-red);
		stroke: var(--front-ink);
		stroke-width: 1.3;
		stroke-linejoin: round;
	}

	.pennant-stripe {
		fill: var(--color-explosion-yellow);
		stroke: var(--front-ink);
		stroke-width: 0.8;
		stroke-linejoin: round;
	}

	.twine {
		fill: none;
		stroke: var(--front-ink);
		stroke-width: 0.9;
	}

	.tag rect {
		fill: var(--front-paper);
		stroke: var(--front-ink);
		stroke-width: 1.1;
	}

	.tag-line {
		fill: none;
		stroke: var(--front-ink);
		stroke-width: 0.8;
		opacity: 0.6;
	}

	.crow-feather {
		fill: var(--front-ink);
	}

	.crow-beak {
		fill: var(--front-ink);
	}

	.crow-eye {
		fill: var(--front-paper);
	}

	@keyframes pennant-wave {
		from {
			transform: skewY(2deg) scaleX(0.96);
		}
		to {
			transform: skewY(-3deg) scaleX(1.03);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pennant {
			animation: none;
		}
	}
</style>
