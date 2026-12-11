<!--
	Chip Fab Rush (roadmap 3.13): every level has two stages. Stage A stacks a silicon wafer layer by
	layer, Stage B merges the memory modules that wafer yields (4 GB, 8 GB, 16 GB and up). The
	shortage meter keeps rising; big modules push it down, and when it is full a heart is lost.
	Jensen Huang of Novideo, the tech boss in the leather jacket, cheers, waits or sulks along the way.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import ChipFabField from '#lib/components/ChipFabField.svelte';
	import ChipFabJacket from '#lib/components/ChipFabJacket.svelte';
	import ChipFabShortageGauge from '#lib/components/ChipFabShortageGauge.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import RunModifierBadge from '#lib/components/RunModifierBadge.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import {
		CHEER_TIER,
		SULK_SHORTAGE,
		jacketFile,
		type JacketPose
	} from '#lib/game/chipfab/jacket.js';
	import { formatPrice, gpuPrice, modulePrice } from '#lib/game/chipfab/price.js';
	import { moduleLabel } from '#lib/game/chipfab/ram.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import type { Direction } from '#lib/game/merge/mergeBoard.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { dailyModifier } from '#lib/game/runModifiers.js';
	import { ChipFabGame } from '#lib/stores/chipfabGame.svelte.js';
	import { cameoAsset } from '#lib/theme/cameos.js';
	import IconDown from '~icons/lucide/arrow-down';
	import IconHelp from '~icons/lucide/circle-help';
	import IconLeft from '~icons/lucide/arrow-left';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconRight from '~icons/lucide/arrow-right';
	import IconUp from '~icons/lucide/arrow-up';
	import { tutorialSteps } from './tutorial.js';

	const game = new ChipFabGame({
		reducedMotion: prefersReducedMotion(),
		modifier: dailyModifier('chipfab')
	});
	const modeName = m.mode_chipfab_name();

	// The how-to-play screen opens on the first visit and whenever the help button is tapped
	let showTutorial = $state(false);
	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('chipfab');
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_chipfab?: ChipFabGame }).__ww3_chipfab = game;
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	const captions: Record<JacketPose, () => string> = {
		cheers: m.chipfab_jacket_cheers,
		neutral: m.chipfab_jacket_neutral,
		sulks: m.chipfab_jacket_sulks
	};
	const alts: Record<JacketPose, () => string> = {
		cheers: m.chipfab_jacket_alt_cheers,
		neutral: m.chipfab_jacket_alt_neutral,
		sulks: m.chipfab_jacket_alt_sulks
	};

	// Game over: Jensen Huang cheers if the run made a big module, otherwise he sulks
	const cameo = $derived.by(() => {
		const pose: JacketPose = game.topTier >= CHEER_TIER ? 'cheers' : 'sulks';
		return {
			image: cameoAsset(jacketFile(pose)),
			alt: alts[pose](),
			message:
				pose === 'cheers'
					? m.chipfab_cameo_message_cheers()
					: game.sulkVariant === 0
						? m.chipfab_cameo_message_sulk()
						: m.chipfab_cameo_message_sulk_2(),
			label: m.chipfab_jacket_name()
		};
	});

	const alarming = $derived(game.shortage >= SULK_SHORTAGE);
	// Street prices climb with the shortage; the top module is priced per tier
	const gpu = $derived(formatPrice(gpuPrice(game.level, game.shortage)));
	const topPrice = $derived(
		game.topTier > 0 ? formatPrice(modulePrice(game.topTier, game.shortage)) : '-'
	);

	// A short banner over the field whenever the level changes stage
	let stageBanner = $state<{ stage: 'stack' | 'merge'; key: number } | null>(null);
	let stageTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(stageTimer));
	let prevStage = game.stage;
	$effect(() => {
		const stage = game.stage;
		if (stage === prevStage) return;
		prevStage = stage;
		stageBanner = { stage, key: (stageBanner?.key ?? 0) + 1 };
		clearTimeout(stageTimer);
		stageTimer = setTimeout(() => (stageBanner = null), 1100);
	});

	const pad: { direction: Direction; label: () => string; icon: typeof IconLeft }[] = [
		{ direction: 'left', label: m.chipfab_move_left, icon: IconLeft },
		{ direction: 'up', label: m.chipfab_move_up, icon: IconUp },
		{ direction: 'down', label: m.chipfab_move_down, icon: IconDown },
		{ direction: 'right', label: m.chipfab_move_right, icon: IconRight }
	];
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.chipfab_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.chipfab_help_button()}</span>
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

	<!-- The HUD and the playfield share one width, as wide as the height allows -->
	<section
		data-tutorial="playfield"
		class="mx-auto flex w-full flex-col items-center gap-2"
		style:max-width="max(17rem, min(100%, calc((100dvh - 22rem) * 0.714)))"
	>
		<div
			data-tutorial="hud"
			class="hud-console relative flex w-full flex-col gap-2 overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 pt-2 pb-3 shadow-[3px_3px_0_var(--color-ink)]"
			class:hud-alarm={alarming}
		>
			<span class="hud-bolt top-1 left-1" aria-hidden="true"></span>
			<span class="hud-bolt top-1 right-1" aria-hidden="true"></span>
			<span class="hud-hazard absolute inset-x-0 bottom-0 h-1" aria-hidden="true"></span>
			<div class="flex items-center gap-2">
				<ChipFabJacket pose={game.pose} class="size-14 shrink-0 self-start sm:size-16" />
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<div class="flex items-center justify-between gap-2">
						<p dir="auto" class="font-display text-base font-bold sm:text-lg">
							{m.chipfab_hud_level({ level: game.level })}
						</p>
						<!-- The daily twist can change the starting hearts and subsidy cards add more -->
						<LivesBar
							lives={game.lives}
							max={Math.max(game.twist.tries, game.lives)}
							class="shrink-0 text-xl"
						/>
					</div>
					<div class="flex flex-wrap items-center gap-1">
						<span
							class="w-fit rounded-full border-2 border-ink px-2 py-0.5 font-display text-[0.65rem] font-black tracking-wide uppercase {game.stage ===
							'stack'
								? 'bg-flag-blue text-paper'
								: 'bg-explosion-yellow'}"
						>
							{game.stage === 'stack' ? m.chipfab_hud_stage_stack() : m.chipfab_hud_stage_merge()}
						</span>
						{#if game.modifier}
							<RunModifierBadge modifier={game.modifier} />
						{/if}
					</div>
					<p
						dir="auto"
						class="speech min-w-0 truncate rounded-md border-2 border-ink/20 bg-sand/70 px-1.5 py-0.5 font-display text-xs font-semibold italic"
					>
						{captions[game.pose]()}
					</p>
				</div>
			</div>

			<div class="flex items-center gap-2" data-tutorial="hud-shortage">
				<span
					class="shrink-0 text-sm {alarming ? 'alarm-icon text-tie-red' : 'opacity-50'}"
					aria-hidden="true">⚠</span
				>
				<ChipFabShortageGauge
					value={game.shortage}
					{alarming}
					label={m.chipfab_shortage_label()}
					danger={SULK_SHORTAGE}
					class="min-w-0 flex-1"
				/>
				<p
					dir="auto"
					class="w-20 shrink-0 text-end font-display text-xs font-bold tabular-nums"
					class:text-tie-red={alarming}
				>
					{m.chipfab_hud_shortage({ percent: game.shortage })}
				</p>
			</div>

			{#key `${game.stage}-${game.topTier}`}
				<div class="pop-in flex flex-wrap gap-1 font-display text-[0.7rem] font-bold tabular-nums">
					<span class="rounded-full border-2 border-ink bg-sand px-2 py-0.5">
						{#if game.stage === 'stack'}
							{m.chipfab_hud_layers({ layers: game.layers, target: game.layersTarget })}
						{:else}
							{m.chipfab_hud_supply({ count: game.supply })}
						{/if}
					</span>
					<span
						data-tutorial="hud-top"
						class="rounded-full border-2 border-ink bg-sand px-2 py-0.5"
					>
						{m.chipfab_hud_top({ size: game.topTier > 0 ? moduleLabel(game.topTier) : '-' })}
					</span>
					<span class="rounded-full border-2 border-ink bg-sand px-2 py-0.5">
						{m.chipfab_hud_prices({ ram: topPrice, gpu })}
					</span>
				</div>
			{/key}
		</div>

		<div data-tutorial="board" class="relative flex w-full justify-center">
			<ChipFabField {game} />
			{#if stageBanner}
				{#key stageBanner.key}
					<div
						class="stage-banner pointer-events-none absolute inset-x-0 top-[36%] z-10 text-center"
						aria-hidden="true"
					>
						<span
							class="inline-block rounded-lg border-3 border-ink px-4 py-1 font-display text-2xl font-bold shadow-[3px_3px_0_var(--color-ink)] {stageBanner.stage ===
							'stack'
								? 'bg-flag-blue text-paper'
								: 'bg-explosion-yellow'}"
						>
							{stageBanner.stage === 'stack'
								? m.chipfab_hud_stage_stack()
								: m.chipfab_hud_stage_merge()}
						</span>
					</div>
				{/key}
			{/if}
		</div>

		{#if game.stage === 'stack'}
			<!-- layer drop handled by tap on field -->
		{:else}
			<div dir="ltr" class="grid w-full grid-cols-4 gap-2">
				{#each pad as item (item.direction)}
					<button
						type="button"
						class="btn-chunky justify-center bg-explosion-yellow px-2 py-1.5"
						aria-label={item.label()}
						disabled={game.status !== 'playing'}
						onclick={() => game.move(item.direction)}
					>
						<item.icon class="size-6" aria-hidden="true" />
					</button>
				{/each}
			</div>
		{/if}
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.chipfab_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.chipfab_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="chipfab"
		{modeName}
		isNewBest={game.isNewBest}
		title={m.chipfab_gameover_title()}
		customCameo={cameo}
		drawBoard={game.drawBoard}
		onRetry={() => game.start()}
	>
		<dl class="grid grid-cols-2 gap-2 font-display text-sm">
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.chipfab_stat_levels()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{game.levelsCleared}</dd>
			</div>
			<div class="flex flex-col items-center rounded-md border-2 border-ink bg-sand p-2">
				<dt class="font-bold">{m.chipfab_stat_top()}</dt>
				<dd class="text-2xl font-bold tabular-nums">
					{game.topTier > 0 ? moduleLabel(game.topTier) : '-'}
				</dd>
			</div>
		</dl>
	</GameOverModal>
</GameShell>

<style>
	/* The HUD is the fab's little control console: a lit top edge, bolts and a hazard strip */
	.hud-console {
		background-image: radial-gradient(ellipse at 50% 0%, rgb(255 255 255 / 0.45), transparent 60%);
	}

	.hud-alarm::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: inherit;
		pointer-events: none;
		box-shadow: inset 0 0 16px rgb(229 72 77 / 0.35);
		animation: hud-alarm 1.2s ease-in-out infinite;
	}

	.hud-bolt {
		position: absolute;
		z-index: 2;
		width: 0.38rem;
		height: 0.38rem;
		border: 1.5px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-mustard);
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.5);
	}

	.hud-hazard {
		background: repeating-linear-gradient(
			-45deg,
			var(--color-explosion-yellow) 0 6px,
			var(--color-ink) 6px 12px
		);
		opacity: 0.85;
	}

	.speech {
		position: relative;
	}

	.alarm-icon {
		display: inline-block;
		animation: alarm-blink 700ms steps(2, end) infinite;
	}

	@keyframes alarm-blink {
		50% {
			opacity: 0.35;
			transform: scale(1.15);
		}
	}

	@keyframes hud-alarm {
		50% {
			opacity: 0.4;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.alarm-icon {
			animation: none;
		}

		.hud-alarm::after {
			animation: none;
		}
	}
</style>
