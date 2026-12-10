<!--
	The harbor behind the Tanker Parking grid: layered water, drifting wave lines, glints, a
	lighthouse with a sweeping beam and its reflection, an L-shaped plank dock with bollards and a
	rope, a gantry crane silhouette and a few seagulls. It is purely decorative and sits behind
	the ships, so it never takes pointer events. Every motion stops under reduced motion.
-->
<script lang="ts">
	let {
		width,
		height,
		uid = 'parking-harbor',
		reducedMotion = false
	}: {
		width: number;
		height: number;
		/** Prefix for the gradient ids, so two scenes on one page do not share definitions */
		uid?: string;
		reducedMotion?: boolean;
	} = $props();

	const DOCK = 0.36;
	const LAMP = { x: 0.68, y: 0.9 };

	/** A smooth scalloped wave line from just off the left edge to just past the right one */
	function wavePath(y: number, seed: number): string {
		const step = 0.46;
		const amp = 0.05 + (seed % 3) * 0.012;
		let d = `M -1 ${y}`;
		d += ` q ${step / 2} ${-amp} ${step} 0`;
		for (let x = -1 + step; x < width + 1; x += step) d += ` t ${step} 0`;
		return d;
	}

	const rowCount = $derived(Math.max(4, Math.round((height - DOCK) / 0.62)));
	const waveRows = $derived(
		Array.from({ length: rowCount }, (_, index) => ({
			y: DOCK / 2 + ((height - DOCK) * (index + 0.5)) / rowCount,
			drift: 7 + (index % 4) * 1.7,
			delay: -(index % 5) * 1.1
		}))
	);

	const planksV = $derived(
		Array.from({ length: Math.ceil(width / 0.26) }, (_, index) => 0.1 + index * 0.26)
	);
	const planksH = $derived(
		Array.from({ length: Math.ceil((height - DOCK) / 0.26) }, (_, index) => 0.1 + index * 0.26)
	);

	const bollardCount = $derived(Math.max(2, Math.round(width / 1.15)));
	const bollards = $derived(
		Array.from({ length: bollardCount }, (_, index) => ({
			x: 0.55 + ((width - 0.9) * index) / Math.max(1, bollardCount - 1),
			y: height - DOCK + 0.09
		}))
	);
	const rope = $derived(
		bollards
			.slice(1)
			.map((bollard, index) => {
				const from = bollards[index];
				return `M ${from.x} ${from.y} Q ${(from.x + bollard.x) / 2} ${from.y + 0.2} ${bollard.x} ${bollard.y}`;
			})
			.join(' ')
	);

	const glints = $derived(
		Array.from({ length: Math.max(8, Math.round((width + height) * 0.9)) }, (_, index) => ({
			x: ((index * 0.618) % 1) * width,
			y: ((index * 0.377 + 0.11) % 1) * height,
			size: 0.05 + (index % 3) * 0.03,
			delay: -(index % 7) * 0.8
		})).filter((glint) => glint.y < height - DOCK - 0.08)
	);

	const gulls = $derived([
		{ x: width * 0.55, y: height * 0.3, delay: 0 },
		{ x: width * 0.72, y: height * 0.55, delay: -3.5 },
		{ x: width * 0.38, y: height * 0.72, delay: -7 }
	]);
</script>

<svg
	class="pointer-events-none absolute inset-0 size-full"
	class:calm={reducedMotion}
	viewBox="0 0 {width} {height}"
	preserveAspectRatio="none"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id="{uid}-water" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#8ed0ec" />
			<stop offset="0.5" stop-color="#54b0dc" />
			<stop offset="1" stop-color="#2f7fb4" />
		</linearGradient>
		<linearGradient id="{uid}-dock" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#d9b27c" />
			<stop offset="1" stop-color="#b98a52" />
		</linearGradient>
		<radialGradient id="{uid}-lamp">
			<stop offset="0" stop-color="#f5c83a" stop-opacity="0.55" />
			<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
		</radialGradient>
		<linearGradient id="{uid}-beam-right" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#fff6c9" stop-opacity="0.5" />
			<stop offset="1" stop-color="#fff6c9" stop-opacity="0" />
		</linearGradient>
		<linearGradient id="{uid}-beam-left" x1="1" y1="0" x2="0" y2="0">
			<stop offset="0" stop-color="#fff6c9" stop-opacity="0.5" />
			<stop offset="1" stop-color="#fff6c9" stop-opacity="0" />
		</linearGradient>
	</defs>

	<rect {width} {height} fill="url(#{uid}-water)" />

	<!-- Deeper water toward the open side and around the quay corner -->
	<g fill="#1d5f8f" opacity="0.18">
		<ellipse cx={width * 0.82} cy={height * 0.78} rx={width * 0.5} ry={height * 0.34} />
		<ellipse cx={width * 0.3} cy={height * 0.2} rx={width * 0.42} ry={height * 0.22} />
	</g>

	<!-- Long, slow wave lines -->
	<g fill="none" stroke="#eaf7ff" stroke-linecap="round">
		{#each waveRows as wave, index (index)}
			<path
				d={wavePath(wave.y, index)}
				stroke-width="0.03"
				stroke-opacity={0.16 + (index % 3) * 0.05}
				class="harbor-wave"
				style="animation-duration: {wave.drift}s; animation-delay: {wave.delay}s"
			/>
		{/each}
	</g>

	<!-- Short glints that twinkle between the waves -->
	<g fill="#ffffff">
		{#each glints as glint, index (index)}
			<rect
				x={glint.x}
				y={glint.y}
				width={glint.size * 2}
				height="0.022"
				rx="0.011"
				opacity="0.3"
				class="harbor-glint"
				style="animation-delay: {glint.delay}s"
			/>
		{/each}
	</g>

	<!-- The lighthouse: a top-down tower on a rock with two sweeping beams -->
	<g transform="translate({LAMP.x} {LAMP.y})">
		<circle r="0.7" fill="url(#{uid}-lamp)" />
		<g class="harbor-beam">
			<path d="M 0 0 L 4.2 -0.62 L 4.2 0.62 Z" fill="url(#{uid}-beam-right)" />
			<path d="M 0 0 L -4.2 -0.62 L -4.2 0.62 Z" fill="url(#{uid}-beam-left)" />
		</g>
		<circle
			r="0.34"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="0.04"
		/>
		<circle r="0.27" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="0.035" />
		<circle r="0.2" fill="var(--color-tie-red)" />
		<circle r="0.12" fill="var(--color-paper)" />
		<circle r="0.065" fill="var(--color-explosion-yellow)" />
	</g>

	<!-- The lamp's shimmering reflection on the water -->
	<g fill="var(--color-explosion-yellow)">
		{#each [0, 1, 2, 3, 4] as step (step)}
			<rect
				x={LAMP.x - 0.14 - step * 0.03}
				y={LAMP.y + 0.42 + step * 0.15}
				width={0.28 + step * 0.06}
				height="0.025"
				rx="0.012"
				opacity={0.26 - step * 0.04}
				class="harbor-glint"
				style="animation-delay: {-step * 0.7}s"
			/>
		{/each}
	</g>

	<!-- The quay: an L of planks along the left and bottom edges -->
	<g>
		<rect x="0" y="0" width={DOCK} height={height - DOCK} fill="url(#{uid}-dock)" />
		<rect x="0" y={height - DOCK} {width} height={DOCK} fill="url(#{uid}-dock)" />
		<g stroke="#8a5a2b" stroke-opacity="0.5" stroke-width="0.018">
			{#each planksV as x (x)}
				<line x1={x} x2={x} y1={height - DOCK} y2={height} />
			{/each}
			{#each planksH as y (y)}
				<line x1="0" x2={DOCK} y1={y} y2={y} />
			{/each}
		</g>
		<path
			d="M {DOCK} 0 V {height - DOCK} H {width}"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.045"
			stroke-opacity="0.65"
		/>
		{#if rope}
			<path
				d={rope}
				fill="none"
				stroke="#f3e6c8"
				stroke-width="0.035"
				stroke-linecap="round"
				stroke-opacity="0.9"
			/>
		{/if}
		{#each bollards as bollard, index (index)}
			<g transform="translate({bollard.x} {bollard.y})">
				<circle r="0.08" fill="var(--color-ink)" />
				<circle r="0.045" fill="var(--color-sand)" />
			</g>
		{/each}
	</g>

	<!-- A gantry crane in silhouette over the quay -->
	<g
		class="harbor-crane"
		transform="translate({width * 0.58} {height - DOCK + 0.02})"
		fill="var(--color-ink)"
		stroke="var(--color-ink)"
		stroke-linecap="round"
		opacity="0.16"
	>
		<path d="M 0 0 V -1.16 M 0.9 0 V -1.16" fill="none" stroke-width="0.06" />
		<path d="M 0 -0.12 L 0.9 -1.02 M 0.9 -0.12 L 0 -1.02" fill="none" stroke-width="0.035" />
		<rect x="-1.15" y="-1.3" width="2.25" height="0.11" rx="0.03" />
		<path d="M -1.15 -1.19 L -0.95 -1.4 L 1.1 -1.4 L 0.95 -1.19 Z" />
		<path
			d="M -0.8 -1.2 L -0.65 -1.38 M -0.45 -1.2 L -0.3 -1.38 M -0.1 -1.2 L 0.05 -1.38 M 0.25 -1.2 L 0.4 -1.38 M 0.6 -1.2 L 0.75 -1.38"
			fill="none"
			stroke-width="0.02"
		/>
		<rect x="-0.62" y="-1.4" width="0.22" height="0.1" />
		<path d="M -0.51 -1.3 V -0.62" fill="none" stroke-width="0.022" />
		<path d="M -0.6 -0.62 H -0.42 L -0.47 -0.46 H -0.55 Z" />
		<rect x="0.9" y="-1.16" width="0.32" height="0.26" rx="0.03" />
	</g>

	<!-- Seagulls drifting over the water -->
	<g fill="none" stroke="var(--color-ink)" stroke-linecap="round">
		{#each gulls as gull, index (index)}
			<g transform="translate({gull.x} {gull.y})">
				<g class="harbor-gull" style="animation-delay: {gull.delay}s">
					<g class="harbor-wings">
						<path
							d="M -0.13 0 Q -0.07 -0.1 0 -0.01 Q 0.07 -0.1 0.13 0"
							stroke-width="0.022"
							stroke-opacity="0.55"
						/>
					</g>
				</g>
			</g>
		{/each}
	</g>

	<!-- A little buoy near the open water -->
	<g transform="translate({width * 0.84} {height * 0.18})">
		<ellipse
			rx="0.09"
			ry="0.05"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.02"
		/>
		<path d="M 0 -0.05 V -0.2" stroke="var(--color-ink)" stroke-width="0.02" />
		<path
			d="M 0 -0.2 l 0.12 0.05 l -0.12 0.05 Z"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.015"
		/>
	</g>
</svg>

<style>
	.harbor-wave {
		animation: harbor-drift var(--harbor-drift, 9s) ease-in-out infinite alternate;
	}

	.harbor-glint {
		animation: harbor-twinkle 4.2s ease-in-out infinite;
	}

	.harbor-beam {
		transform-box: fill-box;
		transform-origin: center;
		animation: harbor-sweep 16s linear infinite;
	}

	.harbor-gull {
		animation: harbor-glide 11s ease-in-out infinite alternate;
	}

	.harbor-wings {
		transform-box: fill-box;
		transform-origin: center;
		animation: harbor-flap 1.3s ease-in-out infinite;
	}

	@keyframes harbor-drift {
		from {
			transform: translateX(-0.12px);
		}
		to {
			transform: translateX(0.18px);
		}
	}

	@keyframes harbor-twinkle {
		0%,
		100% {
			opacity: 0.12;
		}
		50% {
			opacity: 0.5;
		}
	}

	@keyframes harbor-sweep {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes harbor-glide {
		from {
			transform: translate(-0.4px, 0.1px);
		}
		to {
			transform: translate(0.6px, -0.2px);
		}
	}

	@keyframes harbor-flap {
		0%,
		100% {
			transform: scaleY(1);
		}
		50% {
			transform: scaleY(0.45);
		}
	}

	.calm .harbor-wave,
	.calm .harbor-glint,
	.calm .harbor-beam,
	.calm .harbor-gull,
	.calm .harbor-wings {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.harbor-wave,
		.harbor-glint,
		.harbor-beam,
		.harbor-gull,
		.harbor-wings {
			animation: none;
		}
	}
</style>
