<!--
	The sugar shack's hockey trophy: a silver cup on a wooden base, crossed sticks and a puck.
	Purely decorative: the parent SVG hides it from screen readers, and the glint stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="maple-trophy {className}">
	<!-- crossed hockey sticks -->
	<g stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round">
		<path d="M12 74 L44 16" stroke-width="4" />
		<path d="M52 74 L20 16" stroke-width="4" />
		<path d="M12 74 L44 16" stroke="var(--color-mustard)" stroke-width="2" />
		<path d="M52 74 L20 16" stroke="var(--color-mustard)" stroke-width="2" />
		<path d="M8 70 L16 78 L20 74 L12 66 Z" fill="var(--color-ink)" />
		<path d="M56 70 L48 78 L44 74 L52 66 Z" fill="var(--color-ink)" />
	</g>

	<!-- the cup -->
	<g stroke="var(--color-ink)" stroke-width="2.4" stroke-linejoin="round">
		<path d="M22 16 H42 L39 38 Q32 44 25 38 Z" fill="var(--color-paper)" />
		<ellipse cx="32" cy="16" rx="10" ry="3" fill="var(--color-sky)" />
		<path d="M22 20 Q13 20 14 28 Q15 34 23 34" fill="none" />
		<path d="M42 20 Q51 20 50 28 Q49 34 41 34" fill="none" />
		<path d="M29 42 H35 L37 52 H27 Z" fill="var(--color-mustard)" />
		<rect x="18" y="52" width="28" height="8" rx="2" fill="#8a5a2b" />
		<rect x="22" y="60" width="20" height="9" rx="2" fill="var(--color-mustard)" />
	</g>
	<path
		d="M26 22 Q25 30 27 35"
		fill="none"
		stroke="var(--color-paper)"
		stroke-width="2"
		opacity="0.7"
	/>
	<ellipse
		cx="32"
		cy="64.5"
		rx="6"
		ry="2"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<g transform="translate(40 12)">
		<g class="trophy-glint" stroke="var(--color-ink)" stroke-width="0.8">
			<path
				d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z"
				fill="var(--color-explosion-yellow)"
			/>
		</g>
	</g>

	<!-- the puck -->
	<ellipse cx="50" cy="73" rx="8" ry="3" fill="var(--color-ink)" />
	<ellipse
		cx="50"
		cy="71.5"
		rx="8"
		ry="3"
		fill="var(--color-banner-slate)"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	/>
</g>

<style>
	.maple-trophy {
		overflow: visible;
	}

	.trophy-glint {
		transform-box: fill-box;
		transform-origin: center;
		animation: trophy-glint 3.2s ease-in-out infinite;
	}

	@keyframes trophy-glint {
		0%,
		60%,
		100% {
			opacity: 0;
			transform: scale(0.4);
		}
		72% {
			opacity: 1;
			transform: scale(1);
		}
		84% {
			opacity: 0;
			transform: scale(0.6);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.trophy-glint {
			animation: none;
			opacity: 0.8;
		}
	}
</style>
