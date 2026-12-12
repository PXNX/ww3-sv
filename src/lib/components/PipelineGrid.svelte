<!--
	Pipeline Panic board (requirements Section 7): the pumping station above the grid, the pipe
	tiles, the export terminal below, warning markers for incoming strikes, and hit effects.
	The whole rig sits in a steel control-room console: hazard tape, rivets and gauge cells in the
	landmark rows, with a refinery prop or two beside the station and the terminal.
	Input: tap a tile to turn it, hold a broken tile to repair it, tap a warning marker to
	intercept. Keyboard: arrow keys move between tiles, Enter or Space turns, holding R (or Enter
	or Space) on a broken tile repairs, I intercepts the strike on the focused tile.
	The playing field never mirrors in right-to-left languages.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		cellCol,
		cellRow,
		neighbor,
		stationCell,
		terminalCell
	} from '#lib/game/pipeline/pipeGrid.js';
	import type { Strike } from '#lib/game/pipeline/strikes.js';
	import {
		NORTH,
		SOUTH,
		hasOpening,
		openings,
		opposite,
		type Direction,
		type TileKind
	} from '#lib/game/pipeline/tiles.js';
	import type { PipelineView } from '#lib/stores/pipelineGame.svelte.js';
	import { explosionFrames, spriteSrc } from '#lib/theme/sprites.js';
	import PipelineGauge from './PipelineGauge.svelte';
	import PipelineLandmark from './PipelineLandmark.svelte';
	import PipelineScenery from './PipelineScenery.svelte';
	import PipelineStrikeIcon from './PipelineStrikeIcon.svelte';
	import PipelineTile from './PipelineTile.svelte';

	let {
		view,
		gameId,
		reducedMotion,
		disabled,
		overlay,
		onRotate,
		onRepairStart,
		onRepairEnd,
		onIntercept
	}: {
		view: PipelineView;
		gameId: number;
		reducedMotion: boolean;
		disabled: boolean;
		/** Notices drawn over the top of the board, such as the shutdown warning */
		overlay?: Snippet;
		onRotate: (cell: number) => void;
		onRepairStart: (cell: number) => void;
		onRepairEnd: () => void;
		onIntercept: (strikeId: number) => void;
	} = $props();

	let board: HTMLDivElement | undefined = $state();
	/** Roving tab stop: the board is one Tab stop and the arrow keys move inside it */
	let focusIndex = $state(0);

	const grid = $derived(view.grid);
	const columns = $derived(`repeat(${grid.cols}, minmax(0, 1fr))`);
	// The station and terminal landmark rows add roughly 0.8 of a column's width each on top of
	// the square tile grid, so the board is taller than it is wide by this many "columns" worth.
	const heightFactor = $derived(grid.cols / (grid.rows + 1.6));
	const strikeByCell = $derived(new Map(view.strikes.map((strike) => [strike.cell, strike])));
	const canIntercept = $derived(view.charges > 0 && !disabled);
	const explosion = explosionFrames()[0];
	const flowing = $derived(view.flow.filled.some(Boolean));
	// Line pressure for the decorative gauges: high on a full route, low on a dead-end flow
	const pressure = $derived(view.flow.reachesTerminal ? 0.82 : flowing ? 0.46 : 0.14);
	const tankerLevel = $derived(view.tankerFill / view.config.tankerCapacity);

	const KIND_NAMES: Record<TileKind, () => string> = {
		straight: m.pipeline_kind_straight,
		elbow: m.pipeline_kind_elbow,
		tee: m.pipeline_kind_tee,
		cross: m.pipeline_kind_cross
	};
	const DIRECTION_NAMES: Record<Direction, () => string> = {
		0: m.pipeline_dir_up,
		1: m.pipeline_dir_right,
		2: m.pipeline_dir_down,
		3: m.pipeline_dir_left
	};

	function tileLabel(cell: number): string {
		const tile = grid.tiles[cell];
		const status = strikeByCell.has(cell)
			? m.pipeline_status_targeted()
			: tile.broken
				? m.pipeline_status_broken()
				: view.flow.filled[cell]
					? m.pipeline_status_flowing()
					: m.pipeline_status_dry();
		return m.pipeline_tile_label({
			row: cellRow(grid, cell) + 1,
			column: cellCol(grid, cell) + 1,
			kind: KIND_NAMES[tile.kind](),
			openings: openings(tile.kind, tile.rotation)
				.map((direction) => DIRECTION_NAMES[direction]())
				.join(', '),
			status
		});
	}

	/** Per arm of the unrotated shape: whether the oil enters the tile through that arm */
	function inboundArms(cell: number): boolean[] {
		const tile = grid.tiles[cell];
		const distance = view.flow.distance[cell];
		if (distance < 0) return [];
		return openings(tile.kind, 0).map((base) => {
			const direction = ((base + tile.rotation) % 4) as Direction;
			// The station feeds the first tile from above
			if (distance === 0) return direction === NORTH;
			const next = neighbor(grid, cell, direction);
			return next !== null && view.flow.distance[next] === distance - 1;
		});
	}

	/** Per arm of the unrotated shape: the neighboring segment is attached and intact */
	function linkedArms(cell: number): boolean[] {
		const tile = grid.tiles[cell];
		if (tile.broken) return openings(tile.kind, 0).map(() => false);
		return openings(tile.kind, 0).map((base) => {
			const direction = ((base + tile.rotation) % 4) as Direction;
			// The station and the terminal are attached at the two ends of the board
			if (cell === stationCell(grid) && direction === NORTH) return true;
			if (cell === terminalCell(grid) && direction === SOUTH) return true;
			const next = neighbor(grid, cell, direction);
			if (next === null) return false;
			const other = grid.tiles[next];
			return !other.broken && hasOpening(other.kind, other.rotation, opposite(direction));
		});
	}

	function focusCell(cell: number) {
		board?.querySelector<HTMLButtonElement>(`[data-cell="${cell}"]`)?.focus();
	}

	// A new board starts its tab stop over at the first tile
	$effect(() => {
		if (gameId) focusIndex = 0;
	});

	const MOVES: Record<string, [number, number]> = {
		ArrowUp: [-1, 0],
		ArrowDown: [1, 0],
		ArrowLeft: [0, -1],
		ArrowRight: [0, 1]
	};

	const REPAIR_KEYS = ['r', 'R', 'Enter', ' '];

	/** The tile a press started repairing: its click must not turn the freshly repaired pipe */
	let repairPress: number | null = null;

	function onKeyDown(event: KeyboardEvent, cell: number) {
		const move = MOVES[event.key];
		if (move) {
			event.preventDefault();
			const row = cellRow(grid, cell) + move[0];
			const col = cellCol(grid, cell) + move[1];
			if (row >= 0 && row < grid.rows && col >= 0 && col < grid.cols) {
				focusCell(row * grid.cols + col);
			}
			return;
		}
		if (disabled) return;
		if (event.key === 'i' || event.key === 'I') {
			const strike = strikeByCell.get(cell);
			if (strike) onIntercept(strike.id);
			return;
		}
		if (!REPAIR_KEYS.includes(event.key)) return;
		if (event.repeat) {
			// A held key never turns pipes over and over, even once the repair has finished
			event.preventDefault();
		} else if (grid.tiles[cell].broken) {
			// Holding the key repairs; stop Enter and Space from also clicking the button
			event.preventDefault();
			repairPress = cell;
			onRepairStart(cell);
		}
	}

	function onKeyUp(event: KeyboardEvent) {
		if (!REPAIR_KEYS.includes(event.key)) return;
		if (repairPress !== null) {
			// Space clicks on release; the press was a repair, not a turn
			event.preventDefault();
			repairPress = null;
		}
		onRepairEnd();
	}

	function onPointerDown(event: PointerEvent, cell: number) {
		repairPress = null;
		if (disabled || !grid.tiles[cell].broken) return;
		(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
		repairPress = cell;
		onRepairStart(cell);
	}

	function onClick(cell: number) {
		const wasRepair = repairPress === cell;
		repairPress = null;
		if (!disabled && !wasRepair && !grid.tiles[cell].broken) onRotate(cell);
	}

	function approach(strike: Strike): number {
		return 1 - Math.max(0, strike.remainingMs) / strike.warningMs;
	}

	const markerRing = 2 * Math.PI * 44;
	/** Corner rivets of the console frame: [vertical, horizontal] utility pairs */
	const RIVETS: [string, string][] = [
		['top-1', 'left-1'],
		['top-1', 'right-1'],
		['bottom-1', 'left-1'],
		['bottom-1', 'right-1']
	];
</script>

<div
	data-playfield
	class="relative mx-auto flex w-full flex-col select-none"
	style:max-width="max(14rem, min(36rem, calc((100dvh - 12.5rem) * {heightFactor})))"
>
	{@render overlay?.()}

	<!-- The steel console that holds the whole rig -->
	<div
		class="relative rounded-[20px_11px_22px_13px] border-3 border-ink bg-banner-slate p-1.5 pt-3.5 shadow-[5px_5px_0_var(--color-ink)]"
	>
		<div
			class="absolute inset-x-3 top-1 h-1.5 rounded-full opacity-80"
			style:background={'repeating-linear-gradient(115deg, var(--color-mustard) 0 9px, var(--color-ink) 9px 18px)'}
			aria-hidden="true"
		></div>
		{#each RIVETS as [v, h] (v + h)}
			<span
				class="absolute {v} {h} size-2.5 rounded-full border-2 border-ink bg-sky"
				aria-hidden="true"
			></span>
		{/each}

		<div class="relative rounded-[12px_7px_14px_9px] border-2 border-ink bg-sand p-1.5">
			<!-- Pumping station row: the station plus console gauges and a valve stand -->
			<div class="mb-1 grid gap-1 px-2" style:grid-template-columns={columns}>
				{#each { length: grid.cols }, col (col)}
					<div class="aspect-[5/4]">
						{#if col === grid.stationCol}
							<PipelineLandmark
								kind="station"
								active={view.flow.filled[stationCell(grid)]}
								label={m.pipeline_station()}
								{reducedMotion}
							/>
						{:else if col === grid.stationCol - 1}
							<div class="size-full p-1.5" aria-hidden="true">
								<PipelineGauge
									value={pressure}
									active={flowing}
									{reducedMotion}
									class="size-full drop-shadow-[1px_1px_0_var(--color-ink)]"
								/>
							</div>
						{:else if col === grid.stationCol + 1}
							<PipelineScenery kind="valve" {reducedMotion} />
						{/if}
					</div>
				{/each}
			</div>

			<div
				bind:this={board}
				role="group"
				aria-label={m.pipeline_board_label()}
				class="relative grid gap-1 rounded-[10px_5px_12px_7px] border-2 border-ink bg-khaki p-1.5 shadow-[inset_0_0_0_2px_rgb(255_255_255/0.14)]"
				style:grid-template-columns={columns}
			>
				{#each grid.tiles as tile, cell (`${gameId}:${cell}`)}
					{@const strike = strikeByCell.get(cell)}
					<div class="relative aspect-square">
						<button
							type="button"
							data-cell={cell}
							class="tile size-full touch-manipulation rounded-[8px_5px_9px_6px] border-2 border-ink focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-tie-red focus-visible:outline-dashed {tile.broken
								? 'border-dashed bg-skin'
								: 'bg-sand'}"
							aria-label={tileLabel(cell)}
							aria-disabled={disabled}
							tabindex={cell === focusIndex ? 0 : -1}
							onfocus={() => (focusIndex = cell)}
							onclick={() => onClick(cell)}
							onpointerdown={(event) => onPointerDown(event, cell)}
							onpointerup={onRepairEnd}
							onpointercancel={onRepairEnd}
							onlostpointercapture={onRepairEnd}
							oncontextmenu={(event) => event.preventDefault()}
							onkeydown={(event) => onKeyDown(event, cell)}
							onkeyup={onKeyUp}
						>
							<PipelineTile
								kind={tile.kind}
								rotation={tile.rotation}
								filled={view.flow.filled[cell]}
								broken={tile.broken}
								repair={tile.repair}
								repairing={view.repairing === cell}
								{reducedMotion}
								inbound={inboundArms(cell)}
								linked={linkedArms(cell)}
								delayMs={Math.min(view.flow.distance[cell], 14) * 45}
							/>
						</button>

						{#if strike}
							{@const progress = approach(strike)}
							<!-- The button fills the whole tile so the tap target stays comfortable even on a
								 small hard-difficulty board; only the ring, icon and badge inside are visually inset. -->
							<button
								type="button"
								class="marker absolute inset-0 touch-manipulation rounded-full focus-visible:outline-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
								style:pointer-events={canIntercept ? 'auto' : 'none'}
								tabindex={canIntercept ? 0 : -1}
								aria-label={strike.kind === 'drone'
									? m.pipeline_intercept_drone()
									: m.pipeline_intercept_rocket()}
								onclick={() => {
									onIntercept(strike.id);
									// The marker disappears with the strike: keep the keyboard on the tile
									focusCell(cell);
								}}
							>
								<span class="pointer-events-none absolute inset-[8%]" aria-hidden="true">
									<svg viewBox="0 0 100 100" class="absolute inset-0 size-full">
										<circle
											cx="50"
											cy="50"
											r="44"
											fill="rgb(229 72 77 / 0.25)"
											stroke="#e5484d"
											stroke-width="6"
											stroke-dasharray="10 7"
										/>
										<circle
											cx="50"
											cy="50"
											r="44"
											fill="none"
											stroke="#111111"
											stroke-width="4"
											stroke-dasharray="{markerRing * (1 - progress)} {markerRing}"
											transform="rotate(-90 50 50)"
										/>
										<path d="M50 30 V70 M30 50 H70" stroke="#111111" stroke-width="4" />
									</svg>
									<PipelineStrikeIcon
										kind={strike.kind}
										class="absolute inset-[18%] size-[64%] drop-shadow-none"
									/>
									<span
										class="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full border-2 border-ink bg-explosion-yellow text-xs leading-none font-bold"
										>!</span
									>
									{#if canIntercept}
										<img
											src={spriteSrc('patriotLauncher')}
											alt=""
											class="absolute -bottom-1 -left-1 w-6 rounded-sm border-2 border-ink bg-paper"
											draggable="false"
										/>
									{/if}
								</span>
							</button>
							{#if !reducedMotion}
								<!-- The incoming machine drops towards the target as the warning runs out -->
								<div
									class="pointer-events-none absolute inset-x-[25%] top-0 aspect-square"
									style:translate="0 {-90 + progress * 60}%"
									style:opacity={0.35 + progress * 0.5}
									aria-hidden="true"
								>
									<PipelineStrikeIcon kind={strike.kind} class="size-full" />
								</div>
							{/if}
						{/if}
						{#each view.effects.filter((effect) => effect.cell === cell) as effect (effect.id)}
							<div
								class="pointer-events-none absolute inset-0 z-10 grid place-items-center"
								aria-hidden="true"
							>
								{#if effect.kind === 'impact'}
									<img src={explosion} alt="" class="pop-in absolute inset-0 size-full" />
									<span
										class="pop-in relative -rotate-6 rounded-md border-2 border-ink bg-paper px-1 text-xs font-bold"
										>{m.pipeline_effect_hit()}</span
									>
								{:else}
									<span
										class="pop-in relative rotate-3 rounded-md border-2 border-ink bg-flag-blue px-1 text-xs font-bold"
										>{m.pipeline_effect_intercepted()}</span
									>
								{/if}
							</div>
						{/each}
					</div>
				{/each}
			</div>

			<!-- Export terminal row: the terminal plus a column and a storage tank -->
			<div class="mt-1 grid gap-1 px-2" style:grid-template-columns={columns}>
				{#each { length: grid.cols }, col (col)}
					<div class="aspect-[5/4]">
						{#if col === grid.terminalCol}
							<PipelineLandmark
								kind="terminal"
								active={view.flow.reachesTerminal}
								label={m.pipeline_terminal()}
								level={tankerLevel}
								{reducedMotion}
							/>
						{:else if col === grid.terminalCol - 1}
							<PipelineScenery kind="column" {reducedMotion} />
						{:else if col === grid.terminalCol + 1}
							<PipelineScenery kind="tank" {reducedMotion} />
						{:else if col === grid.terminalCol + 2}
							<PipelineScenery kind="flare" {reducedMotion} />
						{/if}
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
