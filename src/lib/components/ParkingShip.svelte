<!--
	Original cartoon ships for Tanker Parking, drawn as inline SVG on a 100-unit cell. The art is
	drawn lying down with the bow on the right; vertical ships rotate the same drawing upwards.
	The three kinds differ in shape, not just color: the tanker has fuel tanks, deck containers, a
	hazard stripe and a bridge, the patrol boat a radar mast and a deck gun, the freighter a stack
	of containers and a deck crane. While a ship slides it trails foam; otherwise it bobs gently.
-->
<script lang="ts" module>
	export type ShipKind = 'tanker' | 'patrol' | 'freighter';

	/** Hull colors for the ships that are not the tanker, from the design tokens */
	export const HULL_TONES = [
		'var(--color-flag-blue)',
		'var(--color-khaki)',
		'var(--color-mustard)',
		'var(--color-banner-slate)',
		'var(--color-skin)'
	] as const;

	/** Container colors on the freighters and on the tanker's foredeck */
	const BOXES = [
		'var(--color-tie-red)',
		'var(--color-explosion-yellow)',
		'var(--color-flag-blue)',
		'var(--color-khaki)'
	];

	export function kindFor(length: number, isTanker: boolean): ShipKind {
		return isTanker ? 'tanker' : length >= 3 ? 'freighter' : 'patrol';
	}
</script>

<script lang="ts">
	let {
		kind,
		axis,
		length,
		tone = 0,
		wake = false,
		bob = true,
		class: className = ''
	}: {
		kind: ShipKind;
		axis: 'h' | 'v';
		length: number;
		/** Picks the hull color of patrol boats and freighters */
		tone?: number;
		/** Foam along the hull while the ship slides */
		wake?: boolean;
		/** Gentle bobbing; off while dragging or when the scene is still */
		bob?: boolean;
		class?: string;
	} = $props();

	const long = $derived(length * 100);
	const hull = $derived(
		kind === 'tanker' ? 'var(--color-tie-red)' : HULL_TONES[tone % HULL_TONES.length]
	);
	const viewBox = $derived(axis === 'h' ? `0 0 ${long} 100` : `0 0 100 ${long}`);
	const transform = $derived(axis === 'h' ? undefined : `translate(0 ${long}) rotate(-90)`);

	// A hull with a flat stern on the left and a rounded point on the right
	const hullPath = $derived(
		`M 14 18 H ${long - 44} Q ${long - 22} 32 ${long - 6} 50 Q ${long - 22} 68 ${long - 44} 82 H 14 Q 4 50 14 18 Z`
	);
	const deckPath = $derived(
		`M 20 27 H ${long - 48} Q ${long - 30} 37 ${long - 16} 50 Q ${long - 30} 63 ${long - 48} 73 H 20 Q 12 50 20 27 Z`
	);
	const waterline = $derived(`M 20 84 H ${long - 50} Q ${long - 30} 70 ${long - 18} 55`);

	/** Fuel tanks spread over the tanker's deck, between the containers and the bow */
	const tanks = $derived(
		Array.from({ length: Math.max(2, length) }, (_, index) => {
			const first = 102;
			const last = long - 66;
			return first + ((last - first) * index) / Math.max(1, Math.max(2, length) - 1);
		})
	);
	const tankRadius = $derived(length >= 3 ? 13 : 11);

	/** Diagonal slashes across the tanker's hazard stripe */
	const hazardDashes = $derived(
		Array.from(
			{ length: Math.max(2, Math.floor((long - 120) / 12)) },
			(_, index) => 54 + index * 12
		)
	);

	/** Container columns on the freighter's deck, more of them on a longer hull */
	const freighterBoxes = $derived.by(() => {
		const columns = length + 2;
		const boxWidth = Math.min(30, (long - 110) / columns);
		return Array.from({ length: columns * 2 }, (_, index) => {
			const column = index % columns;
			const row = Math.floor(index / columns);
			return {
				x: 52 + column * boxWidth,
				y: 31 + row * 21,
				width: boxWidth,
				height: 19,
				color: BOXES[(column + row * 2) % BOXES.length]
			};
		});
	});
</script>

<svg {viewBox} class={className} aria-hidden="true" focusable="false">
	<g {transform} stroke="var(--color-ink)" stroke-width="4" stroke-linejoin="round">
		<g class="ship-body" class:ship-bob={bob} style="--bob-delay: {-(tone % 5) * 0.7}s">
			<!-- Shadow and foam in the water under the hull -->
			<path
				d={waterline}
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="5"
				stroke-opacity="0.18"
			/>
			<path
				d={`M ${long - 26} 34 Q ${long - 12} 42 ${long - 12} 50`}
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2.5"
				stroke-opacity="0.45"
			/>

			{#if wake}
				<g class="ship-wake" fill="none" stroke="var(--color-paper)" stroke-linecap="round">
					<path
						d={`M 10 17 H ${long - 52}`}
						stroke-width="3"
						stroke-dasharray="8 10"
						stroke-opacity="0.8"
					/>
					<path
						d={`M 10 83 H ${long - 52}`}
						stroke-width="3"
						stroke-dasharray="8 10"
						stroke-opacity="0.8"
					/>
					<path
						d={`M ${long - 36} 30 Q ${long - 20} 40 ${long - 10} 47`}
						stroke-width="3"
						stroke-opacity="0.7"
					/>
					<path
						d={`M ${long - 36} 70 Q ${long - 20} 60 ${long - 10} 53`}
						stroke-width="3"
						stroke-opacity="0.7"
					/>
					<path d="M 16 42 q -10 -8 -14 0 q 8 8 14 4" stroke-width="3" stroke-opacity="0.65" />
					<path d="M 16 58 q -10 8 -14 0 q 8 -8 14 -4" stroke-width="3" stroke-opacity="0.65" />
				</g>
			{/if}

			<!-- The hull and its deck -->
			<path d={hullPath} fill={hull} />
			<path d={deckPath} fill="var(--color-paper)" fill-opacity="0.16" stroke-width="2" />

			{#if kind === 'tanker'}
				<!-- Hazard stripe along the deck edge -->
				<rect
					x="48"
					y="67"
					width={long - 112}
					height="6"
					fill="var(--color-explosion-yellow)"
					stroke-width="2"
				/>
				<path
					d={hazardDashes.map((x) => `M ${x} 67 l 5 6`).join(' ')}
					stroke-width="1.5"
					fill="none"
				/>

				<!-- Bridge at the stern, with a funnel and lit windows -->
				<rect x="20" y="29" width="26" height="42" rx="4" fill="var(--color-paper)" />
				<rect x="25" y="35" width="16" height="6" fill="var(--color-sky)" stroke-width="2" />
				<rect x="25" y="45" width="16" height="6" fill="var(--color-sky)" stroke-width="2" />
				<rect x="25" y="55" width="16" height="6" fill="var(--color-sky)" stroke-width="2" />
				<rect x="31" y="14" width="9" height="16" rx="2" fill="var(--color-tie-red)" />
				<rect x="31" y="18" width="9" height="4" fill="var(--color-paper)" stroke-width="1.5" />

				<!-- Deck containers lashed in front of the bridge -->
				{#each [0, 1] as step (step)}
					<g transform="translate({50 + step * 22} 33)">
						<rect
							width="20"
							height="26"
							fill={BOXES[(step + tone) % BOXES.length]}
							stroke-width="2.5"
						/>
						<path d="M 6 0 V 26 M 13 0 V 26" stroke-width="1.5" />
					</g>
				{/each}

				<!-- Round fuel tanks -->
				{#each tanks as tank, index (index)}
					<circle cx={tank} cy="50" r={tankRadius} fill="var(--color-paper)" />
					<circle
						cx={tank}
						cy="50"
						r={tankRadius * 0.42}
						fill="var(--color-sky)"
						stroke-width="2"
						fill-opacity="0.7"
					/>
					<path d={`M ${tank - tankRadius * 0.45} 43 q 4 6 0 12`} fill="none" stroke-width="2" />
				{/each}

				<!-- Anchor and life ring at the bow -->
				<g transform="translate({long - 30} 58)" stroke-width="2.5">
					<circle cx="0" cy="-7" r="3" fill="none" />
					<path d="M 0 -4 V 8 M -6 2 H 6 M -7 5 q 2 6 7 6 q 5 0 7 -6" fill="none" />
				</g>
				<circle cx={long - 30} cy="34" r="7" fill="var(--color-paper)" stroke-width="2.5" />
				<path
					d={`M ${long - 34} 29 a 7 7 0 0 1 8 0 M ${long - 34} 39 a 7 7 0 0 0 8 0`}
					fill="none"
					stroke="var(--color-tie-red)"
					stroke-width="3"
				/>
			{:else if kind === 'patrol'}
				<!-- Cabin, radar mast, deck gun and searchlight -->
				<rect x="24" y="32" width="34" height="32" rx="4" fill="var(--color-sand)" />
				<rect x="30" y="38" width="11" height="8" fill="var(--color-sky)" stroke-width="2" />
				<rect x="45" y="38" width="7" height="8" fill="var(--color-sky)" stroke-width="2" />
				<path d="M 41 32 V 14" fill="none" />
				<path d="M 34 14 H 48" fill="none" />
				<path d="M 36 9 q 5 -5 10 0" fill="none" stroke-width="2.5" />
				<circle cx={long - 62} cy="50" r="9" fill="var(--color-ink)" />
				<path d={`M ${long - 62} 50 H ${long - 42}`} fill="none" stroke-width="5" />
				<circle
					cx={long - 26}
					cy="36"
					r="6"
					fill="var(--color-explosion-yellow)"
					stroke-width="2.5"
				/>
				<path d="M 14 50 H 58" fill="none" stroke-width="2" stroke-opacity="0.5" />
				<path d="M 24 70 H 48" fill="none" stroke="var(--color-paper)" stroke-width="3" />
			{:else}
				<!-- Bridge and funnel at the stern -->
				<rect x="18" y="31" width="28" height="36" rx="4" fill="var(--color-sand)" />
				<rect x="24" y="37" width="12" height="7" fill="var(--color-sky)" stroke-width="2" />
				<rect x="24" y="48" width="12" height="7" fill="var(--color-sky)" stroke-width="2" />
				<rect x="32" y="16" width="8" height="15" rx="2" fill="var(--color-banner-slate)" />
				<rect x="32" y="20" width="8" height="4" fill="var(--color-paper)" stroke-width="1.5" />

				<!-- Two rows of containers -->
				{#each freighterBoxes as box, index (index)}
					<g transform="translate({box.x} {box.y})">
						<rect width={box.width} height={box.height} fill={box.color} stroke-width="2.5" />
						<path d={`M ${box.width / 3} 0 V ${box.height}`} stroke-width="1.5" />
						<path d={`M ${(box.width * 2) / 3} 0 V ${box.height}`} stroke-width="1.5" />
					</g>
				{/each}

				<!-- A small deck crane over the cargo -->
				<g transform="translate({long - 52} 50)" stroke-width="2.5">
					<path d="M 0 0 V -26" fill="none" />
					<path d="M 0 -26 L -24 -18" fill="none" />
					<path d="M 0 -26 L 12 -20" fill="none" />
					<circle cx="0" cy="-26" r="3" fill="var(--color-explosion-yellow)" />
				</g>

				<!-- Portholes along the hull -->
				{#each [64, 92, 120] as porthole (porthole)}
					<circle cx={porthole} cy="74" r="3" fill="var(--color-paper)" stroke-width="2" />
				{/each}
			{/if}

			<!-- Railings and a bow light, shared by every ship -->
			<path
				d={`M 26 24 H ${long - 52}`}
				fill="none"
				stroke-width="2"
				stroke-opacity="0.7"
				stroke-dasharray="2 6"
			/>
			<circle
				cx={long - 14}
				cy="50"
				r="3.5"
				fill="var(--color-explosion-yellow)"
				stroke-width="2"
			/>
		</g>
	</g>
</svg>

<style>
	.ship-bob {
		animation: ship-bob 3.8s ease-in-out infinite;
		animation-delay: var(--bob-delay, 0s);
	}

	.ship-wake path {
		animation: ship-foam 900ms linear infinite;
	}

	@keyframes ship-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-1.1px);
		}
	}

	@keyframes ship-foam {
		to {
			stroke-dashoffset: -36;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ship-bob,
		.ship-wake path {
			animation: none;
		}
	}
</style>
