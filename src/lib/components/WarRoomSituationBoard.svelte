<!--
	The situation board on the bunker wall: a cork board with pinned dispatches, a red string
	of intelligence, blue and red arrows and a rubber stamp. Drawn as an SVG group around its
	top-left corner. Purely decorative.
-->
<script lang="ts">
	const notes = [
		{ x: 8, y: 17, r: -3 },
		{ x: 38, y: 15, r: 2 },
		{ x: 70, y: 18, r: -1 },
		{ x: 12, y: 40, r: 1.5 },
		{ x: 48, y: 39, r: -2 },
		{ x: 80, y: 38, r: 2.5 }
	];

	const pin = (note: (typeof notes)[number]) => ({ x: note.x + 12, y: note.y + 3 });
	const string = notes
		.slice(0, 6)
		.map((note, index) => `${index === 0 ? 'M' : 'L'}${pin(note).x} ${pin(note).y}`)
		.join(' ');
</script>

<g class="wr-situation" aria-hidden="true">
	<rect x="3" y="4" width="112" height="62" rx="3" fill="var(--color-ink)" opacity="0.18" />
	<rect
		width="112"
		height="62"
		rx="3"
		fill="var(--color-sand)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<rect
		x="4"
		y="4"
		width="104"
		height="9"
		fill="var(--color-mustard)"
		stroke="var(--color-ink)"
		stroke-width="1.5"
	/>
	{#each [16, 24, 32] as x (x)}
		<path
			d="M{x} 6.5 L{x + 2.5} 8.5 L{x} 10.5 L{x - 2.5} 8.5 Z"
			fill="var(--color-ink)"
			opacity="0.7"
		/>
	{/each}

	<!-- the red string between the pins -->
	<path d={string} fill="none" stroke="var(--color-tie-red)" stroke-width="1.3" opacity="0.8" />

	{#each notes as note, index (index)}
		<g transform="translate({note.x} {note.y}) rotate({note.r})">
			<rect
				width="24"
				height="15"
				rx="0.8"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.1"
			/>
			<path
				d="M3 4 H18 M3 7 H20 M3 10 H14"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.5"
			/>
			<circle
				cx="12"
				cy="3"
				r="2.1"
				fill={index === 2 ? 'var(--color-explosion-yellow)' : 'var(--color-tie-red)'}
				stroke="var(--color-ink)"
				stroke-width="1"
				class:wr-board-pin={index === 2}
			/>
		</g>
	{/each}

	<!-- the pencilled arrows -->
	<g stroke-linecap="round">
		<path d="M8 33 Q 20 26 33 25" fill="none" stroke="var(--color-flag-blue)" stroke-width="2" />
		<path
			d="M33 25 L28 22.5 M33 25 L29 28.5"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="2"
		/>
		<path d="M104 31 Q 94 24 86 23" fill="none" stroke="var(--color-tie-red)" stroke-width="2" />
		<path
			d="M86 23 L91 20.5 M86 23 L90 26.5"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2"
		/>
	</g>

	<!-- a pinned aerial photo and the stamp -->
	<g transform="translate(52 49)">
		<rect
			width="17"
			height="10"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path
			d="M2 7 Q 6 3 9 6 Q 12 2 15 5"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="1.6"
		/>
		<circle
			cx="8.5"
			cy="1"
			r="1.4"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>
	<g transform="translate(90 51) rotate(-9)" opacity="0.75">
		<rect
			x="-9"
			y="-4.5"
			width="18"
			height="9"
			rx="0.8"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="0.8"
		/>
		<path
			d="M0 -2.4 L0.7 -0.7 L2.4 -0.7 L1.1 0.3 L1.6 2 L0 0.9 L-1.6 2 L-1.1 0.3 L-2.4 -0.7 L-0.7 -0.7 Z"
			fill="var(--color-tie-red)"
		/>
	</g>
</g>

<style>
	.wr-board-pin {
		animation: wr-board-pin 2.4s ease-in-out infinite;
	}

	@keyframes wr-board-pin {
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wr-board-pin {
			animation: none;
		}
	}
</style>
