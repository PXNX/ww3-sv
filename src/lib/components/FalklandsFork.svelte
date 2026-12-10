<!--
	The campaign fork: one chart, two ways to end the run. The war branch runs to the islands with
	the task force and the other fleet on it; the talks branch runs to a negotiation table with a
	pip per day of talks. The war branch carries three stars, the talks branch two - the deal wins
	later and scores lower, which is the joke. Purely decorative: every number here is also in the
	HUD and on the action buttons, so it is hidden from screen readers.
-->
<script lang="ts">
	import { DIPLOMACY_TARGET, DISTANCE } from '#lib/game/falklands/config.js';
	import type { FalklandsGame } from '#lib/stores/falklandsGame.svelte.js';

	let { game }: { game: FalklandsGame } = $props();

	const warX = $derived(52 + (game.playerAt / DISTANCE) * 200);
	const enemyX = $derived(52 + (game.enemyAt / DISTANCE) * 200);
	const pips = $derived(Array.from({ length: DIPLOMACY_TARGET }, (_, index) => index < game.talks));
</script>

<div
	class="rounded-md border-2 border-ink bg-[#cfe4ec] px-1.5 py-1 shadow-[2px_2px_0_var(--color-ink)]"
>
	<svg viewBox="0 0 340 48" class="block h-auto w-full" aria-hidden="true" focusable="false">
		<defs>
			<pattern id="falklands-fork-dots" width="9" height="9" patternUnits="userSpaceOnUse">
				<circle cx="1" cy="1" r="0.6" fill="#111111" fill-opacity="0.12" />
			</pattern>
			<symbol id="falklands-fork-star" viewBox="-3 -3 6 6">
				<path
					d="M0-3l.9 2.1 2.1.2-1.7 1.3.6 2.2L0 1.5-1.9 2.8l.6-2.2L-1.7-.7l2.1-.2z"
					fill="#ddb93c"
					stroke="#111111"
					stroke-width="0.5"
				/>
			</symbol>
		</defs>
		<rect width="340" height="48" fill="url(#falklands-fork-dots)" />

		<!-- The war branch: out to the islands -->
		<path
			d="M 14 24 C 30 24 32 10 50 10 L 268 10"
			fill="none"
			stroke="#111111"
			stroke-width="4.5"
			stroke-linecap="round"
		/>
		<path
			d="M 14 24 C 30 24 32 10 50 10 L 268 10"
			fill="none"
			stroke="#2f5d8a"
			stroke-width="2.2"
			stroke-linecap="round"
		/>
		{#if warX > 52}
			<path
				d="M 50 10 L {warX} 10"
				fill="none"
				stroke="#7fb2d8"
				stroke-width="2.2"
				stroke-linecap="round"
			/>
		{/if}
		<!-- The other fleet, ahead or behind -->
		<g transform="translate({enemyX} 5)">
			<path
				d="M -5 0 L 0 -4.5 L 5 0 L 0 4.5 Z"
				fill="#a34a3a"
				stroke="#111111"
				stroke-width="1.2"
			/>
		</g>
		<!-- The task force -->
		<g transform="translate({warX} 16)">
			<circle r="5.5" fill="#2f5d8a" stroke="#111111" stroke-width="1.4" />
			<path
				d="M -3 1 L 2 1 L 4 0 L 2 -1.6 L -3 -1.6 Z"
				fill="#f4f1de"
				stroke="#111111"
				stroke-width="0.7"
			/>
		</g>
		<!-- The islands at the end -->
		<g transform="translate(281 12)">
			<path
				d="M -12 2 L -8 -4 L -3 -2 L -1 -7 L 4 -4 L 10 -3 L 12 2 L 5 4 L -2 3 Z"
				fill="#7f9a5e"
				stroke="#111111"
				stroke-width="1.4"
			/>
			<path d="M 2 -2 L 2 -11" stroke="#111111" stroke-width="1.2" />
			<path d="M 2 -11 L 8 -9.5 L 2 -8 Z" fill="#2f5d8a" stroke="#111111" stroke-width="0.8" />
		</g>
		<!-- Three stars for a military win -->
		<g transform="translate(294 3)">
			<rect width="38" height="12" rx="4" fill="#f4f1de" stroke="#111111" stroke-width="1.3" />
			<use href="#falklands-fork-star" x="3" y="2.5" width="7" height="7" />
			<use href="#falklands-fork-star" x="15.5" y="2.5" width="7" height="7" />
			<use href="#falklands-fork-star" x="28" y="2.5" width="7" height="7" />
		</g>

		<!-- The talks branch: to the table -->
		<path
			d="M 14 24 C 30 24 32 38 50 38 L 246 38"
			fill="none"
			stroke="#111111"
			stroke-width="4.5"
			stroke-linecap="round"
		/>
		<path
			d="M 14 24 C 30 24 32 38 50 38 L 246 38"
			fill="none"
			stroke="#b8912a"
			stroke-width="2.2"
			stroke-linecap="round"
			stroke-dasharray="3 5"
		/>
		<!-- One pip per round of talks -->
		{#each pips as taken, index (index)}
			<circle
				cx={64 + index * 22}
				cy="38"
				r="3.1"
				fill={taken ? '#ddb93c' : '#f4f1de'}
				stroke="#111111"
				stroke-width="1.1"
			/>
		{/each}
		<!-- An hourglass: talks are the slow way -->
		<g transform="translate(220 38)" stroke="#111111" stroke-width="1.2" fill="#f4f1de">
			<path d="M -4 -7 L 4 -7 L 0 0 L 4 7 L -4 7 L 0 0 Z" />
			<path d="M -2.8 6 L 0 2.5 L 2.8 6 Z" fill="#ddb93c" stroke="none" />
		</g>
		<!-- The negotiation table -->
		<g transform="translate(262 38)">
			{#if game.dealReady}
				<ellipse
					class="fork-glow"
					cx="0"
					cy="0"
					rx="22"
					ry="12"
					fill="#f5c83a"
					fill-opacity="0.45"
				/>
			{/if}
			<rect
				x="-4"
				y="-12"
				width="8"
				height="5"
				rx="2.5"
				fill="#2f5d8a"
				stroke="#111111"
				stroke-width="1"
			/>
			<path
				d="M -9 3 L -11 7 M 9 3 L 11 7"
				stroke="#111111"
				stroke-width="1.5"
				stroke-linecap="round"
			/>
			<ellipse cx="0" cy="0" rx="14" ry="4.6" fill="#c79a56" stroke="#111111" stroke-width="1.5" />
			<rect
				x="-6.5"
				y="-4.2"
				width="7"
				height="4.6"
				fill="#f4f1de"
				stroke="#111111"
				stroke-width="0.8"
				transform="rotate(-9)"
			/>
			<rect
				x="1"
				y="-4.6"
				width="7"
				height="4.6"
				fill="#f4f1de"
				stroke="#111111"
				stroke-width="0.8"
				transform="rotate(7)"
			/>
			<rect
				x="-21"
				y="-3"
				width="5"
				height="6"
				rx="2"
				fill="#2f5d8a"
				stroke="#111111"
				stroke-width="1"
			/>
			<rect
				x="16"
				y="-3"
				width="5"
				height="6"
				rx="2"
				fill="#2f5d8a"
				stroke="#111111"
				stroke-width="1"
			/>
		</g>
		<!-- Two stars at most for the deal -->
		<g transform="translate(292 31)">
			<rect width="27" height="12" rx="4" fill="#f4f1de" stroke="#111111" stroke-width="1.3" />
			<use href="#falklands-fork-star" x="3.5" y="2.5" width="7" height="7" />
			<use href="#falklands-fork-star" x="16" y="2.5" width="7" height="7" />
		</g>

		<!-- The fork itself -->
		<circle cx="14" cy="24" r="6" fill="#f4f1de" stroke="#111111" stroke-width="2" />
		<circle cx="14" cy="24" r="2.2" fill="#e5484d" />
	</svg>
</div>

<style>
	.fork-glow {
		transform-box: fill-box;
		transform-origin: center;
		animation: fork-breathe 2.4s ease-in-out infinite;
	}

	@keyframes fork-breathe {
		50% {
			opacity: 0.35;
			transform: scale(1.12);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fork-glow {
			animation: none;
		}
	}
</style>
