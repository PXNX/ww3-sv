<!--
	The sample bench for the blend terminal: a chunky wooden bench with three labelled jars of
	heavy crude, blended mix and diluent, plus a pipette. Drawn around the bench's base centre,
	so a parent svg places it with a transform. Purely decorative and hidden from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const jars = [
		{ x: -28, width: 16, height: 22, fill: 'var(--color-stage)', opacity: 0.85 },
		{ x: -5, width: 14, height: 28, fill: 'var(--color-khaki)', opacity: 0.9 },
		{ x: 18, width: 16, height: 19, fill: 'var(--color-flag-blue)', opacity: 0.9 }
	];
</script>

<g class={className} aria-hidden="true">
	<ellipse cx="2" cy="1" rx="44" ry="4.5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the bench -->
	<path d="M-33 -12 V0 M33 -12 V0" stroke="var(--color-ink)" stroke-width="3.5" />
	<rect
		x="-43"
		y="-18"
		width="86"
		height="7"
		rx="2"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="-38"
		y="-11"
		width="76"
		height="4"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the sample jars -->
	{#each jars as jar (jar.x)}
		<g>
			<rect
				x={jar.x}
				y={-18 - jar.height}
				width={jar.width}
				height={jar.height}
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x={jar.x + 2.5}
				y={-18 - jar.height * 0.62}
				width={jar.width - 5}
				height={jar.height * 0.62 - 2.5}
				rx="1.5"
				fill={jar.fill}
				opacity={jar.opacity}
			/>
			<rect
				x={jar.x - 1.5}
				y={-21 - jar.height}
				width={jar.width + 3}
				height="4"
				rx="1"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x={jar.x + 3}
				y={-16 - jar.height * 0.5}
				width={jar.width - 6}
				height="5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<path
				d="M{jar.x + 5} {-14 - jar.height * 0.5} H{jar.x + jar.width - 5}"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.5"
			/>
		</g>
	{/each}

	<!-- a bubble in the diluent jar -->
	<circle cx="26" cy="-24" r="1.4" fill="var(--color-paper)" opacity="0.8" />
	<circle cx="23" cy="-30" r="1" fill="var(--color-paper)" opacity="0.7" />

	<!-- the pipette leaning on the bench -->
	<path d="M-42 -18 L-33 -38" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />
	<path
		d="M-42 -18 L-33 -38"
		stroke="var(--color-paper)"
		stroke-width="0.8"
		stroke-linecap="round"
	/>
	<circle
		cx="-33"
		cy="-39"
		r="2.2"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
</g>
