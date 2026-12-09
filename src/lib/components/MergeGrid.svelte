<!--
	Merge Tankers board with swipe input. Tiles are keyed by id and positioned with transforms, so
	they slide with a CSS transition; merged ships pop, cleared mines burst. The board always stays
	left-to-right, also in Persian, so swipe directions match what the player sees.
-->
<script lang="ts">
	import type { Direction, Tile } from '#lib/game/merge/mergeBoard.js';
	import { tierStyle, tokenColor } from '#lib/game/merge/tierStyle.js';
	import { m } from '#lib/paraglide/messages.js';
	import { shipName, type LeavingEffect, type MergeGame } from '#lib/stores/mergeGame.svelte.js';
	import { spriteSrc } from '#lib/theme/sprites.js';
	import MergeShip from './MergeShip.svelte';

	let { game }: { game: MergeGame } = $props();

	/** Minimum finger travel in pixels before a touch counts as a swipe */
	const SWIPE_THRESHOLD = 24;

	interface Placed {
		tile: Tile;
		row: number;
		col: number;
		effect?: LeavingEffect;
	}

	const size = $derived(game.state.size);

	/** The cell the revive section is previewing around, from hover or keyboard focus */
	let hover = $state<{ row: number; col: number } | null>(null);
	/**
	 * On a touch screen there is no hover, so the first tap only picks the cell: it previews the
	 * section, and a second tap on the same cell clears it. Without this the tap that chose the
	 * area also confirmed it, and the player never saw what was about to be cleared.
	 */
	let armed = $state<string | null>(null);

	// A new revival (or the end of one) starts the picking over
	$effect(() => {
		if (!game.targeting) armed = null;
	});

	const cellKey = (row: number, col: number) => `${row}:${col}`;

	function pick(event: MouseEvent, row: number, col: number) {
		const key = cellKey(row, col);
		// A mouse has hovered already, and a keyboard focus has previewed the cell as well
		const needsFirstTap =
			event.detail > 0 && window.matchMedia('(hover: none)').matches && armed !== key;
		if (needsFirstTap) {
			armed = key;
			hover = { row, col };
			return;
		}
		game.reviveAt({ row, col });
	}

	/** The clamped 3×3 section around the hovered cell, ready to position as one overlay */
	const reviveArea = $derived.by(() => {
		if (!game.targeting || !hover) return null;
		const top = Math.max(0, hover.row - 1);
		const left = Math.max(0, hover.col - 1);
		const bottom = Math.min(size - 1, hover.row + 1);
		const right = Math.min(size - 1, hover.col + 1);
		return { top, left, rows: bottom - top + 1, cols: right - left + 1 };
	});

	// One keyed list sorted by id: a merged-away ship keeps its element and slides onto its partner
	const placed = $derived.by(() => {
		const tiles: Placed[] = [...game.leaving];
		game.state.board.forEach((row, rowIndex) =>
			row.forEach((tile, col) => {
				if (tile) tiles.push({ tile, row: rowIndex, col });
			})
		);
		return tiles.sort((a, b) => a.tile.id - b.tile.id);
	});

	let start: { x: number; y: number; id: number } | null = null;

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary || game.targeting) return;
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
	data-playfield
	style:max-width="max(14rem, calc(100cqh - 9rem))"
	class="board relative mx-auto aspect-square w-full touch-none rounded-[16px_10px_18px_8px] border-3 border-ink bg-khaki p-[2%] shadow-[4px_4px_0_var(--color-ink)] select-none"
	class:reviving={game.targeting}
	role="group"
	aria-label={m.merge_board_label({ size })}
	onpointerdown={onPointerDown}
>
	<div class="relative size-full">
		{#each { length: size * size }, index (index)}
			<div
				class="absolute p-[4%]"
				style:width="{100 / size}%"
				style:height="{100 / size}%"
				style:left="{(index % size) * (100 / size)}%"
				style:top="{Math.floor(index / size) * (100 / size)}%"
				aria-hidden="true"
			>
				<div
					class="size-full rounded-[10px_6px_9px_7px] border-2 border-ink/40 bg-flag-blue/60"
				></div>
			</div>
		{/each}

		{#each placed as item (item.tile.id)}
			<div
				class="tile absolute p-[4%]"
				class:leaving={item.effect !== undefined}
				style:width="{100 / size}%"
				style:height="{100 / size}%"
				style:transform="translate({item.col * 100}%, {item.row * 100}%)"
			>
				{#if item.tile.kind === 'ship'}
					{@const tier = item.tile.tier}
					{#key tier}
						<div
							class="relative flex size-full items-center justify-center rounded-[12px_7px_10px_8px] border-3 border-ink shadow-[2px_2px_0_var(--color-ink)]"
							class:pop-in={item.effect === undefined}
							class:absorbed={item.effect === 'absorbed'}
							class:cleared={item.effect === 'cleared'}
							style:background={tokenColor(tierStyle(tier).tile)}
							role="img"
							aria-label={m.merge_ship_label({ ship: shipName(tier), level: tier })}
						>
							<MergeShip {tier} class="size-full" />
							<span
								class="absolute start-0.5 top-0 font-display text-xs leading-none font-bold sm:start-1 sm:top-0.5 sm:text-sm"
								aria-hidden="true"
							>
								{tier}
							</span>
						</div>
					{/key}
				{:else}
					<div
						class="relative flex size-full items-center justify-center"
						class:cleared={item.effect === 'cleared'}
						role="img"
						aria-label={m.merge_mine_label()}
					>
						<img src={spriteSrc('mine')} alt="" class="size-4/5" draggable="false" />
					</div>
				{/if}
			</div>
		{/each}

		{#if game.targeting}
			<!-- One transparent button per cell: tapping picks where the 3×3 revive clears -->
			<div class="absolute inset-0 z-30">
				{#each { length: size * size }, index (index)}
					{@const row = Math.floor(index / size)}
					{@const col = index % size}
					<button
						type="button"
						class="absolute p-[2%] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
						style:width="{100 / size}%"
						style:height="{100 / size}%"
						style:left="{col * (100 / size)}%"
						style:top="{row * (100 / size)}%"
						aria-label={m.merge_revive_target({ row: row + 1, column: col + 1 })}
						onpointerenter={() => (hover = { row, col })}
						onfocus={() => (hover = { row, col })}
						onclick={(event) => pick(event, row, col)}
					></button>
				{/each}
			</div>
			{#if reviveArea}
				<div
					class="revive-area pointer-events-none absolute z-20 rounded-[10px] border-3 border-dashed border-explosion-yellow bg-explosion-yellow/25"
					style:width="{reviveArea.cols * (100 / size)}%"
					style:height="{reviveArea.rows * (100 / size)}%"
					style:left="{reviveArea.left * (100 / size)}%"
					style:top="{reviveArea.top * (100 / size)}%"
					aria-hidden="true"
				></div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.tile {
		top: 0;
		left: 0;
		z-index: 1;
		transition: transform 130ms ease-out;
	}

	.tile.leaving {
		z-index: 0;
	}

	.absorbed {
		animation: shrink 260ms ease-in both;
	}

	.cleared {
		animation: burst 360ms var(--ease-spring) both;
	}

	.reviving {
		animation: reviving 1.2s ease-in-out infinite;
	}

	.revive-area {
		animation: revive-area 1s ease-in-out infinite;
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

	@keyframes burst {
		0% {
			scale: 1;
			opacity: 1;
			rotate: 0deg;
		}
		30% {
			scale: 1.5;
			opacity: 1;
			rotate: -8deg;
		}
		60% {
			scale: 1.15;
			opacity: 0.7;
			rotate: 10deg;
		}
		to {
			scale: 0.1;
			opacity: 0;
			rotate: 18deg;
		}
	}

	@keyframes reviving {
		0%,
		100% {
			box-shadow:
				4px 4px 0 var(--color-ink),
				0 0 0 0 rgb(255 196 0 / 0.5);
		}
		50% {
			box-shadow:
				4px 4px 0 var(--color-ink),
				0 0 0 8px rgb(255 196 0 / 0);
		}
	}

	@keyframes revive-area {
		50% {
			background-color: rgb(255 196 0 / 0.38);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile {
			transition: none;
		}

		.absorbed,
		.cleared,
		.reviving,
		.revive-area {
			animation: none;
		}
	}
</style>
