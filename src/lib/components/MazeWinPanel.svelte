<!--
	Finished-run panel for the Bureaucracy Maze, filed as an approved document: punched holes, a
	red margin, a worn B-38 approval stamp and the numbers as form fields. There are no lives and
	no game over, so this only shows the stars, the steps against the shortest way and the best,
	then offers a new maze, the same maze again or the size picker.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import Confetti from './Confetti.svelte';
	import ResultCharacter from './ResultCharacter.svelte';
	import MazeItemIcon from './MazeItemIcon.svelte';
	import MazeStars from './MazeStars.svelte';
	import ShareButton from './ShareButton.svelte';
	import IconList from '~icons/lucide/list';
	import IconPaperclip from '~icons/lucide/paperclip';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconShuffle from '~icons/lucide/shuffle';

	let {
		open,
		stars,
		steps,
		par,
		best,
		isNewBest,
		modeName,
		drawBoard,
		onNew,
		onRetry,
		onSizes
	}: {
		open: boolean;
		stars: number;
		steps: number;
		/** Steps of the shortest way */
		par: number;
		best: number | null;
		isNewBest: boolean;
		modeName: string;
		drawBoard?: ScoreCard['drawBoard'];
		onNew: () => void;
		onRetry: () => void;
		onSizes: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="maze-win-title"
	oncancel={(event) => event.preventDefault()}
>
	<div
		class="maze-file sticker relative modal-box flex max-h-[92dvh] flex-col items-center gap-3 overflow-y-auto border-3 border-ink p-5 pt-7 text-center"
		style:--tilt="1deg"
	>
		{#if isNewBest}
			<Confetti />
		{/if}

		<!-- Punched filing holes and the red margin of a form -->
		{#each ['top-1/4', 'top-1/2', 'top-3/4'] as position (position)}
			<span class="maze-hole {position}" aria-hidden="true"></span>
		{/each}
		<IconPaperclip class="absolute top-2 right-5 size-5 rotate-12 text-ink/50" aria-hidden="true" />

		<!-- The approval stamp, worn and slightly off the line -->
		<div
			class="maze-stamp pointer-events-none absolute top-1 right-1 rotate-12 opacity-60"
			aria-hidden="true"
		>
			<svg viewBox="0 0 100 100" class="size-24 text-tie-red sm:size-28">
				<defs>
					<filter id="maze-stamp-wear" x="-20%" y="-20%" width="140%" height="140%">
						<feTurbulence
							type="fractalNoise"
							baseFrequency="0.9"
							numOctaves="2"
							seed="7"
							result="noise"
						/>
						<feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8" />
					</filter>
				</defs>
				<g filter="url(#maze-stamp-wear)" fill="none" stroke="currentColor">
					<circle cx="50" cy="50" r="46" stroke-width="3" stroke-dasharray="4 2.5" />
					<circle cx="50" cy="50" r="38" stroke-width="2" />
					<text
						x="50"
						y="45"
						text-anchor="middle"
						font-size="19"
						font-weight="800"
						fill="currentColor"
						stroke="none"
						font-family="'Baloo 2', sans-serif">B-38</text
					>
					<path d="M32 55h36" stroke-width="1.5" />
					<path
						d="M39 64l6 6 15-17"
						stroke-width="4"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</g>
			</svg>
		</div>

		<MazeItemIcon kind="permit" class="size-16" />
		<h2 id="maze-win-title" class="max-w-[22ch] text-3xl font-bold" dir="auto">
			{m.maze_win_title()}
		</h2>
		<ResultCharacter mode="maze" outcome="won" class="w-20" />
		<MazeStars {stars} class="size-12" />
		<p class="max-w-[34ch] text-sm" dir="auto">{m.maze_win_line()}</p>

		<dl class="grid w-full grid-cols-3 gap-2 text-center">
			<div class="maze-stat relative rounded-[6px_3px_7px_4px] border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold" dir="auto">{m.maze_steps()}</dt>
				<dd class="font-display text-2xl font-bold text-tie-red tabular-nums">{steps}</dd>
			</div>
			<div class="maze-stat relative rounded-[6px_3px_7px_4px] border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold" dir="auto">{m.maze_par()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{par}</dd>
			</div>
			<div class="maze-stat relative rounded-[6px_3px_7px_4px] border-2 border-ink bg-sand p-1">
				<dt class="text-xs font-bold" dir="auto">{m.maze_best()}</dt>
				<dd class="font-display text-2xl font-bold tabular-nums">{best ?? steps}</dd>
			</div>
		</dl>

		{#if isNewBest}
			<span class="maze-approved pop-in relative px-3 py-0.5 font-display text-lg font-bold">
				{m.maze_new_best()}
			</span>
		{/if}

		<div class="flex flex-wrap items-center justify-center gap-3">
			<button type="button" class="btn-chunky bg-khaki text-lg" onclick={onNew}>
				<IconShuffle class="size-5" aria-hidden="true" />
				{m.maze_new_maze()}
			</button>
			<button type="button" class="btn-chunky" onclick={onRetry}>
				<IconRotate class="size-5" aria-hidden="true" />
				{m.maze_same_maze()}
			</button>
			<button type="button" class="btn-chunky" onclick={onSizes}>
				<IconList class="size-5" aria-hidden="true" />
				{m.maze_back_to_sizes()}
			</button>
		</div>

		{#if isNewBest}
			<ShareButton {modeName} score={steps} {drawBoard} />
		{/if}

		<!-- The barcode of a form that will never be scanned -->
		<span class="maze-barcode" aria-hidden="true"></span>
	</div>
</dialog>

<style>
	.maze-file::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 1.2rem;
		width: 2px;
		background: color-mix(in srgb, var(--color-tie-red) 35%, transparent);
		pointer-events: none;
	}

	.maze-hole {
		position: absolute;
		left: 0.55rem;
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 9999px;
		background: var(--color-sand);
		box-shadow: inset 0 1px 2px rgb(0 0 0 / 0.35);
		border: 1px solid color-mix(in srgb, var(--color-ink) 25%, transparent);
	}

	.maze-stat::after {
		content: '';
		position: absolute;
		inset: auto 0.4rem 0.3rem;
		border-bottom: 1px dashed color-mix(in srgb, var(--color-ink) 30%, transparent);
	}

	.maze-approved {
		display: inline-block;
		color: var(--color-tie-red);
		border: 2px solid currentColor;
		border-radius: 4px 2px 5px 3px;
		rotate: -4deg;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		box-shadow: inset 0 0 0 2px var(--color-paper);
	}

	.maze-approved::before,
	.maze-approved::after {
		content: '★';
		margin: 0 0.35em;
		font-size: 0.7em;
		vertical-align: 0.15em;
	}

	.maze-barcode {
		display: block;
		width: 6rem;
		height: 0.7rem;
		opacity: 0.5;
		background: repeating-linear-gradient(
			90deg,
			var(--color-ink) 0 2px,
			transparent 2px 4px,
			var(--color-ink) 4px 5px,
			transparent 5px 8px,
			var(--color-ink) 8px 11px,
			transparent 11px 13px
		);
	}

	.maze-stamp {
		transform-origin: center;
		animation: stamp-slam 460ms cubic-bezier(0.2, 1.4, 0.4, 1) 140ms both;
	}

	@keyframes stamp-slam {
		0% {
			transform: scale(1.9);
			opacity: 0;
		}
		55% {
			transform: scale(0.92);
			opacity: 0.75;
		}
		75% {
			transform: scale(1.05);
		}
		100% {
			transform: scale(1);
			opacity: 0.6;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.maze-stamp {
			animation: none;
		}
	}
</style>
