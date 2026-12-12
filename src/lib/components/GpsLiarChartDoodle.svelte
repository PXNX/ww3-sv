<!--
	Chart paper behind the level select: a dotted grid, a compass rose, depth contours, island
	shoals and a dashed route whose pin sits somewhere other than the true position. Purely
	decorative background scenery, hidden from screen readers and never in the way of a tap.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
</script>

<svg
	class="gpsliar-chart {className}"
	viewBox="0 0 400 700"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-dots" width="22" height="22" patternUnits="userSpaceOnUse">
			<circle cx="2" cy="2" r="1" fill="var(--color-ink)" opacity="0.16" />
		</pattern>
	</defs>

	<rect width="400" height="700" fill="url(#{uid}-dots)" />

	<!-- depth contours -->
	<g fill="none" stroke="var(--color-flag-blue)" stroke-width="1.4" opacity="0.22">
		<ellipse cx="90" cy="150" rx="58" ry="24" />
		<ellipse cx="90" cy="150" rx="38" ry="14" />
		<ellipse cx="330" cy="470" rx="66" ry="28" />
		<ellipse cx="330" cy="470" rx="42" ry="16" />
		<ellipse cx="330" cy="470" rx="20" ry="7" />
	</g>

	<!-- island shoals -->
	<g stroke="var(--color-ink)" stroke-width="1.2" opacity="0.22">
		<path
			d="M40 360 q14 -22 40 -14 q20 -20 42 2 q18 6 10 24 q-8 20 -34 14 q-26 12 -44 -6 q-18 -4 -14 -20 Z"
			fill="var(--color-khaki)"
			fill-opacity="0.35"
		/>
		<path
			d="M300 220 q10 -14 28 -8 q16 -12 28 4 q12 8 4 18 q-6 14 -24 9 q-18 8 -30 -4 q-10 -8 -6 -19 Z"
			fill="var(--color-mustard)"
			fill-opacity="0.3"
		/>
	</g>

	<!-- the route, and the pin that lies about where it ends -->
	<path
		d="M36 640 C120 560 96 500 180 470 C260 442 236 360 300 330 C340 312 330 260 342 214"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.8"
		stroke-dasharray="7 7"
		opacity="0.3"
	/>
	<g transform="translate(342 214)" opacity="0.45">
		<path
			d="M0 14 C-12 2 -12 -10 0 -10 C12 -10 12 2 0 14 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<circle cy="-4" r="3.4" fill="var(--color-paper)" />
	</g>

	<!-- the true position, and the zigzag between the two -->
	<g transform="translate(300 330)" opacity="0.35">
		<circle r="9" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
		<path d="M-13 0 H13 M0 -13 V13" stroke="var(--color-ink)" stroke-width="1.6" />
	</g>
	<path
		d="M300 330 L318 312 L326 300 L336 276 L330 254 L342 226"
		fill="none"
		stroke="var(--color-tie-red)"
		stroke-width="1.6"
		stroke-dasharray="4 4"
		opacity="0.3"
	/>

	<!-- the compass rose -->
	<g transform="translate(330 92)" opacity="0.4">
		<circle r="34" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
		<circle r="26" fill="none" stroke="var(--color-ink)" stroke-width="1" opacity="0.6" />
		<g stroke="var(--color-ink)" stroke-width="1.4">
			<path d="M0 -38 V-44 M0 38 V44 M-38 0 H-44 M38 0 H44" />
		</g>
		<path
			d="M0 -26 L7 0 L0 26 L-7 0 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path
			d="M-26 0 L0 -7 L26 0 L0 7 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<circle r="4" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.4" />
	</g>

	<!-- a few loose crosses and soundings -->
	<g stroke="var(--color-ink)" stroke-width="1.3" opacity="0.18">
		<path d="M70 560 L82 572 M82 560 L70 572" />
		<path d="M240 640 L252 652 M252 640 L240 652" />
		<path d="M60 90 L72 102 M72 90 L60 102" />
	</g>
</svg>

<style>
	/* The doodle is scenery, not something to read: it fades into the paper. */
	.gpsliar-chart {
		pointer-events: none;
	}
</style>
