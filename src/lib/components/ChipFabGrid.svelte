<!--
	Stage B board: the 4x4 grid of memory modules with swipe input. Modules are keyed by id and
	positioned with transforms, so they slide with a CSS transition; merged modules pop, glow and
	the absorbed one shrinks into its partner. The board is a memory test bay: sockets with pins,
	circuit traces under the tiles and a slow inspection scanline. It always stays left-to-right,
	also in Persian and Arabic, so swipe directions match what the player sees.
-->
<script lang="ts">
	import { GRID_SIZE, moduleLabel } from '#lib/game/chipfab/ram.js';
	import type { Direction } from '#lib/game/merge/mergeBoard.js';
	import { tierStyle, tokenColor } from '#lib/game/merge/tierStyle.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { ChipFabGame } from '#lib/stores/chipfabGame.svelte.js';
	import ChipFabModule from './ChipFabModule.svelte';

	let { game }: { game: ChipFabGame } = $props();

	/** Minimum finger travel in pixels before a touch counts as a swipe */
	const SWIPE_THRESHOLD = 24;

	interface Placed {
		id: number;
		tier: number;
		row: number;
		col: number;
		leaving: boolean;
		/** A module was merged into this cell, so it gets the ring and the glow */
		merged: boolean;
	}

	// One keyed list sorted by id: a merged-away module keeps its element and slides onto its partner
	const placed = $derived.by(() => {
		const mergeSites = new Set(game.leaving.map((item) => `${item.row}-${item.col}`));
		const tiles: Placed[] = game.leaving.map((item) => ({
			id: item.tile.id,
			tier: item.tile.tier,
			row: item.row,
			col: item.col,
			leaving: true,
			merged: false
		}));
		game.board.forEach((row, rowIndex) =>
			row.forEach((cell, col) => {
				if (cell)
					tiles.push({
						id: cell.id,
						tier: cell.tier,
						row: rowIndex,
						col,
						leaving: false,
						merged: mergeSites.has(`${rowIndex}-${col}`)
					});
			})
		);
		return tiles.sort((a, b) => a.id - b.id);
	});

	/** Bigger modules sit in a stronger halo, so a fresh 64 GB chip reads at a glance */
	function glowFor(tier: number): string {
		const base = '2px 2px 0 var(--color-ink)';
		if (tier < 3) return base;
		const strength = Math.min(16, 4 + tier * 1.8);
		return `${base}, 0 0 ${strength}px ${Math.round(strength / 3)}px rgb(245 200 58 / 0.7)`;
	}

	/** Via holes where the board traces turn, drawn under the sockets */
	const vias: readonly [number, number][] = [
		[24, 30],
		[76, 34],
		[30, 70],
		[70, 78],
		[44, 84],
		[56, 82],
		[50, 12]
	];

	let start: { x: number; y: number; id: number } | null = null;

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary || game.status !== 'playing') return;
		start = { x: event.clientX, y: event.clientY, id: event.pointerId };
	}

	function onPointerUp(event: PointerEvent) {
		if (!start || event.pointerId !== start.id) return;
		const dx = event.clientX - start.x;
		const dy = event.clientY - start.y;
		start = null;
		if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;
		const direction: Direction =
			Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
		game.move(direction);
	}
</script>

<svelte:window onpointerup={onPointerUp} onpointercancel={() => (start = null)} />

<div
	dir="ltr"
	class="absolute inset-0 flex items-center justify-center overflow-hidden bg-khaki p-[3%]"
	role="group"
	aria-label={m.chipfab_playfield_label_merge()}
	onpointerdown={onPointerDown}
>
	<!-- The test bay behind the board: a cool glow and a few drifting motes -->
	<div class="testbay pointer-events-none absolute inset-0" aria-hidden="true"></div>

	<div
		class="board-frame relative aspect-square w-full rounded-[14px_8px_16px_10px] border-3 border-ink bg-flag-blue/40 p-[1.5%]"
	>
		<span class="bolt top-0.5 left-0.5" aria-hidden="true"></span>
		<span class="bolt top-0.5 right-0.5" aria-hidden="true"></span>
		<span class="bolt bottom-0.5 left-0.5" aria-hidden="true"></span>
		<span class="bolt right-0.5 bottom-0.5" aria-hidden="true"></span>

		<div class="relative size-full">
			<!-- Circuit traces running under the sockets -->
			<svg
				class="pointer-events-none absolute inset-0 size-full opacity-45"
				viewBox="0 0 100 100"
				preserveAspectRatio="none"
				aria-hidden="true"
				focusable="false"
			>
				<g fill="none" stroke="#4fa8d8" stroke-width="0.7" stroke-linecap="round">
					<path d="M8 4 V 18 H 24 V 30" />
					<path d="M92 10 V 26 H 76 V 34" />
					<path d="M4 52 H 16 V 70 H 30" />
					<path d="M96 58 H 84 V 78 H 70" />
					<path d="M20 96 V 84 H 44" />
					<path d="M80 96 V 82 H 56" />
					<path d="M50 2 V 12" />
					<path d="M2 34 H 12" />
					<path d="M88 44 H 98" />
				</g>
				<g fill="#4fa8d8">
					{#each vias as [x, y] (x + '-' + y)}
						<circle {x} {y} r="1.1" />
					{/each}
				</g>
			</svg>

			{#each { length: GRID_SIZE * GRID_SIZE }, index (index)}
				<div
					class="absolute p-[1.5%]"
					style:width="{100 / GRID_SIZE}%"
					style:height="{100 / GRID_SIZE}%"
					style:left="{(index % GRID_SIZE) * (100 / GRID_SIZE)}%"
					style:top="{Math.floor(index / GRID_SIZE) * (100 / GRID_SIZE)}%"
					aria-hidden="true"
				>
					<div class="socket size-full rounded-[8px_5px_8px_6px] border-2 border-ink/40"></div>
				</div>
			{/each}

			{#each placed as item (item.id)}
				<div
					class="tile absolute p-[1.5%]"
					class:leaving={item.leaving}
					style:width="{100 / GRID_SIZE}%"
					style:height="{100 / GRID_SIZE}%"
					style:transform="translate({item.col * 100}%, {item.row * 100}%)"
				>
					{#key item.tier}
						<div
							class="module-tile relative flex size-full flex-col items-center justify-center rounded-[10px_6px_9px_7px] border-3 border-ink"
							class:pop-in={!item.leaving}
							class:absorbed={item.leaving}
							class:merged={item.merged && !item.leaving}
							style:background={tokenColor(tierStyle(item.tier).tile)}
							style:box-shadow={glowFor(item.tier)}
							role="img"
							aria-label={m.chipfab_module_label({ size: moduleLabel(item.tier) })}
						>
							{#if item.tier >= 3}
								<span class="tile-glow" aria-hidden="true"></span>
							{/if}
							{#if item.merged && !item.leaving}
								<span class="merge-ring" aria-hidden="true"></span>
							{/if}
							<ChipFabModule tier={item.tier} class="relative w-4/5" />
							<span
								class="module-label relative -mt-0.5 font-display text-sm leading-none font-bold sm:text-base"
								aria-hidden="true"
							>
								{moduleLabel(item.tier)}
							</span>
						</div>
					{/key}
				</div>
			{/each}

			<!-- A slow inspection scanline over the whole board -->
			<div class="scan pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
				<span class="scanline"></span>
			</div>
		</div>
	</div>
</div>

<style>
	.testbay {
		background:
			radial-gradient(ellipse at 50% 0%, rgb(79 168 216 / 0.3), transparent 60%),
			radial-gradient(ellipse at 50% 100%, rgb(17 17 17 / 0.22), transparent 62%),
			repeating-linear-gradient(90deg, rgb(17 17 17 / 0.05) 0 1px, transparent 1px 9px),
			repeating-linear-gradient(0deg, rgb(17 17 17 / 0.05) 0 1px, transparent 1px 9px);
	}

	.board-frame {
		box-shadow:
			inset 0 0 0 5px rgb(17 17 17 / 0.14),
			inset 0 0 34px rgb(79 168 216 / 0.35),
			0 0 0 2px rgb(255 255 255 / 0.08);
	}

	.bolt {
		position: absolute;
		z-index: 2;
		width: 0.4rem;
		height: 0.4rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-mustard);
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.5);
	}

	.socket {
		position: relative;
		background:
			linear-gradient(180deg, rgb(17 17 17 / 0.24), rgb(17 17 17 / 0.06)), var(--color-paper);
		box-shadow:
			inset 0 2px 4px rgb(17 17 17 / 0.32),
			inset 0 -1px 0 rgb(255 255 255 / 0.45);
	}

	.socket::before,
	.socket::after {
		content: '';
		position: absolute;
		right: 12%;
		left: 12%;
		height: 3px;
		background: repeating-linear-gradient(90deg, var(--color-mustard) 0 2px, transparent 2px 6px);
		opacity: 0.65;
	}

	.socket::before {
		top: 2px;
	}

	.socket::after {
		bottom: 2px;
	}

	.tile {
		top: 0;
		left: 0;
		z-index: 1;
		transition: transform 130ms ease-out;
	}

	.tile.leaving {
		z-index: 0;
	}

	/* A hair of depth under every module, so a full board does not read as one flat sheet */
	.tile > * {
		filter: drop-shadow(0 1px 0 rgb(17 17 17 / 0.22));
	}

	.module-tile.merged {
		animation: merged-pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.tile-glow {
		position: absolute;
		inset: -12%;
		border-radius: 12px;
		background: radial-gradient(circle, rgb(245 200 58 / 0.55), transparent 70%);
		pointer-events: none;
	}

	.merge-ring {
		position: absolute;
		inset: 10%;
		border: 3px solid var(--color-explosion-yellow);
		border-radius: 999px;
		pointer-events: none;
		animation: merge-ring 380ms ease-out forwards;
	}

	.scanline {
		position: absolute;
		inset-inline: -10%;
		height: 26%;
		background: linear-gradient(180deg, transparent, rgb(230 245 255 / 0.18), transparent);
		animation: scan-sweep 5.5s linear infinite;
	}

	.absorbed {
		animation: shrink 260ms ease-in both;
	}

	@keyframes shrink {
		60% {
			opacity: 1;
		}
		to {
			scale: 0.6;
			opacity: 0;
		}
	}

	@keyframes merged-pop {
		0% {
			scale: 0.82;
		}
		55% {
			scale: 1.12;
		}
		100% {
			scale: 1;
		}
	}

	@keyframes merge-ring {
		from {
			scale: 0.4;
			opacity: 1;
		}
		to {
			scale: 1.6;
			opacity: 0;
		}
	}

	@keyframes scan-sweep {
		from {
			top: -30%;
		}
		to {
			top: 110%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile {
			transition: none;
		}

		.absorbed,
		.module-tile.merged,
		.merge-ring {
			animation: none;
		}

		.scanline {
			animation: none;
			opacity: 0;
		}
	}
</style>
