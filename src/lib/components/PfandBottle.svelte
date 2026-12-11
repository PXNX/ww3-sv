<!--
	The deposit bottles and the odd crate that come down the Pfand machine's chute, drawn as
	glossy inline SVG with an ink outline, a label and a deposit value. Each kind has its own
	shape, not just its color: a ribbed PET water bottle with a blue cap, an olive glass bottle
	with a paper label, and a yellow crate of bottles with a barcode sticker. Purely decorative:
	the game only knows each bottle's kind, position and collision radius.
-->
<script lang="ts">
	import { BOTTLE_SPECS, type BottleKind } from '#lib/game/pfand/state.js';

	let { kind }: { kind: BottleKind } = $props();

	/** Cap colors of the three bottles standing in a crate */
	const CRATE_CAPS = ['var(--color-flag-blue)', 'var(--color-tie-red)', 'var(--color-khaki)'];
</script>

{#if kind === 'crate'}
	<svg viewBox="0 0 52 44" class="size-full" aria-hidden="true" focusable="false">
		<!-- Bottle necks peeking over the crate's rim -->
		{#each [12, 26, 40] as x, index (x)}
			<rect
				x={x - 2}
				y="1"
				width="4"
				height="4.2"
				rx="1.1"
				fill={CRATE_CAPS[index]}
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<rect
				x={x - 2.6}
				y="5"
				width="5.2"
				height="8"
				fill="#cfeaf7"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<path
				d="M {x - 1.2} 6 L {x - 1.2} 11"
				stroke="#fff"
				stroke-opacity="0.7"
				stroke-width="0.7"
			/>
		{/each}
		<!-- The crate itself -->
		<rect
			x="2"
			y="9"
			width="48"
			height="33"
			rx="2.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect x="4.5" y="11.5" width="43" height="4.5" rx="1.5" fill="#000" opacity="0.14" />
		<line
			x1="4"
			y1="21"
			x2="48"
			y2="21"
			stroke="var(--color-ink)"
			stroke-opacity="0.28"
			stroke-width="1.4"
		/>
		<line
			x1="4"
			y1="31.5"
			x2="48"
			y2="31.5"
			stroke="var(--color-ink)"
			stroke-opacity="0.28"
			stroke-width="1.4"
		/>
		<!-- Handle cut-outs -->
		<rect x="5" y="16" width="6" height="11" rx="3" fill="var(--color-ink)" opacity="0.3" />
		<rect x="41" y="16" width="6" height="11" rx="3" fill="var(--color-ink)" opacity="0.3" />
		<!-- Barcode sticker with the crate's deposit -->
		<rect
			x="17"
			y="14"
			width="18"
			height="15"
			rx="1"
			fill="#f4efe0"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
		<text x="26" y="21" text-anchor="middle" font-size="5" font-weight="800" fill="#111111"
			>{BOTTLE_SPECS.crate.value}¢</text
		>
		<g stroke="#111111" stroke-width="0.45">
			{#each [19, 20.4, 22, 23.2, 24.8, 26, 27.6, 29, 30.6, 32] as bar, index (bar)}
				<line x1={bar} y1="23.5" x2={bar} y2={index % 3 === 0 ? 27 : 26} />
			{/each}
		</g>
		<!-- Gloss and a corner bracket -->
		<path
			d="M 5 13 L 12 13 L 7 39"
			fill="none"
			stroke="#fff"
			stroke-opacity="0.35"
			stroke-width="1.4"
		/>
		<path
			d="M 4 37 L 4 40 L 7 40"
			fill="none"
			stroke="var(--color-ink)"
			stroke-opacity="0.4"
			stroke-width="1"
		/>
	</svg>
{:else if kind === 'glass'}
	<svg viewBox="0 0 20 64" class="size-full" aria-hidden="true" focusable="false">
		<!-- Crown cap -->
		<rect
			x="7"
			y="1"
			width="6"
			height="4.5"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.3"
		/>
		<line x1="8.4" y1="2" x2="8.4" y2="4.6" stroke="#fff" stroke-opacity="0.6" stroke-width="0.7" />
		<!-- Olive glass body -->
		<path
			d="M 8 5 L 12 5 L 12 13 Q 18 19 18 31 L 18 56 Q 18 60 14 60 L 6 60 Q 2 60 2 56 L 2 31 Q 2 19 8 13 Z"
			fill="#7d8f57"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linejoin="round"
		/>
		<path
			d="M 12 8 L 12 13 Q 17 19 17 31 L 17 56 Q 17 59 14 59 L 12 59 Z"
			fill="#4f5e36"
			opacity="0.45"
		/>
		<!-- Paper label with a little grape mark -->
		<rect
			x="3.5"
			y="30"
			width="13"
			height="17"
			rx="1"
			fill="#f2e8cd"
			stroke="var(--color-ink)"
			stroke-width="0.9"
		/>
		<g fill="var(--color-tie-red)">
			<circle cx="10" cy="34.5" r="1.2" />
			<circle cx="8.6" cy="36.4" r="1.1" />
			<circle cx="11.4" cy="36.4" r="1.1" />
			<circle cx="10" cy="38.2" r="1" />
		</g>
		<text x="10" y="44.5" text-anchor="middle" font-size="5" font-weight="800" fill="#111111"
			>{BOTTLE_SPECS.glass.value}¢</text
		>
		<!-- Gloss down the shoulder and a punt at the base -->
		<path
			d="M 5.5 16 Q 4 32 5 52"
			fill="none"
			stroke="#fff"
			stroke-opacity="0.65"
			stroke-width="1.5"
			stroke-linecap="round"
		/>
		<ellipse cx="10" cy="57.5" rx="4.5" ry="1.4" fill="#fff" opacity="0.18" />
	</svg>
{:else}
	<svg viewBox="0 0 26 62" class="size-full" aria-hidden="true" focusable="false">
		<!-- Screw cap -->
		<rect
			x="9"
			y="1"
			width="8"
			height="5.5"
			rx="1.6"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<line x1="11" y1="2" x2="11" y2="5.6" stroke="#fff" stroke-opacity="0.55" stroke-width="0.8" />
		<line
			x1="15"
			y1="2"
			x2="15"
			y2="5.6"
			stroke="var(--color-ink)"
			stroke-opacity="0.25"
			stroke-width="0.8"
		/>
		<!-- Clear PET body with a shoulder -->
		<path
			d="M 10 6.5 L 16 6.5 L 16 12 Q 22 16 22 25 L 22 54 Q 22 58 18 58 L 8 58 Q 4 58 4 54 L 4 25 Q 4 16 10 12 Z"
			fill="#cfeaf7"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<path
			d="M 6 38 L 20 38 L 20 54 Q 20 56 18 56 L 8 56 Q 6 56 6 54 Z"
			fill="var(--color-flag-blue)"
			opacity="0.4"
		/>
		<!-- Wrap-around label -->
		<rect
			x="5"
			y="25"
			width="16"
			height="15"
			rx="1.2"
			fill="#f4efe0"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M 7 31 q 2 -2 4 0 t 4 0 t 4 0"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="1.2"
			stroke-linecap="round"
		/>
		<text x="13" y="38.5" text-anchor="middle" font-size="5.4" font-weight="800" fill="#111111"
			>{BOTTLE_SPECS.plastic.value}¢</text
		>
		<!-- Grip ridges near the base -->
		<g stroke="#fff" stroke-opacity="0.6" stroke-width="1">
			<line x1="7" y1="45" x2="19" y2="45" />
			<line x1="7" y1="48" x2="19" y2="48" />
			<line x1="7" y1="51" x2="19" y2="51" />
		</g>
		<path
			d="M 8 16 Q 6 30 7.5 50"
			fill="none"
			stroke="#fff"
			stroke-opacity="0.8"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
	</svg>
{/if}
