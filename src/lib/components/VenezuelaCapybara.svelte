<!--
	A sticker capybara for the Venezuela screens: the calmest animal in the llanos, with an arepa
	balanced on its head. Purely decorative, hidden from screen readers; its slow breathing stops
	under reduced motion.
-->
<script lang="ts">
	let { class: className = 'size-16' }: { class?: string } = $props();
</script>

<svg
	class="pointer-events-none {className}"
	viewBox="0 0 80 56"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<g class="capy-breathe">
		<!-- the hard ink shadow -->
		<g transform="translate(2.5 3)" fill="var(--color-ink)">
			<rect x="8" y="24" width="56" height="22" rx="11" />
			<rect x="52" y="14" width="22" height="22" rx="9" />
		</g>
		<!-- grass tufts -->
		<path
			d="M8 50 Q6 42 10 40 M13 50 Q13 44 17 42 M66 49 Q68 43 72 42"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<!-- legs -->
		<rect
			x="18"
			y="42"
			width="9"
			height="8"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<rect
			x="44"
			y="42"
			width="9"
			height="8"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<!-- body and head -->
		<rect
			x="8"
			y="24"
			width="56"
			height="22"
			rx="11"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M24 40 Q38 44 58 38 Q54 44 44 44 H28 Q24 44 24 40 Z"
			fill="var(--color-ink)"
			opacity="0.14"
		/>
		<rect
			x="52"
			y="14"
			width="22"
			height="22"
			rx="9"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<circle
			cx="56"
			cy="16"
			r="3.2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<!-- eye, nose and mouth -->
		<circle cx="60" cy="24" r="1.6" fill="var(--color-ink)" />
		<ellipse cx="72" cy="28" rx="1.8" ry="1.3" fill="var(--color-ink)" />
		<path
			d="M70 32 Q67 33 65 32"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linecap="round"
		/>
		<!-- the arepa on its head -->
		<ellipse
			cx="64"
			cy="11"
			rx="8"
			ry="4.2"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M59 11 Q64 8 69 11"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
	</g>
</svg>

<style>
	.capy-breathe {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: capy-breathe 5s ease-in-out infinite;
	}

	@keyframes capy-breathe {
		50% {
			transform: scale(1.015, 0.985);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.capy-breathe {
			animation: none;
		}
	}
</style>
