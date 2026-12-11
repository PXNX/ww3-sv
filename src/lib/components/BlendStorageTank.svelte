<!--
	A squat storage tank for the blend terminal: a paper shell with a sand dome, a hazard band,
	a side ladder, a pressure dial and an outlet pipe. Drawn around its base centre, so a parent
	svg places it with a transform. Purely decorative and hidden from screen readers.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const rungs = [-54, -46, -38, -30, -22, -14];
	const hatches = [-24, -16, -8, 0, 8, 16];
</script>

<g class={className} aria-hidden="true">
	<ellipse cx="3" cy="1" rx="36" ry="4.5" fill="var(--color-ink)" opacity="0.16" />

	<!-- the shell and its dome -->
	<path
		d="M-28 -60 V-5 Q-28 0 -23 0 H23 Q28 0 28 -5 V-60 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path
		d="M-28 -60 Q-28 -76 0 -76 Q28 -76 28 -60 Z"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="3"
		stroke-linejoin="round"
	/>
	<path d="M-22 -44 H22 M-22 -22 H22" stroke="var(--color-ink)" stroke-width="1" opacity="0.22" />

	<!-- the hazard band -->
	<rect
		x="-28"
		y="-52"
		width="56"
		height="9"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	{#each hatches as x (x)}
		<path d="M{x} -52 L{x + 6} -43" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.55" />
	{/each}

	<!-- the roof hatch -->
	<rect
		x="-7"
		y="-82"
		width="14"
		height="6"
		rx="2"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M0 -82 V-86" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" />

	<!-- the ladder -->
	<path
		d="M17 -56 V-3 M25 -56 V-3"
		stroke="var(--color-ink)"
		stroke-width="2"
		stroke-linecap="round"
	/>
	{#each rungs as y (y)}
		<path d="M17 {y} H25" stroke="var(--color-ink)" stroke-width="1.6" />
	{/each}

	<!-- the outlet pipe -->
	<rect
		x="28"
		y="-14"
		width="16"
		height="8"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="41"
		y="-17"
		width="5"
		height="14"
		rx="1.5"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>

	<!-- a small pressure dial and a rust patch -->
	<circle
		cx="-12"
		cy="-32"
		r="5.5"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path
		d="M-12 -32 L-9.5 -35"
		stroke="var(--color-tie-red)"
		stroke-width="1.6"
		stroke-linecap="round"
	/>
	<path d="M12 -32 q4 3 2 7 q-3 2 -6 -1 q-1 -4 4 -6 Z" fill="var(--color-ink)" opacity="0.12" />
</g>
