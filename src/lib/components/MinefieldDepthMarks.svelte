<!--
	A depth scale for the strait: a hairline with ticks and every other depth numbered, drawn as
	an SVG group from the origin downwards. Purely decorative.
-->
<script lang="ts">
	let {
		length = 80,
		step = 10,
		class: className = ''
	}: { length?: number; step?: number; class?: string } = $props();

	const ticks = $derived(
		Array.from({ length: Math.floor(length / step) + 1 }, (_, index) => index)
	);
</script>

<g class={className} aria-hidden="true">
	<path d="M0 0 V{length}" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.45" />
	{#each ticks as tick (tick)}
		<path
			d="M0 {tick * step} H{tick % 2 === 0 ? 7 : 4}"
			stroke="var(--color-paper)"
			stroke-width="1.2"
			opacity="0.45"
		/>
		{#if tick > 0 && tick % 2 === 0}
			<text
				x="10"
				y={tick * step + 2.5}
				fill="var(--color-paper)"
				font-size="7"
				font-family="var(--font-display)"
				font-weight="700"
				opacity="0.5">{tick * 10}</text
			>
		{/if}
	{/each}
</g>
