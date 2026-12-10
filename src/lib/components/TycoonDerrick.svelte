<!--
	The oil field: a sunset scene with a lattice derrick and a nodding pumpjack in front, a
	refinery skyline and drifting tankers behind, storage tanks that fill with the bank, and a
	flare that never sleeps. It is one big tap target: a tap pumps barrels (pointer-down for
	instant response, Space or Enter through the click a keyboard produces), the beam takes a
	stroke, barrels rise out of the puddle and a floating "+N" climbs from the spot that was
	tapped. Everything is CSS animation; reduced motion stops the idle movement.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { formatBig } from '#lib/game/tycoon/format.js';
	import { CLOUDS, STARS, SUNSET, nodDuration, tankLevel } from '#lib/game/tycoon/scene.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { TycoonGame } from '#lib/stores/tycoonGame.svelte.js';

	let { game }: { game: TycoonGame } = $props();

	const locale = getLocale();
	const FLOATER_MS = 800;

	interface Floater {
		id: number;
		x: number;
		y: number;
		text: string;
	}

	let floaters = $state.raw<Floater[]>([]);
	let nextId = 0;
	let area: HTMLElement | undefined = $state();
	let art: SVGSVGElement | undefined = $state();
	let beam: SVGGElement | undefined = $state();
	let timers: ReturnType<typeof setTimeout>[] = [];
	onDestroy(() => timers.forEach(clearTimeout));

	// Visual only: how fast the beam nods, how full the tanks look and whether the fleet is in
	// port yet. None of it feeds back into the game.
	const nod = $derived(nodDuration(game.perSecond));
	const fill = $derived(Math.round(tankLevel(game.barrels) * 24) / 24);
	const hasRefinery = $derived(game.owned.refinery > 0);
	// A crisis that hurts (sanctions, a leak, a protest…) casts a red dusk over the field
	const trouble = $derived(
		game.effects.some((effect) => effect.prodMult < 1 || effect.clickMult < 1 || effect.producer)
	);

	function pump(x: number, y: number) {
		const gained = game.tap();
		if (game.status !== 'playing') return;
		if (!game.reducedMotion) {
			art?.animate(
				[{ transform: 'scale(1)' }, { transform: 'scale(0.965)' }, { transform: 'scale(1)' }],
				{ duration: 160, easing: 'ease-out' }
			);
			// The pumpjack takes a stroke with every tap: the nodding beam dips and comes back
			beam?.animate(
				[
					{ transform: 'rotate(0deg)' },
					{ transform: 'rotate(9deg)', offset: 0.45 },
					{ transform: 'rotate(0deg)' }
				],
				{ duration: 300, easing: 'ease-out' }
			);
		}
		const id = ++nextId;
		const text = gained > 0 ? `+${formatBig(gained, locale, 1)}` : '0';
		floaters = [...floaters.slice(-7), { id, x, y, text }];
		const timer = setTimeout(() => {
			floaters = floaters.filter((floater) => floater.id !== id);
			timers = timers.filter((other) => other !== timer);
		}, FLOATER_MS);
		timers.push(timer);
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button > 0 || !area) return;
		const rect = area.getBoundingClientRect();
		pump(event.clientX - rect.left, event.clientY - rect.top);
	}

	// A click with no pointer behind it (detail 0) comes from the keyboard
	function onClick(event: MouseEvent) {
		if (event.detail !== 0 || !area) return;
		const rect = area.getBoundingClientRect();
		pump(rect.width / 2, rect.height / 3);
	}
</script>

<div bind:this={area} class="relative w-full select-none">
	<button
		type="button"
		class="tycoon-derrick group block w-full cursor-pointer overflow-hidden rounded-[16px_10px_18px_8px] border-3 border-ink bg-ink shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink"
		style:touch-action="none"
		style:-webkit-tap-highlight-color="transparent"
		style:--nod="{nod}s"
		aria-label={m.tycoon_derrick_label({ amount: formatBig(game.tapGain, locale, 1) })}
		onpointerdown={onPointerDown}
		onclick={onClick}
	>
		<svg
			bind:this={art}
			viewBox="0 0 360 230"
			class="block h-auto w-full"
			aria-hidden="true"
			focusable="false"
		>
			<defs>
				<linearGradient id="tycoon-sky" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color={SUNSET.skyTop} />
					<stop offset="45%" stop-color={SUNSET.skyMid} />
					<stop offset="78%" stop-color={SUNSET.skyLow} />
					<stop offset="100%" stop-color={SUNSET.skyHorizon} />
				</linearGradient>
				<radialGradient id="tycoon-sun-glow">
					<stop offset="0%" stop-color="#ffd166" stop-opacity="0.55" />
					<stop offset="55%" stop-color="#ffb54a" stop-opacity="0.22" />
					<stop offset="100%" stop-color="#ffb54a" stop-opacity="0" />
				</radialGradient>
				<linearGradient id="tycoon-sea" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color={SUNSET.seaTop} />
					<stop offset="100%" stop-color={SUNSET.seaBottom} />
				</linearGradient>
				<linearGradient id="tycoon-ground" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color={SUNSET.groundTop} />
					<stop offset="100%" stop-color={SUNSET.groundLow} />
				</linearGradient>
				<linearGradient id="tycoon-oil" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color="#4a3f4f" />
					<stop offset="100%" stop-color={SUNSET.oil} />
				</linearGradient>
				<clipPath id="tycoon-tank-clip">
					<rect x="0" y="12" width="26" height="34" rx="3" />
				</clipPath>
				<clipPath id="tycoon-tank-clip-small">
					<rect x="0" y="10" width="20" height="28" rx="3" />
				</clipPath>
			</defs>

			<!-- The sky, its stars and the setting sun -->
			<rect width="360" height="168" fill="url(#tycoon-sky)" />
			{#each STARS as star, index (index)}
				<circle
					cx={star.x}
					cy={star.y}
					r={star.r}
					fill="#fff"
					class="tycoon-twinkle"
					style:animation-delay="{star.delay}s"
				/>
			{/each}
			<g class="tycoon-sun">
				<circle cx="296" cy="104" r="58" fill="url(#tycoon-sun-glow)" />
				<circle cx="296" cy="104" r="27" fill={SUNSET.sun} stroke={SUNSET.ink} stroke-width="3.5" />
				<circle
					cx="296"
					cy="104"
					r="32"
					fill="none"
					stroke={SUNSET.sunEdge}
					stroke-width="2"
					stroke-dasharray="5 9"
					opacity="0.55"
				/>
			</g>
			<g stroke={SUNSET.ink} stroke-width="2" stroke-linejoin="round">
				{#each CLOUDS as cloud (cloud.x)}
					<g transform="translate({cloud.x} {cloud.y}) scale({cloud.scale})">
						<g class="tycoon-cloud" style:animation-delay="{cloud.delay}s">
							<path
								d="M0 16 Q-4 2 10 3 Q16 -8 30 1 Q46 -4 45 11 Q52 19 37 19 H11 Q-1 19 0 16 Z"
								fill={SUNSET.cloud}
								stroke={SUNSET.cloudEdge}
							/>
						</g>
					</g>
				{/each}
			</g>
			<g
				stroke={SUNSET.ink}
				stroke-width="2"
				fill="none"
				stroke-linecap="round"
				class="tycoon-birds"
			>
				<path d="M206 48 q5 -5 10 0 q5 -5 10 0" />
				<path d="M232 62 q4 -4 8 0 q4 -4 8 0" />
				<path d="M190 70 q3 -3 6 0 q3 -3 6 0" />
			</g>

			<!-- The refinery skyline on the horizon -->
			<g
				class="tycoon-refinery"
				fill={SUNSET.silhouette}
				stroke={SUNSET.ink}
				stroke-width="2.5"
				stroke-linejoin="round"
			>
				<path d="M0 150 V132 H18 V124 H34 V150 Z" />
				<rect x="40" y="104" width="18" height="46" rx="4" />
				<rect x="44" y="96" width="10" height="10" rx="2" />
				<path d="M66 150 V112 H76 V150 Z" />
				<path d="M84 150 V134 H112 V126 H122 V150 Z" />
				<rect x="128" y="118" width="14" height="32" rx="3" />
				<path d="M148 150 V94 H153 V150 Z" />
				<path d="M34 138 H40 M58 132 H84 M76 124 H84" fill="none" stroke-width="4" />
			</g>
			<g fill={SUNSET.window} opacity="0.9">
				<rect x="45" y="112" width="3" height="3" />
				<rect x="50" y="124" width="3" height="3" />
				<rect x="70" y="122" width="3" height="3" />
				<rect x="90" y="140" width="3" height="3" />
				<rect x="100" y="140" width="3" height="3" />
				<rect x="131" y="128" width="3" height="3" />
				<rect x="131" y="138" width="3" height="3" />
			</g>
			<g class="tycoon-flare" transform="translate(150.5 92)">
				<path d="M0 0 Q-8 -8 0 -20 Q8 -8 0 0" fill="#f5c83a" stroke="#111" stroke-width="2.5" />
				<path d="M0 -2 Q-4 -8 0 -14 Q4 -8 0 -2" fill={SUNSET.red} />
			</g>
			{#if hasRefinery}
				<g class="tycoon-steam" fill="#fff" opacity="0.35">
					<circle cx="49" cy="88" r="4" />
					<circle cx="55" cy="78" r="3" />
					<circle cx="134" cy="110" r="3.5" />
				</g>
			{/if}

			<!-- The sea, the sun's glitter and the tankers -->
			<rect x="0" y="150" width="360" height="26" fill="url(#tycoon-sea)" />
			<g stroke={SUNSET.skyHorizon} stroke-linecap="round" opacity="0.55">
				<path d="M284 158 h18 M278 164 h24 M288 170 h14" stroke-width="2" class="tycoon-glint" />
			</g>
			<path
				d="M0 160 Q20 157 40 160 T80 160 T120 160 T160 160 T200 160 T240 160 T280 160 T320 160 T360 160"
				fill="none"
				stroke={SUNSET.ink}
				stroke-opacity="0.2"
				stroke-width="2"
			/>
			<g transform="translate(252 150)">
				<g class="tycoon-sail">
					<path
						d="M-30 8 H30 L24 0 H-24 Z"
						fill={SUNSET.red}
						stroke={SUNSET.ink}
						stroke-width="2.5"
						stroke-linejoin="round"
					/>
					<rect
						x="-16"
						y="-6"
						width="12"
						height="6"
						fill="#f5c83a"
						stroke="#111"
						stroke-width="2"
					/>
					<rect x="0" y="-7" width="10" height="7" fill="#4fa8d8" stroke="#111" stroke-width="2" />
					<rect x="13" y="-10" width="9" height="10" fill="#fff" stroke="#111" stroke-width="2" />
					<path d="M-24 8 v3 M-8 8 v3 M8 8 v3 M22 8 v3" stroke="#111" stroke-width="1.5" />
				</g>
			</g>
			<g transform="translate(186 154) scale(0.6)">
				<g class="tycoon-sail tycoon-sail-late">
					<path
						d="M-30 8 H30 L24 0 H-24 Z"
						fill="#4a2a44"
						stroke={SUNSET.ink}
						stroke-width="2.5"
						stroke-linejoin="round"
					/>
					<rect
						x="-10"
						y="-8"
						width="16"
						height="8"
						fill={SUNSET.mustard}
						stroke="#111"
						stroke-width="2"
					/>
					<rect x="12" y="-12" width="8" height="12" fill="#fff" stroke="#111" stroke-width="2" />
				</g>
			</g>

			<!-- The ground: a low ridge, a dirt track and dry scrub -->
			<path d="M0 168 Q52 160 112 166 T224 164 T360 170 V230 H0 Z" fill="url(#tycoon-ground)" />
			<path
				d="M0 168 Q52 160 112 166 T224 164 T360 170"
				fill="none"
				stroke={SUNSET.ink}
				stroke-width="3"
			/>
			<path
				d="M0 198 Q90 188 180 196 T360 194"
				fill="none"
				stroke={SUNSET.ridge}
				stroke-width="3"
				stroke-linecap="round"
				opacity="0.6"
			/>
			<path
				d="M-10 224 Q120 210 250 220 T370 214"
				fill="none"
				stroke="#e8d9b8"
				stroke-width="6"
				stroke-linecap="round"
				opacity="0.22"
			/>
			<g stroke={SUNSET.ridge} stroke-width="2.5" stroke-linecap="round" fill="none">
				<path d="M24 214 q-3 -8 -8 -10 M24 214 q1 -9 5 -12 M24 214 q4 -6 9 -7" />
				<path d="M336 208 q-3 -7 -7 -9 M336 208 q1 -8 5 -10 M336 208 q4 -5 8 -6" />
				<path d="M68 228 q-3 -6 -7 -8 M68 228 q2 -7 6 -9" />
			</g>

			<!-- Storage tanks, filled to the barrel count -->
			<g class="tycoon-tanks">
				<g transform="translate(308 166)">
					<rect
						x="0"
						y="12"
						width="26"
						height="34"
						rx="3"
						fill="#f4efe0"
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<g clip-path="url(#tycoon-tank-clip)">
						<rect x="0" y={46 - 30 * fill} width="26" height={30 * fill} fill="#3a3a3a" />
						<rect x="0" y={46 - 30 * fill} width="26" height="3" fill={SUNSET.window} />
					</g>
					<path
						d="M0 18 Q13 2 26 18 Z"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
						stroke-linejoin="round"
					/>
					<path d="M0 30 h26 M0 39 h26" stroke="#111" stroke-width="1.5" opacity="0.35" />
					<rect x="11" y="8" width="4" height="8" fill="#111" />
				</g>
				<g transform="translate(336 174)">
					<rect
						x="0"
						y="10"
						width="20"
						height="28"
						rx="3"
						fill="#f4efe0"
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<g clip-path="url(#tycoon-tank-clip-small)">
						<rect x="0" y={38 - 24 * fill} width="20" height={24 * fill} fill="#3a3a3a" />
					</g>
					<path
						d="M0 15 Q10 2 20 15 Z"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
						stroke-linejoin="round"
					/>
				</g>
			</g>

			<!-- The oil puddle under the derrick -->
			<ellipse
				cx="136"
				cy="211"
				rx="58"
				ry="10"
				fill={SUNSET.oil}
				stroke={SUNSET.ink}
				stroke-width="3"
			/>
			<ellipse cx="136" cy="211" rx="58" ry="10" fill="url(#tycoon-oil)" />
			<ellipse cx="120" cy="209" rx="16" ry="3" fill="#6a5a72" opacity="0.5" />

			<!-- The lattice derrick -->
			<g class="tycoon-tower">
				<path
					d="M136 52 L100 208 M136 52 L172 208"
					fill="none"
					stroke={SUNSET.ink}
					stroke-width="4"
					stroke-linecap="round"
				/>
				<path
					d="M112 166 H160 M107 186 H165 M117 142 H155 M122 114 H150 M127 86 H145"
					fill="none"
					stroke={SUNSET.ink}
					stroke-width="3"
				/>
				<path
					d="M117 142 L155 114 M155 142 L122 114 M122 114 L150 86 M150 114 L127 86"
					fill="none"
					stroke={SUNSET.ink}
					stroke-width="2"
				/>
				<path
					d="M136 58 V204"
					stroke={SUNSET.ink}
					stroke-width="1.5"
					stroke-dasharray="4 6"
					opacity="0.4"
				/>
				<rect
					x="126"
					y="42"
					width="20"
					height="10"
					rx="2"
					fill={SUNSET.mustard}
					stroke={SUNSET.ink}
					stroke-width="3"
				/>
				<path d="M140 44 l14 -5 l-14 9 Z" fill={SUNSET.red} stroke={SUNSET.ink} stroke-width="2" />
				<circle cx="136" cy="47" r="3" fill="#111" />
			</g>
			<g class="tycoon-beacon">
				<circle cx="136" cy="35" r="8" fill={SUNSET.red} opacity="0.3" />
				<circle cx="136" cy="35" r="3.5" fill={SUNSET.red} stroke={SUNSET.ink} stroke-width="2" />
			</g>

			<!-- The pumpjack: skid, Samson post, nodding beam, crank wheel -->
			<g>
				<rect
					x="190"
					y="208"
					width="132"
					height="11"
					rx="3"
					fill={SUNSET.steel}
					stroke={SUNSET.ink}
					stroke-width="3"
				/>
				<path
					d="M232 208 L256 148 L278 208 Z"
					fill={SUNSET.steel}
					stroke={SUNSET.ink}
					stroke-width="3"
					stroke-linejoin="round"
				/>
				<path d="M244 176 H266" stroke={SUNSET.ink} stroke-width="2" opacity="0.4" />
				<g class="tycoon-beam" bind:this={beam}>
					<rect
						x="196"
						y="140"
						width="128"
						height="12"
						rx="6"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<path
						d="M204 140 C186 140 178 150 180 162 C182 174 190 182 200 180 C208 178 208 170 202 168 C196 166 194 160 198 156 C202 152 208 152 212 148 Z"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
						stroke-linejoin="round"
					/>
					<rect
						x="304"
						y="146"
						width="18"
						height="24"
						rx="4"
						fill="#4a4a4a"
						stroke={SUNSET.ink}
						stroke-width="2.5"
					/>
				</g>
				<circle cx="256" cy="146" r="6" fill="#111" />
				<path d="M192 178 V206" stroke={SUNSET.ink} stroke-width="2" />
				<rect
					x="184"
					y="202"
					width="16"
					height="8"
					rx="2"
					fill="#4a4a4a"
					stroke={SUNSET.ink}
					stroke-width="2"
				/>
				<circle cx="192" cy="198" r="5" fill="none" stroke={SUNSET.red} stroke-width="2.5" />
				<g class="tycoon-crank">
					<circle
						cx="286"
						cy="192"
						r="16"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<circle cx="286" cy="192" r="4" fill="#111" />
					<path
						d="M286 176 V208 M270 192 H302 M275 181 L297 203 M297 181 L275 203"
						stroke={SUNSET.ink}
						stroke-width="2"
					/>
				</g>
				<path d="M296 184 L314 152" stroke={SUNSET.ink} stroke-width="2.5" />
			</g>

			<!-- A small pumpjack working in the foreground -->
			<g transform="translate(30 219) scale(0.75)">
				<g class="tycoon-mini">
					<rect
						x="-20"
						y="-5"
						width="44"
						height="6"
						rx="2"
						fill={SUNSET.steel}
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<path
						d="M-4 -5 L6 -30 L14 -5 Z"
						fill={SUNSET.steel}
						stroke={SUNSET.ink}
						stroke-width="3"
						stroke-linejoin="round"
					/>
					<rect
						x="-24"
						y="-34"
						width="50"
						height="6"
						rx="3"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="3"
					/>
					<path
						d="M-24 -34 q-10 2 -10 12 q0 10 10 10 q6 0 7 -6 l-8 -2 q-4 -1 -4 -5 q0 -4 5 -5 z"
						fill={SUNSET.mustard}
						stroke={SUNSET.ink}
						stroke-width="2.5"
						stroke-linejoin="round"
					/>
					<circle cx="6" cy="-30" r="4" fill="#111" />
				</g>
			</g>

			<!-- A pressure gauge by the derrick's foot -->
			<g transform="translate(88 202)">
				<circle r="10" fill="#e8e1bc" stroke={SUNSET.ink} stroke-width="3" />
				<path
					d="M0 4 L-4 -4"
					stroke={SUNSET.red}
					stroke-width="2.5"
					stroke-linecap="round"
					class="tycoon-needle"
				/>
				<circle r="1.8" fill="#111" />
				<path d="M0 10 v5" stroke={SUNSET.ink} stroke-width="3" />
			</g>

			<!-- What a tap leaves behind: a burst, a splash and rising barrels -->
			{#key game.tapCount}
				<g aria-hidden="true">
					<g fill="#1b1b1b" stroke={SUNSET.ink} stroke-width="2" class="tycoon-gush">
						<circle cx="136" cy="28" r="5" />
						<circle cx="126" cy="36" r="3.5" />
						<circle cx="148" cy="34" r="3.5" />
					</g>
					<circle
						cx="136"
						cy="192"
						r="42"
						fill="none"
						stroke={SUNSET.sun}
						stroke-width="4"
						class="tycoon-burst"
					/>
					<g fill="#2a2a2a" stroke={SUNSET.ink} stroke-width="2" class="tycoon-splash">
						<circle cx="118" cy="203" r="3.5" />
						<circle cx="158" cy="200" r="3" />
						<circle cx="134" cy="196" r="4" />
						<circle cx="146" cy="202" r="2.5" />
					</g>
					<g class="tycoon-rise" fill="#3a3a3a" stroke={SUNSET.ink} stroke-width="2">
						<g transform="translate(126 202)">
							<g class="tycoon-rise-barrel">
								<rect x="-6" y="-9" width="12" height="16" rx="3" fill="#4a4a4a" />
								<path d="M-6 -4 h12 M-6 3 h12" stroke={SUNSET.mustard} stroke-width="2" />
								<ellipse cx="0" cy="-9" rx="6" ry="2.5" fill="#777" />
							</g>
						</g>
						<g transform="translate(142 198)">
							<g class="tycoon-rise-barrel tycoon-rise-late">
								<rect x="-6" y="-9" width="12" height="16" rx="3" fill="#4a4a4a" />
								<path d="M-6 -4 h12 M-6 3 h12" stroke={SUNSET.mustard} stroke-width="2" />
								<ellipse cx="0" cy="-9" rx="6" ry="2.5" fill="#777" />
							</g>
						</g>
						<g transform="translate(156 204)">
							<g class="tycoon-rise-barrel tycoon-rise-later">
								<rect x="-5" y="-8" width="10" height="14" rx="3" fill="#4a4a4a" />
								<path d="M-5 -3 h10 M-5 3 h10" stroke={SUNSET.mustard} stroke-width="2" />
								<ellipse cx="0" cy="-8" rx="5" ry="2" fill="#777" />
							</g>
						</g>
					</g>
				</g>
			{/key}

			{#if trouble}
				<rect
					width="360"
					height="230"
					fill={SUNSET.red}
					class="tycoon-trouble"
					aria-hidden="true"
				/>
			{/if}
		</svg>
		<span
			class="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full border-3 border-ink bg-explosion-yellow px-3 py-0.5 font-display text-sm font-bold"
			dir="auto"
		>
			{m.tycoon_tap_hint()}
		</span>
	</button>

	{#each floaters as floater (floater.id)}
		<span
			class="tycoon-floater pointer-events-none absolute z-10 flex items-center gap-1 font-display text-3xl font-bold text-paper [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke]"
			style:left="{floater.x}px"
			style:top="{floater.y}px"
			aria-hidden="true"
		>
			{floater.text}
		</span>
	{/each}
</div>

<style>
	/* Idle life: the beam nods, the crank turns, the flare licks, the sun breathes */
	.tycoon-beam {
		transform-origin: 256px 146px;
		animation: tycoon-nod var(--nod, 1.8s) ease-in-out infinite alternate;
	}

	.tycoon-crank {
		transform-origin: 286px 192px;
		animation: tycoon-spin 2.4s linear infinite;
	}

	.tycoon-mini {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: tycoon-rock 2.8s ease-in-out infinite alternate;
	}

	.tycoon-flare {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: tycoon-flicker 0.38s ease-in-out infinite alternate;
	}

	.tycoon-sun {
		transform-box: fill-box;
		transform-origin: center;
		animation: tycoon-breathe 6s ease-in-out infinite alternate;
	}

	.tycoon-cloud {
		animation: tycoon-drift 26s ease-in-out infinite alternate;
	}

	.tycoon-birds {
		animation: tycoon-birds 9s ease-in-out infinite alternate;
	}

	.tycoon-sail {
		animation: tycoon-sail 18s ease-in-out infinite alternate;
	}

	.tycoon-sail-late {
		animation-delay: -7s;
		animation-duration: 23s;
	}

	.tycoon-twinkle {
		animation: tycoon-twinkle 3.4s ease-in-out infinite;
	}

	.tycoon-beacon {
		animation: tycoon-blink 1.4s steps(1, end) infinite;
	}

	.tycoon-glint {
		animation: tycoon-glint 2.6s ease-in-out infinite alternate;
	}

	.tycoon-steam {
		animation: tycoon-steam 5s ease-in-out infinite alternate;
	}

	.tycoon-needle {
		transform-origin: 88px 202px;
		animation: tycoon-needle 3s ease-in-out infinite alternate;
	}

	.tycoon-trouble {
		opacity: 0.06;
		animation: tycoon-trouble 1.5s ease-in-out infinite alternate;
	}

	/* Tap feedback */
	.tycoon-burst {
		transform-box: fill-box;
		transform-origin: center;
		animation: tycoon-burst 620ms ease-out forwards;
		opacity: 0;
	}

	.tycoon-splash circle {
		animation: tycoon-splash 520ms ease-out forwards;
	}

	.tycoon-gush {
		animation: tycoon-gush 600ms ease-out forwards;
		opacity: 0;
	}

	.tycoon-rise-barrel {
		animation: tycoon-rise 900ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
		opacity: 0;
	}

	.tycoon-rise-late {
		animation-delay: 120ms;
	}

	.tycoon-rise-later {
		animation-delay: 60ms;
		animation-duration: 1000ms;
	}

	.tycoon-floater {
		translate: -50% -50%;
		animation: tycoon-float 800ms ease-out forwards;
	}

	@keyframes tycoon-nod {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}

	@keyframes tycoon-rock {
		from {
			rotate: -1.6deg;
		}
		to {
			rotate: 1.6deg;
		}
	}

	@keyframes tycoon-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes tycoon-flicker {
		from {
			transform: scaleY(0.85) scaleX(0.9);
			opacity: 0.85;
		}
		to {
			transform: scaleY(1.1) scaleX(1.05);
			opacity: 1;
		}
	}

	@keyframes tycoon-breathe {
		from {
			opacity: 0.85;
			transform: scale(0.98);
		}
		to {
			opacity: 1;
			transform: scale(1.03);
		}
	}

	@keyframes tycoon-drift {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(16px);
		}
	}

	@keyframes tycoon-birds {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(12px);
		}
	}

	@keyframes tycoon-sail {
		from {
			transform: translateX(-10px);
		}
		to {
			transform: translateX(10px);
		}
	}

	@keyframes tycoon-twinkle {
		0%,
		100% {
			opacity: 0.2;
		}
		50% {
			opacity: 0.8;
		}
	}

	@keyframes tycoon-blink {
		0%,
		49% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0.35;
		}
	}

	@keyframes tycoon-glint {
		from {
			opacity: 0.25;
			transform: translateX(0);
		}
		to {
			opacity: 0.7;
			transform: translateX(4px);
		}
	}

	@keyframes tycoon-steam {
		from {
			opacity: 0.15;
			transform: translateY(0);
		}
		to {
			opacity: 0.45;
			transform: translateY(-8px);
		}
	}

	@keyframes tycoon-needle {
		from {
			transform: rotate(-24deg);
		}
		to {
			transform: rotate(20deg);
		}
	}

	@keyframes tycoon-trouble {
		from {
			opacity: 0.04;
		}
		to {
			opacity: 0.12;
		}
	}

	@keyframes tycoon-burst {
		0% {
			opacity: 0.9;
			transform: scale(0.25);
		}
		100% {
			opacity: 0;
			transform: scale(1.25);
		}
	}

	@keyframes tycoon-splash {
		0% {
			opacity: 1;
			transform: translateY(0) scale(0.5);
		}
		100% {
			opacity: 0;
			transform: translateY(-26px) scale(1.2);
		}
	}

	@keyframes tycoon-gush {
		0% {
			opacity: 1;
			transform: translateY(8px) scale(0.7);
		}
		100% {
			opacity: 0;
			transform: translateY(-16px) scale(1.1);
		}
	}

	@keyframes tycoon-rise {
		0% {
			opacity: 0;
			transform: translateY(0) scale(0.6);
		}
		15% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-112px) scale(1.05);
		}
	}

	@keyframes tycoon-float {
		0% {
			transform: translateY(0) scale(0.8);
			opacity: 1;
		}
		100% {
			transform: translateY(-64px) scale(1.15);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tycoon-beam,
		.tycoon-crank,
		.tycoon-mini,
		.tycoon-flare,
		.tycoon-sun,
		.tycoon-cloud,
		.tycoon-birds,
		.tycoon-sail,
		.tycoon-twinkle,
		.tycoon-beacon,
		.tycoon-glint,
		.tycoon-steam,
		.tycoon-needle {
			animation: none;
		}

		.tycoon-trouble {
			animation: none;
			opacity: 0.08;
		}

		.tycoon-burst {
			display: none;
		}

		.tycoon-gush,
		.tycoon-rise-barrel {
			animation-duration: 300ms;
		}

		.tycoon-floater {
			animation-duration: 400ms;
		}
	}
</style>
