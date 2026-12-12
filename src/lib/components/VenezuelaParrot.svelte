<!--
	A little sticker parrot for the Venezuela screens: a khaki bird with a blue wing, a yellow chest
	and a red beak and tail, perched on a mustard branch. Purely decorative, hidden from screen
	readers; its idle bob stops under reduced motion.
-->
<script lang="ts">
	let { class: className = 'size-12' }: { class?: string } = $props();
</script>

<svg
	class="pointer-events-none {className}"
	viewBox="0 0 64 64"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<g class="parrot-bob">
		<!-- the hard ink shadow behind the sticker -->
		<g transform="translate(2.5 3)" fill="var(--color-ink)">
			<path d="M28 40 Q16 46 12 58 L26 54 Q31 50 34 46 Z" />
			<ellipse cx="34" cy="34" rx="14" ry="17" />
			<circle cx="41" cy="19" r="10" />
		</g>
		<!-- tail feathers -->
		<path
			d="M28 40 Q16 46 12 60 Q22 58 28 52 Q32 46 34 42 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M30 42 Q26 52 24 60 Q34 58 34 48 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M32 40 Q30 50 32 58 Q38 52 36 44 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<!-- the branch -->
		<path d="M6 60 H58" stroke="var(--color-ink)" stroke-width="4" stroke-linecap="round" />
		<path d="M6 60 H58" stroke="var(--color-mustard)" stroke-width="2" stroke-linecap="round" />
		<!-- body, chest and wing -->
		<ellipse
			cx="34"
			cy="34"
			rx="14"
			ry="17"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M30 24 Q40 28 40 40 Q36 48 30 46 Q28 34 30 24 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M36 26 Q46 30 44 42 Q38 48 32 44 Q36 40 34 32 Q33 28 36 26 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<!-- head, eye and beak -->
		<circle
			cx="41"
			cy="19"
			r="10"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle
			cx="44"
			cy="17"
			r="3.6"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<circle cx="45" cy="17" r="1.4" fill="var(--color-ink)" />
		<path
			d="M48 20 Q56 20 54 26 Q50 28 48 24 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<path
			d="M37 10 Q38 4 44 6 M39 9 Q42 3 47 6"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<path d="M32 50 v6 M36 50 v6" stroke="var(--color-ink)" stroke-width="2.4" />
	</g>
</svg>

<style>
	.parrot-bob {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: parrot-bob 3s ease-in-out infinite;
	}

	@keyframes parrot-bob {
		50% {
			transform: translateY(-1.5px) rotate(-2.5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.parrot-bob {
			animation: none;
		}
	}
</style>
