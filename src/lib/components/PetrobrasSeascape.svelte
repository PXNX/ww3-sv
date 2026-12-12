<!--
	The Atlantic band behind the Petrobras playfield: the Rio shoreline on the horizon (Sugarloaf,
	the city and Christ on Corcovado), a small rig silhouette, a supply boat and slow swell lines.
	Purely decorative background art, hidden from screen readers; the swell stands still under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="pointer-events-none block {className}"
	viewBox="0 0 400 150"
	preserveAspectRatio="xMidYMax slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-water" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-flag-blue)" stop-opacity="0.28" />
			<stop offset="60%" stop-color="var(--color-flag-blue)" stop-opacity="0.5" />
			<stop offset="100%" stop-color="var(--color-banner-slate)" stop-opacity="0.42" />
		</linearGradient>
	</defs>

	<!-- the shoreline on the horizon -->
	<g opacity="0.5">
		<path
			d="M0 27 Q10 27 16 17 Q22 4 34 3 Q46 3 52 16 Q58 26 68 27 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path
			d="M58 27 Q66 26 70 19 Q76 9 84 11 Q92 13 94 27 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		{#each [[100, 7], [110, 10], [120, 5], [130, 12], [140, 8], [150, 4], [160, 9], [170, 6], [180, 11], [190, 5], [200, 8], [210, 10], [220, 6], [230, 9]] as [x, h] (x)}
			<rect {x} y={27 - h} width="7" height={h} fill="var(--color-banner-slate)" />
		{/each}
		<path
			d="M250 27 Q262 22 272 14 Q284 6 296 13 Q308 20 318 27 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<g transform="translate(284 9)">
			<path d="M0 0 V-8" stroke="var(--color-paper)" stroke-width="1.4" />
			<path d="M-3 -6 H3" stroke="var(--color-paper)" stroke-width="1.4" />
			<circle cx="0" cy="-9" r="1.2" fill="var(--color-paper)" />
		</g>
		{#each [[324, 6], [332, 9], [340, 5], [348, 8], [356, 4], [364, 7], [372, 5], [380, 8], [388, 4], [396, 6]] as [x, h] (x)}
			<rect {x} y={27 - h} width="6" height={h} fill="var(--color-banner-slate)" />
		{/each}
	</g>

	<!-- a rig silhouette on the horizon -->
	<g
		transform="translate(214 27)"
		opacity="0.45"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.4"
	>
		<path d="M-16 0 H16" />
		<path d="M-10 0 V-5 M10 0 V-5 M-4 0 L0 -14 M4 0 L0 -14 M-5 -6 H5 M-3 -10 H3" />
		<path d="M-16 -3 L-24 -10" />
		<circle cx="0" cy="-15" r="1" fill="var(--color-tie-red)" stroke="none" />
		<path d="M14 -3 L20 -8" />
	</g>

	<!-- gulls -->
	{#each [{ x: 140, y: 16, s: 0.8, d: 0 }, { x: 166, y: 10, s: 0.6, d: -2.2 }] as gull (gull.x)}
		<g
			class="sea-gull"
			transform="translate({gull.x} {gull.y}) scale({gull.s})"
			style:animation-delay="{gull.d}s"
		>
			<path
				d="M-8 0 Q-4 -5 0 0 Q4 -5 8 0"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				stroke-linecap="round"
				opacity="0.5"
			/>
		</g>
	{/each}

	<!-- the sea -->
	<rect y="27" width="400" height="123" fill="url(#{uid}-water)" />
	<line x1="0" y1="27" x2="400" y2="27" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />

	<!-- the swell, drifting very slowly -->
	<g class="sea-swell" stroke="var(--color-paper)" fill="none" opacity="0.5">
		{#each [45, 62, 82, 104, 126, 142] as y, index (y)}
			<path
				d="M-20 {y} Q-4 {y -
					4} 12 {y} T44 {y} T76 {y} T108 {y} T140 {y} T172 {y} T204 {y} T236 {y} T268 {y} T300 {y} T332 {y} T364 {y} T396 {y} T428 {y}"
				stroke-width={index > 3 ? 1.6 : 1.1}
				style:animation-delay="{-index * 0.9}s"
			/>
		{/each}
	</g>

	<!-- the supply boat heading out -->
	<g class="sea-boat" transform="translate(78 84)">
		<path
			d="M-20 0 Q-22 6 -15 8 H14 Q21 6 19 0 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			opacity="0.7"
		/>
		<rect
			x="-4"
			y="-8"
			width="13"
			height="8"
			rx="1"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.7"
		/>
		<rect
			x="10"
			y="-4"
			width="4"
			height="4"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
			opacity="0.7"
		/>
		<path
			d="M-24 4 Q-30 2 -34 4 M23 3 Q29 1 33 3"
			stroke="var(--color-paper)"
			stroke-width="1.4"
			fill="none"
			opacity="0.6"
		/>
	</g>

	<!-- foam dashes near the front -->
	<g opacity="0.4">
		{#each [[60, 118], [132, 132], [214, 112], [286, 128], [344, 116], [24, 140], [258, 144]] as [x, y] (x + '-' + y)}
			<path
				d="M{x} {y} Q{x + 6} {y - 3} {x + 12} {y}"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="1.6"
			/>
		{/each}
	</g>
</svg>

<style>
	.sea-gull {
		transform-box: fill-box;
		transform-origin: center;
		animation: sea-gull 7s ease-in-out infinite alternate;
	}

	.sea-swell {
		animation: sea-swell 12s ease-in-out infinite alternate;
	}

	.sea-boat {
		transform-box: fill-box;
		transform-origin: center;
		animation: sea-boat 5s ease-in-out infinite alternate;
	}

	@keyframes sea-gull {
		from {
			translate: -3px 1px;
		}
		to {
			translate: 4px -2px;
		}
	}

	@keyframes sea-swell {
		from {
			translate: -5px 0;
		}
		to {
			translate: 5px 1px;
		}
	}

	@keyframes sea-boat {
		from {
			rotate: -1deg;
			translate: 0 1px;
		}
		to {
			rotate: 1deg;
			translate: 0 -1px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sea-gull,
		.sea-swell,
		.sea-boat {
			animation: none;
		}
	}
</style>
