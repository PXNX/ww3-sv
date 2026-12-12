<!--
	The home island's foreground: a headquarters tent with its pennant and a map board, a palm,
	Czech hedgehogs, barbed wire and sandbags along the water's edge. It sits over the bottom of
	the island picture, behind the round dock buttons. Purely decorative: hidden from screen
	readers, no pointer events, and the sway stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	/** Where the barbed wire sits at a given x, so the barbs land on the strand */
	const wireY = (x: number) => 112 + Math.sin(x / 120) * 6 + Math.sin(x / 43) * 2;
	/** The wire itself, drawn through the same curve the barbs sit on */
	const wirePath = () => {
		const points: string[] = [];
		for (let x = -20; x <= 1220; x += 20) points.push(`${x} ${wireY(x).toFixed(1)}`);
		return `M${points.join(' L')}`;
	};
	const BARBS = Array.from({ length: 19 }, (_, index) => 34 + index * 64);
</script>

<div
	class="island-trim pointer-events-none absolute inset-x-0 bottom-0 z-10 {className}"
	aria-hidden="true"
>
	<svg
		class="h-[clamp(52px,13vh,120px)] w-full"
		viewBox="0 0 1200 130"
		preserveAspectRatio="xMidYMax slice"
		focusable="false"
	>
		<!-- the waterline and its foam -->
		<path
			d="M0 122 Q150 116 300 121 T600 120 T900 122 T1200 118 L1200 130 L0 130 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M0 126 Q150 120 300 125 T600 124 T900 126 T1200 122"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="2"
			stroke-dasharray="14 10"
			opacity="0.7"
		/>

		<!-- barbed wire between stakes -->
		<path
			d={wirePath()}
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linecap="round"
			opacity="0.8"
		/>
		{#each BARBS as x (x)}
			<g transform="translate({x} {wireY(x)})" stroke="var(--color-ink)" stroke-width="1.8">
				<path d="M-5 -5 L5 5 M5 -5 L-5 5" />
			</g>
		{/each}
		{#each [140, 470, 780, 1100] as x (x)}
			<g transform="translate({x} 114)">
				<path d="M0 0 L-5 16" stroke="var(--color-ink)" stroke-width="3.4" stroke-linecap="round" />
				<path
					d="M0 0 L-5 16"
					stroke="var(--color-mustard)"
					stroke-width="1.4"
					stroke-linecap="round"
				/>
			</g>
		{/each}

		<!-- a hedgehog on the left and sandbags on both sides -->
		<g transform="translate(282 116) scale(0.8)">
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
			<path d="M-8 30 L8 -30" stroke="var(--color-ink)" stroke-width="11" stroke-linecap="round" />
			<path d="M-8 30 L8 -30" stroke="var(--color-khaki)" stroke-width="6" stroke-linecap="round" />
			<circle cx="0" cy="0" r="5" fill="var(--color-ink)" />
		</g>
		<g transform="translate(120 124)">
			<rect
				x="-30"
				y="-12"
				width="32"
				height="14"
				rx="7"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				transform="rotate(-4)"
			/>
			<rect
				x="0"
				y="-14"
				width="32"
				height="15"
				rx="7"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				transform="rotate(3)"
			/>
		</g>
		<g transform="translate(930 124)">
			<rect
				x="-30"
				y="-12"
				width="32"
				height="14"
				rx="7"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				transform="rotate(4)"
			/>
			<rect
				x="0"
				y="-14"
				width="32"
				height="15"
				rx="7"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				transform="rotate(-3)"
			/>
		</g>

		<!-- the headquarters tent, its pennant and the map board outside -->
		<g transform="translate(600 122)">
			<ellipse cx="0" cy="4" rx="88" ry="9" fill="var(--color-ink)" opacity="0.14" />
			<path
				d="M-64 0 L0 -58 L64 0 Z"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="3.4"
				stroke-linejoin="round"
			/>
			<path d="M0 -58 L64 0 L0 0 Z" fill="var(--color-mustard)" opacity="0.45" />
			<path d="M0 -58 L0 0" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M-20 0 L0 -36 L20 0 Z" fill="var(--color-ink)" />
			<path
				d="M20 0 L0 -36 L30 -28 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				stroke-linejoin="round"
			/>
			<path d="M0 -58 V-86" stroke="var(--color-ink)" stroke-width="3" />
			<path
				class="tent-flag"
				d="M0 -86 L30 -77 L0 -68 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linejoin="round"
			/>

			<!-- the map board on its legs -->
			<g transform="translate(78 0)">
				<rect
					x="-30"
					y="-34"
					width="56"
					height="32"
					rx="4"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					transform="rotate(-5)"
				/>
				<path
					d="M-20 -24 Q-8 -30 0 -20 T14 -22"
					fill="none"
					stroke="var(--color-flag-blue)"
					stroke-width="1.8"
				/>
				<path d="M-16 -8 L6 -14" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5" />
				<path
					d="M8 -14 L14 -8 M14 -14 L8 -8"
					stroke="var(--color-tie-red)"
					stroke-width="2.6"
					stroke-linecap="round"
				/>
				<path
					d="M-22 -4 L-26 0 M20 -4 L24 0"
					stroke="var(--color-ink)"
					stroke-width="2.6"
					stroke-linecap="round"
				/>
			</g>

			<!-- a supply crate -->
			<g transform="translate(-80 0)">
				<rect
					x="-16"
					y="-28"
					width="34"
					height="28"
					rx="2"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.6"
				/>
				<path
					d="M-16 -14 H18 M1 -28 V0"
					stroke="var(--color-ink)"
					stroke-width="1.5"
					opacity="0.6"
				/>
			</g>
		</g>

		<!-- a palm on the right -->
		<g transform="translate(1046 124)">
			<path
				d="M0 0 C-6 -22 -2 -44 10 -62"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="10"
				stroke-linecap="round"
			/>
			<path
				d="M0 0 C-6 -22 -2 -44 10 -62"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="5"
				stroke-linecap="round"
			/>
			<g class="palm-crown" transform="translate(10 -62)">
				<path
					d="M0 0 C-22 -12 -42 -8 -52 6 C-32 2 -16 4 -2 10 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C-10 -24 -4 -42 8 -50 C6 -30 8 -14 12 0 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C20 -14 40 -10 50 2 C32 0 16 4 2 10 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<path
					d="M0 0 C-14 12 -26 22 -34 40 C-20 26 -8 18 4 10 Z"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="2.4"
					stroke-linejoin="round"
				/>
				<circle
					cx="0"
					cy="0"
					r="5"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
			</g>
		</g>
	</svg>
</div>

<style>
	.tent-flag {
		transform-box: fill-box;
		transform-origin: 0% 50%;
		animation: tent-flag 2.4s ease-in-out infinite alternate;
	}

	.palm-crown {
		transform-box: fill-box;
		transform-origin: 20% 80%;
		animation: palm-sway 4.6s ease-in-out infinite alternate;
	}

	@keyframes tent-flag {
		from {
			transform: skewY(-3deg) scaleX(0.94);
		}
		to {
			transform: skewY(3deg) scaleX(1);
		}
	}

	@keyframes palm-sway {
		from {
			transform: rotate(-2deg);
		}
		to {
			transform: rotate(2.5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tent-flag,
		.palm-crown {
			animation: none;
		}
	}
</style>
