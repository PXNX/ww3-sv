<!--
	A crate of fish: two blue fish flopping over the rim of a slatted mustard box. Rendered as an
	SVG group so scenes can drop it in; purely decorative, and it holds still under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="fury-fish-crate {className}" aria-hidden="true">
	<g class="crate-fish">
		<ellipse cx="23" cy="15" rx="11" ry="5" />
		<path d="M13 15 L4 9 L4 21 Z" />
		<circle class="crate-fish-eye" cx="30" cy="13" r="1.6" />
	</g>
	<g class="crate-fish crate-fish-second">
		<ellipse cx="47" cy="13" rx="9" ry="4.5" />
		<path d="M39 13 L31 8 L31 18 Z" />
		<circle class="crate-fish-eye" cx="52" cy="11.5" r="1.4" />
	</g>
	<rect class="crate-box" x="5" y="21" width="60" height="35" rx="2" />
	<path class="crate-slat" d="M5 31 H65 M5 43 H65 M20 21 V56 M38 21 V56 M54 21 V56" />
	<path class="crate-brace" d="M7 54 L63 23" />
</g>

<style>
	.crate-fish ellipse,
	.crate-fish path {
		fill: var(--color-flag-blue);
		stroke: var(--color-ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.crate-fish-eye {
		fill: var(--color-paper);
		stroke: none;
	}
	.crate-box {
		fill: var(--color-mustard);
		stroke: var(--color-ink);
		stroke-width: 3;
		stroke-linejoin: round;
	}
	.crate-slat {
		fill: none;
		stroke: var(--color-ink);
		stroke-width: 1.5;
		opacity: 0.55;
	}
	.crate-brace {
		fill: none;
		stroke: var(--color-ink);
		stroke-width: 2;
		opacity: 0.75;
	}

	.crate-fish {
		transform-box: fill-box;
		transform-origin: center;
		animation: fish-flop 5.2s ease-in-out infinite;
	}
	.crate-fish-second {
		animation-delay: -2.4s;
	}
	@keyframes fish-flop {
		0%,
		84%,
		100% {
			rotate: 0deg;
		}
		88% {
			rotate: -6deg;
		}
		92% {
			rotate: 4deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.crate-fish {
			animation: none;
		}
	}
</style>
