<!--
	The Tanker Parking harbor. Ships slide along their own axis only. Dragging uses the shared
	PointerDrag helper: on press the grab offset is stored, and while dragging the ship sits exactly
	at pointer + offset on its axis, limited to the free water around it (no easing, no lag). On
	release it snaps to the nearest cell, and that slide counts as one move. Every ship can also be
	focused and moved one cell at a time with the arrow keys.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { clientToLocal, clamp, PointerDrag, type Rect } from '#lib/game/pointerDrag.js';
	import { TANKER_INDEX } from '#lib/game/parking/board.js';
	import type { ParkingGame } from '#lib/stores/parkingGame.svelte.js';
	import ParkingHarbor from './ParkingHarbor.svelte';
	import ParkingShip, { kindFor } from './ParkingShip.svelte';
	import IconArrowRight from '~icons/lucide/arrow-right';

	let { game, reducedMotion = false }: { game: ParkingGame; reducedMotion?: boolean } = $props();

	const puzzle = $derived(game.puzzle);
	const exitRow = $derived(puzzle.pieces[TANKER_INDEX].line);

	/** Where the tanker's funnel sits while it sails out, for the horn smoke */
	const hornX = $derived(
		Math.min(
			puzzle.width - 0.3,
			puzzle.width -
				puzzle.pieces[TANKER_INDEX].length +
				1 +
				puzzle.pieces[TANKER_INDEX].length * 0.22
		)
	);

	/** Where the hinted ship should slide to, in board cells */
	const hintTarget = $derived.by(() => {
		const hint = game.hint;
		const piece = hint && puzzle.pieces[hint.piece];
		if (!hint || !piece) return null;
		return {
			left: piece.axis === 'h' ? hint.to : piece.line,
			top: piece.axis === 'h' ? piece.line : hint.to,
			width: piece.axis === 'h' ? piece.length : 1,
			height: piece.axis === 'h' ? 1 : piece.length
		};
	});

	let boardElement: HTMLDivElement | undefined = $state();
	/** The ship being dragged and where it is along its axis, in (fractional) cells */
	let drag = $state<{ index: number; pos: number } | null>(null);

	/** Everything the pointer math needs, measured once when a ship is grabbed */
	let lane: {
		index: number;
		axis: 'h' | 'v';
		board: Rect;
		/** Top-left corner of the ship in viewport pixels at the press */
		origin: { x: number; y: number };
		/** The free span along the axis, as viewport pixels of the ship's top-left corner */
		minPx: number;
		maxPx: number;
		min: number;
		max: number;
	} | null = null;

	const dragger = new PointerDrag({
		// Axis lock: the ship keeps its row (or column) and never leaves the free water
		constrain: (position) => {
			if (!lane) return position;
			return lane.axis === 'h'
				? { x: clamp(position.x, lane.minPx, lane.maxPx), y: lane.origin.y }
				: { x: lane.origin.x, y: clamp(position.y, lane.minPx, lane.maxPx) };
		},
		onStart: (session) => follow(session.position),
		onMove: (session) => follow(session.position),
		onEnd: (session) => {
			const current = lane;
			follow(session.position);
			const finished = drag;
			drag = null;
			lane = null;
			if (!current || !finished) return;
			const target = clamp(Math.round(finished.pos), current.min, current.max);
			game.move(current.index, target);
		},
		onCancel: () => {
			drag = null;
			lane = null;
		}
	});

	function follow(position: { x: number; y: number }) {
		if (!lane) return;
		const cells = clientToLocal(lane.board, position, {
			width: puzzle.width,
			height: puzzle.height
		});
		drag = { index: lane.index, pos: lane.axis === 'h' ? cells.x : cells.y };
	}

	function grab(index: number, event: PointerEvent) {
		if (game.won || !boardElement) return;
		const element = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
		if (!element) return;
		// Ships are positioned inside the board's border, so measure the padding box. The ship's
		// corner comes from its logical cell, not from its rect, which may still be mid-glide.
		const outer = boardElement.getBoundingClientRect();
		const board: Rect = {
			left: outer.left + boardElement.clientLeft,
			top: outer.top + boardElement.clientTop,
			width: boardElement.clientWidth,
			height: boardElement.clientHeight
		};
		const cellWidth = board.width / puzzle.width;
		const cellHeight = board.height / puzzle.height;
		const { axis, line } = puzzle.pieces[index];
		const { min, max } = game.rangeOf(index);
		const at = game.positions[index];
		const horizontal = axis === 'h';
		lane = {
			index,
			axis,
			board,
			origin: {
				x: board.left + (horizontal ? at : line) * cellWidth,
				y: board.top + (horizontal ? line : at) * cellHeight
			},
			minPx: horizontal ? board.left + min * cellWidth : board.top + min * cellHeight,
			maxPx: horizontal ? board.left + max * cellWidth : board.top + max * cellHeight,
			min,
			max
		};
		if (!dragger.begin(event, { origin: lane.origin, capture: element })) lane = null;
	}

	function move(event: PointerEvent) {
		if (dragger.pointerMove(event) && dragger.dragging) event.preventDefault();
	}

	function keyDown(event: KeyboardEvent) {
		if (event.key === 'Escape' && dragger.active) dragger.abort();
	}

	function shipKey(index: number, event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const axis = puzzle.pieces[index].axis;
		const keys = axis === 'h' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
		const step = keys[event.key as keyof typeof keys];
		if (step === undefined) return;
		event.preventDefault();
		game.move(index, game.positions[index] + step);
	}

	function shown(index: number): number {
		if (drag?.index === index) return drag.pos;
		// Once won, the tanker sails on out of the harbor
		if (game.won && index === TANKER_INDEX) return puzzle.width - puzzle.pieces[index].length + 1;
		return game.positions[index];
	}

	function shipName(index: number): string {
		const kind = kindFor(puzzle.pieces[index].length, index === TANKER_INDEX);
		const name =
			kind === 'tanker'
				? m.parking_ship_tanker()
				: kind === 'freighter'
					? m.parking_ship_freighter()
					: m.parking_ship_patrol();
		return m.parking_ship_label({
			ship: name,
			axis: puzzle.pieces[index].axis === 'h' ? m.parking_axis_h() : m.parking_axis_v()
		});
	}

	const percent = (cells: number, total: number) => `${(cells / total) * 100}%`;
</script>

<svelte:window
	onpointermove={move}
	onpointerup={(event) => dragger.pointerUp(event)}
	onpointercancel={(event) => dragger.pointerCancel(event)}
	onkeydown={keyDown}
/>

<!-- The right-hand margin holds the exit sign and gives the tanker room to sail out -->
<div data-playfield class="relative w-full overflow-x-clip pr-7">
	<div
		bind:this={boardElement}
		data-playfield
		role="group"
		aria-label={m.parking_playfield_label()}
		class="relative w-full touch-none rounded-[10px_6px_12px_8px] border-3 border-ink bg-flag-blue shadow-[4px_4px_0_var(--color-ink)] select-none"
		style:aspect-ratio="{puzzle.width} / {puzzle.height}"
		style:touch-action="none"
	>
		<!-- The harbor scene behind everything: water, dock, crane, lighthouse, gulls -->
		<ParkingHarbor width={puzzle.width} height={puzzle.height} {reducedMotion} />

		<!-- A faint chart grid keeps the cells readable over the scene -->
		<svg
			class="pointer-events-none absolute inset-0 size-full"
			viewBox="0 0 {puzzle.width} {puzzle.height}"
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			<g stroke="#ffffff" stroke-width="0.012" stroke-opacity="0.2" stroke-dasharray="0.05 0.11">
				{#each Array.from({ length: puzzle.height - 1 }, (_, index) => index + 1) as row (row)}
					<line x1="0" x2={puzzle.width} y1={row} y2={row} />
				{/each}
				{#each Array.from({ length: puzzle.width - 1 }, (_, index) => index + 1) as col (col)}
					<line x1={col} x2={col} y1="0" y2={puzzle.height} />
				{/each}
			</g>
			<g fill="#ffffff" fill-opacity="0.28">
				{#each Array.from({ length: puzzle.height }, (_, row) => row) as row (row)}
					{#each Array.from({ length: puzzle.width }, (_, col) => col) as col (col)}
						<circle cx={col + 0.5} cy={row + 0.5} r="0.016" />
					{/each}
				{/each}
			</g>
		</svg>

		{#each puzzle.rocks as [row, col] (`${row},${col}`)}
			<svg
				class="absolute"
				role="img"
				aria-label={m.parking_rock_label()}
				viewBox="0 0 100 100"
				style:left={percent(col, puzzle.width)}
				style:top={percent(row, puzzle.height)}
				style:width={percent(1, puzzle.width)}
				style:height={percent(1, puzzle.height)}
			>
				<ellipse cx="50" cy="84" rx="38" ry="8" fill="var(--color-ink)" opacity="0.16" />
				<ellipse
					class="parking-foam"
					cx="50"
					cy="79"
					rx="42"
					ry="9"
					fill="none"
					stroke="var(--color-paper)"
					stroke-opacity="0.55"
					stroke-width="3"
					stroke-dasharray="7 9"
				/>
				<path
					d="M 14 78 L 8 54 L 26 26 L 52 14 L 78 24 L 92 52 L 86 78 Z"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="5"
					stroke-linejoin="round"
				/>
				<path
					d="M 26 40 L 46 26 L 62 34 L 74 52 L 60 66 L 34 64 Z"
					fill="var(--color-paper)"
					opacity="0.14"
				/>
				<path
					d="M 28 34 L 50 24 L 66 32 M 30 60 L 48 50 L 70 58"
					fill="none"
					stroke="var(--color-paper)"
					stroke-opacity="0.55"
					stroke-width="5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<path
					d="M 20 76 q -7 7 1 15 q 7 -6 3 -15"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
			</svg>
		{/each}

		{#if hintTarget}
			<div
				class="parking-hint-target pointer-events-none absolute rounded-md"
				style:left={percent(hintTarget.left, puzzle.width)}
				style:top={percent(hintTarget.top, puzzle.height)}
				style:width={percent(hintTarget.width, puzzle.width)}
				style:height={percent(hintTarget.height, puzzle.height)}
				aria-hidden="true"
			></div>
		{/if}

		{#each puzzle.pieces as piece, index (index)}
			{@const at = shown(index)}
			{@const dragging = drag?.index === index}
			{@const hinted = game.hint?.piece === index}
			{@const leaving = game.won && index === TANKER_INDEX}
			<div
				role="button"
				tabindex={game.won ? -1 : 0}
				aria-label={shipName(index) + (hinted ? m.parking_hint_ship() : '')}
				class="parking-ship absolute cursor-grab rounded-md p-[2%] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ink {dragging
					? 'parking-ship-dragging z-10 cursor-grabbing'
					: ''} {hinted ? 'parking-ship-hint' : ''} {reducedMotion || dragging
					? ''
					: 'parking-ship-glide'} {leaving ? 'parking-ship-leaving' : ''}"
				style:left={piece.axis === 'h'
					? percent(at, puzzle.width)
					: percent(piece.line, puzzle.width)}
				style:top={piece.axis === 'h'
					? percent(piece.line, puzzle.height)
					: percent(at, puzzle.height)}
				style:width={percent(piece.axis === 'h' ? piece.length : 1, puzzle.width)}
				style:height={percent(piece.axis === 'h' ? 1 : piece.length, puzzle.height)}
				onpointerdown={(event) => grab(index, event)}
				onkeydown={(event) => shipKey(index, event)}
			>
				<ParkingShip
					kind={kindFor(piece.length, index === TANKER_INDEX)}
					axis={piece.axis}
					length={piece.length}
					tone={index}
					wake={dragging || leaving}
					bob={!reducedMotion && !dragging && !game.won}
					class="size-full drop-shadow-[2px_3px_0_rgb(0_0_0_/_0.3)]"
				/>
			</div>
		{/each}

		<!-- Horn smoke and rings while the tanker sails out of the harbor -->
		{#if game.won}
			<div
				class="pointer-events-none absolute z-20"
				style:left={percent(hornX, puzzle.width)}
				style:top={percent(exitRow + 0.08, puzzle.height)}
				style:width={percent(1, puzzle.width)}
				style:height={percent(1, puzzle.height)}
				aria-hidden="true"
			>
				{#each [0, 1, 2, 3, 4] as puff (puff)}
					<span class="parking-puff" style:animation-delay="{500 + puff * 170}ms"></span>
				{/each}
				<span class="parking-horn-ring" style:animation-delay="450ms"></span>
			</div>
		{/if}
	</div>

	<!-- Exit sign: a gap in the harbor wall at the tanker's row -->
	<div
		class="parking-exit absolute right-0 z-20 flex items-center justify-center overflow-hidden rounded-r-md border-3 border-l-0 border-ink bg-explosion-yellow"
		style:top={percent(exitRow, puzzle.height)}
		style:height={percent(1, puzzle.height)}
		style:width="calc(1.75rem + 3px)"
		role="img"
		aria-label={m.parking_exit_label()}
	>
		<span class="parking-exit-stripes absolute inset-0" aria-hidden="true"></span>
		<span
			class="parking-exit-light absolute top-1 left-1 size-1.5 rounded-full border border-ink bg-tie-red"
			aria-hidden="true"
		></span>
		<span
			class="parking-exit-light absolute bottom-1 left-1 size-1.5 rounded-full border border-ink bg-khaki"
			aria-hidden="true"
		></span>
		<IconArrowRight class="relative size-5" aria-hidden="true" />
	</div>
</div>

<style>
	.parking-ship {
		touch-action: none;
	}

	.parking-ship-glide {
		transition:
			left 120ms ease-out,
			top 120ms ease-out;
	}

	/* The one hinted ship glows, and a dashed marker shows where it can slide to */
	.parking-ship-hint {
		outline: 4px solid var(--color-explosion-yellow);
		outline-offset: 2px;
	}

	.parking-hint-target {
		background: color-mix(in srgb, var(--color-explosion-yellow) 35%, transparent);
		outline: 3px dashed var(--color-ink);
		outline-offset: -3px;
		animation: parking-hint-pulse 1.2s ease-in-out infinite;
	}

	@keyframes parking-hint-pulse {
		50% {
			opacity: 0.3;
		}
	}

	.parking-ship-leaving {
		transition:
			left 650ms ease-in,
			opacity 650ms ease-in;
		opacity: 0;
		pointer-events: none;
	}

	/* Ring of foam around a rock, drifting slowly */
	.parking-foam {
		animation: parking-foam 6s linear infinite;
	}

	@keyframes parking-foam {
		to {
			stroke-dashoffset: -32;
		}
	}

	/* Horn smoke: puffs rising and drifting off the stern as the tanker leaves */
	.parking-puff {
		position: absolute;
		bottom: 30%;
		left: 45%;
		width: 46%;
		aspect-ratio: 1;
		border-radius: 999px;
		border: 2px solid var(--color-ink);
		background: var(--color-paper);
		opacity: 0;
		animation: parking-puff 1500ms ease-out infinite;
	}

	@keyframes parking-puff {
		0% {
			opacity: 0.9;
			transform: translate(0, 0) scale(0.35);
		}
		70% {
			opacity: 0.45;
		}
		100% {
			opacity: 0;
			transform: translate(-160%, -230%) scale(1.5);
		}
	}

	.parking-horn-ring {
		position: absolute;
		inset: 32% 36%;
		border-radius: 50%;
		border: 3px solid var(--color-paper);
		animation: parking-horn 1100ms ease-out infinite;
	}

	@keyframes parking-horn {
		from {
			opacity: 0.8;
			transform: scale(0.4);
		}
		to {
			opacity: 0;
			transform: scale(1.9);
		}
	}

	.parking-exit-stripes {
		background: repeating-linear-gradient(45deg, transparent 0 5px, var(--color-ink) 5px 7px);
		opacity: 0.14;
	}

	.parking-exit-light {
		animation: parking-blink 1.6s steps(2, jump-none) infinite;
	}

	.parking-exit-light:nth-of-type(3) {
		animation-delay: -0.8s;
	}

	@keyframes parking-blink {
		50% {
			opacity: 0.2;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.parking-ship-glide,
		.parking-ship-leaving {
			transition: none;
		}

		.parking-hint-target,
		.parking-foam,
		.parking-puff,
		.parking-horn-ring,
		.parking-exit-light {
			animation: none;
		}

		.parking-puff {
			opacity: 0.45;
		}
	}
</style>
