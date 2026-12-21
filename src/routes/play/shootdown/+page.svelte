<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import GameShell from '#lib/components/GameShell.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import ShootdownCanvas from '#lib/components/ShootdownCanvas.svelte';
	import ShootdownCommander from '#lib/components/ShootdownCommander.svelte';
	import { STARTING_LIVES } from '#lib/game/shootdown/shootdownStep.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { ShootdownGame } from '#lib/stores/shootdownGame.svelte.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRepeat from '~icons/lucide/repeat';

	const game = new ShootdownGame();
	const modeName = m.mode_shootdown_name();

	let showTutorial = $state(false);
	onMount(() => {
		showTutorial = firstPlay('shootdown');
	});

	// Short mascot reaction lines for shooting down the blimp (flagged for owner review)
	const BLIMP_REACTIONS = [m.shootdown_blimp_1, m.shootdown_blimp_2, m.shootdown_blimp_3];

	const reactionLine = $derived(
		game.reaction === null
			? null
			: BLIMP_REACTIONS[game.reaction - 1]?.({ characterName: CHARACTER_NAME[getLocale()] })
	);
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.bestScore}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
	immersive
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3 {game.autoFire ? 'bg-explosion-yellow' : ''}"
			aria-pressed={game.autoFire}
			aria-label={m.shootdown_auto_fire()}
			title={m.shootdown_auto_fire()}
			onclick={() => game.setAutoFire(!game.autoFire)}
		>
			<IconRepeat class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.shootdown_auto_fire()}</span>
			<span
				class="rounded border-2 border-ink px-1 text-xs {game.autoFire ? 'bg-ink text-paper' : ''}"
				aria-hidden="true"
			>
				{game.autoFire ? '✓' : '–'}
			</span>
		</button>
		{#if game.status === 'playing' || game.status === 'paused'}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				title={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}
					<IconPlay class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_resume()}</span>
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_pause()}</span>
				{/if}
			</button>
		{/if}
	{/snippet}

	<!-- The status bar and the canvas share one width: as wide as the screen allows, within the height -->
	<section
		class="mx-auto flex w-full flex-col items-center gap-2 pt-(--hud-top)"
		style:max-width="max(17rem, min(100%, calc((100dvh - 13rem) * 0.6)))"
	>
		<div
			class="status-scan relative flex w-full items-center gap-3 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1.5 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<!-- Faint radar rings and a hazard strip frame the status line -->
			<div
				class="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full border-2 border-ink/10"
				aria-hidden="true"
			></div>
			<div
				class="pointer-events-none absolute -top-5 -right-3 size-16 rounded-full border-2 border-ink/10"
				aria-hidden="true"
			></div>
			<div
				class="hazard-strip pointer-events-none absolute inset-x-0 bottom-0 h-[3px] opacity-50"
				aria-hidden="true"
			></div>

			<div
				class="relative shrink-0 rounded-[10px_6px_11px_7px] border-3 border-ink bg-sand p-0.5 shadow-[2px_2px_0_var(--color-ink)]"
			>
				<ShootdownCommander pose={game.commander} class="h-10 w-9" />
			</div>

			<p
				class="relative min-h-8 min-w-0 flex-1 text-sm leading-snug font-semibold"
				aria-live="polite"
			>
				{#if reactionLine}
					<span class="pop-in inline-block" dir="auto">{reactionLine}</span>
				{:else}
					<span class="font-display text-lg font-bold" dir="auto"
						>{m.shootdown_wave({ wave: game.wave })}</span
					>
					{#if game.combo > 1}
						{#key game.combo}
							<span
								class="pop-in ms-2 inline-flex items-center gap-1.5 rounded-md border-2 border-ink bg-explosion-yellow px-1.5 text-xs font-bold"
								dir="auto"
							>
								{m.shootdown_combo({ combo: game.combo })}
								<span class="flex items-end gap-px" aria-hidden="true">
									{#each Array.from({ length: 10 }, (_, level) => level) as level (level)}
										<span
											class="w-0.5 rounded-sm {level < Math.min(game.combo - 1, 10)
												? 'h-2.5 bg-ink'
												: 'h-1.5 bg-ink/25'}"
										></span>
									{/each}
								</span>
							</span>
						{/key}
					{/if}
				{/if}
			</p>

			<LivesBar lives={game.lives} max={STARTING_LIVES} class="relative shrink-0 text-xl" />
		</div>

		<ShootdownCanvas {game} {showTutorial} />
	</section>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="shootdown"
		{modeName}
		isNewBest={game.isNewBest}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="flex justify-center gap-6 font-display">
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.shootdown_wave_reached()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.wave}</dd>
			</div>
			{#if game.bestWave}
				<div class="flex flex-col items-center">
					<dt class="text-xs font-bold uppercase">{m.shootdown_best_wave()}</dt>
					<dd class="text-2xl font-bold tabular-nums">{game.bestWave}</dd>
				</div>
			{/if}
		</dl>
	</GameOverModal>
</GameShell>

<style>
	.hazard-strip {
		background: repeating-linear-gradient(
			135deg,
			var(--color-mustard) 0 6px,
			var(--color-ink) 6px 12px
		);
	}

	/* A slow radar sweep across the status console; it rests under reduced motion */
	.status-scan::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(90deg, transparent, rgb(245 200 58 / 0.16), transparent);
		translate: -100% 0;
		animation: status-scan 5.5s linear infinite;
	}

	@keyframes status-scan {
		to {
			translate: 100% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.status-scan::after {
			animation: none;
			opacity: 0;
		}
	}
</style>
