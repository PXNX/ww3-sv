<!--
	A river barge for the Energiewende landscape, carrying two wind turbine blades with red tips up
	the river - the new energy on its way through the old countryside. Purely decorative; it bobs
	gently unless motion is reduced.
-->
<script lang="ts">
	let {
		x = 0,
		y = 0,
		scale = 1,
		delay = 0,
		class: className = ''
	}: { x?: number; y?: number; scale?: number; delay?: number; class?: string } = $props();
</script>

<g class={className} transform="translate({x} {y}) scale({scale})">
	<g class="ew-bob" style:animation-delay="{-delay}s">
		<ellipse cx="0" cy="8" rx="52" ry="4" fill="var(--color-ink)" opacity="0.2" />

		<!-- the cargo: two turbine blades, one on top of the other -->
		<g transform="rotate(-2 -18 -8)">
			<path
				d="M-42 -4 Q -22 -7 -2 -12 L0 -8 Q -20 -4 -40 0 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path
				d="M-42 -4 L-46 -4.6 L-43 -1 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linejoin="round"
			/>
		</g>
		<g transform="rotate(1 -18 -4)">
			<path
				d="M-40 0 Q -20 -3 0 -8 L2 -4 Q -18 0 -38 4 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
			<path
				d="M-40 0 L-44 -0.6 L-41 3 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linejoin="round"
			/>
		</g>
		<rect
			x="4"
			y="-14"
			width="15"
			height="10"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M4 -9 H19" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.6" />

		<!-- the wheelhouse -->
		<rect
			x="23"
			y="-19"
			width="18"
			height="16"
			rx="1.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<rect
			x="26"
			y="-15"
			width="5"
			height="4.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<rect
			x="34"
			y="-15"
			width="4"
			height="4.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<path d="M23 -5 H41" stroke="var(--color-ink)" stroke-width="1.4" />
		<!-- the funnel with its puff of smoke -->
		<rect
			x="31"
			y="-27"
			width="5"
			height="9"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<g class="ew-smoke" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.1">
			<circle cx="33.5" cy="-30" r="2.4" />
			<circle cx="36" cy="-34" r="1.6" />
		</g>

		<!-- the hull -->
		<path
			d="M-50 -4 L40 -4 L48 4 L-44 9 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linejoin="round"
		/>
		<path d="M-45 -1 H42" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
		<path d="M-44 5 H44" stroke="var(--color-paper)" stroke-width="1.2" opacity="0.35" />
		<circle cx="-32" cy="1" r="1.6" fill="var(--color-paper)" opacity="0.6" />
		<circle cx="-16" cy="0.5" r="1.6" fill="var(--color-paper)" opacity="0.6" />
		<circle cx="0" cy="0" r="1.6" fill="var(--color-paper)" opacity="0.6" />
		<!-- a little pennant at the bow -->
		<path d="M46 -4 V-20" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M46 -20 L58 -16 L46 -12 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linejoin="round"
		/>
	</g>
</g>

<style>
	.ew-bob {
		transform-box: fill-box;
		transform-origin: center;
		animation: ew-bob 3.6s ease-in-out infinite alternate;
	}

	.ew-smoke {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: ew-smoke 2.8s ease-out infinite;
	}

	@keyframes ew-bob {
		from {
			transform: translateY(-1.2px) rotate(-0.4deg);
		}
		to {
			transform: translateY(1.2px) rotate(0.4deg);
		}
	}

	@keyframes ew-smoke {
		0% {
			transform: translateY(2px) scale(0.7);
			opacity: 0;
		}
		35% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-8px) scale(1.15);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ew-bob,
		.ew-smoke {
			animation: none;
		}
	}
</style>
