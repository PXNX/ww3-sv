<!--
	Bureaucracy Maze (roadmap 3.10): a top-down maze of offices. Find the counter with Passierschein
	B-38, collect the stamps and forms that open locked doors and turn around at offices that are
	closed until Tuesday. There is no timer and there are no lives, so nothing can be lost; the
	score is the number of steps, fewer is better. The size cards double as the level choice: picking
	one starts a fresh maze right away, and the back link returns to them.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import MazeBoard from '#lib/components/MazeBoard.svelte';
	import MazeItemIcon from '#lib/components/MazeItemIcon.svelte';
	import MazeSizePicker from '#lib/components/MazeSizePicker.svelte';
	import { ITEM_NAMES } from '#lib/components/mazeItems.js';
	import MazeWinPanel from '#lib/components/MazeWinPanel.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import type { SizeId } from '#lib/game/maze/difficulty.js';
	import { drawMazeBoard } from '#lib/game/maze/drawBoard.js';
	import { ITEM_KINDS } from '#lib/game/maze/maze.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { MazeGame } from '#lib/stores/mazeGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import { tutorialSteps } from './tutorial.js';

	const game = new MazeGame();
	const reducedMotion = prefersReducedMotion();
	const modeName = m.mode_maze_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		showTutorial = firstPlay('maze');
		if (import.meta.env.DEV) (window as unknown as { __ww3_maze?: MazeGame }).__ww3_maze = game;
	});

	// The win panel waits a moment so the last step can be seen
	let showWin = $state(false);
	$effect(() => {
		if (!game.won) {
			showWin = false;
			return;
		}
		const timer = setTimeout(() => (showWin = true), reducedMotion ? 200 : 700);
		return () => clearTimeout(timer);
	});

	const sizeName: Record<SizeId, () => string> = {
		small: m.maze_size_small,
		medium: m.maze_size_medium,
		large: m.maze_size_large
	};

	const playing = $derived(game.screen === 'play');
	const title = $derived(
		playing ? (game.isDaily ? m.maze_daily() : `${modeName} · ${sizeName[game.size]()}`) : modeName
	);
	/** The documents this maze hides, in a fixed order, found or not */
	const slots = $derived(
		[...game.needed]
			.sort((a, b) => ITEM_KINDS.indexOf(a) - ITEM_KINDS.indexOf(b))
			.map((kind) => ({ kind, found: game.collected.includes(kind) }))
	);
	const notice = $derived.by(() => {
		const current = game.notice;
		if (!current) return m.maze_notice_idle();
		switch (current.kind) {
			case 'pickup':
				return m.maze_notice_pickup({ item: ITEM_NAMES[current.item]() });
			case 'locked':
				return m.maze_notice_locked({ item: ITEM_NAMES[current.item]() });
			case 'closed':
				return m.maze_notice_closed();
			default:
				return m.maze_notice_wall();
		}
	});
</script>

<GameShell {title} backTo={playing ? () => game.backToSelect() : undefined}>
	{#snippet actions()}
		{#if playing}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={m.maze_help_button()}
				onclick={() => (showTutorial = true)}
			>
				<IconHelp class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">{m.maze_help_button()}</span>
			</button>
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				disabled={game.steps === 0 && !game.won}
				aria-label={m.maze_restart()}
				onclick={() => game.restart()}
			>
				<IconRotate class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">{m.maze_restart()}</span>
			</button>
		{/if}
	{/snippet}

	{#if playing}
		<!-- The maze takes all the height the HUD and the buttons leave, as large as fits -->
		<section
			data-tutorial="playfield"
			class="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col items-center gap-2"
		>
			<div
				class="maze-plaque relative flex w-full shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1.5 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<p role="status" class="flex items-baseline gap-3 font-display font-bold tabular-nums">
					<span dir="auto" class="text-2xl leading-none"
						>{m.maze_steps_count({ steps: game.steps })}</span
					>
					{#if game.best !== null}
						<span dir="auto" class="text-sm">{m.maze_best_steps({ steps: game.best })}</span>
					{/if}
				</p>
				<ul class="flex items-center gap-1" aria-label={m.maze_inventory_title()}>
					{#each slots as slot (slot.kind)}
						<li
							class="relative flex size-8 items-center justify-center rounded-[5px_2px_6px_3px] border border-ink/25 shadow-[1px_1px_0_var(--color-ink)] {slot.found
								? 'bg-explosion-yellow/25'
								: 'bg-sand/60'}"
							aria-label={slot.found
								? m.maze_slot_found({ item: ITEM_NAMES[slot.kind]() })
								: m.maze_slot_missing()}
							title={slot.found ? ITEM_NAMES[slot.kind]() : m.maze_slot_missing()}
						>
							<MazeItemIcon
								kind={slot.kind}
								class="size-7 {slot.found ? '' : 'opacity-25 grayscale'}"
							/>
							{#if slot.found}
								<span
									class="absolute -top-1 -right-1 size-2 rounded-full border border-ink bg-khaki"
									aria-hidden="true"
								></span>
							{/if}
						</li>
					{/each}
				</ul>
			</div>

			<div
				class="flex min-h-[14rem] w-full flex-1 items-center justify-center"
				style:container-type="size"
			>
				<!-- 1.125rem: the board's padding and border around the floor plan -->
				<div
					class="relative w-full"
					style:max-width="calc((100cqh - 1.125rem) * {game.maze.width / game.maze.height} + 1.125rem)"
				>
					<span class="maze-tape maze-tape-start" aria-hidden="true"></span>
					<span class="maze-tape maze-tape-end" aria-hidden="true"></span>
					<MazeBoard {game} {reducedMotion} disabled={showTutorial || showWin} />
				</div>
			</div>

			<div class="flex min-h-10 shrink-0 items-start justify-center">
				<p
					class="maze-memo relative max-w-full border-b-2 border-dashed border-ink/25 px-4 pt-1.5 pb-0.5 text-center text-sm font-bold"
					class:maze-memo-alert={game.notice?.kind === 'locked' || game.notice?.kind === 'closed'}
					class:maze-memo-good={game.notice?.kind === 'pickup'}
					role="status"
					aria-live="polite"
				>
					{#key game.noticeCount}
						<span class="pop-in inline-block" dir="auto">{notice}</span>
					{/key}
				</p>
			</div>
		</section>
	{:else}
		<div data-tutorial="playfield" class="flex min-h-0 flex-1 flex-col">
			<MazeSizePicker {game} />
		</div>
	{/if}

	<InteractiveTutorial
		open={showTutorial}
		title={m.maze_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.maze_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>
</GameShell>

<MazeWinPanel
	open={showWin}
	stars={game.stars}
	steps={game.steps}
	par={game.par}
	best={game.best}
	isNewBest={game.isNewBest}
	{modeName}
	drawBoard={(context, x, y, size) =>
		drawMazeBoard(game.maze, game.play.visited, context, x, y, size)}
	onNew={() => game.again()}
	onRetry={() => game.restart()}
	onSizes={() => game.backToSelect()}
/>

<style>
	/* Brass screws in the corners of the step plaque */
	.maze-plaque::before,
	.maze-plaque::after {
		content: '';
		position: absolute;
		width: 0.34rem;
		height: 0.34rem;
		border-radius: 9999px;
		background: color-mix(in srgb, var(--color-ink) 28%, transparent);
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.35);
	}
	.maze-plaque::before {
		left: 0.28rem;
		top: 0.28rem;
	}
	.maze-plaque::after {
		right: 0.28rem;
		bottom: 0.28rem;
	}

	/* A strip of tape holding the floor plan to the wall */
	.maze-tape {
		position: absolute;
		z-index: 10;
		top: -0.4rem;
		width: 2.6rem;
		height: 0.85rem;
		pointer-events: none;
		background: color-mix(in srgb, var(--color-mustard) 45%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-ink) 18%, transparent);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}
	.maze-tape-start {
		left: 8%;
		rotate: -4deg;
	}
	.maze-tape-end {
		right: 8%;
		rotate: 3deg;
	}

	/* The status line as a memo slip pinned under the board */
	.maze-memo {
		background: color-mix(in srgb, var(--color-paper) 82%, var(--color-sand));
		border-radius: 4px 2px 5px 3px;
		box-shadow: 2px 2px 0 color-mix(in srgb, var(--color-ink) 14%, transparent);
	}
	.maze-memo::before {
		content: '';
		position: absolute;
		top: -0.32rem;
		left: 50%;
		width: 2.2rem;
		height: 0.6rem;
		translate: -50% 0;
		rotate: -2deg;
		background: color-mix(in srgb, var(--color-sky) 55%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-ink) 14%, transparent);
	}
	.maze-memo-alert {
		color: var(--color-tie-red);
	}
	.maze-memo-good {
		color: color-mix(in srgb, var(--color-khaki) 78%, var(--color-ink));
	}

	@media (prefers-reduced-motion: reduce) {
		.maze-tape,
		.maze-memo::before {
			rotate: 0deg;
		}
	}
</style>
