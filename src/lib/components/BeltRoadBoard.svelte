<!--
	The Belt & Road grid, drawn as a maritime trade chart: parchment ground with a graticule, a
	compass rose watermark and a galleon in the margin; every route is a shipping lane (ink
	outline, the port's goods color, a dashed heading line and direction chevrons); ports sit in
	harbor seals. Press on a port and drag to draw its trade route through the cells; the shared
	PointerDrag helper tracks the pointer and cellAt turns it into a cell, so one gesture works for
	mouse, pen and touch. Dragging back over your own line retracts it, dragging into another route
	cuts that route off. Every cell has to be covered. The keyboard draws too: arrow keys move a
	cursor, Enter or Space puts the pen down on a port (or a route) and lifts it again.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ownerGrid, type Cell } from '#lib/game/beltroad/board.js';
	import { compassStar, graticule, laneArrows, rhumbLines } from '#lib/game/beltroad/chart.js';
	import { portStyle } from '#lib/game/beltroad/ports.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { cellAt, PointerDrag } from '#lib/game/pointerDrag.js';
	import type { BeltRoadGame } from '#lib/stores/beltroadGame.svelte.js';
	import BeltRoadPortIcon from './BeltRoadPortIcon.svelte';

	let { game }: { game: BeltRoadGame } = $props();

	const reducedMotion = prefersReducedMotion();
	const level = $derived(game.level);
	const owners = $derived(ownerGrid(level, game.paths));
	const styles = $derived(level.pairs.map((pair) => portStyle(pair.port)));
	/** The compass rose in the bottom-left corner, sized to the chart */
	const rose = $derived({
		x: 0.95,
		y: level.height - 0.95,
		r: Math.min(1.15, Math.min(level.width, level.height) * 0.17)
	});

	let svgElement: SVGSVGElement | undefined = $state();
	let focused = $state(false);
	/** The keyboard cursor, and whether the pen is down (a stroke is running) */
	let cursor = $state<Cell>([0, 0]);
	let penDown = $state(false);

	function cellFor(point: { x: number; y: number }): Cell | null {
		if (!svgElement) return null;
		const hit = cellAt(svgElement.getBoundingClientRect(), point, level.width, level.height);
		return hit ? [hit.row, hit.col] : null;
	}

	const dragger = new PointerDrag({
		onMove: (session) => {
			const cell = cellFor(session.pointer);
			if (cell) game.dragTo(cell);
		},
		onEnd: () => game.endStroke(),
		onTap: () => game.endStroke(),
		onCancel: () => game.cancelStroke()
	});

	function down(event: PointerEvent) {
		if (game.won || !svgElement) return;
		const cell = cellFor({ x: event.clientX, y: event.clientY });
		if (!cell || !game.beginStroke(cell)) return;
		if (!dragger.begin(event, { capture: svgElement })) {
			game.cancelStroke();
			return;
		}
		// Drawing must not scroll the page or select text
		event.preventDefault();
		focused = false;
	}

	function move(event: PointerEvent) {
		if (dragger.pointerMove(event) && dragger.dragging) event.preventDefault();
	}

	function keyDown(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.key === 'Escape') {
			if (dragger.active) dragger.abort();
			if (penDown) {
				game.cancelStroke();
				penDown = false;
			}
			return;
		}
		if (!svgElement || document.activeElement !== svgElement || game.won) return;
		const arrows: Record<string, [number, number]> = {
			ArrowUp: [-1, 0],
			ArrowDown: [1, 0],
			ArrowLeft: [0, -1],
			ArrowRight: [0, 1]
		};
		const delta = arrows[event.key];
		if (delta) {
			event.preventDefault();
			cursor = [
				Math.min(level.height - 1, Math.max(0, cursor[0] + delta[0])),
				Math.min(level.width - 1, Math.max(0, cursor[1] + delta[1]))
			];
			if (penDown) game.dragTo(cursor);
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (penDown) {
				game.endStroke();
				penDown = false;
			} else {
				penDown = game.beginStroke(cursor);
			}
		}
	}

	// A new level or a finished game puts the pen away
	$effect(() => {
		void game.levelIndex;
		if (game.won || game.activePair === null) penDown = false;
	});

	const center = (value: number) => value + 0.5;
	const points = (path: readonly Cell[]) =>
		path.map(([row, col]) => `${center(col)},${center(row)}`).join(' ');
</script>

<svelte:window
	onpointermove={move}
	onpointerup={(event) => dragger.pointerUp(event)}
	onpointercancel={(event) => dragger.pointerCancel(event)}
	onkeydown={keyDown}
/>

<div data-playfield class="relative w-full touch-none select-none" style:touch-action="none">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<svg
		bind:this={svgElement}
		role="application"
		aria-roledescription={m.beltroad_board_role()}
		aria-label={m.beltroad_playfield_label()}
		tabindex="0"
		viewBox="0 0 {level.width} {level.height}"
		class="beltroad-chart block w-full cursor-crosshair rounded-[10px_6px_12px_8px] border-3 border-ink bg-paper shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
		class:lane-motion={!reducedMotion}
		style:aspect-ratio="{level.width} / {level.height}"
		style:touch-action="none"
		onpointerdown={down}
		onfocus={() => (focused = true)}
		onblur={() => {
			focused = false;
			if (penDown) {
				game.cancelStroke();
				penDown = false;
			}
		}}
	>
		<defs>
			<pattern id="beltroad-grid" width="1" height="1" patternUnits="userSpaceOnUse">
				<path
					d="M0 0H1M0 0V1"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="0.012"
					stroke-opacity="0.12"
				/>
			</pattern>
			<pattern id="beltroad-grid-major" width="4" height="4" patternUnits="userSpaceOnUse">
				<path
					d="M0 0H4M0 0V4"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="0.022"
					stroke-opacity="0.16"
				/>
			</pattern>
			<linearGradient id="beltroad-sea" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="var(--color-flag-blue)" stop-opacity="0.12" />
				<stop offset="0.55" stop-color="var(--color-flag-blue)" stop-opacity="0.05" />
				<stop offset="1" stop-color="var(--color-flag-blue)" stop-opacity="0.09" />
			</linearGradient>
			<radialGradient id="beltroad-vignette" cx="50%" cy="45%" r="72%">
				<stop offset="58%" stop-color="#7a5a2e" stop-opacity="0" />
				<stop offset="100%" stop-color="#7a5a2e" stop-opacity="0.2" />
			</radialGradient>
		</defs>

		<!-- The chart itself: parchment, a wash of sea, and the graticule of an old atlas -->
		<rect width={level.width} height={level.height} fill="var(--color-paper)" />
		<rect width={level.width} height={level.height} fill="var(--color-sand)" fill-opacity="0.4" />
		<rect width={level.width} height={level.height} fill="#b08a4a" fill-opacity="0.07" />
		<rect width={level.width} height={level.height} fill="url(#beltroad-sea)" />
		<rect width={level.width} height={level.height} fill="url(#beltroad-grid)" />
		<rect width={level.width} height={level.height} fill="url(#beltroad-grid-major)" />

		<!-- Portolan rhumb lines fanning out from the rose, barely there -->
		<g
			aria-hidden="true"
			pointer-events="none"
			stroke="var(--color-ink)"
			stroke-width="0.012"
			stroke-opacity="0.09"
		>
			{#each rhumbLines(rose, level.width, level.height) as line, index (index)}
				<line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
			{/each}
		</g>

		<!-- Chart frame: a double rule just inside the board edge, with ruler ticks -->
		<g aria-hidden="true" pointer-events="none" fill="none" stroke="var(--color-ink)">
			<rect
				x="0.1"
				y="0.1"
				width={level.width - 0.2}
				height={level.height - 0.2}
				stroke-width="0.04"
				stroke-opacity="0.38"
			/>
			<rect
				x="0.22"
				y="0.22"
				width={level.width - 0.44}
				height={level.height - 0.44}
				stroke-width="0.016"
				stroke-opacity="0.3"
				stroke-dasharray="0.08 0.06"
			/>
		</g>
		<g
			aria-hidden="true"
			pointer-events="none"
			stroke="var(--color-ink)"
			stroke-opacity="0.32"
			stroke-width="0.025"
		>
			{#each graticule(level.width) as x (x)}
				<line x1={x} y1="0.1" x2={x} y2="0.3" />
				<line x1={x} y1={level.height - 0.3} x2={x} y2={level.height - 0.1} />
			{/each}
			{#each graticule(level.height) as y (y)}
				<line x1="0.1" y1={y} x2="0.3" y2={y} />
				<line x1={level.width - 0.3} y1={y} x2={level.width - 0.1} y2={y} />
			{/each}
		</g>

		<!-- The compass rose, a watermark under the play -->
		<g aria-hidden="true" pointer-events="none">
			<circle
				cx={rose.x}
				cy={rose.y}
				r={rose.r}
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.025"
				stroke-dasharray="0.05 0.07"
				opacity="0.4"
			/>
			<circle
				cx={rose.x}
				cy={rose.y}
				r={rose.r * 0.62}
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.018"
				opacity="0.35"
			/>
			<path
				d={compassStar(rose.x, rose.y, rose.r)}
				fill="var(--color-ink)"
				fill-opacity="0.12"
				stroke="var(--color-ink)"
				stroke-width="0.022"
				stroke-opacity="0.4"
				stroke-linejoin="round"
			/>
			<path
				d={compassStar(rose.x, rose.y, rose.r * 0.5)}
				fill="var(--color-ink)"
				fill-opacity="0.18"
				transform="rotate(45 {rose.x} {rose.y})"
			/>
			<circle cx={rose.x} cy={rose.y} r={rose.r * 0.07} fill="var(--color-ink)" opacity="0.55" />
		</g>

		<!-- A galleon standing off the top-right corner, in the margin of the chart -->
		<g
			aria-hidden="true"
			pointer-events="none"
			transform="translate({level.width - 0.9} 0.8)"
			fill="var(--color-ink)"
			stroke="var(--color-ink)"
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity="0.17"
		>
			<path d="M -0.5 0.08 Q 0 0.3 0.5 0.08 L 0.36 0.3 Q 0 0.42 -0.36 0.3 Z" />
			<path d="M 0 0.1 V -0.55" fill="none" stroke-width="0.035" />
			<path d="M 0.02 -0.5 Q 0.36 -0.32 0.02 -0.14 Z" stroke-width="0.02" />
			<path d="M -0.02 -0.4 Q -0.3 -0.26 -0.02 -0.12 Z" stroke-width="0.02" />
			<path d="M 0.02 -0.54 L 0.16 -0.49 L 0.02 -0.44 Z" stroke-width="0.015" />
			<path
				d="M -0.4 0.34 Q -0.3 0.3 -0.2 0.34 M 0.2 0.34 Q 0.3 0.3 0.4 0.34"
				fill="none"
				stroke-width="0.018"
			/>
		</g>

		<!-- Cells: covered ones wear their route's goods color, empty ones a sounding dot -->
		{#each { length: level.height }, row (row)}
			{#each { length: level.width }, col (col)}
				{@const owner = owners[row * level.width + col]}
				{#if owner >= 0}
					<rect
						x={col + 0.04}
						y={row + 0.04}
						width="0.92"
						height="0.92"
						rx="0.12"
						fill={styles[owner].color}
						fill-opacity="0.2"
					/>
					<rect
						x={col + 0.04}
						y={row + 0.04}
						width="0.92"
						height="0.92"
						rx="0.12"
						fill="none"
						stroke={styles[owner].color}
						stroke-width="0.025"
						stroke-opacity="0.5"
					/>
				{:else}
					<!-- A sounding: the small ring-and-dot of a depth mark -->
					<g opacity="0.26" aria-hidden="true">
						<circle
							cx={center(col)}
							cy={center(row)}
							r="0.075"
							fill="none"
							stroke="var(--color-ink)"
							stroke-width="0.012"
						/>
						<circle cx={center(col)} cy={center(row)} r="0.022" fill="var(--color-ink)" />
					</g>
				{/if}
			{/each}
		{/each}

		<!-- Shipping lanes: an ink outline under every route -->
		{#each game.paths as path, pair (pair)}
			{#if path.length > 1}
				<polyline
					points={points(path)}
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="0.62"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			{/if}
		{/each}

		<!-- The lane itself: goods color, a dashed heading line and chevrons along the way -->
		{#each game.paths as path, pair (pair)}
			{#if path.length > 1}
				<polyline
					points={points(path)}
					fill="none"
					stroke={styles[pair].color}
					stroke-width="0.44"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<polyline
					class="lane-dashes"
					points={points(path)}
					fill="none"
					stroke="var(--color-paper)"
					stroke-width="0.075"
					stroke-opacity="0.85"
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-dasharray="0.16 0.26"
				/>
				{#each laneArrows(path, path.length > 5 ? 2 : 1) as arrow, index (index)}
					<path
						d="M -0.1 -0.08 L 0.08 0 L -0.1 0.08"
						transform="translate({arrow.x} {arrow.y}) rotate({arrow.angle})"
						fill="none"
						stroke="var(--color-paper)"
						stroke-width="0.06"
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-opacity="0.9"
					/>
				{/each}
			{/if}
		{/each}

		<!-- The tip being drawn -->
		{#if game.activePair !== null && game.paths[game.activePair].length > 0}
			{@const path = game.paths[game.activePair]}
			{@const tip = path[path.length - 1]}
			<circle
				cx={center(tip[1])}
				cy={center(tip[0])}
				r="0.3"
				fill={styles[game.activePair].color}
				stroke="var(--color-ink)"
				stroke-width="0.08"
			/>
			<circle
				cx={center(tip[1])}
				cy={center(tip[0])}
				r="0.4"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="0.04"
				stroke-dasharray="0.06 0.06"
			/>
		{/if}

		<!-- Ports: a harbor seal at both ends of a pair; a paper ring marks a joined pair -->
		{#each level.pairs as pair, index (pair.port)}
			{#each [pair.a, pair.b] as port (`${port[0]},${port[1]}`)}
				{@const cx = center(port[1])}
				{@const cy = center(port[0])}
				<circle
					{cx}
					{cy}
					r="0.47"
					fill="var(--color-paper)"
					fill-opacity="0.55"
					stroke={styles[index].color}
					stroke-width="0.035"
					stroke-opacity="0.85"
					stroke-dasharray="0.07 0.05"
				/>
				{#if game.connected(index)}
					<circle {cx} {cy} r="0.5" fill="none" stroke="var(--color-paper)" stroke-width="0.05" />
				{/if}
				<BeltRoadPortIcon
					glyph={styles[index].glyph}
					color={styles[index].color}
					x={port[1] + 0.1}
					y={port[0] + 0.1}
					width="0.8"
					height="0.8"
				/>
			{/each}
		{/each}

		{#if focused && !game.won}
			<rect
				x={cursor[1] + 0.05}
				y={cursor[0] + 0.05}
				width="0.9"
				height="0.9"
				rx="0.12"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="0.09"
				stroke-dasharray={penDown ? undefined : '0.2 0.12'}
			/>
		{/if}

		<!-- The paper ages towards the edges -->
		<rect
			width={level.width}
			height={level.height}
			fill="url(#beltroad-vignette)"
			pointer-events="none"
		/>
	</svg>
</div>

<style>
	.lane-motion .lane-dashes {
		animation: lane-drift 1.8s linear infinite;
	}

	@keyframes lane-drift {
		to {
			stroke-dashoffset: -0.42;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lane-motion .lane-dashes {
			animation: none;
		}
	}
</style>
