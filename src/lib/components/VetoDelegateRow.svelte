<!--
	A row of delegates seated behind the Council table: shoulders, heads and hair in the
	catalogue's warm palette, the back row smaller and faded. Drawn as an SVG group sitting on
	the bench line at the origin; purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const SKINS = ['var(--color-skin)', '#d9a273', '#e8b98a', '#c98f62'];
	const SUITS = [
		'var(--color-banner-slate)',
		'var(--color-khaki)',
		'var(--color-tie-red)',
		'#4b4f5c',
		'var(--color-flag-blue)',
		'#7a3b4a'
	];
	const HAIRS = ['#1c1c1c', '#3b2a20', '#8a8f99', '#a9552f', '#d9b45a'];

	interface Person {
		x: number;
		skin: number;
		suit: number;
		hair: number;
		style: number;
	}

	function row(count: number, gap: number, offset: number): Person[] {
		return Array.from({ length: count }, (_, index) => ({
			x: offset + index * gap,
			skin: index % SKINS.length,
			suit: (index * 3 + offset) % SUITS.length,
			hair: (index * 2 + 1) % HAIRS.length,
			style: index % 3
		}));
	}

	// Two rows: the far one up the gallery, the near one right behind the table
	const BACK = row(11, 17, -85);
	const FRONT = row(10, 20, -90);
</script>

<g class="veto-delegates {className}" aria-hidden="true">
	{#each [{ people: BACK, y: -13, scale: 0.82, opacity: 0.8 }, { people: FRONT, y: 0, scale: 1, opacity: 1 }] as bench (bench.y)}
		<g transform="translate(0 {bench.y}) scale({bench.scale})" opacity={bench.opacity}>
			{#each bench.people as person (person.x)}
				<g transform="translate({person.x} 0)">
					<!-- shoulders -->
					<path
						d="M-8.5 0 C-8.5 -6.5 -4.5 -8.5 0 -8.5 C4.5 -8.5 8.5 -6.5 8.5 0 Z"
						fill={SUITS[person.suit]}
						stroke="var(--color-ink)"
						stroke-width="1.8"
						stroke-linejoin="round"
					/>
					<!-- collar and tie on some -->
					{#if person.style === 0}
						<path
							d="M-2.4 -8 L0 -5.4 L2.4 -8 Z"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="0.9"
						/>
					{:else if person.style === 1}
						<path
							d="M-1.4 -6.6 L0 -4.6 L1.4 -6.6"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="1"
						/>
					{/if}
					<!-- head -->
					<circle
						cx="0"
						cy="-13"
						r="4.7"
						fill={SKINS[person.skin]}
						stroke="var(--color-ink)"
						stroke-width="1.7"
					/>
					<!-- hair -->
					{#if person.style === 2}
						<path
							d="M-4.8 -13.4 C-4.8 -19 4.8 -19 4.8 -13.4 C3 -16.6 -3 -16.6 -4.8 -13.4 Z"
							fill={HAIRS[person.hair]}
							stroke="var(--color-ink)"
							stroke-width="1.1"
						/>
						<circle
							cx="4.6"
							cy="-17"
							r="2"
							fill={HAIRS[person.hair]}
							stroke="var(--color-ink)"
							stroke-width="1"
						/>
					{:else}
						<path
							d="M-4.6 -13.6 C-4.6 -18.4 4.6 -18.4 4.6 -13.6 C2.8 -16 -2.8 -16 -4.6 -13.6 Z"
							fill={HAIRS[person.hair]}
							stroke="var(--color-ink)"
							stroke-width="1.1"
						/>
					{/if}
					<!-- eyes -->
					<circle cx="-1.5" cy="-13" r="0.5" fill="var(--color-ink)" />
					<circle cx="1.5" cy="-13" r="0.5" fill="var(--color-ink)" />
				</g>
			{/each}
		</g>
	{/each}
</g>
