<!--
	Tanker Parking (roadmap 3.2): a sliding block puzzle. Drag ships along their axis to clear a
	lane and ease the tanker out of the harbor. There are no lives: the move counter and a star
	rating against the solver's par decide how well a level went.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import ParkingBoard from '#lib/components/ParkingBoard.svelte';
	import ParkingLevelSelect from '#lib/components/ParkingLevelSelect.svelte';
	import ParkingStars from '#lib/components/ParkingStars.svelte';
	import ParkingWinPanel from '#lib/components/ParkingWinPanel.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { TANKER_INDEX } from '#lib/game/parking/board.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { ParkingGame } from '#lib/stores/parkingGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconLightbulb from '~icons/lucide/lightbulb';
	import IconList from '~icons/lucide/list';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconUndo from '~icons/lucide/undo-2';
	import { tutorialSteps } from './tutorial.js';

	const game = new ParkingGame();
	const reducedMotion = prefersReducedMotion();
	const modeName = m.mode_parking_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.load();
		showTutorial = firstPlay('parking');
	});

	// The win panel waits until the tanker has sailed out
	let showWin = $state(false);
	$effect(() => {
		if (!game.won) {
			showWin = false;
			return;
		}
		const timer = setTimeout(() => (showWin = true), reducedMotion ? 200 : 800);
		return () => clearTimeout(timer);
	});

	const playing = $derived(game.screen === 'play');
	const title = $derived(
		playing ? `${modeName} · ${m.parking_level_label({ number: game.levelIndex + 1 })}` : modeName
	);
	const tierName = $derived(
		{
			easy: m.parking_tier_easy(),
			medium: m.parking_tier_medium(),
			hard: m.parking_tier_hard()
		}[game.level.tier]
	);

	/** A rounded rectangle path, for the ships on the share card */
	function roundedRect(
		context: CanvasRenderingContext2D,
		x: number,
		y: number,
		width: number,
		height: number,
		radius: number
	) {
		const r = Math.min(radius, width / 2, height / 2);
		context.beginPath();
		context.moveTo(x + r, y);
		context.arcTo(x + width, y, x + width, y + height, r);
		context.arcTo(x + width, y + height, x, y + height, r);
		context.arcTo(x, y + height, x, y, r);
		context.arcTo(x, y, x + width, y, r);
		context.closePath();
	}

	/** Draws the solved harbor into the share card: water, waves, dock, rocks and the fleet */
	function drawBoard(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
		const { width, height, pieces, rocks } = game.puzzle;
		const cell = size / Math.max(width, height);
		const left = x + (size - cell * width) / 2;
		const top = y + (size - cell * height) / 2;
		const boardWidth = cell * width;
		const boardHeight = cell * height;

		context.save();
		const water = context.createLinearGradient(0, top, 0, top + boardHeight);
		water.addColorStop(0, '#8ed0ec');
		water.addColorStop(0.55, '#54b0dc');
		water.addColorStop(1, '#2f7fb4');
		context.fillStyle = water;
		context.fillRect(left, top, boardWidth, boardHeight);

		// Wave lines across the water
		context.strokeStyle = 'rgba(255,255,255,0.35)';
		context.lineWidth = Math.max(1, cell * 0.025);
		for (let row = 1; row <= height * 2; row++) {
			const waveY = top + (row * boardHeight) / (height * 2 + 0.5);
			context.beginPath();
			for (let step = 0; step <= width * 4; step++) {
				const waveX = left + (step * boardWidth) / (width * 4);
				const offset = Math.sin(step * 1.7 + row * 1.3) * cell * 0.035;
				if (step === 0) context.moveTo(waveX, waveY + offset);
				else context.lineTo(waveX, waveY + offset);
			}
			context.stroke();
		}

		// Dock planks along the bottom
		const dock = Math.max(3, cell * 0.24);
		context.fillStyle = '#d9b27c';
		context.fillRect(left, top + boardHeight - dock, boardWidth, dock);
		context.fillStyle = 'rgba(138,90,43,0.5)';
		for (let plank = 1; plank < width * 3; plank++) {
			const plankX = left + (plank * boardWidth) / (width * 3);
			context.fillRect(plankX, top + boardHeight - dock, 1, dock);
		}

		// Rocks, each with a shadow and a ring of foam
		for (const [row, col] of rocks) {
			const centerX = left + (col + 0.5) * cell;
			const centerY = top + (row + 0.5) * cell;
			context.fillStyle = 'rgba(17,17,17,0.15)';
			context.beginPath();
			context.ellipse(centerX, centerY + cell * 0.28, cell * 0.34, cell * 0.1, 0, 0, Math.PI * 2);
			context.fill();
			context.strokeStyle = 'rgba(255,255,255,0.6)';
			context.lineWidth = Math.max(1, cell * 0.04);
			context.setLineDash([cell * 0.08, cell * 0.09]);
			context.beginPath();
			context.ellipse(centerX, centerY + cell * 0.2, cell * 0.4, cell * 0.12, 0, 0, Math.PI * 2);
			context.stroke();
			context.setLineDash([]);
			context.fillStyle = '#6a7c9b';
			context.strokeStyle = '#111111';
			context.lineWidth = Math.max(2, cell * 0.06);
			context.beginPath();
			context.moveTo(centerX - cell * 0.36, centerY + cell * 0.28);
			context.lineTo(centerX - cell * 0.42, centerY + cell * 0.04);
			context.lineTo(centerX - cell * 0.24, centerY - cell * 0.24);
			context.lineTo(centerX + cell * 0.02, centerY - cell * 0.36);
			context.lineTo(centerX + cell * 0.28, centerY - cell * 0.26);
			context.lineTo(centerX + cell * 0.42, centerY + cell * 0.02);
			context.lineTo(centerX + cell * 0.36, centerY + cell * 0.28);
			context.closePath();
			context.fill();
			context.stroke();
		}

		// The exit gap in the harbor wall at the tanker's row, under the fleet
		context.fillStyle = '#f5c83a';
		context.fillRect(
			left + boardWidth - cell * 0.12,
			top + pieces[TANKER_INDEX].line * cell,
			cell * 0.12,
			cell
		);

		// The fleet, the tanker at the exit
		const tones = ['#4a78c8', '#a8a45a', '#ddb93c', '#6a7c9b', '#d9a98a'];
		pieces.forEach((piece, index) => {
			const at = index === TANKER_INDEX ? width - piece.length : game.positions[index];
			const pieceX = left + (piece.axis === 'h' ? at : piece.line) * cell + cell * 0.06;
			const pieceY = top + (piece.axis === 'h' ? piece.line : at) * cell + cell * 0.06;
			const pieceW = (piece.axis === 'h' ? piece.length : 1) * cell - cell * 0.12;
			const pieceH = (piece.axis === 'h' ? 1 : piece.length) * cell - cell * 0.12;
			context.fillStyle = piece.isTanker ? '#e5484d' : tones[index % tones.length];
			context.strokeStyle = '#111111';
			context.lineWidth = Math.max(2, cell * 0.05);
			roundedRect(context, pieceX, pieceY, pieceW, pieceH, Math.min(pieceW, pieceH) * 0.22);
			context.fill();
			context.stroke();

			context.strokeStyle = 'rgba(255,255,255,0.55)';
			context.lineWidth = Math.max(1, cell * 0.025);
			context.beginPath();
			context.moveTo(pieceX + pieceW * 0.12, pieceY + pieceH * 0.5);
			context.lineTo(pieceX + pieceW * 0.88, pieceY + pieceH * 0.5);
			context.stroke();

			if (piece.isTanker) {
				// Round fuel tanks and a couple of deck containers
				context.fillStyle = '#ffffff';
				context.strokeStyle = '#111111';
				context.lineWidth = Math.max(1, cell * 0.03);
				for (let tank = 0; tank < piece.length + 1; tank++) {
					const tankX = pieceX + pieceW * (0.24 + (tank * 0.56) / (piece.length + 1));
					context.beginPath();
					context.arc(
						tankX,
						pieceY + pieceH * 0.52,
						Math.min(pieceW, pieceH) * 0.12,
						0,
						Math.PI * 2
					);
					context.fill();
					context.stroke();
				}
				context.fillStyle = '#38bdf8';
				context.fillRect(
					pieceX + pieceW * 0.08,
					pieceY + pieceH * 0.24,
					pieceW * 0.1,
					pieceH * 0.2
				);
				context.fillStyle = '#facc15';
				context.fillRect(
					pieceX + pieceW * 0.08,
					pieceY + pieceH * 0.56,
					pieceW * 0.1,
					pieceH * 0.2
				);
			} else if (piece.length >= 3) {
				const colors = ['#f97316', '#38bdf8', '#facc15'];
				for (let box = 0; box < 3; box++) {
					context.fillStyle = colors[box % colors.length];
					if (piece.axis === 'h') {
						context.fillRect(
							pieceX + pieceW * (0.28 + box * 0.2),
							pieceY + pieceH * 0.3,
							pieceW * 0.16,
							pieceH * 0.4
						);
					} else {
						context.fillRect(
							pieceX + pieceW * 0.3,
							pieceY + pieceH * (0.28 + box * 0.2),
							pieceW * 0.4,
							pieceH * 0.16
						);
					}
				}
			}
		});

		// The exit gap in the harbor wall at the tanker's row
		context.strokeStyle = '#111111';
		context.lineWidth = 3;
		context.strokeRect(left, top, boardWidth, boardHeight);
		context.restore();
	}
</script>

<GameShell
	{title}
	confirmLeave={playing && !showWin}
	backTo={playing ? () => game.backToSelect() : undefined}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.parking_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.parking_help_button()}</span>
		</button>
	{/snippet}

	{#if playing}
		<!-- The HUD, the harbor and the buttons share one width, as wide as the height allows -->
		<section
			data-tutorial="playfield"
			class="mx-auto flex w-full flex-col items-center gap-2"
			style:max-width="max(16rem, min(100%, calc((100dvh - 17rem) * {game.puzzle.width /
				game.puzzle.height} + 1.75rem)))"
		>
			<div
				class="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1.5 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<p class="text-sm font-bold">
					<span class="block text-xs tracking-wide uppercase">{tierName}</span>
					<span class="sr-only">{m.parking_level_label({ number: game.levelIndex + 1 })}</span>
				</p>
				<p role="status" class="flex items-baseline gap-3 font-display font-bold tabular-nums">
					<span class="text-2xl leading-none">{m.parking_moves_count({ moves: game.moves })}</span>
					<span class="text-sm">{m.parking_par_count({ par: game.par })}</span>
					{#if game.best !== null}
						<span class="text-sm">{m.parking_level_best({ moves: game.best })}</span>
					{/if}
				</p>
				<ParkingStars stars={game.won ? game.stars : game.currentStars} class="size-5" />
			</div>

			<ParkingBoard {game} {reducedMotion} />

			{#if game.hint}
				<p
					role="status"
					class="rounded-md border-2 border-explosion-yellow bg-paper px-3 py-1 text-center text-sm font-bold"
				>
					{m.parking_hint_text()}
				</p>
			{/if}

			<div class="flex flex-wrap items-center justify-center gap-2">
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					disabled={game.hintsLeft === 0 || game.won || game.hint !== null}
					onclick={() => game.showHint()}
				>
					<IconLightbulb class="size-4" aria-hidden="true" />
					{m.parking_hint_button({ count: game.hintsLeft })}
				</button>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					disabled={game.moves === 0 || game.won}
					onclick={() => game.undo()}
				>
					<IconUndo class="size-4" aria-hidden="true" />
					{m.parking_undo()}
				</button>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					disabled={game.isAtStart && game.moves === 0}
					onclick={() => game.retry()}
				>
					<IconRotate class="size-4" aria-hidden="true" />
					{m.parking_restart()}
				</button>
				<button
					type="button"
					class="btn-chunky px-3 py-1 text-sm"
					onclick={() => game.backToSelect()}
				>
					<IconList class="size-4" aria-hidden="true" />
					{m.parking_back_to_levels()}
				</button>
			</div>
		</section>
	{:else}
		<div data-tutorial="playfield" class="flex min-h-0 flex-1 flex-col">
			<ParkingLevelSelect {game} />
		</div>
	{/if}

	<InteractiveTutorial
		open={showTutorial}
		title={m.parking_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.parking_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>
</GameShell>

<ParkingWinPanel
	open={showWin}
	stars={game.stars}
	moves={game.moves}
	par={game.par}
	best={game.best}
	isNewBest={game.isNewBest}
	hasNext={game.hasNext}
	totalStars={game.totalStars}
	{modeName}
	{drawBoard}
	onNext={() => game.nextLevel()}
	onRetry={() => game.retry()}
	onLevels={() => game.backToSelect()}
/>
