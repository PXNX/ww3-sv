<!--
	Steel Arena: a diep.io-style arena where a salvaged scout grows into a rolling fortress.
	The canvas draws the battlefield; this page owns the HUD, the hull and stat choices, the
	pause and start cards and the shared result sheet.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import {
		CLASSES,
		MAX_STAT,
		STAT_IDS,
		type ClassId,
		type StatId
	} from '#lib/game/steelarena/config.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { SteelarenaGame } from '#lib/stores/steelarenaGame.svelte.js';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import SteelarenaCanvas from '#lib/components/SteelarenaCanvas.svelte';
	import IconCrosshair from '~icons/lucide/crosshair';
	import IconHeart from '~icons/lucide/heart';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconPlus from '~icons/lucide/plus';
	import IconSliders from '~icons/lucide/sliders-horizontal';
	import IconX from '~icons/lucide/x';
	import IconZap from '~icons/lucide/zap';

	const game = new SteelarenaGame();
	const modeName = m.mode_steelarena_name();
	let showTutorial = $state(false);
	let levelBump = $state(0);

	onMount(() => {
		showTutorial = firstPlay('steelarena');
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_steelarena?: SteelarenaGame }).__ww3_steelarena = game;
		}
	});

	// A little pulse on the upgrade button when a point is waiting
	let lastPoints = 0;
	$effect(() => {
		if (game.statPoints > lastPoints) levelBump += 1;
		lastPoints = game.statPoints;
	});

	const CLASS_LABELS: Record<ClassId, () => string> = {
		scout: m.steelarena_class_scout,
		bmp: m.steelarena_class_bmp,
		t72: m.steelarena_class_t72,
		pantsir: m.steelarena_class_pantsir,
		grad: m.steelarena_class_grad,
		t90: m.steelarena_class_t90,
		msta: m.steelarena_class_msta
	};

	const CLASS_BLURBS: Record<ClassId, () => string> = {
		scout: m.steelarena_class_scout_blurb,
		bmp: m.steelarena_class_bmp_blurb,
		t72: m.steelarena_class_t72_blurb,
		pantsir: m.steelarena_class_pantsir_blurb,
		grad: m.steelarena_class_grad_blurb,
		t90: m.steelarena_class_t90_blurb,
		msta: m.steelarena_class_msta_blurb
	};

	const STAT_LABELS: Record<StatId, () => string> = {
		damage: m.steelarena_stat_damage,
		reload: m.steelarena_stat_reload,
		bulletSpeed: m.steelarena_stat_bullet_speed,
		health: m.steelarena_stat_health,
		regen: m.steelarena_stat_regen,
		speed: m.steelarena_stat_speed
	};

	const healthShare = $derived(game.maxHp > 0 ? Math.max(0, Math.min(1, game.hp / game.maxHp)) : 0);
	const xpShare = $derived(game.xpNext > 0 ? Math.max(0, Math.min(1, game.xp / game.xpNext)) : 0);
	const canAddPoint = $derived(game.statPoints > 0);
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.bestScore}
	immersive
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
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
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
				{/if}
				<span class="hidden sm:inline"
					>{game.status === 'paused' ? m.game_resume() : m.game_pause()}</span
				>
			</button>
		{/if}
		{#if game.status === 'playing' && !game.choice}
			<button
				type="button"
				class="btn-chunky relative px-2 py-1 text-sm sm:px-3"
				aria-label={m.steelarena_stats()}
				title={m.steelarena_stats()}
				onclick={() => game.togglePanel()}
			>
				<IconSliders class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">{m.steelarena_stats()}</span>
				{#if game.statPoints > 0}
					{#key levelBump}
						<span
							class="pop-in absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border-2 border-ink bg-explosion-yellow text-xs font-bold text-ink"
							aria-hidden="true">{game.statPoints}</span
						>
					{/key}
				{/if}
			</button>
		{/if}
	{/snippet}

	<div class="relative min-h-0 flex-1" data-playfield>
		<SteelarenaCanvas {game} />

		<!-- The readouts float over the field, clear of the header's own buttons -->
		<div
			class="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-1.5"
			style:padding-top="var(--hud-top)"
			style:padding-left="var(--hud-left)"
			style:padding-right="var(--hud-right)"
		>
			<div class="flex items-start justify-between gap-2">
				<div class="flex flex-wrap items-center gap-1.5">
					<span
						class="rounded-[8px_4px_9px_5px] border-3 border-ink bg-mustard px-1.5 py-0.5 font-display text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
					>
						{m.steelarena_level({ level: game.level })}
					</span>
					<span
						class="rounded-[8px_4px_9px_5px] border-3 border-ink bg-paper/90 px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
						dir="auto"
					>
						{CLASS_LABELS[game.classId]()}
					</span>
				</div>
				<span
					class="flex items-center gap-1 rounded-[8px_4px_9px_5px] border-3 border-ink bg-banner-slate px-1.5 py-0.5 text-sm leading-none font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
				>
					<IconCrosshair class="size-3.5" aria-hidden="true" />
					<span class="sr-only">{m.steelarena_kills_label()}</span>
					{game.kills}
				</span>
			</div>

			<div class="flex max-w-md flex-col gap-1">
				<!-- Hull -->
				<div
					class="relative h-5 overflow-hidden rounded-full border-3 border-ink bg-paper/85"
					role="progressbar"
					aria-label={m.steelarena_hp()}
					aria-valuemin={0}
					aria-valuemax={game.maxHp}
					aria-valuenow={Math.round(game.hp)}
				>
					<div
						class="absolute inset-y-0 left-0 bg-tie-red transition-[width] duration-150"
						style:width="{healthShare * 100}%"
					></div>
					<span
						class="absolute inset-0 flex items-center gap-1 px-1.5 text-[11px] leading-none font-bold text-paper mix-blend-difference"
					>
						<IconHeart class="size-3" aria-hidden="true" />
						{Math.ceil(game.hp)} / {game.maxHp}
					</span>
				</div>
				<!-- XP -->
				<div
					class="relative h-3.5 overflow-hidden rounded-full border-3 border-ink bg-paper/85"
					role="progressbar"
					aria-label={m.steelarena_xp()}
					aria-valuemin={0}
					aria-valuemax={game.xpNext}
					aria-valuenow={game.xp}
				>
					<div
						class="absolute inset-y-0 left-0 bg-explosion-yellow transition-[width] duration-150"
						style:width="{xpShare * 100}%"
					></div>
					<span
						class="absolute inset-0 flex items-center px-1.5 text-[10px] leading-none font-bold"
					>
						<IconZap class="size-3" aria-hidden="true" />
					</span>
				</div>
			</div>
		</div>

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-20 grid place-items-center bg-ink/35 p-4"
				style:padding-top="var(--hud-top)"
			>
				<div
					class="sticker pop-in relative flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden px-4 pt-5 pb-4 text-center"
					style:--tilt="-1.5deg"
				>
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<p class="relative leading-snug font-semibold" dir="auto">{m.steelarena_how_to()}</p>
					{#if showTutorial}
						<p class="relative hidden text-sm sm:block" dir="auto">
							{m.steelarena_keyboard_hint()}
						</p>
						<p class="relative text-sm sm:hidden" dir="auto">
							{m.steelarena_touch_hint()}
						</p>
					{/if}
					<button
						type="button"
						class="btn-chunky relative bg-tie-red text-xl"
						onclick={() => game.start()}
					>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.steelarena_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}

		<!-- Hull choice: the arena is frozen until one is picked -->
		{#if game.choice && game.status === 'playing'}
			<div
				class="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/55 p-4"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div class="sticker relative w-full max-w-lg px-4 pt-5 pb-4" style:--tilt="0.8deg">
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<h2 class="mb-3 text-center font-display text-xl font-bold" dir="auto">
						{m.steelarena_choose_hull()}
					</h2>
					<div class="grid gap-2 sm:grid-cols-2">
						{#each game.choice as id (id)}
							<button
								type="button"
								class="flex flex-col gap-1 rounded-[12px_6px_13px_8px] border-3 border-ink bg-sand p-3 text-left text-ink shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-y-0.5 hover:bg-explosion-yellow/40 focus-visible:bg-explosion-yellow/40"
								onclick={() => game.choose(id)}
							>
								<span class="font-display text-lg leading-tight font-bold" dir="auto">
									{CLASS_LABELS[id]()}
								</span>
								<span class="text-sm leading-snug" dir="auto">{CLASS_BLURBS[id]()}</span>
								<span class="mt-1 flex items-center gap-1 text-xs font-bold">
									<IconCrosshair class="size-3" aria-hidden="true" />
									{CLASSES[id].barrels}×
								</span>
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/if}

		<!-- Stat card: the arena waits while a point is placed -->
		{#if game.panelOpen && game.status === 'playing'}
			<div
				class="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/55 p-4"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div class="sticker relative w-full max-w-md px-4 pt-5 pb-4" style:--tilt="-0.6deg">
					<div class="mb-3 flex items-center justify-between gap-2">
						<h2 class="font-display text-xl font-bold" dir="auto">{m.steelarena_stats()}</h2>
						<span
							class="rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-sm font-bold"
						>
							{m.steelarena_stat_points({ count: game.statPoints })}
						</span>
					</div>
					<div class="flex flex-col gap-2">
						{#each STAT_IDS as stat (stat)}
							<div class="flex items-center gap-2">
								<span class="w-24 shrink-0 text-sm font-bold" dir="auto">{STAT_LABELS[stat]()}</span
								>
								<div class="flex flex-1 gap-0.5" aria-hidden="true">
									{#each Array.from({ length: MAX_STAT }, (_, index) => index) as index (index)}
										<span
											class="h-2.5 flex-1 rounded-sm border border-ink/50 {index < game.stats[stat]
												? 'bg-khaki'
												: 'bg-ink/10'}"
										></span>
									{/each}
								</div>
								<button
									type="button"
									class="btn-chunky grid size-8 place-items-center p-0"
									disabled={!canAddPoint || game.stats[stat] >= MAX_STAT}
									aria-label={m.steelarena_add_point_to({ stat: STAT_LABELS[stat]() })}
									onclick={() => game.spend(stat)}
								>
									<IconPlus class="size-4" aria-hidden="true" />
								</button>
							</div>
						{/each}
					</div>
					<button
						type="button"
						class="btn-chunky mt-4 w-full justify-center"
						onclick={() => game.togglePanel(false)}
					>
						<IconX class="size-4" aria-hidden="true" />
						{m.steelarena_back_to_fight()}
					</button>
				</div>
			</div>
		{/if}
	</div>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="steelarena"
		{modeName}
		isNewBest={game.isNewBest}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
		onRevive={() => game.revive()}
	>
		<dl class="flex justify-center gap-6 font-display">
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.steelarena_level_reached()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.level}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.steelarena_kills_label()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.kills}</dd>
			</div>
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
</style>
