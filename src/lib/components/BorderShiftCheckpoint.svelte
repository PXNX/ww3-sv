<!--
	The Border Shift night post: a floodlit crossing under a low sky, with a watchtower sweeping
	its beam, a chain-link fence, a lit guard booth, masts throwing cones of light over the road
	and the red-and-white barrier. The convoy vehicle waits with its headlights on, a queue of
	headlights behind it, and the barrier lifts after a convoy is waved through. The radio's
	campaign reddens the horizon and the post's mood flickers the lamps. The whole scene is
	decorative: the vehicle text and the clue lines beside it carry the meaning.
-->
<script lang="ts">
	import { STARTING_REPUTATION } from '#lib/game/bordershift/config.js';
	import type { Hint, Tool } from '#lib/game/bordershift/convoys.js';
	import { moodFor } from '#lib/game/bordershift/visuals.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { BorderShiftGame } from '#lib/stores/bordershiftGame.svelte.js';
	import BorderShiftInspection from './BorderShiftInspection.svelte';
	import BorderShiftVehicle from './BorderShiftVehicle.svelte';

	let {
		game,
		inspection = null,
		reducedMotion = false
	}: {
		game: BorderShiftGame;
		/** The latest close-up, drawn over the sky like something held up under the lamp */
		inspection?: { tool: Tool; hint: Hint } | null;
		reducedMotion?: boolean;
	} = $props();

	const uid = $props.id();
	const INK = '#111111';

	const mood = $derived(moodFor(game.reputation, STARTING_REPUTATION, game.destabilisation));
	const raised = $derived(game.phase !== 'watch' && game.last?.decision === 'pass');
	const refused = $derived(game.phase !== 'watch' && game.last?.decision === 'refuse');

	const stars = Array.from({ length: 24 }, (_, index) => ({
		x: ((index * 97 + 31) % 690) + 14,
		y: 12 + ((index * 53) % 108),
		r: index % 5 === 0 ? 1.7 : 1,
		delay: -(index % 7) * 0.6
	}));

	/** A wavy strand of barbed wire across the fence line */
	function wire(y: number): string {
		let d = `M -6 ${y} q 6 -5 12 0`;
		for (let x = 6; x < 730; x += 12) d += ' t 12 0';
		return d;
	}
</script>

<div
	class="bs-checkpoint relative aspect-[720/260] w-full overflow-hidden rounded-md border-3 border-ink bg-[#101827]"
	class:calm={reducedMotion}
	class:mood-rattled={mood === 'rattled'}
	class:mood-alarm={mood === 'alarm'}
	class:refused
	aria-hidden="true"
>
	<svg viewBox="0 0 720 260" class="absolute inset-0 size-full" focusable="false">
		<defs>
			<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#0a1020" />
				<stop offset="0.55" stop-color="#1a2740" />
				<stop offset="0.78" stop-color="#33425c" />
			</linearGradient>
			<linearGradient id="{uid}-road" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#3a4250" />
				<stop offset="1" stop-color="#20262f" />
			</linearGradient>
			<linearGradient id="{uid}-light" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#f5c83a" stop-opacity="0.55" />
				<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
			</linearGradient>
			<linearGradient id="{uid}-beam" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0" stop-color="#f5c83a" stop-opacity="0.4" />
				<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
			</linearGradient>
			<radialGradient id="{uid}-glow">
				<stop offset="0" stop-color="#f5c83a" stop-opacity="0.5" />
				<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="{uid}-red">
				<stop offset="0" stop-color="#e5484d" stop-opacity="0.55" />
				<stop offset="1" stop-color="#e5484d" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="{uid}-vignette" cx="50%" cy="55%" r="72%">
				<stop offset="60%" stop-color="#050912" stop-opacity="0" />
				<stop offset="100%" stop-color="#050912" stop-opacity="0.45" />
			</radialGradient>
			<pattern id="{uid}-fence" width="14" height="14" patternUnits="userSpaceOnUse">
				<path d="M0 0 L14 14 M14 0 L0 14" stroke="#8ea2b8" stroke-width="1" stroke-opacity="0.45" />
			</pattern>
		</defs>

		<!-- Night sky, moon and stars -->
		<rect width="720" height="200" fill="url(#{uid}-sky)" />
		{#each stars as star, index (index)}
			<circle
				class="bs-star"
				cx={star.x}
				cy={star.y}
				r={star.r}
				fill="#f4efcf"
				opacity="0.7"
				style:animation-delay="{star.delay}s"
			/>
		{/each}
		<circle cx="614" cy="40" r="18" fill="#f4efcf" opacity="0.9" />
		<circle cx="608" cy="35" r="4" fill="#d9d2b8" opacity="0.55" />
		<circle cx="620" cy="46" r="3" fill="#d9d2b8" opacity="0.45" />

		<!-- The radio's campaign reddens the horizon -->
		<ellipse
			cx="580"
			cy="200"
			rx="260"
			ry="110"
			fill="url(#{uid}-red)"
			style:opacity={0.15 + game.destabilisation * 0.7}
		/>

		<!-- Far treeline -->
		<path
			d="M0 200 L0 170 L18 170 L30 152 L42 170 L70 170 L82 148 L94 170 L122 170 L134 156 L146 170 L180 170 L192 150 L204 170 L248 170 L258 158 L270 170 L310 170 L322 148 L334 170 L380 170 L390 160 L402 170 L450 170 L462 152 L474 170 L520 170 L532 158 L544 170 L600 170 L612 150 L624 170 L680 170 L692 156 L704 170 L720 170 L720 200 Z"
			fill="#131c2b"
		/>

		<!-- Watchtower with its sweeping searchlight -->
		<g>
			<path d="M636 200 L644 116 M660 200 L652 116" stroke="#243244" stroke-width="5" />
			<path d="M638 176 h20 M641 152 h14" stroke="#243244" stroke-width="3" />
			<rect x="628" y="88" width="40" height="30" fill="#33445c" stroke={INK} stroke-width="3" />
			<rect x="633" y="93" width="24" height="13" fill="#f5c83a" opacity="0.7" />
			<path d="M624 88 L648 74 L672 88 Z" fill="#26364a" stroke={INK} stroke-width="3" />
			<path d="M648 74 V58 M648 58 l7 -5" stroke={INK} stroke-width="2" fill="none" />
		</g>
		<g transform="translate(648 100)">
			<g class="bs-search">
				<path d="M0 0 L-260 -46 L-260 54 Z" fill="url(#{uid}-beam)" opacity="0.55" />
			</g>
			<circle r="5" fill="#f5c83a" stroke={INK} stroke-width="2" />
		</g>

		<!-- Chain-link fence with barbed wire on top -->
		<rect x="0" y="150" width="720" height="46" fill="url(#{uid}-fence)" opacity="0.5" />
		{#each Array.from({ length: 16 }, (_, index) => index) as post (post)}
			<rect
				x={post * 48}
				y="146"
				width="4"
				height="50"
				fill="#2c3a4c"
				stroke={INK}
				stroke-width="1"
			/>
		{/each}
		<path d={wire(144)} fill="none" stroke="#5a6f86" stroke-width="1.4" opacity="0.8" />
		<path d={wire(149)} fill="none" stroke="#5a6f86" stroke-width="1.2" opacity="0.6" />

		<!-- Guard booth, warm window facing the queue -->
		<g>
			<ellipse cx="565" cy="170" rx="36" ry="22" fill="url(#{uid}-glow)" opacity="0.5" />
			<rect x="536" y="146" width="80" height="52" fill="#3d4f5e" stroke={INK} stroke-width="3" />
			<rect
				x="530"
				y="138"
				width="92"
				height="11"
				rx="2"
				fill="#2c3a4a"
				stroke={INK}
				stroke-width="3"
			/>
			<rect
				x="544"
				y="156"
				width="34"
				height="24"
				fill="#f5c83a"
				opacity="0.85"
				stroke={INK}
				stroke-width="2"
			/>
			<path d="M544 168 h34 M561 156 v24" stroke={INK} stroke-width="1.5" opacity="0.5" />
			<rect x="588" y="160" width="14" height="38" fill="#2b3846" stroke={INK} stroke-width="2" />
			<circle cx="592" cy="180" r="1.6" fill="#f5c83a" />
			<path d="M598 138 V124 M598 124 l8 -5" stroke={INK} stroke-width="2" fill="none" />
		</g>

		<!-- Floodlight masts -->
		<g>
			<rect x="366" y="88" width="7" height="110" fill="#2b3846" stroke={INK} stroke-width="2" />
			<rect
				x="350"
				y="80"
				width="40"
				height="9"
				rx="2"
				fill="#39485a"
				stroke={INK}
				stroke-width="2"
			/>
			<g class="bs-flood">
				<rect
					x="352"
					y="73"
					width="13"
					height="8"
					rx="1"
					fill="#f5c83a"
					stroke={INK}
					stroke-width="1.5"
				/>
				<rect
					x="374"
					y="73"
					width="13"
					height="8"
					rx="1"
					fill="#f5c83a"
					stroke={INK}
					stroke-width="1.5"
				/>
			</g>
		</g>
		<g>
			<rect x="138" y="106" width="6" height="92" fill="#2b3846" stroke={INK} stroke-width="2" />
			<rect
				x="124"
				y="98"
				width="34"
				height="8"
				rx="2"
				fill="#39485a"
				stroke={INK}
				stroke-width="2"
			/>
			<g class="bs-flood">
				<rect
					x="126"
					y="92"
					width="11"
					height="7"
					rx="1"
					fill="#f5c83a"
					stroke={INK}
					stroke-width="1.5"
				/>
				<rect
					x="145"
					y="92"
					width="11"
					height="7"
					rx="1"
					fill="#f5c83a"
					stroke={INK}
					stroke-width="1.5"
				/>
			</g>
		</g>

		<!-- Road -->
		<rect x="0" y="196" width="720" height="64" fill="url(#{uid}-road)" />
		<path d="M0 196 H720" stroke={INK} stroke-width="3" />
		<path
			d="M0 205 H720"
			stroke="#cbd5e1"
			stroke-width="2"
			stroke-dasharray="18 14"
			opacity="0.28"
		/>
		<path
			d="M0 233 H720"
			stroke="#f5c83a"
			stroke-width="3"
			stroke-dasharray="26 18"
			opacity="0.65"
		/>
		<g fill="#d7dde6" opacity="0.35">
			{#each Array.from({ length: 6 }, (_, index) => index) as stripe (stripe)}
				<rect x={430 + stripe * 16} y="198" width="8" height="54" />
			{/each}
		</g>
		<ellipse cx="300" cy="246" rx="44" ry="5" fill="#f5c83a" opacity="0.14" />
		<ellipse cx="560" cy="228" rx="28" ry="4" fill="#e5484d" opacity="0.16" />
		<ellipse cx="150" cy="238" rx="30" ry="4" fill="#f5c83a" opacity="0.1" />

		<!-- Light cones falling on the road -->
		<path d="M358 82 L280 252 L440 252 Z" fill="url(#{uid}-light)" opacity="0.45" />
		<path d="M380 82 L310 252 L470 252 Z" fill="url(#{uid}-light)" opacity="0.28" />
		<path d="M132 100 L70 252 L200 252 Z" fill="url(#{uid}-light)" opacity="0.28" />

		<!-- The convoy's headlights reaching for the barrier -->
		<path d="M248 210 L404 198 L404 238 Z" fill="url(#{uid}-beam)" opacity="0.45" />

		<!-- Barrier, red and white -->
		<g>
			<rect
				x="398"
				y="204"
				width="9"
				height="44"
				rx="1"
				fill="#39485a"
				stroke={INK}
				stroke-width="2"
			/>
			<rect
				x="514"
				y="208"
				width="12"
				height="34"
				rx="2"
				fill="#39485a"
				stroke={INK}
				stroke-width="2.5"
			/>
			<circle
				class="bs-beacon"
				cx="520"
				cy="202"
				r="5.5"
				fill="#e5484d"
				stroke={INK}
				stroke-width="2"
			/>
			<g class="bs-arm" class:raised>
				<rect
					x="404"
					y="213"
					width="112"
					height="10"
					fill="#f2ecda"
					stroke={INK}
					stroke-width="2.5"
				/>
				<rect x="410" y="213" width="18" height="10" fill="#e5484d" />
				<rect x="446" y="213" width="18" height="10" fill="#e5484d" />
				<rect x="482" y="213" width="18" height="10" fill="#e5484d" />
			</g>
		</g>

		<!-- The queue behind the convoy -->
		<g fill="#f5c83a">
			<circle cx="14" cy="236" r="3" opacity="0.8" />
			<circle cx="34" cy="236" r="3" opacity="0.8" />
			<circle cx="8" cy="245" r="2.5" opacity="0.45" />
			<circle cx="26" cy="245" r="2.5" opacity="0.45" />
			<circle cx="46" cy="245" r="2" opacity="0.3" />
		</g>

		<!-- Low fog and the dark edges -->
		<ellipse class="bs-fog" cx="360" cy="200" rx="210" ry="14" fill="#c7d2e0" opacity="0.06" />
		<rect width="720" height="260" fill="url(#{uid}-vignette)" />
	</svg>

	{#key game.convoyNumber}
		<div class="bs-roll-in absolute bottom-[9%] left-[11%] w-[30%]">
			<BorderShiftVehicle kind={game.vehicle} />
		</div>
	{/key}

	{#if inspection}
		{#key `${inspection.tool}-${inspection.hint}`}
			<div class="bs-inspect-in absolute top-[5%] right-[4%] w-[44%] max-w-60">
				<div class="-rotate-2">
					<BorderShiftInspection tool={inspection.tool} hint={inspection.hint} {reducedMotion} />
				</div>
			</div>
		{/key}
	{/if}

	<p
		dir="auto"
		class="absolute top-2 left-2 max-w-[52%] rounded-sm border border-ink bg-ink/60 px-1.5 py-0.5 font-display text-[10px] leading-tight font-bold text-paper sm:text-xs"
	>
		{m.bordershift_scene_label()}
	</p>

	{#if mood === 'alarm'}
		<div class="bs-alarm pointer-events-none absolute inset-0 bg-tie-red/15"></div>
	{/if}
</div>

<style>
	.bs-star {
		animation: bs-twinkle 4.5s ease-in-out infinite;
	}

	.bs-search {
		transform-box: fill-box;
		transform-origin: 100% 50%;
		animation: bs-sweep 15s ease-in-out infinite alternate;
	}

	.bs-fog {
		animation: bs-fog 9s ease-in-out infinite alternate;
	}

	.bs-arm {
		transform-box: fill-box;
		transform-origin: 100% 50%;
		transition: transform 320ms ease-out;
	}

	.bs-arm.raised {
		transform: rotate(-30deg);
	}

	.bs-beacon {
		animation: bs-beacon 1.4s steps(2, jump-none) infinite;
	}

	.refused .bs-beacon {
		animation-duration: 0.55s;
	}

	.bs-flood {
		animation: bs-flicker 7s linear infinite;
	}

	.mood-rattled .bs-flood {
		animation-duration: 2.6s;
	}

	.bs-alarm {
		animation: bs-alarm 1.6s ease-in-out infinite;
	}

	.bs-inspect-in {
		animation: bs-inspect-in 280ms ease-out;
	}

	.bs-roll-in {
		animation: bs-roll-in 380ms cubic-bezier(0.2, 0.8, 0.3, 1);
	}

	@keyframes bs-twinkle {
		0%,
		100% {
			opacity: 0.75;
		}
		50% {
			opacity: 0.25;
		}
	}

	@keyframes bs-sweep {
		from {
			transform: rotate(-14deg);
		}
		to {
			transform: rotate(12deg);
		}
	}

	@keyframes bs-fog {
		from {
			transform: translateX(-18px);
		}
		to {
			transform: translateX(18px);
		}
	}

	@keyframes bs-beacon {
		50% {
			opacity: 0.15;
		}
	}

	@keyframes bs-flicker {
		0%,
		100% {
			opacity: 1;
		}
		42% {
			opacity: 1;
		}
		44% {
			opacity: 0.35;
		}
		46% {
			opacity: 1;
		}
		70% {
			opacity: 0.9;
		}
		72% {
			opacity: 0.3;
		}
		74% {
			opacity: 1;
		}
	}

	@keyframes bs-alarm {
		0%,
		100% {
			opacity: 0.15;
		}
		50% {
			opacity: 0.5;
		}
	}

	@keyframes bs-inspect-in {
		from {
			opacity: 0;
			transform: translateY(-10px) scale(0.94);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@keyframes bs-roll-in {
		from {
			opacity: 0.2;
			transform: translateX(-16%);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	.calm .bs-star,
	.calm .bs-search,
	.calm .bs-fog,
	.calm .bs-beacon,
	.calm .bs-flood,
	.calm .bs-alarm,
	.calm .bs-inspect-in,
	.calm .bs-roll-in {
		animation: none;
	}

	.calm .bs-arm {
		transition: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.bs-star,
		.bs-search,
		.bs-fog,
		.bs-beacon,
		.bs-flood,
		.bs-alarm,
		.bs-inspect-in,
		.bs-roll-in {
			animation: none;
		}

		.bs-arm {
			transition: none;
		}
	}
</style>
