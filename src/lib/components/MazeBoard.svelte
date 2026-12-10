<!--
	The Bureaucracy Maze floor plan, top-down: a blueprint of an old office building with carpet
	grid, flickering ceiling lamps, desks, filing cabinets and rubber plants, doors with swing
	arcs and offices closed until Tuesday. Walls and doors are drawn only for offices already
	visited; the offices behind their doors show as fog with a question mark, everything else stays
	dark. Locked doors carry the colored badge of the stamp or form that opens them. The goal, the
	counter with Passierschein B-38, is always marked. The clerk with the stamp is the player.

	Input, all one step per gesture: swipe in a direction (the shared PointerDrag helper tells a
	swipe from a tap), tap an office to step towards it, the arrow keys or WASD, and the d-pad next
	to this board.
-->
<script lang="ts">
	import { roomDecor } from '#lib/game/maze/decor.js';
	import { ITEM_COLORS } from '#lib/game/maze/items.js';
	import {
		DIRECTIONS,
		colOf,
		neighbour,
		rowOf,
		type Direction,
		type ItemKind
	} from '#lib/game/maze/maze.js';
	import { directionOfVector, directionToward } from '#lib/game/maze/play.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { cellAt, PointerDrag } from '#lib/game/pointerDrag.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { MazeGame } from '#lib/stores/mazeGame.svelte.js';
	import IconCalendarX from '~icons/lucide/calendar-x';
	import MazeItemIcon from './MazeItemIcon.svelte';
	import MazeOfficeProp from './MazeOfficeProp.svelte';
	import { ITEM_NAMES } from './mazeItems.js';

	let {
		game,
		disabled = false,
		reducedMotion = prefersReducedMotion()
	}: { game: MazeGame; disabled?: boolean; reducedMotion?: boolean } = $props();

	const CELL = 10;
	/** Pixels a press has to move before it counts as a swipe rather than a tap */
	const SWIPE_THRESHOLD = 18;
	const KEYS: Record<string, Direction> = {
		ArrowUp: 'up',
		ArrowRight: 'right',
		ArrowDown: 'down',
		ArrowLeft: 'left',
		w: 'up',
		d: 'right',
		s: 'down',
		a: 'left'
	};

	const maze = $derived(game.maze);
	const rooms = $derived(Array.from({ length: maze.width * maze.height }, (_, room) => room));
	const seen = $derived(game.seen);
	const visited = $derived(game.play.visited);
	const carried = $derived(game.collected);
	const knownClosed = $derived(game.play.knownClosed);
	/** Offices in walking order, so the player can see where they have already been */
	const trail = $derived(game.play.trail);
	/** The current room's edge in the direction of the last blocked move */
	const bumpLine = $derived.by(() => {
		const bump = game.lastBump;
		return bump ? edgeOf(game.play.room, bump.direction) : null;
	});
	/** Furniture for every office, stable for a maze */
	const decor = $derived(rooms.map((room) => roomDecor(maze.seed, room)));
	const boardW = $derived(maze.width * CELL);
	const boardH = $derived(maze.height * CELL);
	/** The color of the stamp in the clerk's hand: the last document found */
	const stampColor = $derived(
		carried.length > 0 ? ITEM_COLORS[carried[carried.length - 1]] : 'var(--color-tie-red)'
	);

	const left = (room: number) => colOf(maze, room) * CELL;
	const top = (room: number) => rowOf(maze, room) * CELL;
	const centerX = (room: number) => left(room) + CELL / 2;
	const centerY = (room: number) => top(room) + CELL / 2;

	/** End points of the edge of a room in a direction */
	function edgeOf(room: number, direction: Direction): [number, number, number, number] {
		const x = left(room);
		const y = top(room);
		switch (direction) {
			case 'up':
				return [x, y, x + CELL, y];
			case 'right':
				return [x + CELL, y, x + CELL, y + CELL];
			case 'down':
				return [x, y + CELL, x + CELL, y + CELL];
			default:
				return [x, y, x, y + CELL];
		}
	}

	/**
	 * An architectural door swing into the room: the hinge, the open leaf and the arc from the
	 * closed to the open position. Purely decorative, so an old office plan reads as a plan.
	 */
	function swingOf(
		room: number,
		direction: Direction
	): { hinge: [number, number]; leaf: [number, number]; arc: string } {
		const x = left(room);
		const y = top(room);
		const r = CELL * 0.52;
		switch (direction) {
			case 'up':
				return {
					hinge: [x, y],
					leaf: [x, y + r],
					arc: `M ${x + r} ${y} A ${r} ${r} 0 0 1 ${x} ${y + r}`
				};
			case 'right':
				return {
					hinge: [x + CELL, y],
					leaf: [x + CELL - r, y],
					arc: `M ${x + CELL} ${y + r} A ${r} ${r} 0 0 1 ${x + CELL - r} ${y}`
				};
			case 'down':
				return {
					hinge: [x, y + CELL],
					leaf: [x, y + CELL - r],
					arc: `M ${x + r} ${y + CELL} A ${r} ${r} 0 0 0 ${x} ${y + CELL - r}`
				};
			default:
				return {
					hinge: [x, y],
					leaf: [x + r, y],
					arc: `M ${x} ${y + r} A ${r} ${r} 0 0 0 ${x + r} ${y}`
				};
		}
	}

	/** Walls, open doors and locked doors around the visited offices, each edge once */
	const edges = $derived.by(() => {
		const list: {
			key: string;
			points: [number, number, number, number];
			type: 'wall' | 'door' | 'lock';
			lock: ItemKind | null;
			room: number;
			direction: Direction;
		}[] = [];
		for (const room of rooms) {
			if (!visited[room]) continue;
			DIRECTIONS.forEach((direction, index) => {
				const door = maze.doors[room][index];
				const other = door ? door.to : neighbour(maze, room, direction);
				// An edge between two visited offices is drawn from the one with the lower number
				if (other !== null && visited[other] && other < room) return;
				list.push({
					key: `${room}-${direction}`,
					points: edgeOf(room, direction),
					type: door ? (door.lock ? 'lock' : 'door') : 'wall',
					lock: door?.lock ?? null,
					room,
					direction
				});
			});
		}
		return list;
	});

	let svgElement: SVGSVGElement | undefined = $state();

	const dragger = new PointerDrag({
		threshold: SWIPE_THRESHOLD,
		// A swipe steps as soon as it is recognized; the rest of the gesture is ignored
		onStart: (session) => {
			const direction = directionOfVector(
				session.pointer.x - session.start.x,
				session.pointer.y - session.start.y
			);
			if (direction) game.move(direction);
		},
		onTap: (session) => {
			if (!svgElement) return;
			const hit = cellAt(
				svgElement.getBoundingClientRect(),
				session.pointer,
				maze.width,
				maze.height
			);
			if (!hit) return;
			const direction = directionToward(maze, game.play.room, hit.row * maze.width + hit.col);
			if (direction) game.move(direction);
		}
	});

	function down(event: PointerEvent) {
		if (disabled || !svgElement) return;
		if (dragger.begin(event, { capture: svgElement })) event.preventDefault();
	}

	function keyDown(event: KeyboardEvent) {
		if (disabled || event.ctrlKey || event.metaKey || event.altKey) return;
		const direction = KEYS[event.key];
		if (!direction || document.querySelector('dialog[open]')) return;
		event.preventDefault();
		game.move(direction);
	}
</script>

<svelte:window
	onpointermove={(event) => dragger.pointerMove(event)}
	onpointerup={(event) => dragger.pointerUp(event)}
	onpointercancel={(event) => dragger.pointerCancel(event)}
	onkeydown={keyDown}
/>

<div
	data-playfield
	class="relative w-full touch-none rounded-[10px_6px_12px_8px] border-3 border-ink bg-sand p-1.5 shadow-[4px_4px_0_var(--color-ink)] select-none"
	style:touch-action="none"
>
	<svg
		bind:this={svgElement}
		role="application"
		aria-roledescription={m.maze_board_role()}
		aria-label={m.maze_playfield_label()}
		viewBox="0 0 {boardW} {boardH}"
		class="maze-plan block w-full cursor-pointer overflow-visible"
		class:maze-motion={!reducedMotion}
		style:aspect-ratio="{maze.width} / {maze.height}"
		style:touch-action="none"
		onpointerdown={down}
	>
		<defs>
			<!-- Graph paper over every office floor -->
			<pattern id="maze-graph" width="10" height="10" patternUnits="userSpaceOnUse">
				<path
					d="M2.5 0V10M5 0V10M7.5 0V10M0 2.5H10M0 5H10M0 7.5H10"
					fill="none"
					stroke="var(--color-banner-slate)"
					stroke-width="0.07"
					stroke-opacity="0.55"
				/>
				<path
					d="M0 0H10M0 0V10"
					fill="none"
					stroke="var(--color-banner-slate)"
					stroke-width="0.14"
					stroke-opacity="0.45"
				/>
			</pattern>
			<!-- Frosted glass for the offices behind a door -->
			<pattern
				id="maze-fog"
				width="2.4"
				height="2.4"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<line
					x1="0"
					y1="0"
					x2="0"
					y2="2.4"
					stroke="var(--color-ink)"
					stroke-width="0.3"
					stroke-opacity="0.13"
				/>
			</pattern>
			<!-- The dark offices nobody has been near -->
			<pattern id="maze-dots" width="3" height="3" patternUnits="userSpaceOnUse">
				<circle cx="1" cy="1" r="0.2" fill="var(--color-ink)" fill-opacity="0.2" />
			</pattern>
			<pattern
				id="maze-closed-stripes"
				width="2.6"
				height="2.6"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="1.3" height="2.6" fill="var(--color-tie-red)" />
				<rect x="1.3" width="1.3" height="2.6" fill="var(--color-paper)" />
			</pattern>
			<filter id="maze-glow" x="-80%" y="-80%" width="260%" height="260%">
				<feGaussianBlur stdDeviation="1.2" />
			</filter>
			<radialGradient id="maze-lamp-glow">
				<stop offset="0%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.5" />
				<stop offset="45%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.22" />
				<stop offset="100%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0" />
			</radialGradient>
			<radialGradient id="maze-goal-glow">
				<stop offset="0%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.75" />
				<stop offset="50%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0.28" />
				<stop offset="100%" style="stop-color: var(--color-explosion-yellow); stop-opacity: 0" />
			</radialGradient>
			<radialGradient id="maze-vignette" cx="50%" cy="45%" r="72%">
				<stop offset="60%" style="stop-color: var(--color-stage); stop-opacity: 0" />
				<stop offset="100%" style="stop-color: var(--color-stage); stop-opacity: 0.24" />
			</radialGradient>
		</defs>

		<!-- Floors: visited offices on graph paper, offices behind a door as fog, the rest dark -->
		{#each rooms as room (room)}
			{#if visited[room]}
				<rect x={left(room)} y={top(room)} width={CELL} height={CELL} fill="var(--color-paper)" />
				{#if (rowOf(maze, room) + colOf(maze, room)) % 2 === 0}
					<rect
						x={left(room)}
						y={top(room)}
						width={CELL}
						height={CELL}
						fill="var(--color-sand)"
						fill-opacity="0.22"
					/>
				{/if}
				<rect x={left(room)} y={top(room)} width={CELL} height={CELL} fill="url(#maze-graph)" />
			{:else if seen[room]}
				<rect x={left(room)} y={top(room)} width={CELL} height={CELL} fill="var(--color-paper)" />
				<rect
					x={left(room)}
					y={top(room)}
					width={CELL}
					height={CELL}
					fill="var(--color-ink)"
					fill-opacity="0.14"
				/>
				<rect x={left(room)} y={top(room)} width={CELL} height={CELL} fill="url(#maze-fog)" />
				<circle
					cx={centerX(room)}
					cy={centerY(room)}
					r="2.6"
					fill="var(--color-paper)"
					fill-opacity="0.55"
					stroke="var(--color-ink)"
					stroke-width="0.2"
					stroke-opacity="0.35"
					stroke-dasharray="0.6 0.5"
				/>
				<text
					x={centerX(room)}
					y={centerY(room) + 1.4}
					text-anchor="middle"
					font-size="4"
					font-weight="800"
					fill="var(--color-ink)"
					fill-opacity="0.4">?</text
				>
			{:else}
				<rect x={left(room)} y={top(room)} width={CELL} height={CELL} fill="var(--color-sand)" />
				<rect
					x={left(room)}
					y={top(room)}
					width={CELL}
					height={CELL}
					fill="var(--color-stage)"
					fill-opacity="0.12"
				/>
				<rect
					x={left(room)}
					y={top(room)}
					width={CELL}
					height={CELL}
					fill="url(#maze-dots)"
					fill-opacity="0.6"
				/>
			{/if}
		{/each}

		<!-- Coffee rings and pencil smudges on the old plan -->
		<g aria-hidden="true" pointer-events="none">
			<ellipse
				cx={boardW * 0.82}
				cy={boardH * 0.18}
				rx="3.2"
				ry="2.4"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="0.4"
				stroke-opacity="0.16"
				transform="rotate(-18 {boardW * 0.82} {boardH * 0.18})"
			/>
			<ellipse
				cx={boardW * 0.2}
				cy={boardH * 0.78}
				rx="4"
				ry="3"
				fill="var(--color-mustard)"
				fill-opacity="0.05"
			/>
		</g>

		<!-- Breadcrumbs: the route already walked, a red pencil line on the plan -->
		{#if trail.length > 1}
			<g aria-hidden="true" pointer-events="none" fill="none" stroke="var(--color-tie-red)">
				<polyline
					points={trail.map((room) => `${centerX(room)},${centerY(room)}`).join(' ')}
					stroke-width="2.2"
					stroke-opacity="0.06"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				<polyline
					points={trail.map((room) => `${centerX(room)},${centerY(room)}`).join(' ')}
					stroke-width="0.8"
					stroke-opacity="0.2"
					stroke-dasharray="1.4 1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
				{#if trail.length > 2}
					{@const previous = trail[trail.length - 2]}
					<line
						x1={centerX(previous)}
						y1={centerY(previous)}
						x2={centerX(game.play.room)}
						y2={centerY(game.play.room)}
						stroke-width="1.3"
						stroke-opacity="0.42"
						stroke-linecap="round"
					/>
				{/if}
			</g>
		{/if}

		<!-- The blueprint frame: a dashed plan border with registration ticks -->
		<g aria-hidden="true" pointer-events="none" fill="none" stroke="var(--color-ink)">
			<rect
				x="0.45"
				y="0.45"
				width={boardW - 0.9}
				height={boardH - 0.9}
				stroke-width="0.28"
				stroke-opacity="0.28"
				stroke-dasharray="1 1.7"
			/>
			<path d="M0.45 2.6V0.45H2.6" stroke-width="0.45" stroke-opacity="0.4" />
			<path d="M{boardW - 2.6} 0.45H{boardW - 0.45}V2.6" stroke-width="0.45" stroke-opacity="0.4" />
			<path d="M0.45 {boardH - 2.6}V{boardH - 0.45}H2.6" stroke-width="0.45" stroke-opacity="0.4" />
			<path
				d="M{boardW - 2.6} {boardH - 0.45}H{boardW - 0.45}V{boardH - 2.6}"
				stroke-width="0.45"
				stroke-opacity="0.4"
			/>
		</g>

		<!-- Ceiling lamps: a warm pool of light that never quite works -->
		<g aria-hidden="true" pointer-events="none">
			{#each rooms as room (room)}
				{@const d = decor[room]}
				{#if visited[room] && room !== maze.goal && d.lamp}
					<g
						class="maze-lamp"
						style:animation-delay="{(-d.lampPhase * 6).toFixed(2)}s"
						style:animation-duration="{(4.5 + d.lampPhase * 3).toFixed(2)}s"
					>
						<circle cx={centerX(room)} cy={centerY(room)} r="5.4" fill="url(#maze-lamp-glow)" />
						<g
							transform="translate({centerX(room)} {top(room) + 1.05})"
							stroke="var(--color-ink)"
							stroke-width="0.2"
							fill="none"
							stroke-linecap="round"
						>
							<line x1="-1.25" y1="-0.6" x2="0" y2="0" />
							<line x1="1.25" y1="-0.6" x2="0" y2="0" />
							<rect
								x="-0.85"
								y="0"
								width="1.7"
								height="0.42"
								rx="0.18"
								fill="var(--color-explosion-yellow)"
							/>
							<circle
								cx="0"
								cy="0.55"
								r="0.32"
								fill="var(--color-explosion-yellow)"
								stroke-width="0.14"
							/>
						</g>
					</g>
				{/if}
			{/each}
		</g>

		<!-- Desks, cabinets, plants, coolers: the office lives in its corners -->
		<g aria-hidden="true" pointer-events="none">
			{#each rooms as room (room)}
				{@const d = decor[room]}
				{#if visited[room] && room !== maze.goal}
					{#if d.corner === 'bottom-left'}
						<MazeOfficeProp
							kind={d.prop}
							x={left(room) + 0.5}
							y={top(room) + 7}
							scale={0.72}
							tilt={d.tilt}
						/>
					{:else if d.corner === 'bottom-right'}
						<MazeOfficeProp
							kind={d.prop}
							x={left(room) + 6.1}
							y={top(room) + 7}
							scale={0.72}
							tilt={d.tilt}
						/>
					{:else}
						<MazeOfficeProp
							kind={d.prop}
							x={left(room) + 6.3}
							y={top(room) + 0.8}
							scale={0.68}
							tilt={d.tilt}
						/>
					{/if}
					{#if d.extra}
						{#if d.extraCorner === 'bottom-left'}
							<MazeOfficeProp
								kind={d.extra}
								x={left(room) + 0.4}
								y={top(room) + 8.15}
								scale={0.5}
								tilt={-d.tilt}
							/>
						{:else if d.extraCorner === 'bottom-right'}
							<MazeOfficeProp
								kind={d.extra}
								x={left(room) + 7.45}
								y={top(room) + 8.15}
								scale={0.5}
							/>
						{:else}
							<MazeOfficeProp
								kind={d.extra}
								x={left(room) + 7.6}
								y={top(room) + 1.3}
								scale={0.46}
							/>
						{/if}
					{/if}
					{#if d.clock && d.corner !== 'top-right' && d.extraCorner !== 'top-right'}
						<MazeOfficeProp kind="clock" x={left(room) + 7.6} y={top(room) + 0.3} scale={0.45} />
					{/if}
					{#if d.plate && d.corner !== 'bottom-left' && d.extraCorner !== 'bottom-left'}
						<g transform="translate({left(room) + 1} {top(room) + 8.95})">
							<rect
								width="2.1"
								height="0.6"
								rx="0.12"
								fill="var(--color-paper)"
								stroke="var(--color-ink)"
								stroke-width="0.12"
							/>
							<path
								d="M0.25 0.25h1.3M0.25 0.42h0.9"
								stroke="var(--color-ink)"
								stroke-width="0.07"
								opacity="0.45"
							/>
							<circle cx="1.85" cy="0.3" r="0.1" fill="var(--color-mustard)" />
						</g>
					{/if}
				{/if}
			{/each}
		</g>

		<!-- Offices found closed until Tuesday: striped floor, a hanging sign and a wax seal -->
		{#each knownClosed as room (room)}
			<g class="maze-closed">
				<title>{m.maze_room_closed_label()}</title>
				<rect
					x={left(room)}
					y={top(room)}
					width={CELL}
					height={CELL}
					fill="url(#maze-closed-stripes)"
					fill-opacity="0.5"
				/>
				<rect
					x={left(room) + 0.7}
					y={top(room) + 0.7}
					width={CELL - 1.4}
					height={CELL - 1.4}
					fill="var(--color-paper)"
					fill-opacity="0.35"
					stroke="var(--color-ink)"
					stroke-width="0.18"
					stroke-dasharray="0.6 0.5"
				/>
				<path
					d="M{left(room) + 3.2} {top(room)}l0.3 1.6M{left(room) + 6.8} {top(room)}l-0.3 1.6"
					stroke="var(--color-ink)"
					stroke-width="0.14"
					fill="none"
				/>
				<g transform="translate({left(room) + 5} {top(room) + 4.4}) rotate(-5)">
					<rect
						x="-2.7"
						y="-2.2"
						width="5.4"
						height="4.4"
						rx="0.35"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="0.28"
					/>
					<rect
						x="-2.7"
						y="-2.2"
						width="5.4"
						height="0.9"
						rx="0.35"
						fill="var(--color-tie-red)"
						stroke="var(--color-ink)"
						stroke-width="0.2"
					/>
					<IconCalendarX x="-1.15" y="-0.9" width="2.3" height="2.3" color="var(--color-ink)" />
					<path d="M-1.6 1.5h3.2" stroke="var(--color-ink)" stroke-width="0.16" opacity="0.45" />
				</g>
				<circle
					cx={left(room) + 8.4}
					cy={top(room) + 8.2}
					r="0.9"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="0.18"
				/>
				<path
					d="M{left(room) + 8.05} {top(room) + 8.2}l0.28 0.3 0.5-0.62"
					stroke="var(--color-paper)"
					stroke-width="0.2"
					fill="none"
				/>
			</g>
		{/each}

		<!-- Documents already found stay on the map, on a little card, with their glow -->
		{#each rooms as room (room)}
			{@const item = maze.items[room]}
			{#if item && visited[room]}
				<g class="maze-found">
					<circle
						cx={left(room) + 2.6}
						cy={top(room) + 2.6}
						r="3"
						fill={ITEM_COLORS[item]}
						fill-opacity="0.3"
						filter="url(#maze-glow)"
					/>
					<rect
						x={left(room) + 0.45}
						y={top(room) + 0.5}
						width="4.3"
						height="4.3"
						rx="0.7"
						fill="var(--color-paper)"
						fill-opacity="0.9"
						stroke="var(--color-ink)"
						stroke-width="0.18"
						stroke-opacity="0.7"
					/>
					<MazeItemIcon
						kind={item}
						x={left(room) + 0.8}
						y={top(room) + 0.8}
						width="3.6"
						height="3.6"
					/>
					{#if carried.includes(item)}
						<g transform="translate({left(room) + 3.9} {top(room) + 3.9})">
							<circle
								r="0.9"
								fill="var(--color-khaki)"
								stroke="var(--color-ink)"
								stroke-width="0.2"
							/>
							<path
								d="M-0.4 0l0.3 0.35 0.55-0.7"
								fill="none"
								stroke="var(--color-paper)"
								stroke-width="0.28"
								stroke-linecap="round"
							/>
						</g>
					{/if}
				</g>
			{/if}
		{/each}

		<!-- The counter with Passierschein B-38 is always marked -->
		<g class="maze-goal">
			<title>{m.maze_goal_label()}</title>
			<circle
				cx={centerX(maze.goal)}
				cy={centerY(maze.goal)}
				r="6.2"
				fill="url(#maze-goal-glow)"
				class="maze-goal-halo"
			/>
			<g transform="translate({left(maze.goal)} {top(maze.goal)})">
				<!-- Queue posts and the red rope -->
				<line x1="1.4" y1="5.4" x2="1.4" y2="7.3" stroke="var(--color-ink)" stroke-width="0.24" />
				<circle
					cx="1.4"
					cy="5.3"
					r="0.36"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.18"
				/>
				<line x1="8.6" y1="5.4" x2="8.6" y2="7.3" stroke="var(--color-ink)" stroke-width="0.24" />
				<circle
					cx="8.6"
					cy="5.3"
					r="0.36"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.18"
				/>
				<path
					d="M1.4 6.2q3.6 0.9 7.2 0"
					fill="none"
					stroke="var(--color-tie-red)"
					stroke-width="0.18"
					stroke-dasharray="0.5 0.4"
				/>
				<!-- The counter itself -->
				<rect
					x="1.1"
					y="7.25"
					width="7.8"
					height="1.9"
					rx="0.35"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.35"
				/>
				<rect
					x="1.1"
					y="7.25"
					width="7.8"
					height="0.5"
					rx="0.25"
					fill="var(--color-paper)"
					fill-opacity="0.35"
				/>
				<rect
					x="2"
					y="6.55"
					width="1.5"
					height="1.1"
					rx="0.15"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="0.15"
					transform="rotate(-6 2.75 7.1)"
				/>
				<rect
					x="6.7"
					y="6.45"
					width="1.3"
					height="1.2"
					rx="0.15"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="0.15"
					transform="rotate(8 7.35 7.05)"
				/>
				<!-- The clerk behind the counter -->
				<circle
					cx="5"
					cy="5.95"
					r="0.75"
					fill="var(--color-skin)"
					stroke="var(--color-ink)"
					stroke-width="0.18"
				/>
				<path
					d="M3.9 7.35q1.1-1 2.2 0"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="0.18"
				/>
				<!-- Hanging sign -->
				<line x1="3.5" y1="0" x2="3.5" y2="1.2" stroke="var(--color-ink)" stroke-width="0.12" />
				<line x1="6.5" y1="0" x2="6.5" y2="1.2" stroke="var(--color-ink)" stroke-width="0.12" />
				<rect
					x="2.4"
					y="1.1"
					width="5.2"
					height="2.5"
					rx="0.3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="0.3"
				/>
				<text
					x="5"
					y="2.55"
					text-anchor="middle"
					font-size="1.5"
					class="maze-sign-text"
					fill="var(--color-ink)"
				>
					B-38
				</text>
				<path
					d="M3.6 3.05h2.8"
					stroke="var(--color-ink)"
					stroke-width="0.1"
					stroke-opacity="0.45"
				/>
			</g>
			<MazeItemIcon
				kind="permit"
				x={left(maze.goal) + 1.35}
				y={top(maze.goal) + 6.05}
				width="3.4"
				height="3.4"
			/>
		</g>

		<!-- Walls and doors, with swing arcs like a real floor plan -->
		<g stroke="var(--color-ink)" stroke-linecap="round" fill="none">
			{#each edges as edge (edge.key)}
				{@const [x1, y1, x2, y2] = edge.points}
				{#if edge.type === 'wall'}
					<g class="maze-wall">
						<line
							{x1}
							{y1}
							{x2}
							{y2}
							stroke-width="1.3"
							stroke-opacity="0.13"
							transform="translate(0.45 0.5)"
						/>
						<line {x1} {y1} {x2} {y2} stroke-width="1.15" />
						<line
							{x1}
							{y1}
							{x2}
							{y2}
							stroke="var(--color-paper)"
							stroke-width="0.26"
							stroke-opacity="0.4"
							transform="translate(-0.16 -0.18)"
						/>
					</g>
				{:else if edge.type === 'door'}
					{@const swing = swingOf(edge.room, edge.direction)}
					<g class="maze-door">
						<line
							{x1}
							{y1}
							{x2}
							{y2}
							stroke-width="0.3"
							stroke-opacity="0.3"
							stroke-dasharray="0.7 1"
						/>
						<line
							x1={swing.hinge[0]}
							y1={swing.hinge[1]}
							x2={swing.leaf[0]}
							y2={swing.leaf[1]}
							stroke-width="0.35"
							stroke-opacity="0.28"
						/>
						<path
							d={swing.arc}
							stroke-width="0.28"
							stroke-opacity="0.24"
							stroke-dasharray="0.6 0.8"
						/>
						<circle
							cx={swing.hinge[0]}
							cy={swing.hinge[1]}
							r="0.42"
							fill="var(--color-ink)"
							stroke="none"
						/>
					</g>
				{/if}
			{/each}
		</g>
		{#each edges as edge (edge.key)}
			{#if edge.type === 'lock' && edge.lock}
				{@const [x1, y1, x2, y2] = edge.points}
				{@const open = carried.includes(edge.lock)}
				{@const swing = swingOf(edge.room, edge.direction)}
				<g opacity={open ? 0.55 : 1}>
					<title>{m.maze_door_locked_label({ item: ITEM_NAMES[edge.lock]() })}</title>
					{#if open}
						<path
							d={swing.arc}
							fill="none"
							stroke={ITEM_COLORS[edge.lock]}
							stroke-width="0.3"
							stroke-opacity="0.45"
							stroke-dasharray="0.6 0.8"
						/>
					{/if}
					<line
						{x1}
						{y1}
						{x2}
						{y2}
						stroke="var(--color-ink)"
						stroke-width="2.6"
						stroke-linecap="round"
					/>
					<line
						{x1}
						{y1}
						{x2}
						{y2}
						stroke={open ? 'var(--color-paper)' : ITEM_COLORS[edge.lock]}
						stroke-width="1.4"
						stroke-linecap="round"
						stroke-dasharray={open ? '1 1.2' : undefined}
					/>
					<circle cx={x1} cy={y1} r="0.5" fill="var(--color-ink)" />
					<circle cx={x2} cy={y2} r="0.5" fill="var(--color-ink)" />
					<circle
						cx={(x1 + x2) / 2}
						cy={(y1 + y2) / 2}
						r="2.6"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="0.65"
					/>
					<circle
						cx={(x1 + x2) / 2}
						cy={(y1 + y2) / 2}
						r="2.2"
						fill="none"
						stroke={ITEM_COLORS[edge.lock]}
						stroke-width="0.4"
					/>
					<MazeItemIcon
						kind={edge.lock}
						x={(x1 + x2) / 2 - 1.9}
						y={(y1 + y2) / 2 - 1.9}
						width="3.8"
						height="3.8"
					/>
				</g>
			{/if}
		{/each}

		<!-- A blocked move flashes the wall or door it hit, so a bump reads as feedback -->
		{#if bumpLine && game.lastBump}
			{@const [x1, y1, x2, y2] = bumpLine}
			{#key game.lastBump.count}
				<line
					class="maze-bump"
					{x1}
					{y1}
					{x2}
					{y2}
					stroke="var(--color-tie-red)"
					stroke-width="2.4"
					stroke-linecap="round"
					fill="none"
				/>
			{/key}
		{/if}

		<!-- The clerk: the player's token, stamp in hand -->
		<g
			class="maze-pawn"
			style:transform="translate({centerX(game.play.room)}px, {centerY(game.play.room)}px)"
		>
			{#key game.play.room}
				<g class="maze-clerk">
					<ellipse cx="0" cy="3.9" rx="2.9" ry="0.8" fill="var(--color-ink)" fill-opacity="0.22" />
					<g class="maze-clerk-bob">
						<!-- Legs and shoes -->
						<path
							d="M-1.1 3.1v1.1M1.1 3.1v1.1"
							stroke="var(--color-ink)"
							stroke-width="0.4"
							stroke-linecap="round"
						/>
						<ellipse cx="-1.2" cy="4.2" rx="0.55" ry="0.28" fill="var(--color-ink)" />
						<ellipse cx="1.2" cy="4.2" rx="0.55" ry="0.28" fill="var(--color-ink)" />
						<!-- Jacket, shirt and tie -->
						<path
							d="M-2.2 0.1q2.2-1.1 4.4 0l0.4 3.2q-2.6 0.9-5.2 0z"
							fill="var(--color-banner-slate)"
							stroke="var(--color-ink)"
							stroke-width="0.45"
							stroke-linejoin="round"
						/>
						<path
							d="M-0.75 0.15h1.5l0.25 2.5-1 0.65-1-0.65z"
							fill="var(--color-paper)"
							stroke="var(--color-ink)"
							stroke-width="0.25"
						/>
						<path
							d="M0 0.4l0.45 1.15-0.45 1.35-0.45-1.35z"
							fill="var(--color-tie-red)"
							stroke="var(--color-ink)"
							stroke-width="0.15"
						/>
						<rect
							x="-1.75"
							y="1.35"
							width="0.7"
							height="0.45"
							rx="0.08"
							fill="var(--color-explosion-yellow)"
							stroke="var(--color-ink)"
							stroke-width="0.12"
						/>
						<!-- Arms -->
						<path
							d="M-2 0.9l-0.9 1.7M2 0.9l0.9 1.5"
							fill="none"
							stroke="var(--color-ink)"
							stroke-width="0.45"
							stroke-linecap="round"
						/>
						<!-- Clipboard -->
						<g transform="translate(-3.1 2.2) rotate(-14)">
							<rect
								x="-0.85"
								y="-1.1"
								width="1.7"
								height="2.2"
								rx="0.18"
								fill="var(--color-paper)"
								stroke="var(--color-ink)"
								stroke-width="0.25"
							/>
							<rect
								x="-0.35"
								y="-1.25"
								width="0.7"
								height="0.35"
								rx="0.1"
								fill="var(--color-banner-slate)"
								stroke="var(--color-ink)"
								stroke-width="0.15"
							/>
							<path
								d="M-0.55-0.55h1.1M-0.55-0.15h1.1M-0.55 0.25h0.7"
								stroke="var(--color-ink)"
								stroke-width="0.1"
								opacity="0.5"
							/>
						</g>
						<!-- The stamp -->
						<g transform="translate(2.7 2.1) rotate(16)">
							<rect
								x="-0.55"
								y="-0.1"
								width="1.1"
								height="0.8"
								rx="0.15"
								fill={stampColor}
								stroke="var(--color-ink)"
								stroke-width="0.2"
							/>
							<rect
								x="-0.3"
								y="-0.95"
								width="0.6"
								height="0.9"
								rx="0.22"
								fill="var(--color-mustard)"
								stroke="var(--color-ink)"
								stroke-width="0.2"
							/>
						</g>
						<!-- Head -->
						<circle
							cx="0"
							cy="-2.4"
							r="2"
							fill="var(--color-skin)"
							stroke="var(--color-ink)"
							stroke-width="0.45"
						/>
						<circle
							cx="-1.9"
							cy="-2.3"
							r="0.35"
							fill="var(--color-skin)"
							stroke="var(--color-ink)"
							stroke-width="0.25"
						/>
						<!-- Hair, glasses, eyes, moustache -->
						<path
							d="M-2-2.9a2 2 0 0 1 4 0q-1.1-0.7-2.1-0.65-1 0-1.9 0.65z"
							fill="var(--color-ink)"
						/>
						<circle
							cx="-0.65"
							cy="-2.3"
							r="0.48"
							fill="var(--color-paper)"
							fill-opacity="0.35"
							stroke="var(--color-ink)"
							stroke-width="0.18"
						/>
						<circle
							cx="0.65"
							cy="-2.3"
							r="0.48"
							fill="var(--color-paper)"
							fill-opacity="0.35"
							stroke="var(--color-ink)"
							stroke-width="0.18"
						/>
						<path d="M-0.17-2.3h0.34" stroke="var(--color-ink)" stroke-width="0.15" />
						<circle cx="-0.65" cy="-2.3" r="0.12" fill="var(--color-ink)" />
						<circle cx="0.65" cy="-2.3" r="0.12" fill="var(--color-ink)" />
						<path
							d="M-0.35-1.55q0.35-0.25 0.7 0"
							fill="none"
							stroke="var(--color-ink)"
							stroke-width="0.2"
							stroke-linecap="round"
						/>
					</g>
				</g>
			{/key}
		</g>

		<!-- The paper ages towards the edges -->
		<rect
			x="0"
			y="0"
			width={boardW}
			height={boardH}
			fill="url(#maze-vignette)"
			pointer-events="none"
		/>
	</svg>
</div>

<style>
	.maze-sign-text {
		font-family: var(--font-display);
		font-weight: 700;
	}

	.maze-pawn {
		transform-box: view-box;
	}

	.maze-motion .maze-pawn {
		transition: transform 170ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.maze-clerk {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.maze-motion .maze-clerk {
		animation: clerk-hop 260ms ease-out;
	}

	.maze-motion .maze-clerk-bob {
		animation: clerk-idle 3.2s ease-in-out infinite;
	}

	.maze-motion .maze-lamp {
		animation-name: lamp-flicker;
		animation-iteration-count: infinite;
		animation-timing-function: linear;
	}

	.maze-motion .maze-goal-halo {
		animation: goal-breathe 2.8s ease-in-out infinite;
	}

	.maze-bump {
		animation: bump-flash 450ms ease-out forwards;
	}

	@keyframes bump-flash {
		0% {
			stroke-opacity: 0.9;
			stroke-width: 3.2;
		}
		100% {
			stroke-opacity: 0;
			stroke-width: 1.6;
		}
	}

	@keyframes clerk-hop {
		0% {
			transform: scale(1);
		}
		35% {
			transform: scale(1.14) translateY(-0.35px) rotate(-3deg);
		}
		65% {
			transform: scale(0.92) translateY(0.15px) rotate(2deg);
		}
		100% {
			transform: scale(1) translateY(0) rotate(0);
		}
	}

	@keyframes clerk-idle {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-0.22px);
		}
	}

	@keyframes lamp-flicker {
		0%,
		100% {
			opacity: 0.95;
		}
		3% {
			opacity: 0.45;
		}
		5% {
			opacity: 1;
		}
		7% {
			opacity: 0.7;
		}
		9% {
			opacity: 0.95;
		}
		42% {
			opacity: 0.9;
		}
		44% {
			opacity: 0.35;
		}
		46% {
			opacity: 0.95;
		}
		70% {
			opacity: 0.9;
		}
		72% {
			opacity: 0.55;
		}
		74% {
			opacity: 0.95;
		}
	}

	@keyframes goal-breathe {
		50% {
			opacity: 0.55;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.maze-pawn {
			transition: none;
		}
		.maze-clerk,
		.maze-clerk-bob,
		.maze-lamp,
		.maze-goal-halo {
			animation: none;
		}
		.maze-bump {
			animation: none;
			stroke-opacity: 0.6;
		}
	}
</style>
