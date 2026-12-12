<!--
	A lattice power pylon for the Energiewende landscape: paper-filled legs, an inked zigzag brace,
	three crossarms with hanging insulators and a red marker at the peak. Purely decorative.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		class: className = ''
	}: { x?: number; y?: number; scale?: number; class?: string } = $props();

	const arms = [
		{ y: -56, half: 19 },
		{ y: -47, half: 15 },
		{ y: -38, half: 11 }
	];
</script>

<g class={className} transform="translate({x} {y}) scale({scale})">
	<ellipse cx="5" cy="1" rx="18" ry="3" fill="var(--color-ink)" opacity="0.15" />
	<!-- the tower: a paper trapezoid with an inked lattice on top -->
	<path
		d="M-5 -60 L5 -60 L16 0 L-16 0 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<path
		d="M-4.6 -54 L4.6 -46 L-6 -38 L6 -30 L-8 -22 L8 -14 L-11 -6 L11 0"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
	<path d="M-5 -60 V0 M5 -60 V0" stroke="var(--color-ink)" stroke-width="0.9" opacity="0.35" />
	<!-- crossarms -->
	{#each arms as arm (arm.y)}
		<path
			d="M{-arm.half} {arm.y} H{arm.half}"
			stroke="var(--color-ink)"
			stroke-width={arm.y === -56 ? 2.4 : 2}
			stroke-linecap="round"
		/>
	{/each}
	<!-- insulators -->
	{#each arms as arm (arm.y)}
		{#each [-arm.half, arm.half] as ix (ix)}
			<path d="M{ix} {arm.y} V{arm.y + 4}" stroke="var(--color-ink)" stroke-width="1.6" />
			<circle
				cx={ix}
				cy={arm.y + 5}
				r="1.7"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}
	{/each}
	<!-- the peak with its aviation marker -->
	<path
		d="M-5 -60 L0 -69 L5 -60 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linejoin="round"
	/>
	<circle
		cx="0"
		cy="-70"
		r="2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.3"
	/>
</g>
