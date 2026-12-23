<!--
	What lives in the room besides the cats, drawn into the Purr Pentagram board: the turning ring of
	runes on the rug, moonlight with drifting dust, the marks that say where an omen can be answered,
	the wisps on their way to a candle, the brush in the player's hand and the points that rise from
	where they were earned. `layer` splits it into what lies under the cats and what is above them.
-->
<script lang="ts">
	import { WISP_TRAVEL_MS } from '#lib/game/purrpentagram/config.js';
	import { candlePosition } from '#lib/game/purrpentagram/geometry.js';
	import { brushing } from '#lib/game/purrpentagram/grooming.js';
	import { wardPlace, wispPosition } from '#lib/game/purrpentagram/wards.js';
	import { POPUP_MS, type PurrPentagramGame } from '#lib/stores/purrPentagramGame.svelte.js';

	let {
		game,
		layer,
		clock,
		glow = 0,
		calm
	}: {
		game: PurrPentagramGame;
		layer: 'floor' | 'air';
		/** The ritual's own clock, so everything holds still while paused */
		clock: number;
		/** How lively the circle is (0 to 1) */
		glow?: number;
		calm: boolean;
	} = $props();

	const ritual = $derived(game.state);
	const RUNES = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'];
	const MOTES = Array.from({ length: 9 }, (_, i) => ({
		x: 70 + ((i * 47) % 210),
		y: 200 + ((i * 83) % 260),
		speed: 0.00016 + (i % 4) * 0.00005,
		r: 1.6 + (i % 3)
	}));

	const ward = $derived(ritual.omen ? wardPlace(ritual.omen.kind) : null);
	const pulse = $derived(calm ? 0.5 : 0.5 + 0.5 * Math.sin(clock / 110));
	const brush = $derived.by(() => {
		if (game.petting === null || !game.hand) return null;
		const working = brushing(ritual.cats[game.petting].grooming);
		const tilt = calm || !working ? 0 : Math.sin(clock / 60) * 9;
		return { ...game.hand, tilt, working };
	});
</script>

{#if layer === 'floor'}
	<!-- Moonlight from the window, with dust in it -->
	<polygon points="40,190 180,190 420,560 150,620" fill="#bcd4ff" opacity="0.05" />
	{#if !calm}
		{#each MOTES as mote, i (i)}
			{@const t = (clock * mote.speed + i / MOTES.length) % 1}
			<circle
				cx={mote.x + Math.sin(clock / 1700 + i) * 22}
				cy={mote.y + 120 * t}
				r={mote.r}
				fill="#dfeaff"
				opacity={0.45 * Math.sin(t * Math.PI)}
			/>
		{/each}
	{/if}
	<!-- The runes turn slowly, and brighter with every cat that joins in -->
	<g
		transform="rotate({calm ? 0 : (clock / 260) % 360} 500 510)"
		fill="#d9a8ff"
		opacity={0.14 + 0.5 * Math.min(1, glow)}
		font-size="30"
		text-anchor="middle"
		aria-hidden="true"
	>
		{#each RUNES as rune, i (i)}
			<text x="500" y="318" transform="rotate({(i * 360) / RUNES.length} 500 510)">{rune}</text>
		{/each}
		<circle cx="500" cy="510" r="222" fill="none" stroke="#d9a8ff" stroke-width="2" />
		<circle
			cx="500"
			cy="510"
			r="180"
			fill="none"
			stroke="#d9a8ff"
			stroke-width="2"
			stroke-dasharray="3 9"
		/>
	</g>
	<!-- Which night it is, on the floor in the middle -->
	{#if game.night > 1}
		<text
			x="500"
			y="535"
			text-anchor="middle"
			font-size="72"
			fill="#d9a8ff"
			opacity="0.22"
			style:font-family="var(--font-riddle)">{game.night}</text
		>
	{/if}
{:else}
	<!-- An omen that can be kept out: tap here -->
	{#if ward}
		<g transform="translate({ward.x} {ward.y})" aria-hidden="true">
			<circle r={96 + 10 * pulse} fill="rgb(255 212 94 / 0.14)" stroke="#ffd45e" stroke-width="7" />
			<circle
				r={70 - 14 * pulse}
				fill="none"
				stroke="#ffd45e"
				stroke-width="4"
				stroke-dasharray="12 10"
			/>
			<!-- A pointing hand -->
			<g transform="translate({14 + 8 * pulse} {20 + 8 * pulse}) scale(1.7)">
				<path
					d="M-4 -18 q4 -4 8 0 V-2 l12 3 q5 1 4 7 l-2 12 q-1 4 -5 4 H0 q-4 0 -6 -4 l-7 -11 q1 -5 6 -2 l3 3 z"
					fill="#fff7e0"
					stroke="#1b0c2b"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
			</g>
		</g>
	{/if}

	<!-- Wisps on their way to a candle -->
	{#each ritual.wisps as wisp (wisp.id)}
		{@const at = wispPosition(wisp)}
		{@const target = candlePosition(wisp.candle)}
		{@const near = wisp.ageMs / WISP_TRAVEL_MS}
		<line
			x1={at.x}
			y1={at.y}
			x2={target.x}
			y2={target.y}
			stroke="#8ff0ff"
			stroke-width="3"
			stroke-dasharray="4 14"
			opacity={0.2 + 0.4 * near}
		/>
		<circle
			cx={target.x}
			cy={target.y}
			r={62 - 26 * near}
			fill="none"
			stroke="#8ff0ff"
			stroke-width="4"
			opacity={0.3 + 0.5 * near}
		/>
		<g transform="translate({at.x} {at.y})" class="wisp" aria-hidden="true">
			<circle r={44 + 4 * pulse} fill="#8ff0ff" opacity="0.16" />
			<path
				d="M0 -34 C22 -34 28 -14 26 4 C25 20 30 28 24 34 C18 38 14 28 8 32 C3 36 -3 36 -8 32 C-14 28 -18 38 -24 34 C-30 28 -25 20 -26 4 C-28 -14 -22 -34 0 -34 Z"
				fill="#d6fbff"
				stroke="#2a7f98"
				stroke-width="4"
				transform="skewX({calm ? 0 : Math.sin(clock / 160 + wisp.id) * 9})"
			/>
			<ellipse cx="-9" cy="-8" rx="4.5" ry="7" fill="#123b4a" />
			<ellipse cx="9" cy="-8" rx="4.5" ry="7" fill="#123b4a" />
			<path d="M-6 8 q6 7 12 0 z" fill="#123b4a" />
		</g>
	{/each}

	<!-- The brush follows the hand -->
	{#if brush}
		<g
			transform="translate({brush.x} {brush.y - 8}) rotate({-38 + brush.tilt})"
			opacity={brush.working ? 1 : 0.75}
			pointer-events="none"
			aria-hidden="true"
		>
			<path
				d="M-24 6 v11 M-16 6 v13 M-8 6 v13 M0 6 v13 M8 6 v13 M16 6 v13 M24 6 v11"
				stroke="#f3ead2"
				stroke-width="3.5"
				stroke-linecap="round"
			/>
			<rect
				x="-30"
				y="-9"
				width="60"
				height="17"
				rx="8"
				fill="#b9772f"
				stroke="#3b2110"
				stroke-width="3.5"
			/>
			<rect
				x="26"
				y="-6"
				width="52"
				height="11"
				rx="5.5"
				fill="#d59043"
				stroke="#3b2110"
				stroke-width="3.5"
			/>
		</g>
	{/if}

	{#each game.popups as popup (popup.id)}
		{@const t = 1 - popup.life / POPUP_MS}
		<text
			x={Math.min(930, Math.max(70, popup.x))}
			y={popup.y - 30 - (calm ? 40 : 90 * (1 - (1 - t) ** 2))}
			text-anchor="middle"
			font-size={38 + (t < 0.15 && !calm ? 14 * (1 - t / 0.15) : 0)}
			font-weight="800"
			fill="#ffe27a"
			stroke="#1b0c2b"
			stroke-width="8"
			stroke-linejoin="round"
			paint-order="stroke"
			opacity={Math.min(1, (1 - t) * 2.5)}
			pointer-events="none">{popup.text}</text
		>
	{/each}
{/if}
