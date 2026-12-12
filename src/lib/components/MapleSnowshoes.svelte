<!--
	A pair of traditional snowshoes hanging on a peg, wooden frames with woven mesh and red
	bindings. Purely decorative: the parent SVG hides it from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const MESH = [20, 34, 48, 62];
</script>

<g class="maple-snowshoes {className}">
	<g stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round">
		<!-- the peg -->
		<circle cx="27" cy="4" r="2.6" fill="var(--color-ink)" />

		<!-- the back shoe -->
		<g transform="translate(30 8) rotate(12)">
			<path
				d="M0 6 Q10 2 12 22 Q14 48 3 72 Q-8 48 -6 22 Q-5 8 0 6 Z"
				fill="var(--color-sand)"
				stroke-width="2.4"
			/>
			<g stroke-width="0.9" opacity="0.7">
				{#each MESH as y (y)}
					<path d="M-6 {y} Q3 {y + 4} 12 {y}" fill="none" />
					<path d="M-5 {y} Q3 {y - 5} 11 {y - 2}" fill="none" />
				{/each}
				<path d="M-2 12 Q4 36 0 68 M8 16 Q2 40 6 64" fill="none" />
			</g>
			<path d="M-4 34 Q3 30 10 34" fill="none" stroke-width="4" stroke="var(--color-tie-red)" />
			<path d="M1 30 L1 42" stroke-width="2" />
		</g>

		<!-- the front shoe -->
		<g transform="translate(24 8) rotate(-10)">
			<path
				d="M0 6 Q10 2 12 22 Q14 48 3 72 Q-8 48 -6 22 Q-5 8 0 6 Z"
				fill="var(--color-sand)"
				stroke-width="2.4"
			/>
			<g stroke-width="0.9" opacity="0.7">
				{#each MESH as y (y)}
					<path d="M-6 {y} Q3 {y + 4} 12 {y}" fill="none" />
					<path d="M-5 {y} Q3 {y - 5} 11 {y - 2}" fill="none" />
				{/each}
				<path d="M-2 12 Q4 36 0 68 M8 16 Q2 40 6 64" fill="none" />
			</g>
			<path d="M-4 34 Q3 30 10 34" fill="none" stroke-width="4" stroke="var(--color-tie-red)" />
			<path d="M1 30 L1 42" stroke-width="2" />
			<path d="M-2 20 Q3 16 8 20" fill="none" stroke-width="1.4" />
		</g>
	</g>
</g>

<style>
	.maple-snowshoes {
		overflow: visible;
	}
</style>
