<!--
	The public gallery: two rows of wooden pews with a little audience peeking over the backs,
	the far row smaller and faded. Drawn as an SVG group with the front pew on the origin, so a
	parent <svg> places it on the hearing-room floor. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const colours = [
		'var(--color-banner-slate)',
		'var(--color-khaki)',
		'var(--color-sky)',
		'var(--color-mustard)'
	];
	const rows = [
		{ y: -27, folks: [17, 45, 73, 101] },
		{ y: 0, folks: [17, 45, 73, 101] }
	];
</script>

<g class="hearing-gallery {className}" aria-hidden="true">
	{#each rows as row, rowIndex (row.y)}
		<g transform="translate(0 {row.y})" opacity={rowIndex === 0 ? 0.82 : 1}>
			<!-- the people first, so the pew hides their laps -->
			{#each row.folks as x, index (x)}
				<g transform="translate({x} -16)">
					<circle
						cx="0"
						cy="-6"
						r="4.6"
						fill="var(--color-skin)"
						stroke="var(--color-ink)"
						stroke-width="2"
					/>
					<path
						d="M-7.5 1 C-7.5 -3.5 -4.5 -5.5 0 -5.5 C4.5 -5.5 7.5 -3.5 7.5 1 Z"
						fill={colours[(index + rowIndex) % colours.length]}
						stroke="var(--color-ink)"
						stroke-width="2"
						stroke-linejoin="round"
					/>
					{#if index % 2 === 0}
						<path
							d="M-3 -1.6 L0 0.4 L3 -1.6"
							fill="none"
							stroke="var(--color-paper)"
							stroke-width="1.2"
						/>
					{/if}
				</g>
			{/each}

			<!-- the pew -->
			<rect
				x="0"
				y="-16"
				width="120"
				height="9"
				rx="2"
				fill="#9a6a3a"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="3"
				y="-7"
				width="114"
				height="7"
				rx="2"
				fill="#b07a3f"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M9 -7 V0 M111 -7 V0" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M4 -12 H116" stroke="#d9b45a" stroke-width="1.2" opacity="0.7" />
		</g>
	{/each}
</g>
