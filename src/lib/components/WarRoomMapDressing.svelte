<!--
	The map table dressing under the campaign regions: faint contours, the pencilled pincer
	arrow, rings around the two capitals, a compass rose, a scale bar and a rubber stamp.
	Purely decorative and pointer-transparent, so the region buttons stay fully usable.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	class="wr-map-dressing {className}"
	viewBox="0 0 100 60"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<!-- contours -->
	<g fill="none" stroke="var(--color-banner-slate)" stroke-width="0.5" opacity="0.2">
		<path d="M2 14 Q 14 8 24 13 Q 34 18 44 12 Q 54 6 64 11" />
		<path d="M0 20 Q 12 14 22 19 Q 32 24 42 18 Q 52 12 62 17" />
		<path d="M38 42 Q 48 36 58 41 Q 68 46 78 40" />
		<path d="M26 52 Q 36 46 46 51 Q 56 56 66 50" />
	</g>

	<!-- the pencilled pincer -->
	<path
		d="M6 50 C 24 46 44 40 66 24"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="0.8"
		stroke-dasharray="2 1.5"
		opacity="0.45"
	/>
	<path
		d="M66 24 L60.5 24.6 M66 24 L63.8 28.6"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="0.8"
		opacity="0.45"
	/>
	<path
		d="M94 42 C 80 36 68 34 54 30"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="0.7"
		stroke-dasharray="1.6 1.4"
		opacity="0.4"
	/>
	<path
		d="M54 30 L59 30.4 M54 30 L56.4 26.6"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="0.7"
		opacity="0.4"
	/>

	<!-- rings around the capitals -->
	<circle
		cx="12"
		cy="27.6"
		r="8.5"
		fill="none"
		stroke="var(--color-flag-blue)"
		stroke-width="0.6"
		stroke-dasharray="1.6 1"
		opacity="0.5"
	/>
	<circle
		cx="75"
		cy="45.6"
		r="8.5"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="0.6"
		stroke-dasharray="1.6 1"
		opacity="0.5"
	/>

	<!-- enemy crosses -->
	<g stroke="var(--color-tie-red)" stroke-width="0.55" opacity="0.5">
		<path d="M48 24 L51 27 M51 24 L48 27" />
		<path d="M82 22 L85 25 M85 22 L82 25" />
	</g>

	<!-- the compass rose -->
	<g transform="translate(92 52)">
		<circle
			r="4.2"
			fill="var(--color-paper)"
			fill-opacity="0.8"
			stroke="var(--color-ink)"
			stroke-width="0.5"
		/>
		<path
			d="M0 -3.4 L1.1 -0.5 L0 3.2 L-1.1 -0.5 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.25"
		/>
		<path d="M-3.2 0 H3.2" stroke="var(--color-ink)" stroke-width="0.25" />
		<path d="M0 -3.4 V-4.2 M0 3.2 V4" stroke="var(--color-ink)" stroke-width="0.35" />
	</g>

	<!-- the scale bar -->
	<g transform="translate(5 55)">
		<rect
			width="15"
			height="2.2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="0.35"
		/>
		<rect width="7.5" height="2.2" fill="var(--color-ink)" />
		<path d="M5 0 V2.2 M10 0 V2.2" stroke="var(--color-ink)" stroke-width="0.3" opacity="0.5" />
	</g>

	<!-- the classified stamp -->
	<g transform="translate(87 6) rotate(9)" opacity="0.35">
		<rect
			x="-10"
			y="-4"
			width="20"
			height="8"
			rx="0.8"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="0.5"
		/>
		<path
			d="M0 -2.6 L0.7 -0.8 L2.6 -0.8 L1.1 0.3 L1.7 2.1 L0 1 L-1.7 2.1 L-1.1 0.3 L-2.6 -0.8 L-0.7 -0.8 Z"
			fill="var(--color-tie-red)"
		/>
	</g>

	<!-- punch holes in the corners -->
	{#each [[2, 2], [98, 2], [2, 58], [98, 58]] as [x, y] (x + '-' + y)}
		<circle cx={x} cy={y} r="0.9" fill="var(--color-ink)" opacity="0.22" />
	{/each}
</svg>
