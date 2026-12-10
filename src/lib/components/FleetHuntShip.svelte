<!--
	Top-down silhouette of one ship class of the Black Sea Fleet Hunt, with its own colour and deck
	layout so the classes are easy to tell apart: the long grey Moskva with red missile tubes, the
	blunt khaki Ropucha with its vehicle deck, the black Kilo submarine, the mustard Buyan-M and the
	small Tarantul. The bow points to the ship's first cell (left, or up when vertical). A sunk
	ship gets cracks across its hull and a few bubbles.
-->
<script lang="ts">
	import { SHIP_CLASSES, type ShipClass } from '#lib/game/fleethunt/fleet.js';

	let {
		shipClass,
		vertical = false,
		sunk = false,
		class: className = ''
	}: {
		shipClass: ShipClass;
		vertical?: boolean;
		sunk?: boolean;
		class?: string;
	} = $props();

	const length = $derived(SHIP_CLASSES[shipClass].length * 100);
	const cracks = $derived(
		Array.from({ length: SHIP_CLASSES[shipClass].length }, (_, i) => i * 100 + 50)
	);
	const bubbles = $derived(
		Array.from({ length: SHIP_CLASSES[shipClass].length * 2 }, (_, i) => ({
			x: 40 + ((i * 73) % (length - 80)),
			y: 34 + ((i * 37) % 44),
			r: 2 + (i % 3)
		}))
	);
</script>

<svg
	viewBox={vertical ? `0 0 100 ${length}` : `0 0 ${length} 100`}
	class={className}
	aria-hidden="true"
	stroke="#111111"
	stroke-width="5"
	stroke-linejoin="round"
>
	<g transform={vertical ? 'translate(100 0) rotate(90)' : undefined}>
		{#if shipClass === 'moskva'}
			<ellipse cx="250" cy="90" rx="210" ry="6" fill="#000000" opacity="0.18" stroke="none" />
			<path
				d="M 14 52 L 80 18 H 420 Q 470 18 488 36 L 494 50 L 488 64 Q 470 82 420 82 H 80 Z"
				fill="var(--color-banner-slate)"
			/>
			<path
				d="M 82 27 H 404"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-opacity="0.35"
				fill="none"
			/>
			<rect x="96" y="43" width="36" height="14" rx="6" fill="var(--color-paper)" />
			<path d="M 96 47 H 74 M 96 53 H 74" stroke-width="3.5" fill="none" />
			{#each [170, 210, 250, 290] as x (x)}
				<circle cx={x} cy="30" r="9" fill="var(--color-tie-red)" />
				<circle cx={x} cy="70" r="9" fill="var(--color-tie-red)" />
			{/each}
			<rect x="320" y="33" width="86" height="34" rx="5" fill="var(--color-paper)" />
			<path
				d="M 328 42 H 398 M 328 50 H 398 M 328 58 H 398"
				stroke-width="2"
				stroke-opacity="0.5"
				fill="none"
			/>
			<circle cx="362" cy="50" r="9" fill="var(--color-banner-slate)" />
			<path d="M 362 41 V 59 M 353 50 H 371" stroke-width="2" fill="none" />
			<circle
				cx="446"
				cy="50"
				r="17"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="4"
				stroke-opacity="0.7"
			/>
			<path
				d="M 446 40 V 60 M 436 50 H 456"
				stroke="var(--color-paper)"
				stroke-width="3"
				stroke-opacity="0.7"
				fill="none"
			/>
		{:else if shipClass === 'ropucha'}
			<ellipse cx="200" cy="88" rx="170" ry="6" fill="#000000" opacity="0.18" stroke="none" />
			<path
				d="M 12 50 L 46 22 H 360 Q 388 22 390 40 V 60 Q 388 78 360 78 H 46 Z"
				fill="var(--color-khaki)"
			/>
			<path d="M 12 50 L 46 22 M 12 50 L 46 78 M 34 28 V 72" fill="none" />
			<rect
				x="70"
				y="32"
				width="190"
				height="36"
				rx="4"
				fill="var(--color-sand)"
				stroke-width="3"
			/>
			{#each [96, 132, 168, 204, 238] as x (x)}
				<line x1={x} y1="32" x2={x} y2="68" stroke-width="2.5" />
			{/each}
			<rect x="286" y="28" width="74" height="44" rx="6" fill="var(--color-paper)" />
			<path
				d="M 296 40 H 350 M 296 49 H 350 M 296 58 H 350"
				stroke-width="2"
				stroke-opacity="0.5"
				fill="none"
			/>
			<path d="M 264 50 V 28 H 286 V 40" stroke-width="3" fill="none" />
			<circle cx="286" cy="42" r="3" fill="var(--color-ink)" stroke="none" />
			<path d="M 370 30 V 70" stroke-width="2.5" stroke-opacity="0.6" fill="none" />
		{:else if shipClass === 'kilo'}
			<ellipse cx="150" cy="80" rx="130" ry="5" fill="#000000" opacity="0.2" stroke="none" />
			<path
				d="M 18 50 Q 18 30 76 28 H 236 Q 282 28 292 50 Q 282 72 236 72 H 76 Q 18 70 18 50 Z"
				fill="var(--color-ink)"
			/>
			<path
				d="M 50 38 H 250"
				stroke="var(--color-banner-slate)"
				stroke-width="3"
				stroke-opacity="0.85"
				fill="none"
			/>
			<path d="M 108 36 Q 108 14 146 14 H 178 Q 198 16 198 36 Z" fill="var(--color-ink)" />
			<path d="M 146 14 V 2 M 164 14 V 6" stroke-width="3" fill="none" />
			<path d="M 62 44 L 40 34 M 62 56 L 40 66" stroke-width="4" fill="none" />
			<path d="M 278 50 L 298 34 M 278 50 L 298 66" stroke-width="4" fill="none" />
			<circle cx="292" cy="50" r="7" fill="var(--color-paper)" />
			<path d="M 292 43 V 57 M 285 50 H 299" stroke-width="2" fill="none" />
			<path
				d="M 36 58 H 258"
				stroke="var(--color-flag-blue)"
				stroke-width="3"
				stroke-opacity="0.8"
				fill="none"
			/>
		{:else if shipClass === 'buyan'}
			<ellipse cx="150" cy="84" rx="120" ry="5" fill="#000000" opacity="0.18" stroke="none" />
			<path
				d="M 10 50 L 52 24 H 250 Q 276 24 280 42 V 58 Q 276 76 250 76 H 52 Z"
				fill="var(--color-mustard)"
			/>
			<rect
				x="66"
				y="32"
				width="150"
				height="36"
				rx="4"
				fill="var(--color-paper)"
				fill-opacity="0.55"
				stroke="none"
			/>
			{#each [0, 1, 2, 3] as cell (cell)}
				<circle
					cx={158 + (cell % 2) * 22}
					cy={40 + Math.floor(cell / 2) * 20}
					r="7"
					fill="var(--color-ink)"
				/>
			{/each}
			<rect x="58" y="43" width="26" height="14" rx="6" fill="var(--color-paper)" />
			<path d="M 58 47 H 40 M 58 53 H 40" stroke-width="3" fill="none" />
			<rect x="104" y="34" width="30" height="32" rx="4" fill="var(--color-paper)" />
			<circle cx="119" cy="50" r="6" fill="var(--color-banner-slate)" />
		{:else}
			<ellipse cx="100" cy="82" rx="80" ry="4" fill="#000000" opacity="0.18" stroke="none" />
			<path
				d="M 8 50 L 38 28 H 162 Q 184 28 188 42 V 58 Q 184 72 162 72 H 38 Z"
				fill="var(--color-skin)"
			/>
			<rect
				x="44"
				y="35"
				width="112"
				height="30"
				rx="4"
				fill="var(--color-paper)"
				fill-opacity="0.5"
				stroke="none"
			/>
			<g fill="none">
				<path
					d="M 56 38 L 96 30 M 56 46 L 96 38 M 56 54 L 96 46 M 56 62 L 96 54"
					stroke-width="8"
				/>
				<path
					d="M 56 38 L 96 30 M 56 46 L 96 38 M 56 54 L 96 46 M 56 62 L 96 54"
					stroke="var(--color-paper)"
					stroke-width="4.5"
				/>
			</g>
			<rect x="110" y="34" width="28" height="30" rx="4" fill="var(--color-paper)" />
			<circle cx="124" cy="49" r="6" fill="var(--color-banner-slate)" />
			<rect x="42" y="44" width="18" height="12" rx="5" fill="var(--color-paper)" />
			<path d="M 42 48 H 30 M 42 52 H 30" stroke-width="2.5" fill="none" />
		{/if}
		{#if sunk}
			{#each cracks as x (x)}
				<path
					d="M{x - 18} 18 L{x - 4} 42 L{x - 14} 56 L{x + 8} 84"
					fill="none"
					stroke-width="6"
					stroke-linecap="round"
				/>
			{/each}
			<g fill="none" stroke="var(--color-paper)" stroke-opacity="0.55" stroke-width="2">
				{#each bubbles as bubble, index (index)}
					<circle cx={bubble.x} cy={bubble.y} r={bubble.r} />
				{/each}
			</g>
		{/if}
	</g>
</svg>
