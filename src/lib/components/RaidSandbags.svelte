<!--
	A stack of sandbags for the bunker's doorway, drawn as an SVG group with the base at the origin
	so a parent <svg> places it with a transform. Purely decorative.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** bag rows, bottom to top: x offsets and the row's height */
	const rows = [
		{ y: 0, xs: [-66, -14, 38] },
		{ y: -20, xs: [-40, 12] },
		{ y: -40, xs: [-14] }
	];
</script>

<g class="raid-sandbags {className}" aria-hidden="true">
	<ellipse cx="0" cy="2" rx="84" ry="7" fill="var(--color-ink)" opacity="0.18" />

	{#each rows as row, rowIndex (rowIndex)}
		{#each row.xs as x, bagIndex (bagIndex)}
			<g transform="translate({x} {row.y})">
				<!-- the hard shadow under each bag -->
				<rect
					x="-24"
					y="-9"
					width="54"
					height="20"
					rx="10"
					fill="var(--color-ink)"
					opacity="0.2"
					transform="translate(2 2)"
				/>
				<rect
					x="-26"
					y="-11"
					width="54"
					height="20"
					rx="10"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<!-- the tied ends -->
				<path
					d="M-26 -4 L-33 -7 L-33 5 L-26 3 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<path
					d="M28 -4 L35 -7 L35 5 L28 3 Z"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<!-- the seam and a couple of stitches -->
				<path d="M-20 0 H22" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.35" />
				<path d="M-12 -5 v9 M4 -5 v9" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.25" />
			</g>
		{/each}
	{/each}
</g>
