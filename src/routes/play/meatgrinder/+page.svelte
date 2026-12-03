<!--
	Meat Grinder: walk through gates that add or remove soldiers, then fight waves of Soviet
	soldiers. Blue gates add or multiply; red gates subtract or divide. Survivors carry over to
	the next round. Score = total soldiers left after every completed round.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { MeatGrinderGame } from '#lib/stores/meatgrinderGame.svelte.js';
	import type { Gate } from '#lib/game/meatgrinder/engine.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import { tutorialSteps } from './tutorial.js';

	const game = new MeatGrinderGame();
	const modeName = m.mode_meatgrinder_name();
	onDestroy(() => game.destroy());

	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('meatgrinder');
	});

	const CONFIRM_MS = 3000;
	let confirmingRestart = $state(false);
	let confirmTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(confirmTimer));

	function newGame() {
		clearTimeout(confirmTimer);
		if (confirmingRestart || game.status === 'ready' || game.status === 'over') {
			confirmingRestart = false;
			game.start();
			return;
		}
		confirmingRestart = true;
		confirmTimer = setTimeout(() => (confirmingRestart = false), CONFIRM_MS);
	}

	const running = $derived(game.status === 'playing' || game.status === 'paused');

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function gateLabel(gate: Gate): string {
		const operation =
			gate.kind === 'add'
				? m.meatgrinder_gate_add({ count: gate.amount })
				: gate.kind === 'subtract'
					? m.meatgrinder_gate_subtract({ count: gate.amount })
					: gate.kind === 'multiply'
						? m.meatgrinder_gate_multiply({ count: gate.amount })
						: m.meatgrinder_gate_divide({ count: gate.amount });
		return m.meatgrinder_gate_label({ operation });
	}

	function onKeyDown(event: KeyboardEvent) {
		if (game.status !== 'playing' || showTutorial || event.altKey || event.ctrlKey || event.metaKey)
			return;
		const index = Number(event.key) - 1;
		if (Number.isInteger(index) && index >= 0 && index <= 2) {
			event.preventDefault();
			game.chooseGate(index);
		}
	}
</script>

<svelte:window onkeydown={onKeyDown} />

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={running}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button type="button" class="btn-chunky px-2 py-1 text-sm sm:px-3" aria-label={m.meatgrinder_help_button()} onclick={openHelp}>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.meatgrinder_help_button()}</span>
		</button>
		{#if running}
			<button type="button" class="btn-chunky px-2 py-1 text-sm sm:px-3" aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()} onclick={() => game.togglePause()}>
				{#if game.status === 'paused'}<IconPlay class="size-4" aria-hidden="true" /><span class="hidden sm:inline">{m.game_resume()}</span>{:else}<IconPause class="size-4" aria-hidden="true" /><span class="hidden sm:inline">{m.game_pause()}</span>{/if}
			</button>
		{/if}
		<button type="button" class="btn-chunky px-2 py-1 text-sm sm:px-3" class:bg-explosion-yellow={confirmingRestart} aria-label={confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()} onclick={newGame}>
			<IconRotate class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()}</span>
		</button>
	{/snippet}

	<div class="mx-auto flex w-full max-w-md flex-col gap-3">
		<div data-tutorial="hud" class="flex w-full items-center justify-between gap-3 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1 shadow-[3px_3px_0_var(--color-ink)]">
			<div class="flex min-h-8 flex-1 items-center gap-2">
				<span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-flag-blue px-1.5 py-0.5 font-display text-xs font-bold" title={m.meatgrinder_soldiers()}>
					<span class="tabular-nums">{game.soldiers}</span>
				</span>
				<span class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-tie-red px-1.5 py-0.5 font-display text-xs font-bold text-paper" title={m.meatgrinder_enemies()}>
					<span class="tabular-nums">{game.enemies}</span>
				</span>
			</div>
			<span class="font-display text-sm font-bold">{m.meatgrinder_wave_label({ number: game.round })}</span>
		</div>

		{#if game.status === 'ready'}
			<div class="flex flex-col items-center justify-center gap-4 p-8 text-center">
				<h2 class="text-xl font-bold">{m.meatgrinder_start_title()}</h2>
				<p class="text-sm leading-relaxed opacity-80">{m.meatgrinder_start_body()}</p>
				<button type="button" class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold shadow-[3px_3px_0_var(--color-ink)]" onclick={() => game.start()}>{m.meatgrinder_start_button()}</button>
			</div>
		{:else}
			<div data-tutorial="gates" class="flex flex-col gap-2">
				<p class="text-center font-display text-sm font-bold">{m.meatgrinder_choose_gate()}</p>
				<div class="grid grid-cols-3 gap-2">
					{#each game.gates as gate (gate.id)}
						{@const positive = gate.kind === 'add' || gate.kind === 'multiply'}
						<button type="button" class="btn-chunky flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border-3 border-ink px-1 py-2 shadow-[3px_3px_0_var(--color-ink)] disabled:opacity-60" class:bg-flag-blue={positive} class:text-paper={positive} class:bg-tie-red={!positive} disabled={game.status !== 'playing'} onclick={() => game.chooseGate(Number(gate.id))} aria-label={gateLabel(gate)}>
							<span class="font-display text-2xl font-bold" aria-hidden="true">{gate.kind === 'add' ? '+' : gate.kind === 'subtract' ? '−' : gate.kind === 'multiply' ? '×' : '÷'}{gate.amount}</span>
							<span class="text-[10px] leading-tight opacity-90">{positive ? m.meatgrinder_blue_gate() : m.meatgrinder_red_gate()}</span>
						</button>
					{/each}
				</div>
			</div>
			{#if game.lastEvent && game.status === 'playing'}
				<div class="sticker pop-in rounded-lg border-2 border-ink bg-sand px-3 py-2 text-center text-sm font-bold">
					{m.meatgrinder_round_report({ survivors: game.lastEvent.survivors, losses: game.lastEvent.losses, enemies: game.lastEvent.enemies })}
				</div>
			{/if}
			{#if game.status === 'paused'}
				<div class="flex flex-col items-center gap-3 p-4 text-center">
					<p class="font-display text-lg font-bold">{m.game_paused()}</p>
					<button type="button" class="btn-chunky bg-explosion-yellow px-6 py-2 font-display font-bold" onclick={() => game.resume()}>{m.game_resume()}</button>
				</div>
			{/if}
		{/if}
	</div>
</GameShell>

<GameOverModal open={game.status === 'over'} score={game.score} mode="meatgrinder" modeName={modeName} isNewBest={game.isNewBest} title={m.meatgrinder_gameover_title()} onRetry={() => game.start()}>
	<dl class="grid grid-cols-3 gap-2 text-sm">
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2"><dt class="font-bold">{m.meatgrinder_stat_waves()}</dt><dd class="font-display text-2xl font-bold">{Math.max(0, game.round - 1)}</dd></div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2"><dt class="font-bold">{m.meatgrinder_stat_survivors()}</dt><dd class="font-display text-2xl font-bold">{game.lastEvent?.survivors ?? 0}</dd></div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2"><dt class="font-bold">{m.meatgrinder_stat_lost()}</dt><dd class="font-display text-2xl font-bold">{game.totalLost}</dd></div>
	</dl>
</GameOverModal>

<InteractiveTutorial open={showTutorial} title={m.meatgrinder_tutorial_title()} steps={tutorialSteps()} closeLabel={m.meatgrinder_tutorial_close()} onclose={() => (showTutorial = false)} />
