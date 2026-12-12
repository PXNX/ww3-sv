<!--
	A strip of boardwalk to close the level select: worn planks, a coiled rope, a pail, a crab, a
	starfish, a crate of fish and a gull keeping an eye on all of it. Purely decorative; the crab
	holds still under reduced motion.
-->
<script lang="ts">
	import FuryFishCrate from './FuryFishCrate.svelte';
	import FuryGull from './FuryGull.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const plankLines = Array.from({ length: 12 }, (_, index) => 20 + index * 36);
	const posts = [52, 152, 252, 352];
</script>

<svg
	class="fury-boardwalk {className}"
	viewBox="0 0 440 90"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- posts under the boards -->
	{#each posts as x (x)}
		<rect
			x={x - 6}
			y="76"
			width="12"
			height="14"
			fill="color-mix(in srgb, var(--color-mustard) 62%, var(--color-ink))"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
	{/each}
	<path
		d="M46 78 L58 88 M58 78 L46 88 M146 78 L158 88 M158 78 L146 88"
		stroke="var(--color-ink)"
		stroke-width="2.5"
		opacity="0.6"
	/>

	<!-- the boards themselves -->
	<rect
		x="0"
		y="52"
		width="440"
		height="24"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<rect
		x="0"
		y="76"
		width="440"
		height="7"
		fill="color-mix(in srgb, var(--color-mustard) 62%, var(--color-ink))"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	{#each plankLines as x (x)}
		<path d="M{x} 54 V74" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.45" />
		<circle cx={x + 8} cy="57" r="1.3" fill="var(--color-ink)" opacity="0.5" />
		<circle cx={x + 8} cy="70" r="1.3" fill="var(--color-ink)" opacity="0.5" />
	{/each}

	<!-- a coil of rope -->
	<g transform="translate(64 56)">
		<ellipse rx="11" ry="5" fill="none" stroke="var(--color-ink)" stroke-width="5" />
		<ellipse rx="11" ry="5" fill="none" stroke="var(--color-sand)" stroke-width="2.5" />
		<ellipse rx="6" ry="2.5" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
		<path d="M-11 0 Q-17 6 -6 8" fill="none" stroke="var(--color-ink)" stroke-width="2.5" />
	</g>

	<!-- the gull, keeping watch -->
	<g transform="translate(108 16) scale(0.8)"><FuryGull /></g>

	<!-- a pail left on the boards -->
	<g transform="translate(176 52)">
		<path
			d="M-8 -18 H8 L6 0 H-6 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M-6 -18 Q0 -26 6 -18" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M-6 -12 H6" stroke="var(--color-paper)" stroke-width="1.5" opacity="0.5" />
	</g>

	<!-- a crab scuttling sideways -->
	<g class="boardwalk-crab" transform="translate(242 47)">
		<path
			d="M-8 -5 L-16 -9 M-8 0 L-17 1 M-7 5 L-14 10 M8 -5 L16 -9 M8 0 L17 1 M7 5 L14 10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<ellipse
			rx="10"
			ry="7"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-10 -6 Q-16 -10 -13 -13 Q-10 -12 -8 -8 M10 -6 Q16 -10 13 -13 Q10 -12 8 -8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<circle cx="-4" cy="-3" r="1.4" fill="var(--color-paper)" />
		<circle cx="4" cy="-3" r="1.4" fill="var(--color-paper)" />
	</g>

	<!-- a starfish dozing on the planks -->
	<g transform="translate(290 47) rotate(-10)">
		<path
			d="M0 -9 L2.6 -2.8 L9 -2.2 L4.2 2 L5.6 8.4 L0 5 L-5.6 8.4 L-4.2 2 L-9 -2.2 L-2.6 -2.8 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			stroke-linejoin="round"
		/>
		<circle cx="-1.5" cy="-1" r="0.9" fill="var(--color-ink)" />
		<circle cx="2" cy="1.5" r="0.9" fill="var(--color-ink)" />
	</g>

	<!-- a crate from the stand, put down here -->
	<g transform="translate(336 7) scale(0.8)"><FuryFishCrate /></g>

	<!-- a little catch sign -->
	<g transform="translate(404 52)">
		<path d="M0 0 V-16" stroke="var(--color-ink)" stroke-width="2.5" />
		<rect
			x="-19"
			y="-34"
			width="38"
			height="18"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<g transform="translate(0 -25)">
			<ellipse
				rx="8"
				ry="3.5"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M-8 0 L-13 -4 L-13 4 Z"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<circle cx="4" cy="-1" r="1" fill="var(--color-paper)" />
		</g>
	</g>
</svg>

<style>
	.fury-boardwalk {
		display: block;
		overflow: visible;
	}

	.boardwalk-crab {
		transform-box: fill-box;
		transform-origin: center;
		animation: crab-scuttle 6s ease-in-out infinite;
	}
	@keyframes crab-scuttle {
		0%,
		70%,
		100% {
			translate: 0 0;
		}
		76% {
			translate: 6px 0;
		}
		82% {
			translate: 0 0;
		}
		88% {
			translate: 6px 0;
		}
		94% {
			translate: 0 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.boardwalk-crab {
			animation: none;
		}
	}
</style>
