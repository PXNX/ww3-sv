<!--
	A fan of three tarot cards for the parlour: a moon, an eye and a star, each a paper card with
	an ink outline, an inner frame and a hard offset shadow. Purely decorative, so no animation.
-->
<script lang="ts">
	const CARDS = [
		{ x: -17, angle: -16, symbol: 'moon' },
		{ x: 17, angle: 16, symbol: 'star' },
		{ x: 0, angle: 0, symbol: 'eye' }
	] as const;
</script>

<g aria-hidden="true">
	{#each CARDS as card (card.symbol)}
		<g transform="translate({card.x} 0) rotate({card.angle})">
			<!-- The hard shadow under the card -->
			<rect
				x="-12"
				y="-18"
				width="26"
				height="40"
				rx="3"
				fill="var(--color-ink)"
				opacity="0.3"
				transform="translate(2 2)"
			/>
			<rect
				x="-13"
				y="-20"
				width="26"
				height="40"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<rect
				x="-9"
				y="-16"
				width="18"
				height="32"
				rx="1.5"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.4"
			/>

			{#if card.symbol === 'moon'}
				<path
					d="M4 -8 a7 7 0 1 0 0 14 a6 6 0 1 1 0 -14"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<circle cx="-3" cy="6" r="1.2" fill="var(--color-ink)" opacity="0.5" />
			{:else if card.symbol === 'star'}
				<polygon
					points="0,-10 2.6,-3 10,-3 4,2 6,9 0,4.6 -6,9 -4,2 -10,-3 -2.6,-3"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					stroke-linejoin="round"
				/>
			{:else}
				<path
					d="M-8 0 Q0 -8 8 0 Q0 8 -8 0 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle
					cx="0"
					cy="0"
					r="3"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<circle cx="0" cy="0" r="1" fill="var(--color-ink)" />
			{/if}

			<circle cx="-9" cy="-16" r="1" fill="var(--color-ink)" opacity="0.5" />
			<circle cx="9" cy="16" r="1" fill="var(--color-ink)" opacity="0.5" />
		</g>
	{/each}
</g>
