<!--
	The loading-dock tanker for the blend terminal: a ribbed tank trailer with hazard tape and
	hatches, a chunky cab and three wheels. Drawn around the ground centre, so a parent svg
	places it with a transform. Purely decorative and hidden from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const wheels = [-38, 8, 34];
	const ribs = [-2, 12, 26, 40];
</script>

<g class={className} aria-hidden="true">
	<ellipse cx="2" cy="1" rx="56" ry="4.5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the chassis -->
	<rect x="-46" y="-13" width="102" height="6" fill="var(--color-ink)" />

	<!-- the tank trailer -->
	<rect
		x="-10"
		y="-42"
		width="60"
		height="30"
		rx="14"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="3"
	/>
	{#each ribs as x (x)}
		<path d="M{x} -40 V-14" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
	{/each}
	<path
		d="M-2 -11 H42"
		stroke="var(--color-mustard)"
		stroke-width="6"
		stroke-linecap="round"
		opacity="0.9"
	/>
	<path
		d="M-2 -11 H42"
		stroke="var(--color-ink)"
		stroke-width="1"
		stroke-dasharray="4 4"
		opacity="0.5"
	/>
	<!-- the domes and their hatches -->
	<rect
		x="2"
		y="-47"
		width="11"
		height="5"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="28"
		y="-47"
		width="11"
		height="5"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<!-- the placard on the trailer side -->
	<g transform="translate(18 -27) rotate(45)">
		<rect
			x="-6"
			y="-6"
			width="12"
			height="12"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>

	<!-- the cab -->
	<path
		d="M-56 -12 V-24 Q-56 -33 -47 -33 H-28 Q-22 -33 -20 -26 L-17 -12 Z"
		fill="var(--color-tie-red)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path
		d="M-48 -28 H-34 Q-30 -28 -29 -23 L-28 -19 H-49 Z"
		fill="var(--color-flag-blue)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="-58"
		y="-15"
		width="12"
		height="5"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<circle
		cx="-50"
		cy="-10"
		r="2.5"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>

	<!-- the wheels -->
	{#each wheels as x (x)}
		<circle cx={x} cy="-7" r="7" fill="var(--color-ink)" />
		<circle
			cx={x}
			cy="-7"
			r="3.2"
			fill="var(--color-sky)"
			stroke="var(--color-paper)"
			stroke-width="1.2"
		/>
	{/each}
</g>
