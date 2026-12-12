<!--
	The battle's dressing: signal bunting hanging into the top corners, and along the bottom a
	barbed-wire line with stakes, Czech hedgehogs, sandbag piles and a helmet left in the sand.
	Purely decorative: hidden from screen readers, no pointer events, and the sway stops under
	reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** Pennants along the bunting: where each hangs, which way the string slopes and its colour */
	const PENNANTS = [
		{ x: 34, y: 13, rotate: 9, tone: 'var(--color-tie-red)' },
		{ x: 70, y: 20, rotate: 5, tone: 'var(--color-explosion-yellow)' },
		{ x: 106, y: 24, rotate: 1, tone: 'var(--color-flag-blue)' },
		{ x: 142, y: 23, rotate: -3, tone: 'var(--color-sand)' }
	];

	/** Where the barbed wire sits at a given x, so the barbs land on the strand */
	const wireY = (x: number) => 74 + Math.sin(x / 105) * 7 + Math.sin(x / 37) * 2;
	/** The wire itself, drawn through the same curve the barbs sit on */
	const wirePath = (offset: number) => {
		const points: string[] = [];
		for (let x = -20; x <= 1220; x += 20) points.push(`${x} ${(wireY(x) + offset).toFixed(1)}`);
		return `M${points.join(' L')}`;
	};
	const BARBS = Array.from({ length: 20 }, (_, index) => 30 + index * 62);

	const HEDGEHOGS = [
		{ x: 250, y: 88, s: 1 },
		{ x: 936, y: 84, s: 0.86 }
	];

	const SANDBAGS = [
		{ x: 86, y: 100, flip: 1 },
		{ x: 1114, y: 102, flip: -1 }
	];
</script>

<div
	class="battle-trim pointer-events-none absolute inset-0 z-20 overflow-hidden {className}"
	aria-hidden="true"
>
	<!-- bunting into the top-left corner -->
	<svg class="absolute top-0 left-0 h-14 w-36 sm:w-44" viewBox="0 0 180 70" focusable="false">
		<path d="M0 0 Q80 34 180 18" fill="none" stroke="var(--color-ink)" stroke-width="2.2" />
		{#each PENNANTS as pennant, index (index)}
			<g
				class="pennant"
				transform="translate({pennant.x} {pennant.y}) rotate({pennant.rotate})"
				style:animation-delay="{-index * 0.45}s"
			>
				<path
					d="M-8 0 L8 0 L0 21 Z"
					fill={pennant.tone}
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
			</g>
		{/each}
	</svg>

	<!-- and the same into the top-right corner, mirrored -->
	<svg
		class="absolute top-0 right-0 h-14 w-36 sm:w-44"
		viewBox="0 0 180 70"
		style:transform="scaleX(-1)"
		focusable="false"
	>
		<path d="M0 0 Q80 34 180 18" fill="none" stroke="var(--color-ink)" stroke-width="2.2" />
		{#each PENNANTS as pennant, index (index)}
			<g
				class="pennant"
				transform="translate({pennant.x} {pennant.y}) rotate({pennant.rotate})"
				style:animation-delay="{-index * 0.45 - 0.2}s"
			>
				<path
					d="M-8 0 L8 0 L0 21 Z"
					fill={pennant.tone}
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linejoin="round"
				/>
			</g>
		{/each}
	</svg>

	<!-- the beach line along the bottom edge -->
	<svg
		class="h-[clamp(34px,9vh,84px)] w-full"
		viewBox="0 0 1200 112"
		preserveAspectRatio="xMidYMax slice"
		focusable="false"
	>
		<!-- two strands of barbed wire, sagging between the stakes -->
		<path
			d={wirePath(0)}
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.4"
			stroke-linecap="round"
		/>
		<path
			d={wirePath(8)}
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.4"
			stroke-linecap="round"
			opacity="0.55"
		/>
		{#each BARBS as x (x)}
			<g transform="translate({x} {wireY(x)})" stroke="var(--color-ink)" stroke-width="2">
				<path d="M-6 -6 L6 6 M6 -6 L-6 6" />
			</g>
		{/each}
		{#each [60, 390, 760, 1140] as x (x)}
			<g transform="translate({x} 88)">
				<path d="M0 0 L-6 24" stroke="var(--color-ink)" stroke-width="4" stroke-linecap="round" />
				<path
					d="M0 0 L-6 24"
					stroke="var(--color-mustard)"
					stroke-width="1.6"
					stroke-linecap="round"
				/>
			</g>
		{/each}

		<!-- Czech hedgehogs -->
		{#each HEDGEHOGS as hedgehog (hedgehog.x)}
			<g transform="translate({hedgehog.x} {hedgehog.y}) scale({hedgehog.s})">
				<path
					d="M-32 18 L30 -18"
					stroke="var(--color-ink)"
					stroke-width="11"
					stroke-linecap="round"
				/>
				<path
					d="M-32 18 L30 -18"
					stroke="var(--color-banner-slate)"
					stroke-width="6"
					stroke-linecap="round"
				/>
				<path
					d="M-32 -18 L30 18"
					stroke="var(--color-ink)"
					stroke-width="11"
					stroke-linecap="round"
				/>
				<path
					d="M-32 -18 L30 18"
					stroke="var(--color-banner-slate)"
					stroke-width="6"
					stroke-linecap="round"
				/>
				<path
					d="M-8 30 L8 -30"
					stroke="var(--color-ink)"
					stroke-width="11"
					stroke-linecap="round"
				/>
				<path
					d="M-8 30 L8 -30"
					stroke="var(--color-khaki)"
					stroke-width="6"
					stroke-linecap="round"
				/>
				<circle cx="0" cy="0" r="5" fill="var(--color-ink)" />
			</g>
		{/each}

		<!-- sandbag piles -->
		{#each SANDBAGS as pile (pile.x)}
			<g transform="translate({pile.x} {pile.y}) scale({pile.flip} 1)">
				<rect
					x="-34"
					y="-12"
					width="34"
					height="14"
					rx="7"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					transform="rotate(-4)"
				/>
				<rect
					x="-2"
					y="-14"
					width="34"
					height="15"
					rx="7"
					fill="var(--color-sand)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					transform="rotate(3)"
				/>
				<rect
					x="-20"
					y="-27"
					width="34"
					height="14"
					rx="7"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					transform="rotate(-2)"
				/>
				<path d="M-22 -20 H10" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />
			</g>
		{/each}

		<!-- a helmet and a spent casing left behind -->
		<g transform="translate(600 100)">
			<path
				d="M-20 0 C-20 -14 -10 -20 0 -20 C10 -20 20 -14 20 0 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<rect
				x="-23"
				y="-1"
				width="46"
				height="6"
				rx="3"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<path
				d="M-8 -15 C-4 -17 4 -17 8 -15"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				opacity="0.5"
			/>
		</g>
		<g transform="translate(660 102) rotate(-12)">
			<rect
				x="-3"
				y="-10"
				width="6"
				height="18"
				rx="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
		</g>
	</svg>
</div>

<style>
	.pennant {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: pennant-sway 2.8s ease-in-out infinite alternate;
	}

	@keyframes pennant-sway {
		from {
			transform: rotate(-4deg) skewX(3deg);
		}
		to {
			transform: rotate(4deg) skewX(-3deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pennant {
			animation: none;
		}
	}
</style>
