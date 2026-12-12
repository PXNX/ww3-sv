<!--
	A tanker of the queue riding at anchor: hull, stacked containers, bridge and a smoking funnel.
	Drawn as an SVG group with the waterline at the origin. Purely decorative.
-->
<script lang="ts">
	let { delay = 0, class: className = '' }: { delay?: number; class?: string } = $props();
</script>

<g class="tanker {className}" aria-hidden="true">
	<g class="tanker-bob" style:animation-delay="{delay}s">
		<!-- hull -->
		<path
			d="M-30 0 H26 L34 6 L26 12 H-24 Q-32 10 -30 0 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path d="M-24 10 H24" stroke="var(--color-flag-blue)" stroke-width="2" opacity="0.7" />

		<!-- deck -->
		<rect
			x="-26"
			y="-4"
			width="54"
			height="4"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>

		<!-- stacked containers -->
		<rect
			x="-20"
			y="-16"
			width="16"
			height="12"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="-2"
			y="-16"
			width="14"
			height="12"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="-10"
			y="-26"
			width="12"
			height="10"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>

		<!-- bridge and funnel -->
		<rect
			x="16"
			y="-12"
			width="12"
			height="12"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="19"
			y="-9"
			width="6"
			height="4"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<rect
			x="20"
			y="-20"
			width="5"
			height="8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>

		<!-- smoke puffs -->
		<g class="tanker-smoke">
			<circle
				cx="23"
				cy="-24"
				r="2.6"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.85"
			/>
		</g>
		<g class="tanker-smoke" style:animation-delay="-1.3s">
			<circle
				cx="25"
				cy="-27"
				r="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.7"
			/>
		</g>
	</g>
</g>

<style>
	.tanker-bob {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: tanker-ride 5.4s ease-in-out infinite;
	}

	.tanker-smoke {
		transform-box: fill-box;
		transform-origin: center;
		animation: tanker-puff 3.2s ease-out infinite;
	}

	@keyframes tanker-ride {
		50% {
			transform: translateY(-1.5px);
		}
	}

	@keyframes tanker-puff {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		35% {
			opacity: 0.8;
		}
		100% {
			transform: translateY(-10px) scale(1.3);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tanker-bob,
		.tanker-smoke {
			animation: none;
		}
	}
</style>
