<!--
	The moderation stamp press: a chunky red stamp on a mustard arm over the anvil, with a card
	under it that takes a star mark on every thump. Drawn around the base of the press, so the
	scene places it on the floor. Decorative: hidden from screen readers, and the thump stops
	under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="stamp-press {className}" aria-hidden="true">
	<ellipse cx="3" cy="0" rx="32" ry="4" fill="var(--color-ink)" opacity="0.16" />
	<!-- the base and the anvil -->
	<rect
		x="-30"
		y="-9"
		width="60"
		height="9"
		rx="2.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-22"
		y="-16"
		width="44"
		height="7"
		rx="1.5"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.2"
	/>
	<!-- the card under the stamp -->
	<g transform="translate(-16 -26) rotate(-4)">
		<rect
			width="32"
			height="10"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M4 4 H22 M4 7 H15" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
		<g transform="translate(21 5) rotate(-12)">
			<g class="stamp-mark">
				<path
					d="M0 -4 L1.2 -1.2 L4 -0.8 L2 1.1 L2.5 4 L0 2.5 L-2.5 4 L-2 1.1 L-4 -0.8 L-1.2 -1.2 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
			</g>
		</g>
	</g>
	<!-- the column, the arm and the handle -->
	<rect
		x="-24"
		y="-54"
		width="9"
		height="38"
		fill="var(--color-sky)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-28"
		y="-61"
		width="48"
		height="9"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<circle
		cx="21"
		cy="-63"
		r="6.5"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<circle cx="19" cy="-65" r="1.8" fill="var(--color-paper)" opacity="0.55" />
	<circle cx="-19.5" cy="-55" r="1.3" fill="var(--color-ink)" opacity="0.6" />
	<!-- the press head -->
	<g class="press-head">
		<rect
			x="0"
			y="-54"
			width="6"
			height="22"
			rx="1"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="-9"
			y="-34"
			width="24"
			height="11"
			rx="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M3 -29 l1.3 2.8 l3 0.4 l-2.2 2.1 l0.6 3 l-2.7 -1.5 l-2.7 1.5 l0.6 -3 l-2.2 -2.1 l3 -0.4 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>
</g>

<style>
	.press-head {
		animation: press-thump 4s ease-in-out infinite;
	}

	.stamp-mark {
		transform-box: fill-box;
		transform-origin: center;
		animation: stamp-pop 4s ease-in-out infinite;
	}

	@keyframes press-thump {
		0%,
		46%,
		100% {
			transform: translateY(0);
		}
		52%,
		60% {
			transform: translateY(6px);
		}
		66% {
			transform: translateY(0);
		}
	}

	@keyframes stamp-pop {
		0%,
		52% {
			opacity: 0;
			transform: scale(0.4);
		}
		56%,
		86% {
			opacity: 1;
			transform: scale(1);
		}
		94%,
		100% {
			opacity: 0;
			transform: scale(0.4);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.press-head,
		.stamp-mark {
			animation: none;
		}
	}
</style>
