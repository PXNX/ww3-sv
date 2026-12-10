<!--
	The chamber clock: the round's timer as the council wall clock. The hand sweeps once around
	while the window runs out and the ring drains with it, from flag blue through mustard to red.
	Purely decorative: the bar on the draft paper carries the same time and the game is played by
	the cards.
-->
<script lang="ts">
	let { clock, class: className = '' }: { clock: number; class?: string } = $props();

	const RADIUS = 14.5;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
	const left = $derived(Math.min(1, Math.max(0, clock)));
	const hand = $derived((1 - left) * 360);
	const tone = $derived(
		left > 0.5
			? 'var(--color-flag-blue)'
			: left > 0.25
				? 'var(--color-mustard)'
				: 'var(--color-tie-red)'
	);
	const ticks = Array.from({ length: 12 }, (_, i) => i);
</script>

<svg viewBox="0 0 40 40" class={className} aria-hidden="true">
	<!-- Brass bezel, cream dial -->
	<circle cx="20" cy="20" r="19" fill="#c9a24a" stroke="#111111" stroke-width="2" />
	<circle cx="20" cy="20" r="16.4" fill="#f7f0da" stroke="#111111" stroke-width="1.4" />
	{#each ticks as tick (tick)}
		<line
			x1="20"
			y1="6.6"
			x2="20"
			y2={tick % 3 === 0 ? 9.4 : 8.2}
			stroke="#111111"
			stroke-width={tick % 3 === 0 ? 1.5 : 0.8}
			stroke-linecap="round"
			transform="rotate({tick * 30} 20 20)"
		/>
	{/each}
	<!-- The ring drains with the clock -->
	<circle
		cx="20"
		cy="20"
		r={RADIUS}
		fill="none"
		stroke="#111111"
		stroke-opacity="0.15"
		stroke-width="2.4"
	/>
	<circle
		cx="20"
		cy="20"
		r={RADIUS}
		fill="none"
		stroke={tone}
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-dasharray="{CIRCUMFERENCE * left} {CIRCUMFERENCE}"
		transform="rotate(-90 20 20)"
	/>
	<!-- Sweeping hand and hub -->
	<line
		x1="20"
		y1="20"
		x2="20"
		y2="10"
		stroke="#111111"
		stroke-width="1.8"
		stroke-linecap="round"
		transform="rotate({hand} 20 20)"
	/>
	<circle cx="20" cy="20" r="2" fill="#111111" />
</svg>
