<!--
	A general seen from behind, cape coat, brass epaulettes and a peaked cap, one arm pointing
	at the map. Drawn as an SVG group with his boots at the origin. Purely decorative.
-->
<script lang="ts">
	let { pointing = false }: { pointing?: boolean } = $props();
</script>

<g class="wr-general" aria-hidden="true">
	<ellipse cx="1" cy="0" rx="14" ry="3.5" fill="var(--color-ink)" opacity="0.18" />

	<!-- boots and trousers -->
	<path d="M-7 0 V-14 H-1 V0 Z" fill="#3d3a33" stroke="var(--color-ink)" stroke-width="1.5" />
	<path d="M1 0 V-14 H7 V0 Z" fill="#3d3a33" stroke="var(--color-ink)" stroke-width="1.5" />

	<!-- the long coat -->
	<path
		d="M-11 -12 Q-12 -26 -8 -31 H8 Q12 -26 11 -12 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M0 -30 V-12" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.6" />
	<rect
		x="-11"
		y="-21"
		width="22"
		height="3.6"
		fill="#5b3a22"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<rect x="-2" y="-21" width="4" height="3.6" fill="var(--color-mustard)" />

	<!-- shoulders and epaulettes -->
	<path
		d="M-14 -28 Q-14 -35 -6 -36 H6 Q14 -35 14 -28 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<rect
		x="-15"
		y="-36"
		width="9"
		height="3.5"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<rect
		x="6"
		y="-36"
		width="9"
		height="3.5"
		rx="1"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.2"
	/>
	<path d="M-4 -36 L0 -32 L4 -36" fill="none" stroke="var(--color-ink)" stroke-width="1.5" />

	<!-- the head and the peaked cap -->
	<circle
		cx="0"
		cy="-42"
		r="7"
		fill="var(--color-skin)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path
		d="M-8 -44 Q-8 -51 0 -51 Q8 -51 8 -44 Z"
		fill="var(--color-khaki)"
		stroke="var(--color-ink)"
		stroke-width="2"
	/>
	<path d="M-9 -44 H9" stroke="var(--color-ink)" stroke-width="2.5" />
	<path d="M-4 -47 H4" stroke="var(--color-mustard)" stroke-width="1.5" />

	{#if pointing}
		<path
			d="M12 -32 Q22 -34 28 -40"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		<path
			d="M12 -32 Q22 -34 28 -40"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="3.5"
			stroke-linecap="round"
		/>
		<circle
			cx="29"
			cy="-41"
			r="2.4"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="1.3"
		/>
	{:else}
		<path
			d="M12 -32 Q16 -26 13 -18"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5"
			stroke-linecap="round"
		/>
		<path
			d="M12 -32 Q16 -26 13 -18"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<circle
			cx="13"
			cy="-17"
			r="2.2"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<rect
			x="8"
			y="-16"
			width="12"
			height="9"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			transform="rotate(-8 14 -12)"
		/>
	{/if}
</g>
