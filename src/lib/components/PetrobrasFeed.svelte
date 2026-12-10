<!--
	The society feed front: a glowing phone with a timeline on it, watched by the algorithm's
	eye. The eye's pupil widens and the glow turns from mint through amber to red as the feed
	track sinks; floating chips, signal arcs and a data line from the screen to the eye keep it
	alive. Purely decorative, so the whole scene is hidden from screen readers.
-->
<script lang="ts">
	import { feedBars, threat } from '#lib/game/petrobras/visuals.js';

	let {
		value,
		seed = 1,
		neglected = false,
		active = false,
		boss = false,
		reducedMotion = false
	}: {
		value: number;
		/** Varies the timeline's line lengths per round without rerolling them */
		seed?: number;
		neglected?: boolean;
		/** True while the feed is the front in play */
		active?: boolean;
		boss?: boolean;
		reducedMotion?: boolean;
	} = $props();

	const danger = $derived(threat(value));
	const glow = $derived(value >= 60 ? '#6fe3c1' : value >= 35 ? '#f5c83a' : '#ff6b6b');
	const lines = $derived([0, 1, 2].map((post) => feedBars(seed + post * 13, 2)));
	const avatars = ['#f5c83a', '#6fe3c1', '#e5484d'];
</script>

<div
	class="relative aspect-[5/3] w-full overflow-hidden rounded-[6px_3px_7px_4px] border-2 border-ink bg-[#0b1220]"
	class:still={reducedMotion}
>
	<svg
		viewBox="0 0 200 120"
		class="absolute inset-0 size-full"
		preserveAspectRatio="xMidYMid slice"
		aria-hidden="true"
	>
		<defs>
			<radialGradient id="petrobras-feed-glow" cx="50%" cy="38%" r="65%">
				<stop offset="0%" stop-color={glow} stop-opacity="0.5" />
				<stop offset="55%" stop-color="#2b6f8a" stop-opacity="0.16" />
				<stop offset="100%" stop-color="#0b1220" stop-opacity="0" />
			</radialGradient>
			<linearGradient id="petrobras-feed-screen" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color="#13253d" />
				<stop offset="100%" stop-color="#0a1424" />
			</linearGradient>
			<pattern id="petrobras-feed-scan" width="4" height="4" patternUnits="userSpaceOnUse">
				<rect width="4" height="1" fill="#6fe3c1" opacity="0.06" />
			</pattern>
		</defs>

		<rect width="200" height="120" fill="#0b1220" />
		<rect width="200" height="120" fill="url(#petrobras-feed-glow)" />
		<rect width="200" height="120" fill="url(#petrobras-feed-scan)" />

		<!-- Signal arcs behind the phone -->
		<g stroke={glow} fill="none" opacity="0.5">
			<path class="signal" d="M8 112 Q20 96 32 112" stroke-width="2" />
			<path
				class="signal"
				d="M2 114 Q20 84 38 114"
				stroke-width="1.6"
				style:animation-delay="240ms"
			/>
			<path
				class="signal"
				d="M-4 116 Q20 72 44 116"
				stroke-width="1.2"
				style:animation-delay="480ms"
			/>
		</g>

		<!-- Floating chips: a heart, a repost and a notification -->
		<g class="chip">
			<rect x="12" y="18" width="22" height="13" rx="4" fill="#16213a" stroke="#33465f" />
			<path d="M18 26 C14 22 16 18 19 21 C22 18 24 22 20 26 Z" fill="#e5484d" />
			<rect x="24" y="23" width="6" height="2" rx="1" fill="#4a5f86" />
		</g>
		<g class="chip chip-late">
			<rect x="16" y="92" width="24" height="13" rx="4" fill="#16213a" stroke="#33465f" />
			<path
				d="M22 97 L19 100 L22 103 M28 97 L31 100 L28 103"
				stroke="#6fe3c1"
				stroke-width="1.5"
				fill="none"
			/>
			<rect x="32" y="99" width="5" height="2" rx="1" fill="#4a5f86" />
		</g>
		<g class="chip chip-late2">
			<circle cx="176" cy="88" r="8" fill="#16213a" stroke="#33465f" />
			<path d="M173 85 Q176 80 179 85 L180 88 H172 Z" fill="#f5c83a" />
			<circle cx="176" cy="90" r="1.4" fill="#f5c83a" />
		</g>

		<!-- The phone -->
		<g>
			<rect
				x="46"
				y="8"
				width="88"
				height="104"
				rx="14"
				fill="#111a2e"
				stroke="#111"
				stroke-width="3"
			/>
			<rect
				x="50"
				y="13"
				width="80"
				height="94"
				rx="9"
				fill="url(#petrobras-feed-screen)"
				stroke="#33465f"
				stroke-width="1.5"
			/>
			<rect x="80" y="16" width="28" height="3" rx="1.5" fill="#33465f" />
			<rect x="132" y="42" width="2.5" height="15" rx="1" fill="#33465f" />

			<!-- Status row and the app header -->
			<rect x="55" y="23" width="12" height="2" rx="1" fill="#8fa3c4" />
			<g fill="#8fa3c4">
				<rect x="108" y="22" width="1.5" height="3" />
				<rect x="111" y="21" width="1.5" height="4" />
				<rect x="114" y="20" width="1.5" height="5" />
			</g>
			<rect
				x="118"
				y="21.5"
				width="9"
				height="4"
				rx="1"
				fill="none"
				stroke="#8fa3c4"
				stroke-width="1"
			/>
			<rect x="119.5" y="23" width="5" height="1.5" fill="#6fe3c1" />
			<circle cx="58" cy="33" r="4" fill={glow} />
			<rect x="65" y="30" width="20" height="3" rx="1.5" fill="#c9d6ea" />
			<rect x="65" y="35" width="12" height="2" rx="1" fill="#4a5f86" />
			<circle cx="122" cy="33" r="4.5" fill="none" stroke="#6fe3c1" stroke-width="1.2" />
			<circle cx="122" cy="33" r="1.6" fill="#6fe3c1" />

			<!-- Tabs -->
			<rect x="55" y="42" width="18" height="2.5" rx="1.25" fill="#f5c83a" />
			<rect x="78" y="42" width="14" height="2.5" rx="1.25" fill="#4a5f86" />
			<rect x="97" y="42" width="16" height="2.5" rx="1.25" fill="#4a5f86" />
			<line x1="50" y1="47.5" x2="130" y2="47.5" stroke="#2b3d5e" stroke-width="0.8" />

			<!-- Post one: text, with the usual little row of reactions -->
			<g transform="translate(56, 51)">
				<rect width="68" height="21" rx="3" fill="#16213a" stroke="#2b3d5e" stroke-width="0.8" />
				<circle cx="5" cy="5" r="3.5" fill={avatars[0]} />
				<rect x="10.5" y="3" width="18" height="2" rx="1" fill="#8fa3c4" />
				<rect x="10.5" y="6.5" width="11" height="1.5" rx="0.75" fill="#4a5f86" />
				<rect x="3" y="11" width={lines[0][0]} height="1.5" rx="0.75" fill="#4a5f86" />
				<rect x="3" y="14.5" width={lines[0][1]} height="1.5" rx="0.75" fill="#3a4d70" />
				<path d="M4 18.5 C2 16.5 2.5 15 4 16 C5.5 15 6 16.5 4 18.5 Z" fill="#e5484d" />
				<rect x="8" y="17.5" width="6" height="1.5" rx="0.75" fill="#4a5f86" />
				<path
					d="M18 17 L16 18.5 L18 20 M21 17 L23 18.5 L21 20"
					stroke="#6fe3c1"
					stroke-width="0.8"
					fill="none"
				/>
				<rect x="26" y="17.5" width="5" height="1.5" rx="0.75" fill="#4a5f86" />
				<circle cx="61" cy="18" r="1.5" fill="#4a5f86" />
				<circle cx="65" cy="18" r="1.5" fill="#4a5f86" />
			</g>

			<!-- Post two: a video tile with a rising chart and a flame -->
			<g transform="translate(56, 76)">
				<rect width="68" height="24" rx="3" fill="#16213a" stroke="#2b3d5e" stroke-width="0.8" />
				<circle cx="5" cy="5" r="3.5" fill={avatars[1]} />
				<rect x="10.5" y="3" width="15" height="2" rx="1" fill="#8fa3c4" />
				<rect x="10.5" y="6.5" width="9" height="1.5" rx="0.75" fill="#4a5f86" />
				<rect
					x="3"
					y="10.5"
					width="62"
					height="10"
					rx="1.5"
					fill="#0e1830"
					stroke="#2b3d5e"
					stroke-width="0.8"
				/>
				{#each [8, 15, 12, 20, 17, 25] as height, index (index)}
					<rect
						x={8 + index * 5}
						y={19.5 - height / 3}
						width="2.5"
						height={height / 3}
						rx="0.6"
						fill={index === 5 ? '#e5484d' : '#6fe3c1'}
					/>
				{/each}
				<path d="M8 15 L18 12 L28 14 L38 9" fill="none" stroke="#f5c83a" stroke-width="0.9" />
				<path d="M55 13 C53 16 53 18 55 19 C57 18 57 16 55 13 Z" fill="#f5a623" />
			</g>

			<!-- Post three: just peeking in from the bottom of the timeline -->
			<g transform="translate(56, 99)">
				<rect width="68" height="8" rx="3" fill="#16213a" stroke="#2b3d5e" stroke-width="0.8" />
				<circle cx="5" cy="4" r="3" fill={avatars[2]} />
				<rect x="10.5" y="2.5" width="20" height="2" rx="1" fill="#8fa3c4" />
				<rect x="10.5" y="5" width="12" height="1.2" rx="0.6" fill="#4a5f86" />
				<rect x="34" y="2.5" width="16" height="3" rx="1" fill="#e5484d" opacity="0.8" />
			</g>
		</g>

		<!-- The data line from the screen up to the algorithm's eye -->
		<path
			class="data-line"
			d="M136 24 Q141 12 147 20"
			fill="none"
			stroke={glow}
			stroke-width="1.4"
			stroke-dasharray="3 3"
		/>

		<!-- The algorithm's eye, keeping watch over the timeline -->
		<g transform="translate(153, 27)">
			{#if boss || value < 35}
				<g class="eye-rays" stroke={glow} stroke-width="1.5" stroke-linecap="round">
					<line x1="-26" y1="-8" x2="-32" y2="-12" />
					<line x1="-28" y1="2" x2="-35" y2="2" />
					<line x1="26" y1="-8" x2="32" y2="-12" />
					<line x1="28" y1="2" x2="35" y2="2" />
					<line x1="0" y1="-16" x2="0" y2="-22" />
				</g>
			{/if}
			<g class="eye-blink">
				<path
					d="M-22 0 Q0 -17 22 0 Q0 17 -22 0 Z"
					fill="#f2ecda"
					stroke="#111"
					stroke-width="2.5"
				/>
				<circle cx="0" cy="0" r="10" fill={glow} stroke="#111" stroke-width="1.5" />
				<circle
					class="pupil"
					cx="0"
					cy="0"
					r="4.4"
					fill="#111"
					transform="translate({danger * 2.4} {danger * 3}) scale({1 + danger * 0.6})"
				/>
				<circle cx="-1.6" cy="-1.6" r="1.3" fill="#f2ecda" />
				<path d="M-22 0 Q0 -17 22 0" fill="none" stroke="#111" stroke-width="1.2" opacity="0.45" />
			</g>
		</g>

		{#if neglected}
			<rect width="200" height="120" fill="#e5484d" opacity="0.16" />
		{/if}
	</svg>

	{#if active}
		<span
			class="absolute top-1 left-1 size-2 rounded-full border border-ink bg-tie-red"
			class:live-dot={!reducedMotion}
			aria-hidden="true"
		></span>
	{/if}
	{#if neglected}
		<span class="scene-neglect absolute inset-0" aria-hidden="true"></span>
	{/if}
</div>

<style>
	.chip {
		transform-box: fill-box;
		transform-origin: center;
		animation: chip-float 4.6s ease-in-out infinite alternate;
	}

	.chip-late {
		animation-delay: 700ms;
	}

	.chip-late2 {
		animation-delay: 1400ms;
	}

	.signal {
		opacity: 0;
		animation: signal 2.8s ease-out infinite;
	}

	.data-line {
		animation: data-line 1.2s linear infinite;
	}

	.eye-blink {
		transform-box: fill-box;
		transform-origin: center;
		animation: eye-blink 6.5s ease-in-out infinite;
	}

	.eye-rays {
		animation: eye-rays 1.4s ease-in-out infinite alternate;
	}

	.pupil {
		animation: pupil-look 6s ease-in-out infinite alternate;
	}

	.live-dot {
		animation: live-dot 1.1s ease-in-out infinite alternate;
	}

	.scene-neglect {
		background: radial-gradient(ellipse at 50% 50%, transparent 45%, rgb(229 72 77 / 0.38));
	}

	@keyframes chip-float {
		from {
			translate: 0 3px;
		}
		to {
			translate: 0 -3px;
		}
	}

	@keyframes signal {
		0% {
			opacity: 0;
		}
		30% {
			opacity: 0.55;
		}
		100% {
			opacity: 0;
			translate: 0 -4px;
		}
	}

	@keyframes data-line {
		to {
			stroke-dashoffset: -12;
		}
	}

	@keyframes eye-blink {
		0%,
		91%,
		100% {
			transform: scaleY(1);
		}
		94% {
			transform: scaleY(0.08);
		}
		97% {
			transform: scaleY(1);
		}
	}

	@keyframes eye-rays {
		from {
			opacity: 0.35;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes pupil-look {
		from {
			translate: -1.5px 0;
		}
		to {
			translate: 1.8px 1.2px;
		}
	}

	@keyframes live-dot {
		to {
			scale: 1.5;
			box-shadow: 0 0 0 4px rgb(229 72 77 / 0.25);
		}
	}

	.still .chip,
	.still .signal,
	.still .data-line,
	.still .eye-blink,
	.still .eye-rays,
	.still .pupil,
	.still .live-dot {
		animation: none;
	}

	.still .signal {
		opacity: 0.5;
	}

	@media (prefers-reduced-motion: reduce) {
		.chip,
		.signal,
		.data-line,
		.eye-blink,
		.eye-rays,
		.pupil,
		.live-dot {
			animation: none;
		}

		.signal {
			opacity: 0.5;
		}
	}
</style>
