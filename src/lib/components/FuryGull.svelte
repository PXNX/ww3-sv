<!--
	A perched gull sticker: a heavy-outlined paper bird with a sand wing and a mustard beak.
	It renders as an SVG group, so it can perch inside a bigger scene or be wrapped in its own
	<svg> where it stands alone. Purely decorative, bobbing gently unless reduced motion is asked.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="fury-gull {className}" aria-hidden="true">
	<path class="gull-legs" d="M29 36 L27 45 M37 36 L39 45" />
	<path class="gull-feet" d="M23 45 H31 M35 45 H43" />
	<path class="gull-tail" d="M14 26 L3 20 L7 31 Z" />
	<ellipse class="gull-body" cx="28" cy="27" rx="17" ry="11" />
	<path class="gull-wing" d="M18 24 Q29 14 42 24 Q33 33 19 30 Z" />
	<circle class="gull-head" cx="45" cy="17" r="8.5" />
	<path class="gull-beak" d="M52 14 L64 18 L52 22 Z" />
	<circle class="gull-eye" cx="47" cy="15" r="2" />
</g>

<style>
	.gull-legs,
	.gull-feet {
		fill: none;
		stroke: var(--color-ink);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.gull-tail {
		fill: var(--color-sand);
		stroke: var(--color-ink);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.gull-body,
	.gull-head {
		fill: var(--color-paper);
		stroke: var(--color-ink);
		stroke-width: 3;
	}
	.gull-wing {
		fill: var(--color-sand);
		stroke: var(--color-ink);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.gull-beak {
		fill: var(--color-mustard);
		stroke: var(--color-ink);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.gull-eye {
		fill: var(--color-ink);
	}

	.fury-gull {
		animation: gull-bob 3.6s ease-in-out infinite;
	}
	@keyframes gull-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 -2px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fury-gull {
			animation: none;
		}
	}
</style>
