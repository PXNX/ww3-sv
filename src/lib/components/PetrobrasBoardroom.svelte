<!--
	The boardroom front, drawn as a scene rather than a bar: a panelled wall with the founders on
	it, a window on the night skyline where the takeover shark circles, a chandelier over the long
	table, the board in their suits and a vulture perched on the chair at the head. The shark grows
	and the vulture hunches closer as the boardroom track sinks; on the algorithm's round the light
	over the table swells. Purely decorative, so the whole scene is hidden from screen readers and
	the meter beside it carries the numbers.
-->
<script lang="ts">
	import { threat } from '#lib/game/petrobras/visuals.js';

	let {
		value,
		neglected = false,
		active = false,
		boss = false,
		reducedMotion = false
	}: {
		value: number;
		neglected?: boolean;
		/** True while the boardroom is the front in play */
		active?: boolean;
		boss?: boolean;
		reducedMotion?: boolean;
	} = $props();

	const danger = $derived(threat(value));
	const sharkX = $derived(70 + danger * 30);
	const sharkY = $derived(32 + danger * 9);
	const sharkScale = $derived(0.62 + danger * 0.55);
	const vultureScale = $derived(0.78 + danger * 0.5);
	const beamOpacity = $derived(boss ? 0.6 : 0.3 + danger * 0.2);

	// Four members of the board, seated along the far side of the table
	const suits = [
		{ x: 62, skin: '#f6c9a0', hair: '#3b2f24', coat: '#2b3a55', tie: '#e5484d', glasses: false },
		{ x: 82, skin: '#d9a06f', hair: '#111111', coat: '#3d4f6b', tie: '#ddb93c', glasses: true },
		{ x: 118, skin: '#b77b4e', hair: '#e8e1bc', coat: '#2b3a55', tie: '#4fa8d8', glasses: false },
		{ x: 138, skin: '#f6c9a0', hair: '#7a4a24', coat: '#55617a', tie: '#6f8d4b', glasses: true }
	];
</script>

<div
	class="relative aspect-[5/3] w-full overflow-hidden rounded-[6px_3px_7px_4px] border-2 border-ink bg-[#d9c9a0]"
	class:boardroom-danger={danger > 0.65 && !reducedMotion}
	class:still={reducedMotion}
>
	<svg
		viewBox="0 0 200 120"
		class="absolute inset-0 size-full"
		preserveAspectRatio="xMidYMid slice"
		aria-hidden="true"
	>
		<defs>
			<linearGradient id="petrobras-board-beam" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color="#f5c83a" stop-opacity="0.7" />
				<stop offset="100%" stop-color="#f5c83a" stop-opacity="0" />
			</linearGradient>
			<radialGradient id="petrobras-board-vignette" cx="50%" cy="45%" r="72%">
				<stop offset="58%" stop-color="#000" stop-opacity="0" />
				<stop offset="100%" stop-color="#000" stop-opacity="0.38" />
			</radialGradient>
			<clipPath id="petrobras-board-window">
				<rect x="55" y="11" width="90" height="54" />
			</clipPath>
		</defs>

		<!-- The panelled wall and its skirting -->
		<rect width="200" height="120" fill="#d9c9a0" />
		{#each [18, 36, 54, 72, 90, 108, 126, 144, 162, 180] as x (x)}
			<line x1={x} y1="0" x2={x} y2="88" stroke="#c9b88d" stroke-width="1.5" />
		{/each}
		<rect y="88" width="200" height="32" fill="#b08d57" />
		<line x1="0" y1="88" x2="200" y2="88" stroke="#111" stroke-width="2.5" />

		<!-- The window on the night: moon, skyline and the takeover shark -->
		<rect x="52" y="8" width="96" height="60" fill="#1b2b4b" stroke="#111" stroke-width="3" />
		<g clip-path="url(#petrobras-board-window)">
			<circle cx="126" cy="24" r="9" fill="#f2ecda" />
			<circle cx="123" cy="21" r="2" fill="#d9d2b8" />
			<circle cx="130" cy="28" r="1.4" fill="#d9d2b8" />
			<path
				d="M55 65 V48 H64 V54 H70 V42 H80 V58 H88 V46 H96 V60 H104 V50 H112 V56 H120 V44 H130 V58 H138 V52 H145 V65 Z"
				fill="#101827"
			/>
			{#each [[68, 50], [82, 46], [98, 52], [114, 48], [132, 46]] as [x, y] (x)}
				<rect {x} {y} width="3" height="2" fill="#f5c83a" opacity="0.8" />
			{/each}
			<g class="shark">
				<g transform="translate({sharkX}, {sharkY}) scale({sharkScale})">
					<path
						d="M-30 2 Q-10 -8 14 -3 Q30 0 42 -8 L36 4 Q28 12 12 8 Q-10 14 -30 8 Z"
						fill="#33465f"
					/>
					<path d="M4 -7 L13 -24 L23 -6 Z" fill="#33465f" />
					<path d="M42 -8 Q52 -6 56 2 Q50 5 40 2 Z" fill="#33465f" />
					<path
						d="M-30 5 Q-8 12 14 7"
						stroke="#9fb0c4"
						stroke-width="3"
						fill="none"
						opacity="0.5"
					/>
					<path
						d="M-27 6 L-24 9 L-21 6 L-18 9 L-15 6"
						stroke="#f2ecda"
						stroke-width="1.2"
						fill="none"
					/>
					<circle cx="-18" cy="0" r="1.8" fill="#e5484d" />
				</g>
			</g>
		</g>
		<line x1="100" y1="8" x2="100" y2="68" stroke="#111" stroke-width="2" />
		<line x1="52" y1="38" x2="148" y2="38" stroke="#111" stroke-width="2" />
		<rect
			x="46"
			y="66"
			width="108"
			height="6"
			rx="2"
			fill="#7a5a33"
			stroke="#111"
			stroke-width="2"
		/>

		<!-- Curtains pulled back from the glass -->
		<path d="M48 6 Q34 34 44 74 H56 Q46 38 58 6 Z" fill="#e5484d" stroke="#111" stroke-width="2" />
		<path
			d="M152 6 Q166 34 156 74 H144 Q154 38 142 6 Z"
			fill="#e5484d"
			stroke="#111"
			stroke-width="2"
		/>

		<!-- The founders on the wall: an oil derrick and a share price going the wrong way -->
		<rect x="10" y="16" width="28" height="24" fill="#f2ecda" stroke="#111" stroke-width="2.5" />
		<path d="M18 36 L24 22 L30 36 Z" fill="none" stroke="#4a351f" stroke-width="2" />
		<line x1="24" y1="22" x2="24" y2="36" stroke="#4a351f" stroke-width="1.5" />
		<line x1="20" y1="30" x2="28" y2="30" stroke="#4a351f" stroke-width="1.5" />
		<rect x="162" y="14" width="30" height="26" fill="#f2ecda" stroke="#111" stroke-width="2.5" />
		<path d="M168 34 L175 26 L181 30 L188 18" fill="none" stroke="#e5484d" stroke-width="2" />
		<circle cx="188" cy="18" r="1.8" fill="#e5484d" />

		<!-- The chandelier and the cone of light over the table -->
		<line x1="100" y1="0" x2="100" y2="10" stroke="#111" stroke-width="2" />
		<ellipse cx="100" cy="11" rx="15" ry="3.5" fill="#ddb93c" stroke="#111" stroke-width="2" />
		<path d="M88 13 H112 L104 22 H96 Z" fill="#ddb93c" stroke="#111" stroke-width="2" />
		<g class="beam" opacity={beamOpacity}>
			<path d="M92 22 L108 22 L172 104 L28 104 Z" fill="url(#petrobras-board-beam)" />
		</g>
		{#each [[32, 34], [58, 48], [72, 30], [128, 32], [142, 50], [168, 36]] as [x, y], index (x)}
			<circle
				class="mote"
				cx={x}
				cy={y}
				r="1.2"
				fill="#f5c83a"
				style:animation-delay="{index * 320}ms"
			/>
		{/each}

		<!-- The head chair and the board behind the table -->
		<rect
			x="92"
			y="56"
			width="16"
			height="30"
			rx="4"
			fill="#4a351f"
			stroke="#111"
			stroke-width="2"
		/>
		<rect x="95" y="60" width="10" height="22" rx="3" fill="#6a4f2f" />
		{#each suits as suit (suit.x)}
			<g transform="translate({suit.x}, 74)">
				<path
					d="M-11 14 Q-10 2 0 0 Q10 2 11 14 Z"
					fill={suit.coat}
					stroke="#111"
					stroke-width="2"
				/>
				<path d="M-4 1 L0 8 L4 1 Z" fill="#f2ecda" stroke="#111" stroke-width="1.2" />
				<path d="M0 5 L2 7 L0 14 L-2 7 Z" fill={suit.tie} stroke="#111" stroke-width="1" />
				<circle cx="0" cy="-7" r="6.5" fill={suit.skin} stroke="#111" stroke-width="2" />
				<path d="M-6 -9 Q-5 -15 0 -15 Q5 -15 6 -9 Q3 -12 0 -12 Q-3 -12 -6 -9 Z" fill={suit.hair} />
				<circle cx="-2.2" cy="-7" r="0.8" fill="#111" />
				<circle cx="2.2" cy="-7" r="0.8" fill="#111" />
				{#if suit.glasses}
					<circle cx="-2.2" cy="-7" r="2" fill="none" stroke="#111" stroke-width="0.8" />
					<circle cx="2.2" cy="-7" r="2" fill="none" stroke="#111" stroke-width="0.8" />
					<line x1="-0.2" y1="-7" x2="0.2" y2="-7" stroke="#111" stroke-width="0.8" />
				{/if}
				<path d="M-2 0 Q0 1.5 2 0" stroke="#111" stroke-width="0.8" fill="none" />
			</g>
		{/each}

		<!-- The vulture on the chair: it hunches closer as the boardroom sinks -->
		<g class="vulture">
			<g transform="translate(100, 50) scale({vultureScale})">
				{#if boss || danger > 0.6}
					<path
						class="wing"
						d="M-6 -8 Q-22 -20 -28 -11 Q-18 -6 -7 -2 Z"
						fill="#3b2f24"
						stroke="#111"
						stroke-width="1.2"
					/>
				{/if}
				<path
					d="M-10 0 Q-12 -8 -4 -10 Q6 -12 8 -4 Q9 2 2 3 Z"
					fill="#3b2f24"
					stroke="#111"
					stroke-width="1.5"
				/>
				<path
					d="M-7 -7 Q2 -12 7 -5 Q3 -4 -2 -2 Z"
					fill="#4a3a2a"
					stroke="#111"
					stroke-width="1.2"
				/>
				<path
					d="M5 -8 Q10 -10 10 -16 Q10 -20 6 -20"
					fill="none"
					stroke="#c9a36a"
					stroke-width="3"
				/>
				<circle cx="6" cy="-21" r="3.2" fill="#c9a36a" stroke="#111" stroke-width="1.2" />
				<path
					d="M8.5 -21 Q12 -21 11 -17 Q9 -18 8 -19 Z"
					fill="#ddb93c"
					stroke="#111"
					stroke-width="1"
				/>
				<circle cx="6.8" cy="-22" r="0.8" fill="#e5484d" />
				<path d="M-4 3 L-4 6 M0 3 L0 6 M4 3 L4 6" stroke="#ddb93c" stroke-width="1" />
			</g>
		</g>

		<!-- The long table, seen down its length -->
		<path d="M40 84 H160 L196 120 H4 Z" fill="#8a6a42" stroke="#111" stroke-width="3" />
		<ellipse cx="100" cy="84" rx="60" ry="8" fill="#a0784c" stroke="#111" stroke-width="2.5" />
		<path d="M46 94 Q100 100 154 94" fill="none" stroke="#7a5a33" stroke-width="1.5" />
		<path d="M30 108 Q100 116 170 108" fill="none" stroke="#7a5a33" stroke-width="1.5" />

		<!-- Papers, a cup of coffee and a phone left on the table -->
		<path d="M60 94 L80 91 L84 101 L64 104 Z" fill="#f2ecda" stroke="#111" stroke-width="1.4" />
		<path d="M66 97 H77 M65 100 H76" stroke="#6a7c9b" stroke-width="1" />
		<path d="M116 92 L136 95 L133 105 L113 102 Z" fill="#f2ecda" stroke="#111" stroke-width="1.4" />
		<path d="M119 97 H129 M120 100 H130" stroke="#6a7c9b" stroke-width="1" />
		<ellipse cx="100" cy="100" rx="6" ry="3.5" fill="#e8e1bc" stroke="#111" stroke-width="1.4" />
		<path d="M94 100 Q100 95 106 100" fill="#4a351f" stroke="#111" stroke-width="1.2" />
		<path
			d="M98 96 Q96 92 99 90 M103 96 Q105 92 102 90"
			stroke="#f2ecda"
			stroke-width="1"
			fill="none"
			opacity="0.7"
		/>
		<rect x="138" y="94" width="10" height="16" rx="2" fill="#111" />
		<rect x="140" y="97" width="6" height="9" fill="#6fe3c1" opacity="0.6" />

		<!-- Two backs of heads in the foreground for depth -->
		<path
			d="M0 120 Q4 102 26 100 Q48 102 52 120 Z"
			fill="#2b3a55"
			stroke="#111"
			stroke-width="2.5"
		/>
		<circle cx="26" cy="97" r="8" fill="#3b2f24" stroke="#111" stroke-width="2" />
		<path
			d="M148 120 Q152 102 174 100 Q196 102 200 120 Z"
			fill="#3d4f6b"
			stroke="#111"
			stroke-width="2.5"
		/>
		<circle cx="174" cy="97" r="8" fill="#7a4a24" stroke="#111" stroke-width="2" />

		<rect width="200" height="120" fill="url(#petrobras-board-vignette)" />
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
	.shark {
		transform-box: fill-box;
		transform-origin: center;
		animation: shark-drift 5.5s ease-in-out infinite alternate;
	}

	.vulture {
		transform-box: fill-box;
		transform-origin: center bottom;
		animation: vulture-hunch 4.2s ease-in-out infinite alternate;
	}

	.mote {
		animation: mote 3.4s ease-in-out infinite alternate;
	}

	.beam {
		animation: beam-breathe 3.6s ease-in-out infinite alternate;
	}

	.live-dot {
		animation: live-dot 1.1s ease-in-out infinite alternate;
	}

	.boardroom-danger {
		animation: boardroom-danger 1.5s ease-in-out infinite alternate;
	}

	.scene-neglect {
		background: radial-gradient(ellipse at 50% 100%, transparent 38%, rgb(229 72 77 / 0.4));
	}

	@keyframes shark-drift {
		from {
			translate: -5px 2px;
		}
		to {
			translate: 5px -2px;
		}
	}

	@keyframes vulture-hunch {
		from {
			rotate: -2deg;
		}
		to {
			rotate: 3deg;
		}
	}

	@keyframes mote {
		from {
			opacity: 0.15;
		}
		to {
			opacity: 0.85;
		}
	}

	@keyframes beam-breathe {
		from {
			opacity: 0.7;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes live-dot {
		to {
			scale: 1.5;
			box-shadow: 0 0 0 4px rgb(229 72 77 / 0.25);
		}
	}

	@keyframes boardroom-danger {
		to {
			box-shadow: inset 0 0 22px 8px rgb(229 72 77 / 0.45);
		}
	}

	.still .shark,
	.still .vulture,
	.still .mote,
	.still .beam,
	.still .live-dot {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.shark,
		.vulture,
		.mote,
		.beam,
		.live-dot,
		.boardroom-danger {
			animation: none;
		}
	}
</style>
