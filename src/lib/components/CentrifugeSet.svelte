<!--
	The newsroom behind the Centrifuge Spin console: a dark studio wall papered with a wall of old
	TV screens, each showing its own fake broadcast (colour bars, static, a breaking lower third, a
	chart, an eye, weather, an anchor, a ticker). Ceiling lamps, a city window, a wall clock, an ON
	AIR tally and a shelf of mugs, papers and cables fill the edges. `panic` speeds the flicker up,
	`danger` turns the wall red, and reduced motion freezes all of it. Pure decoration: hidden from
	screen readers and never taking pointer events.
-->
<script lang="ts">
	let {
		panic = 0,
		danger = false,
		still = false,
		class: className = ''
	}: {
		/** 0 to 1: how loud the scares are, which speeds the flicker up */
		panic?: number;
		/** The needle really left the band: the wall goes red */
		danger?: boolean;
		/** Reduced motion: no flicker at all */
		still?: boolean;
		class?: string;
	} = $props();

	type ScreenKind =
		'bars' | 'static' | 'breaking' | 'chart' | 'eye' | 'weather' | 'anchor' | 'ticker';

	interface Screen {
		x: number;
		y: number;
		w: number;
		h: number;
		kind: ScreenKind;
		tilt: number;
		delay: number;
	}

	/** Three rows of screens, each row centered, so the wall fills the studio without a gap */
	const layout: { y: number; w: number; h: number; gap: number; kinds: ScreenKind[] }[] = [
		{ y: 58, w: 62, h: 42, gap: 8, kinds: ['bars', 'static', 'breaking', 'chart', 'weather'] },
		{ y: 108, w: 70, h: 46, gap: 10, kinds: ['eye', 'anchor', 'ticker', 'static'] },
		{ y: 162, w: 86, h: 52, gap: 12, kinds: ['chart', 'eye', 'breaking'] }
	];

	const screens: Screen[] = layout.flatMap((row, rowIndex) => {
		const total = row.kinds.length * row.w + (row.kinds.length - 1) * row.gap;
		const start = (400 - total) / 2;
		return row.kinds.map((kind, index) => ({
			x: start + index * (row.w + row.gap),
			y: row.y,
			w: row.w,
			h: row.h,
			kind,
			tilt: (((index + rowIndex) % 3) - 1) * 0.7,
			delay: -((index * 7 + rowIndex * 3) % 13) * 0.45
		}));
	});

	const BAR_COLORS = ['#e8e8e8', '#e8c84a', '#4fc3c0', '#5cb85c', '#c95fd1', '#e5484d', '#4f7fd8'];
</script>

<svg
	viewBox="0 0 400 320"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
	class={className}
	class:still
	class:danger
	style:--panic={panic}
>
	<defs>
		<linearGradient id="cf-set-wall" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#1b2a44" />
			<stop offset="1" stop-color="#0b1322" />
		</linearGradient>
		<linearGradient id="cf-set-floor" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#0a1120" />
			<stop offset="1" stop-color="#05080f" />
		</linearGradient>
		<radialGradient id="cf-set-vignette" cx="50%" cy="45%" r="75%">
			<stop offset="55%" stop-color="#05080f" stop-opacity="0" />
			<stop offset="100%" stop-color="#05080f" stop-opacity="0.55" />
		</radialGradient>
		<radialGradient id="cf-set-lamp">
			<stop offset="0" stop-color="#f5c83a" stop-opacity="0.5" />
			<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
		</radialGradient>
		<pattern id="cf-set-scan" width="4" height="3" patternUnits="userSpaceOnUse">
			<line x1="0" y1="0" x2="4" y2="0" stroke="#000" stroke-width="1.2" stroke-opacity="0.35" />
		</pattern>
		<pattern id="cf-set-static" width="3" height="3" patternUnits="userSpaceOnUse">
			<rect width="3" height="3" fill="#0c1420" />
			<rect x="0.5" y="0.5" width="1" height="1" fill="#c8d4e4" fill-opacity="0.5" />
			<rect x="2" y="1.6" width="0.8" height="0.8" fill="#7f8fa6" fill-opacity="0.4" />
		</pattern>
	</defs>

	<!-- Studio wall with panel seams -->
	<rect width="400" height="320" fill="url(#cf-set-wall)" />
	<g stroke="#243652" stroke-width="1" opacity="0.5">
		<line x1="40" y1="0" x2="40" y2="250" />
		<line x1="120" y1="0" x2="120" y2="250" />
		<line x1="200" y1="0" x2="200" y2="250" />
		<line x1="280" y1="0" x2="280" y2="250" />
		<line x1="360" y1="0" x2="360" y2="250" />
	</g>

	<!-- Ceiling with studio lamps -->
	<rect width="400" height="22" fill="#0a101c" />
	<line x1="0" y1="22" x2="400" y2="22" stroke="#2b3a55" stroke-width="2" />
	{#each [40, 140, 260, 360] as x (x)}
		<line x1={x} y1="22" x2={x} y2="34" stroke="#111" stroke-width="2" />
		<path
			d="M{x - 9} 34 L{x + 9} 34 L{x + 5} 44 L{x - 5} 44 Z"
			fill="#2c3a52"
			stroke="#0a0f18"
			stroke-width="1.5"
		/>
		<ellipse cx={x} cy="52" rx="22" ry="14" fill="url(#cf-set-lamp)" />
	{/each}

	<!-- ON AIR box over the wall -->
	<g transform="translate(175 6)">
		<rect width="50" height="16" rx="3" fill="#101826" stroke="#2b3a55" stroke-width="1.5" />
		<circle cx="10" cy="8" r="4" fill="#e5484d" class="set-tally" />
		<rect x="20" y="5" width="22" height="2.5" rx="1" fill="#7d8ba3" opacity="0.7" />
		<rect x="20" y="9.5" width="14" height="2" rx="1" fill="#7d8ba3" opacity="0.45" />
	</g>

	<!-- A city window on the left -->
	<g transform="translate(12 34)">
		<rect width="66" height="52" rx="3" fill="#0a1630" stroke="#22314a" stroke-width="2" />
		<circle cx="50" cy="14" r="6" fill="#f2ecda" opacity="0.8" />
		<g fill="#0d1a2e">
			<rect x="4" y="28" width="12" height="24" />
			<rect x="19" y="20" width="10" height="32" />
			<rect x="33" y="32" width="14" height="20" />
			<rect x="50" y="24" width="11" height="28" />
		</g>
		<g fill="#f5c83a" opacity="0.7">
			<rect x="7" y="31" width="2" height="2" />
			<rect x="11" y="35" width="2" height="2" />
			<rect x="22" y="24" width="2" height="2" />
			<rect x="25" y="30" width="2" height="2" />
			<rect x="36" y="36" width="2" height="2" />
			<rect x="53" y="28" width="2" height="2" />
			<rect x="56" y="34" width="2" height="2" />
		</g>
		<line x1="33" y1="0" x2="33" y2="52" stroke="#22314a" stroke-width="2" />
		<line x1="0" y1="26" x2="66" y2="26" stroke="#22314a" stroke-width="2" />
	</g>

	<!-- A wall clock on the right -->
	<g transform="translate(371 34)">
		<circle r="12" fill="#101826" stroke="#2b3a55" stroke-width="2" />
		{#each [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as tick (tick)}
			<line
				x1="0"
				y1="-9"
				x2="0"
				y2={tick % 90 === 0 ? -6.5 : -7.5}
				stroke="#7d8ba3"
				stroke-width={tick % 90 === 0 ? 1.4 : 0.7}
				transform="rotate({tick})"
			/>
		{/each}
		<line x1="0" y1="0" x2="0" y2="-7" stroke="#f2ecda" stroke-width="1.6" stroke-linecap="round" />
		<line
			x1="0"
			y1="0"
			x2="4.5"
			y2="2"
			stroke="#f2ecda"
			stroke-width="1.2"
			stroke-linecap="round"
		/>
		<circle r="1.3" fill="#e5484d" />
	</g>

	<!-- The wall of TVs, each screen a little broadcast of its own -->
	{#each screens as screen, index (index)}
		<g
			transform="translate({screen.x} {screen.y}) rotate({screen.tilt} {screen.w / 2} {screen.h /
				2})"
		>
			<rect
				x="-3"
				y="-3"
				width={screen.w + 6}
				height={screen.h + 6}
				rx="6"
				fill="#060a12"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				stroke-opacity="0.55"
			/>
			<svg
				x="2"
				y="2"
				width={screen.w - 4}
				height={screen.h - 4}
				viewBox="0 0 100 60"
				preserveAspectRatio="none"
				class="set-screen"
				style:animation-delay="{screen.delay}s"
				style:animation-duration="calc(8s - var(--panic) * 5s)"
			>
				{#if screen.kind === 'bars'}
					<rect width="100" height="60" fill="#0b0f16" />
					{#each BAR_COLORS as color, bar (color)}
						<rect x={bar * (100 / 7)} width={100 / 7 + 0.5} height="46" fill={color} />
					{/each}
					<rect y="46" width="100" height="14" fill="#05070a" />
					<rect x="6" y="50" width="30" height="3" fill="#e8e8e8" opacity="0.6" />
				{:else if screen.kind === 'static'}
					<rect width="100" height="60" fill="url(#cf-set-static)" class="set-static" />
					<rect y="18" width="100" height="2" fill="#dbe6f5" opacity="0.35" />
					<rect y="40" width="100" height="1" fill="#dbe6f5" opacity="0.2" />
				{:else if screen.kind === 'breaking'}
					<rect width="100" height="60" fill="#132c4a" />
					<circle cx="86" cy="16" r="10" fill="#1f4a74" />
					<path d="M80 14 q6 -6 12 0 q-6 8 -12 0" fill="#5f9bd0" opacity="0.7" />
					<rect x="6" y="26" width="62" height="6" rx="1" fill="#e8eef7" />
					<rect x="6" y="35" width="44" height="4" rx="1" fill="#9fb3c9" />
					<rect y="44" width="100" height="16" fill="#c62f36" />
					<rect x="5" y="48" width="26" height="7" rx="1" fill="#fff" />
					<rect x="36" y="49" width="34" height="3" fill="#fff" opacity="0.8" />
					<rect x="36" y="54" width="22" height="2" fill="#fff" opacity="0.5" />
				{:else if screen.kind === 'chart'}
					<rect width="100" height="60" fill="#0a1a1c" />
					<g stroke="#1e4a44" stroke-width="0.6">
						<line y1="15" y2="15" x2="100" />
						<line y1="30" y2="30" x2="100" />
						<line y1="45" y2="45" x2="100" />
					</g>
					<polyline
						points="0,50 14,44 26,47 38,34 52,38 66,22 78,26 90,12 100,9"
						fill="none"
						stroke="#57d9a3"
						stroke-width="2.4"
						stroke-linejoin="round"
					/>
					<circle cx="100" cy="9" r="3" fill="#57d9a3" />
					<line
						y1="52"
						y2="52"
						x2="100"
						stroke="#e5484d"
						stroke-width="1"
						stroke-dasharray="3 2"
						opacity="0.7"
					/>
				{:else if screen.kind === 'eye'}
					<rect width="100" height="60" fill="#170f22" />
					<ellipse cx="50" cy="30" rx="34" ry="18" fill="#e8dcc0" />
					<ellipse cx="50" cy="30" rx="14" ry="14" fill="#b48a3a" />
					<circle cx="50" cy="30" r="6.5" fill="#111" />
					<circle cx="47" cy="27" r="2" fill="#fff" opacity="0.8" />
					<path d="M16 30 Q50 6 84 30" fill="none" stroke="#111" stroke-width="3" />
					<path d="M16 30 Q50 54 84 30" fill="none" stroke="#111" stroke-width="2" opacity="0.6" />
					<path d="M24 22 l6 3 M72 20 l-5 4" stroke="#c62f36" stroke-width="1" opacity="0.7" />
				{:else if screen.kind === 'weather'}
					<rect width="100" height="60" fill="#0e2740" />
					<path
						d="M20 44 q30 -22 58 -6 q14 8 6 16"
						fill="none"
						stroke="#8fd0e8"
						stroke-width="1"
						opacity="0.6"
					/>
					<path
						d="M14 50 q40 -26 70 -4"
						fill="none"
						stroke="#8fd0e8"
						stroke-width="1"
						opacity="0.4"
					/>
					<circle cx="70" cy="20" r="9" fill="#f5c83a" opacity="0.8" />
					<path d="M40 30 q10 -10 20 0 q10 10 -4 12 q-14 2 -16 -12" fill="#d7e6f0" opacity="0.85" />
					<path d="M16 16 l6 -8 l6 8 Z" fill="#e5484d" />
				{:else if screen.kind === 'anchor'}
					<rect width="100" height="60" fill="#251a2e" />
					<rect y="46" width="100" height="14" fill="#121820" />
					<rect x="10" y="46" width="80" height="3" fill="#3a4a5c" />
					<circle cx="50" cy="24" r="10" fill="#f4e4d2" />
					<path d="M40 24 q10 -14 20 0" fill="#111" />
					<path d="M36 46 q4 -12 14 -12 q10 0 14 12" fill="#2f3f52" />
					<path d="M50 38 l-3 8 h6 Z" fill="#c62f36" />
					<circle cx="82" cy="12" r="2.5" fill="#e5484d" />
				{:else}
					<rect width="100" height="60" fill="#0b0b0d" />
					<rect y="8" width="100" height="10" fill="#c62f36" />
					<rect x="4" y="11" width="26" height="4" fill="#fff" />
					<rect y="24" width="100" height="6" fill="#1a2430" />
					<rect x="4" y="25.5" width="40" height="3" fill="#9fb3c9" />
					<rect y="34" width="100" height="6" fill="#1a2430" />
					<rect x="4" y="35.5" width="64" height="3" fill="#9fb3c9" />
					<rect y="46" width="100" height="8" fill="#101820" />
					<rect x="4" y="48" width="18" height="4" fill="#e5484d" />
				{/if}
				<rect width="100" height="60" fill="url(#cf-set-scan)" />
				<rect width="100" height="60" fill="#8fb4ff" opacity="0.05" />
			</svg>
			<circle
				cx={screen.w - 6}
				cy={screen.h - 1}
				r="1.2"
				fill="#e5484d"
				class="set-led"
				style:animation-delay="{screen.delay}s"
			/>
		</g>
	{/each}

	<!-- The shelf under the wall: mug, plant, papers -->
	<rect
		x="24"
		y="222"
		width="352"
		height="5"
		rx="2"
		fill="#1a2434"
		stroke="#0a0f18"
		stroke-width="1.5"
	/>
	<g transform="translate(60 210)">
		<rect width="12" height="12" rx="2" fill="#d9d2c0" stroke="#111" stroke-width="1.5" />
		<path d="M12 3 q5 0 5 4 q0 4 -5 4" fill="none" stroke="#111" stroke-width="1.5" />
		<path
			d="M4 -3 q2 -4 0 -7 M8 -3 q2 -4 0 -7"
			fill="none"
			stroke="#cfd8e4"
			stroke-width="1"
			opacity="0.4"
		/>
	</g>
	<g transform="translate(190 206)">
		<path d="M0 16 h16 l-2 -10 h-12 Z" fill="#8a5a3a" stroke="#111" stroke-width="1.2" />
		<path
			d="M8 6 q-8 -8 -2 -12 q6 4 2 12 M8 6 q8 -10 3 -13 q-7 5 -3 13"
			fill="#5f8a5a"
			stroke="#111"
			stroke-width="1"
		/>
	</g>
	<g transform="translate(300 208) rotate(-4)">
		<rect width="30" height="14" fill="#d8d2c2" stroke="#111" stroke-width="1" />
		<line x1="4" y1="5" x2="24" y2="5" stroke="#111" stroke-width="0.8" opacity="0.5" />
		<line x1="4" y1="9" x2="18" y2="9" stroke="#111" stroke-width="0.8" opacity="0.4" />
	</g>

	<!-- Cable spaghetti on the floor -->
	<g fill="none" stroke="#0a0f18" stroke-width="3" stroke-linecap="round" opacity="0.8">
		<path d="M40 227 q10 30 -6 52" />
		<path d="M120 227 q-14 24 10 44" />
		<path d="M320 227 q12 22 -4 40" />
	</g>

	<!-- Floor -->
	<rect y="248" width="400" height="72" fill="url(#cf-set-floor)" />
	<line x1="0" y1="248" x2="400" y2="248" stroke="#1c2a42" stroke-width="2" />
	<g stroke="#111a2a" stroke-width="1">
		<line x1="0" y1="280" x2="400" y2="280" />
		<line x1="80" y1="248" x2="40" y2="320" />
		<line x1="200" y1="248" x2="200" y2="320" />
		<line x1="320" y1="248" x2="360" y2="320" />
	</g>

	<!-- Aging and the red alert tint -->
	<rect width="400" height="320" fill="url(#cf-set-vignette)" />
	<rect width="400" height="320" fill="#e5484d" class="set-alarm" />
</svg>

<style>
	.set-screen {
		animation: set-flicker 8s steps(1) infinite;
		animation-play-state: var(--play, running);
	}

	.set-static {
		animation: set-static-jump 160ms steps(2) infinite;
		animation-play-state: var(--play, running);
	}

	.set-led {
		animation: set-led 3.2s ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.set-tally {
		animation: set-tally 1.4s ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.set-alarm {
		opacity: 0;
		pointer-events: none;
	}

	.danger .set-alarm {
		animation: set-alarm 2.4s ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.still .set-screen,
	.still .set-static,
	.still .set-led,
	.still .set-tally,
	.still.danger .set-alarm {
		animation: none;
	}

	.still.danger .set-alarm {
		opacity: 0.14;
	}

	@keyframes set-flicker {
		0%,
		41%,
		43%,
		72%,
		74%,
		100% {
			opacity: 1;
		}
		42% {
			opacity: 0.55;
		}
		73% {
			opacity: 0.7;
		}
	}

	@keyframes set-static-jump {
		0% {
			opacity: 0.85;
		}
		50% {
			opacity: 0.45;
		}
		100% {
			opacity: 0.85;
		}
	}

	@keyframes set-led {
		0%,
		100% {
			opacity: 0.3;
		}
		50% {
			opacity: 1;
		}
	}

	@keyframes set-tally {
		0%,
		100% {
			opacity: 0.35;
		}
		50% {
			opacity: 1;
		}
	}

	@keyframes set-alarm {
		0%,
		100% {
			opacity: 0.08;
		}
		50% {
			opacity: 0.22;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.set-screen,
		.set-static,
		.set-led,
		.set-tally,
		.danger .set-alarm {
			animation: none;
		}
	}
</style>
