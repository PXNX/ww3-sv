<!--
	The bunker's field radio on its crate: a dial, a speaker grille, blinking power light, a whip
	antenna sending out waves and a handset on a curled cord. Drawn as an SVG group with the base at
	the origin so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<g class="raid-radio {className}" aria-hidden="true">
	<ellipse cx="0" cy="2" rx="46" ry="5" fill="var(--color-ink)" opacity="0.2" />

	<!-- the crate it stands on -->
	<rect
		x="-40"
		y="-46"
		width="80"
		height="46"
		rx="3"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	<path
		d="M-36 -30 H36 M-36 -15 H36 M-18 -46 V0 M20 -46 V0"
		stroke="var(--color-ink)"
		stroke-width="1.5"
		opacity="0.35"
	/>
	<path
		d="M-40 -40 h8 v8 h-8 M40 -40 h-8 v8 h8"
		fill="none"
		stroke="var(--color-banner-slate)"
		stroke-width="3"
	/>

	<!-- the radio body -->
	<rect
		x="-27"
		y="-100"
		width="56"
		height="56"
		rx="5"
		fill="var(--color-ink)"
		opacity="0.25"
		transform="translate(3 3)"
	/>
	<rect
		x="-29"
		y="-102"
		width="56"
		height="56"
		rx="5"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>

	<!-- the dial face -->
	<rect
		x="-24"
		y="-97"
		width="46"
		height="28"
		rx="3"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<!-- speaker grille -->
	{#each [0, 1, 2, 3] as row (row)}
		{#each [0, 1, 2] as col (col)}
			<circle
				cx={-19 + col * 4.5}
				cy={-91 + row * 4.5}
				r="1.4"
				fill="var(--color-ink)"
				opacity="0.5"
			/>
		{/each}
	{/each}
	<!-- tuning dial -->
	<circle
		cx="7"
		cy="-83"
		r="8.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M7 -83 L12 -88" stroke="var(--color-tie-red)" stroke-width="2" stroke-linecap="round" />
	<circle cx="7" cy="-83" r="1.6" fill="var(--color-ink)" />
	<path d="M3 -74 H11" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5" />

	<!-- knobs and the power light -->
	<circle
		cx="-18"
		cy="-61"
		r="5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle
		cx="0"
		cy="-61"
		r="5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M-18 -64 V-58 M0 -64 V-58" stroke="var(--color-ink)" stroke-width="1.6" />
	<circle
		class="radio-light"
		cx="17"
		cy="-61"
		r="3.2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>

	<!-- the whip antenna and its waves -->
	<path d="M18 -102 L30 -130" stroke="var(--color-ink)" stroke-width="3" stroke-linecap="round" />
	<circle
		cx="30"
		cy="-131"
		r="3"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<g
		class="radio-waves"
		stroke="var(--color-ink)"
		stroke-width="2"
		fill="none"
		stroke-linecap="round"
	>
		<path d="M36 -128 q8 -6 4 -14" class="wave wave-1" />
		<path d="M40 -124 q12 -9 6 -21" class="wave wave-2" />
	</g>

	<!-- the handset and its curled cord -->
	<g transform="translate(-38 -86) rotate(-12)">
		<rect
			x="-6"
			y="-13"
			width="12"
			height="26"
			rx="5"
			fill="var(--color-stage)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect x="-4.5" y="-10" width="9" height="7" rx="2" fill="var(--color-banner-slate)" />
		<rect x="-4.5" y="4" width="9" height="7" rx="2" fill="var(--color-banner-slate)" />
	</g>
	<path
		d="M-42 -74 q-10 6 -6 14 q4 8 -4 12 q-8 4 -2 12"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
</g>

<style>
	.radio-light {
		animation: radio-blink 1.4s steps(1) infinite;
	}

	.radio-waves .wave {
		transform-box: fill-box;
		transform-origin: left center;
		animation: radio-wave 2.4s ease-out infinite;
	}

	.radio-waves .wave-2 {
		animation-delay: -1.2s;
	}

	@keyframes radio-blink {
		0%,
		55% {
			opacity: 1;
		}
		56%,
		100% {
			opacity: 0.25;
		}
	}

	@keyframes radio-wave {
		0% {
			opacity: 0;
			transform: scale(0.6);
		}
		35% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: scale(1.15);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.radio-light,
		.radio-waves .wave {
			animation: none;
		}
	}
</style>
