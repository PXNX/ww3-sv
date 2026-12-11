<!--
	One memory module (a RAM stick) for the Stage B board. The bigger the tier, the more chips sit on
	the green circuit board, so the size reads without relying on color or on the label alone. Traces,
	chip markings, mounting holes and a keyed gold edge connector make it read as real hardware.
-->
<script lang="ts">
	let { tier, class: className = '' }: { tier: number; class?: string } = $props();

	// 1 chip at 4 GB up to 6 chips from 128 GB on
	const chips = $derived(Math.min(6, 1 + Math.floor((Math.max(1, tier) - 1) * 0.65)));
	const chipWidth = $derived(78 / chips - 4);
	const pins = Array.from({ length: 11 }, (_, index) => index);
	// Higher tiers get a few extra traces and a gold corner badge
	const high = $derived(tier >= 4);
</script>

<svg viewBox="0 0 100 60" class={className} aria-hidden="true" focusable="false">
	<!-- The green PCB, with mounting holes in the corners -->
	<rect
		x="4"
		y="4"
		width="92"
		height="36"
		rx="4"
		fill="#2f9e5f"
		stroke="#111111"
		stroke-width="4"
		stroke-linejoin="round"
	/>
	<circle cx="9" cy="9" r="1.5" fill="#e8e1bc" stroke="#111111" stroke-width="1.2" />
	<circle cx="91" cy="9" r="1.5" fill="#e8e1bc" stroke="#111111" stroke-width="1.2" />

	<!-- Copper traces from the chips down to the edge connector -->
	<g stroke="#1d6b40" stroke-width="1.5" fill="none" stroke-linecap="round">
		<path d="M10 32 H 22 V 38" />
		<path d="M26 32 H 34 V 38" />
		<path d="M50 34 V 38" />
		<path d="M66 32 H 74 V 38" />
		<path d="M90 32 H 82 V 38" />
		{#if high}
			<path d="M14 14 V 8 H 30" />
			<path d="M86 14 V 8 H 70" />
		{/if}
	</g>
	<g fill="#1d6b40">
		<circle cx="22" cy="38" r="1.2" />
		<circle cx="34" cy="38" r="1.2" />
		<circle cx="50" cy="38" r="1.2" />
		<circle cx="74" cy="38" r="1.2" />
		<circle cx="82" cy="38" r="1.2" />
	</g>

	<!-- The memory chips, each with a pin-1 dot and a small marking -->
	{#each { length: chips }, index (index)}
		<g>
			<rect
				x={11 + index * (78 / chips + 0.5)}
				y="11"
				width={chipWidth}
				height="21"
				rx="2"
				fill="#2b2b33"
				stroke="#111111"
				stroke-width="2.5"
			/>
			<circle cx={11 + index * (78 / chips + 0.5) + 2.4} cy="13.6" r="1" fill="#f5c83a" />
			<rect
				x={11 + index * (78 / chips + 0.5) + chipWidth * 0.25}
				y="25"
				width={Math.max(2, chipWidth * 0.5)}
				height="2"
				rx="0.6"
				fill="#4fa8d8"
				opacity="0.8"
			/>
			{#each [0, 1, 2] as leg (leg)}
				<rect
					x={11 + index * (78 / chips + 0.5) + 2 + leg * Math.max(2, (chipWidth - 5) / 2)}
					y="32"
					width="1.6"
					height="2"
					fill="#aeb4be"
				/>
			{/each}
		</g>
	{/each}

	{#if high}
		<!-- A gold corner badge marks the high-capacity modules -->
		<path d="M88 6 L 94 6 L 94 12 Z" fill="#f5c83a" stroke="#111111" stroke-width="1.5" />
	{/if}

	<!-- The gold edge connector, with a key notch and one missing pin -->
	<rect
		x="8"
		y="40"
		width="84"
		height="13"
		rx="1.5"
		fill="#2b2b33"
		stroke="#111111"
		stroke-width="3"
	/>
	{#each pins as pin (pin)}
		<rect
			x={8 + pin * 8}
			y="44"
			width="5"
			height="10"
			fill={pin === 5 ? 'none' : '#f5c83a'}
			stroke={pin === 5 ? 'none' : '#111111'}
			stroke-width="1.5"
		/>
	{/each}
	<rect x="46" y="39.5" width="7" height="4" fill="#e8e1bc" stroke="#111111" stroke-width="1.5" />
</svg>
