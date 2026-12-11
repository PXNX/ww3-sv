<!--
	The blend terminal yard: a desert loading station at dusk with two storage tanks and a pipe
	rack, a manifold full of hand-wheels, a distillation column, a burning flare, a covered
	loading dock with a tanker and crude barrels, and a sample bench with jars in the foreground.
	Purely decorative sticker art: hidden from screen readers, no pointer events, and every
	ambient loop stops under reduced motion.
-->
<script lang="ts">
	import BlendSampleJars from '#lib/components/BlendSampleJars.svelte';
	import BlendStorageTank from '#lib/components/BlendStorageTank.svelte';
	import BlendTankerTruck from '#lib/components/BlendTankerTruck.svelte';
	import BlendValveWheel from '#lib/components/BlendValveWheel.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const flanges = [16, 58, 100, 142, 184];
	const supports = [24, 88, 152];
	const ladderRungs = [54, 64, 74, 84, 94, 104, 114];
	const gravel = [
		{ x: 30, y: 143 },
		{ x: 96, y: 147 },
		{ x: 150, y: 140 },
		{ x: 214, y: 145 },
		{ x: 280, y: 142 },
		{ x: 350, y: 147 },
		{ x: 430, y: 143 },
		{ x: 466, y: 148 }
	];
</script>

<svg
	viewBox="0 0 480 150"
	class="block {className}"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern
			id="{uid}-hatch"
			width="10"
			height="10"
			patternUnits="userSpaceOnUse"
			patternTransform="rotate(45)"
		>
			<rect width="10" height="10" fill="var(--color-mustard)" />
			<rect width="5" height="10" fill="var(--color-ink)" />
		</pattern>
	</defs>

	<!-- the warm sky, the sun and two flat clouds -->
	<rect width="480" height="110" fill="var(--color-paper)" />
	<rect y="64" width="480" height="46" fill="var(--color-sand)" opacity="0.65" />
	<circle
		cx="196"
		cy="30"
		r="18"
		fill="var(--color-explosion-yellow)"
		stroke="var(--color-ink)"
		stroke-width="2.5"
	/>
	<path
		d="M96 30 q5 -9 16 -6 q5 -8 15 -3 q9 1 9 8 q0 4 -6 4 H101 q-6 -1 -5 -3 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.8"
	/>
	<path
		d="M356 24 q4 -7 12 -5 q4 -6 12 -2 q7 1 7 7 q0 3 -5 3 H360 q-5 -1 -4 -3 Z"
		fill="var(--color-paper)"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		opacity="0.8"
	/>

	<!-- the distant refinery silhouette -->
	<g fill="var(--color-khaki)" opacity="0.32">
		<rect y="96" width="480" height="12" />
		<rect x="120" y="82" width="5" height="14" />
		<rect x="136" y="74" width="8" height="22" />
		<rect x="150" y="90" width="16" height="6" />
		<circle cx="330" cy="92" r="7" />
		<rect x="322" y="92" width="16" height="16" />
		<rect x="350" y="84" width="4" height="12" />
		<rect x="366" y="90" width="12" height="6" />
		<rect x="430" y="86" width="6" height="10" />
	</g>

	<!-- the desert floor -->
	<rect y="108" width="480" height="42" fill="var(--color-sand)" />
	<path d="M0 108 H480" stroke="var(--color-ink)" stroke-width="2.5" />
	<path d="M0 134 H480" stroke="var(--color-ink)" stroke-width="1.5" opacity="0.22" />
	{#each gravel as speck (speck.x)}
		<circle cx={speck.x} cy={speck.y} r="1" fill="var(--color-ink)" opacity="0.18" />
	{/each}

	<!-- the pipe rack feeding the tanks -->
	<g>
		<rect
			x="0"
			y="116"
			width="190"
			height="8"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path d="M0 120 H190" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
		{#each flanges as x (x)}
			<rect
				x={x - 3}
				y="113"
				width="6"
				height="14"
				rx="1.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		{/each}
		{#each supports as x (x)}
			<path d="M{x} 124 V134" stroke="var(--color-ink)" stroke-width="2.5" />
		{/each}
	</g>

	<!-- the tank farm -->
	<g transform="translate(104 124) scale(0.82)">
		<BlendStorageTank />
	</g>
	<g transform="translate(46 122)">
		<BlendStorageTank />
	</g>

	<!-- the mixing manifold with its hand-wheels and dial -->
	<g transform="translate(164 112)">
		<rect
			x="-36"
			y="-4"
			width="88"
			height="9"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="-36"
			y="-4"
			width="6"
			height="9"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="46"
			y="-4"
			width="6"
			height="9"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M-18 -4 V-16 M8 -4 V-16 M34 -4 V-16" stroke="var(--color-ink)" stroke-width="2.5" />
		<g transform="translate(-18 -22)">
			<BlendValveWheel />
		</g>
		<g transform="translate(8 -22)">
			<BlendValveWheel angle={35} />
		</g>
		<g transform="translate(34 -22)">
			<BlendValveWheel angle={-25} />
		</g>
		<circle
			cx="64"
			cy="-9"
			r="7"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M64 -9 L67 -13"
			stroke="var(--color-tie-red)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
		<circle cx="64" cy="-9" r="1.5" fill="var(--color-ink)" />
	</g>

	<!-- the distillation column -->
	<g transform="translate(248 0)">
		<ellipse cx="3" cy="122" rx="17" ry="3.5" fill="var(--color-ink)" opacity="0.16" />
		<rect
			x="-11"
			y="44"
			width="22"
			height="78"
			rx="9"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<rect
			x="-14"
			y="39"
			width="28"
			height="9"
			rx="3"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-11 58 H11 M-11 76 H11 M-11 94 H11 M-11 110 H11"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.25"
		/>
		<rect x="-17" y="68" width="34" height="3.5" fill="var(--color-ink)" />
		<path d="M-17 68 V62 M17 68 V62 M-17 62 H17" stroke="var(--color-ink)" stroke-width="1.5" />
		<path d="M7 118 V48 M11 118 V48" stroke="var(--color-ink)" stroke-width="1.8" />
		{#each ladderRungs as y (y)}
			<path d="M7 {y} H11" stroke="var(--color-ink)" stroke-width="1.2" />
		{/each}
		<circle
			cx="0"
			cy="84"
			r="6"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M0 84 L-2.5 80"
			stroke="var(--color-tie-red)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
		<path d="M-11 118 H-26" stroke="var(--color-ink)" stroke-width="2.5" />
	</g>

	<!-- the flare stack -->
	<g transform="translate(300 0)">
		<path d="M-6 122 V44 M6 122 V44" stroke="var(--color-ink)" stroke-width="3" />
		<path
			d="M-6 58 L6 68 M6 58 L-6 68 M-6 84 L6 94 M6 84 L-6 94 M-6 108 L6 118 M6 108 L-6 118"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			opacity="0.55"
		/>
		<rect
			x="-8"
			y="41"
			width="16"
			height="4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<g class="blend-flare" transform="translate(0 41)">
			<path
				d="M0 0 C-9 -7 -8 -18 0 -25 C8 -18 9 -7 0 0 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				stroke-linejoin="round"
			/>
			<path d="M0 -3 C-4 -8 -3 -14 0 -18 C3 -14 4 -8 0 -3 Z" fill="var(--color-tie-red)" />
		</g>
	</g>

	<!-- the covered loading dock -->
	<g>
		<rect
			x="336"
			y="62"
			width="7"
			height="64"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="458"
			y="62"
			width="7"
			height="64"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="328"
			y="54"
			width="144"
			height="10"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<rect
			x="328"
			y="64"
			width="144"
			height="5"
			fill="url(#{uid}-hatch)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<circle
			class="blend-lamp"
			cx="444"
			cy="71"
			r="5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M408 69 Q406 82 402 92" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<path d="M408 69 Q406 82 402 92" fill="none" stroke="var(--color-mustard)" stroke-width="1.4" />
	</g>

	<!-- crude barrels by the dock -->
	<g transform="translate(322 141)">
		<ellipse cx="2" cy="1" rx="24" ry="3.5" fill="var(--color-ink)" opacity="0.15" />
		<rect
			x="-20"
			y="-24"
			width="18"
			height="24"
			rx="4"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path
			d="M-20 -17 H-2 M-20 -8 H-2"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.45"
		/>
		<rect
			x="-18"
			y="-20"
			width="14"
			height="7"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<rect
			x="2"
			y="-20"
			width="16"
			height="20"
			rx="4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path d="M2 -14 H18 M2 -6 H18" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.4" />
		<rect
			x="4"
			y="-17"
			width="12"
			height="6"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<circle
			cx="11"
			cy="-10"
			r="1.5"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.8"
		/>
	</g>

	<!-- the tanker under the rack -->
	<g transform="translate(402 141)">
		<BlendTankerTruck />
	</g>

	<!-- the sample bench in the foreground -->
	<g transform="translate(58 149)">
		<BlendSampleJars />
	</g>

	<!-- vapour wisps over the tanks and the flare -->
	<g
		class="blend-vapour"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="1.6"
		stroke-linecap="round"
		opacity="0.3"
	>
		<path d="M46 38 q-6 -6 0 -11 q6 -5 0 -10" />
		<path d="M110 52 q-5 -5 0 -9 q5 -4 0 -8" />
		<path d="M300 12 q-5 -5 0 -9 q5 -4 0 -8" />
	</g>
</svg>

<style>
	.blend-flare {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: blend-flare 1.4s ease-in-out infinite alternate;
	}

	.blend-lamp {
		animation: blend-lamp 2.4s steps(1) infinite;
	}

	.blend-vapour {
		animation: blend-vapour 5s ease-in-out infinite;
	}

	@keyframes blend-flare {
		from {
			scale: 1 0.92;
			opacity: 0.85;
		}
		to {
			scale: 0.92 1.08;
			opacity: 1;
		}
	}

	@keyframes blend-lamp {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.35;
		}
	}

	@keyframes blend-vapour {
		0%,
		100% {
			opacity: 0.16;
			translate: 0 0;
		}
		50% {
			opacity: 0.42;
			translate: 0 -3px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.blend-flare,
		.blend-lamp,
		.blend-vapour {
			animation: none;
		}
	}
</style>
