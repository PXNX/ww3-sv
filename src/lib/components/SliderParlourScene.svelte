<!--
	The Sondage Slider press parlour: a striped wall with a framed poll chart, a clock, a
	portrait, a trophy shelf and bunting, a hanging lamp over a wooden desk with a microphone,
	a scorecard and the evening papers, and a potted plant in the corner. Purely decorative:
	hidden from screen readers, no pointer events, and every ambient loop stops under reduced
	motion.
-->
<script lang="ts">
	import SliderPottedPlant from '#lib/components/SliderPottedPlant.svelte';
	import SliderPressMic from '#lib/components/SliderPressMic.svelte';
	import SliderTrophyShelf from '#lib/components/SliderTrophyShelf.svelte';
	import SliderWallClock from '#lib/components/SliderWallClock.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	// The bunting hangs from one sagging string, so each flag sits a little lower toward the middle
	const flagColours = [
		'var(--color-tie-red)',
		'var(--color-explosion-yellow)',
		'var(--color-flag-blue)'
	];
	const flags = Array.from({ length: 11 }, (_, index) => {
		const x = 20 + index * 44;
		return {
			x,
			y: 8 + Math.sin((x / 480) * Math.PI) * 12,
			fill: flagColours[index % flagColours.length]
		};
	});
	const planks = [120, 132];
	const seams = [70, 190, 310, 430];
</script>

<svg
	class="slider-parlour {className}"
	viewBox="0 0 480 140"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="480" height="140" />
		</clipPath>
		<pattern id="{uid}-wall" width="26" height="30" patternUnits="userSpaceOnUse">
			<rect width="26" height="30" fill="var(--color-paper)" />
			<rect width="8" height="30" fill="var(--color-sand)" opacity="0.6" />
			<path d="M17 12 L20 15 L17 18 L14 15 Z" fill="var(--color-mustard)" opacity="0.35" />
		</pattern>
		<radialGradient id="{uid}-lamplight" cx="50%" cy="0%" r="80%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.5" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the striped wall -->
		<rect width="480" height="108" fill="url(#{uid}-wall)" />
		<rect y="104" width="480" height="5" fill="var(--color-mustard)" />
		<path d="M0 104 H480" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the wooden floor -->
		<rect y="108" width="480" height="32" fill="var(--color-sand)" />
		<path d="M0 108 H480" stroke="var(--color-ink)" stroke-width="2.5" />
		{#each planks as y (y)}
			<path d="M0 {y} H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
		{/each}
		{#each seams as x, index (x)}
			<path
				d="M{x} {index % 2 === 0 ? 108 : 120} V{index % 2 === 0 ? 120 : 132}"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.2"
			/>
		{/each}

		<!-- the rug under the desk -->
		<rect
			x="140"
			y="124"
			width="230"
			height="16"
			rx="8"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="147"
			y="127"
			width="216"
			height="10"
			rx="5"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>

		<!-- the bunting -->
		<path d="M0 8 Q240 28 480 8" fill="none" stroke="var(--color-ink)" stroke-width="1.8" />
		{#each flags as flag (flag.x)}
			<path
				d="M{flag.x - 7} {flag.y} L{flag.x + 7} {flag.y} L{flag.x} {flag.y + 13} Z"
				fill={flag.fill}
				stroke="var(--color-ink)"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
		{/each}

		<!-- the framed poll chart -->
		<g transform="translate(14 20) rotate(-1.5)">
			<rect x="4" y="5" width="92" height="76" rx="3" fill="var(--color-ink)" opacity="0.18" />
			<rect
				width="92"
				height="76"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<rect
				x="6"
				y="6"
				width="80"
				height="64"
				fill="var(--color-sand)"
				opacity="0.45"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path
				d="M10 28 H82 M10 42 H82 M10 56 H82"
				stroke="var(--color-ink)"
				stroke-width="1"
				stroke-dasharray="3 3"
				opacity="0.22"
			/>
			<path
				d="M10 58 L20 52 L30 55 L40 42 L50 45 L60 31 L70 34 L82 22"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="3"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			{#each [20, 40, 60, 82] as x, index (x)}
				<circle
					cx={x}
					cy={[52, 42, 31, 22][index]}
					r="2"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
			{/each}
			<g transform="translate(72 16) rotate(9)">
				<circle
					r="9"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<path
					d="M0 -5 L1.6 -1.8 L5 -1.4 L2.5 1 L3.2 4.4 L0 2.6 L-3.2 4.4 L-2.5 1 L-5 -1.4 L-1.6 -1.8 Z"
					fill="var(--color-ink)"
				/>
			</g>
			<!-- tape at the corners -->
			<rect
				x="-8"
				y="-4"
				width="24"
				height="8"
				fill="var(--color-mustard)"
				opacity="0.85"
				stroke="var(--color-ink)"
				stroke-width="1"
				transform="rotate(-28)"
			/>
			<rect
				x="76"
				y="-4"
				width="24"
				height="8"
				fill="var(--color-mustard)"
				opacity="0.85"
				stroke="var(--color-ink)"
				stroke-width="1"
				transform="rotate(28 88 0)"
			/>
		</g>

		<!-- the wall clock -->
		<g transform="translate(148 44)">
			<SliderWallClock />
		</g>

		<!-- the candidate's portrait -->
		<g transform="translate(208 30) rotate(1.5)">
			<rect x="3" y="4" width="38" height="48" rx="2" fill="var(--color-ink)" opacity="0.18" />
			<rect
				width="38"
				height="48"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect x="4" y="4" width="30" height="40" fill="var(--color-flag-blue)" opacity="0.18" />
			<circle
				cx="19"
				cy="19"
				r="7"
				fill="var(--color-skin)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M9 40 C9 30 14 27 19 27 C24 27 29 30 29 40 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M15 40 L19 36 L23 40 L19 43 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path d="M12 13 C14 8 24 8 26 13" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		</g>

		<!-- the trophy shelf -->
		<g transform="translate(338 70)">
			<SliderTrophyShelf />
		</g>

		<!-- the potted plant -->
		<g transform="translate(442 112)">
			<SliderPottedPlant />
		</g>

		<!-- the hanging lamp over the desk -->
		<g transform="translate(266 0)">
			<path d="M0 0 V28" stroke="var(--color-ink)" stroke-width="2.5" />
			<ellipse
				cx="0"
				cy="46"
				rx="52"
				ry="46"
				fill="url(#{uid}-lamplight)"
				class="lamp-glow"
				opacity="0.7"
			/>
			<path
				d="M-13 28 H13 L19 42 H-19 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="0"
				cy="43"
				rx="8"
				ry="2.5"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- the desk -->
		<g>
			<!-- legs -->
			<rect
				x="172"
				y="100"
				width="10"
				height="36"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="308"
				y="100"
				width="10"
				height="36"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<!-- the top -->
			<rect
				x="160"
				y="92"
				width="170"
				height="11"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="3"
			/>
			<path d="M166 96 H324" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.3" />
			<!-- the drawer -->
			<rect
				x="214"
				y="103"
				width="62"
				height="16"
				rx="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle
				cx="245"
				cy="111"
				r="2.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- what is on the desk: the mic, the scorecard and the evening papers -->
		<g transform="translate(202 92)">
			<SliderPressMic />
		</g>
		<g transform="translate(250 92) rotate(3)">
			<rect
				x="-21"
				y="-13"
				width="42"
				height="13"
				rx="1.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M-15 -9 H-7 M-15 -5 H-7"
				stroke="var(--color-ink)"
				stroke-width="1.3"
				opacity="0.6"
			/>
			<path
				d="M2 -10 V-4 M5 -10 V-4 M8 -10 V-4 M11 -10 V-4"
				stroke="var(--color-tie-red)"
				stroke-width="1.3"
				stroke-linecap="round"
			/>
		</g>
		<g transform="translate(298 92) rotate(-5)">
			{#each [0, 1, 2] as layer (layer)}
				<rect
					x={-23 + layer}
					y={-7 - layer * 3}
					width="46"
					height="7"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<path
					d="M-17 {-4 - layer * 3} H6"
					stroke="var(--color-ink)"
					stroke-width="1"
					opacity="0.4"
				/>
			{/each}
		</g>
	</g>
</svg>

<style>
	.lamp-glow {
		animation: lamp-breathe 4.2s ease-in-out infinite;
	}

	@keyframes lamp-breathe {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 0.85;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp-glow {
			animation: none;
		}
	}
</style>
