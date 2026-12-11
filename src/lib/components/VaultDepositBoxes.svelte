<!--
	A wall of safe-deposit boxes: little numbered doors with brass handles in a wooden frame.
	Purely decorative, hidden from screen readers; `cols` and `rows` size the wall.
-->
<script lang="ts">
	let {
		cols = 8,
		rows = 3,
		class: className = ''
	}: { cols?: number; rows?: number; class?: string } = $props();

	const width = $derived(cols * 26 + 8);
	const height = $derived(rows * 22 + 8);
	const boxes = $derived(
		Array.from({ length: cols * rows }, (_, index) => ({
			index,
			x: 4 + (index % cols) * 26,
			y: 4 + Math.floor(index / cols) * 22,
			light: index % 5 === 2
		}))
	);
</script>

<svg
	viewBox="0 0 {width} {height}"
	class="block {className}"
	aria-hidden="true"
	focusable="false"
	fill="none"
>
	<rect
		x="1.5"
		y="1.5"
		width={width - 3}
		height={height - 3}
		rx="4"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	{#each boxes as box (box.index)}
		<g>
			<rect
				x={box.x}
				y={box.y}
				width="24"
				height="20"
				rx="2"
				fill={box.light ? 'var(--color-sky)' : 'var(--color-banner-slate)'}
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x={box.x + 3}
				y={box.y + 3}
				width="18"
				height="14"
				rx="1"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.35"
			/>
			<rect
				x={box.x + 4}
				y={box.y + 4}
				width="6"
				height="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<circle cx={box.x + 8} cy={box.y + 12} r="1.7" fill="var(--color-ink)" />
			<rect
				x={box.x + 14}
				y={box.y + 8}
				width="5"
				height="7"
				rx="1"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path
				d="M16.5 12 H13.5"
				stroke="var(--color-ink)"
				stroke-width="1"
				transform="translate({box.x} {box.y})"
			/>
		</g>
	{/each}
</svg>
