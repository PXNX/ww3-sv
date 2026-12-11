<!--
	The feed card stack on its conveyor: a dark belt with running dashes, end rollers and a pile
	of tilted post cards. Drawn around the middle of the belt, so the scene places it with a
	transform. Decorative: hidden from screen readers, and the belt and stack stop under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const rollers = [-76, 76];
	const legs = [-54, 46];
</script>

<g class="feed-stack {className}" aria-hidden="true">
	<!-- the legs -->
	{#each legs as x (x)}
		<rect
			{x}
			y="6"
			width="8"
			height="10"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
	{/each}
	<!-- the belt -->
	<rect
		x="-84"
		y="-6"
		width="168"
		height="12"
		rx="6"
		fill="var(--color-stage)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		class="belt-dashes"
		d="M-74 0 H74"
		stroke="var(--color-mustard)"
		stroke-width="2.2"
		stroke-dasharray="9 8"
	/>
	{#each rollers as x (x)}
		<circle
			cx={x}
			cy="0"
			r="5"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<circle cx={x} cy="0" r="1.3" fill="var(--color-ink)" />
	{/each}

	<!-- the stack -->
	<g class="card-stack">
		<g transform="translate(-34 -44) rotate(-9)">
			<rect
				width="46"
				height="38"
				rx="3"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
		</g>
		<g transform="translate(-6 -44) rotate(5)">
			<rect
				width="46"
				height="38"
				rx="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
		</g>
		<g transform="translate(-24 -46) rotate(-2)">
			<rect
				width="48"
				height="40"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="10"
				cy="10"
				r="5"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M18 8 H40 M18 12 H34" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.55" />
			<path
				d="M6 20 H42 M6 25 H38 M6 30 H28"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				opacity="0.38"
			/>
			<path
				d="M10 36 C6 32 6 29.5 8.5 29.5 C9.6 29.5 10 30.4 10 30.4 C10 30.4 10.4 29.5 11.5 29.5 C14 29.5 14 32 10 36 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path
				d="M20 36 Q16 34 18 30 Q19 32 20 30 Q21 32 22 30 Q24 34 20 36 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<circle
				cx="42"
				cy="6"
				r="5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<text
				x="42"
				y="9"
				text-anchor="middle"
				font-family="var(--font-display)"
				font-size="8"
				font-weight="700"
				fill="var(--color-ink)">?</text
			>
		</g>
	</g>
</g>

<style>
	.belt-dashes {
		animation: belt-run 1.4s linear infinite;
	}

	.card-stack {
		animation: stack-bob 4.2s ease-in-out infinite;
	}

	@keyframes belt-run {
		to {
			stroke-dashoffset: -34;
		}
	}

	@keyframes stack-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-1.5px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.belt-dashes,
		.card-stack {
			animation: none;
		}
	}
</style>
