<!--
	Steel Arena: a diep.io-style arena where a salvaged scout grows into a rolling fortress.
	The canvas draws the battlefield; this page owns the HUD, the hull and stat choices, the
	pause and start cards and the shared result sheet. Played sideways like the other wide games.
-->
<script lang="ts">
	import { onDestroy, onMount, type Component } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import {
		CLASSES,
		STAT_IDS,
		type AbilityId,
		type ArenaMode,
		type ClassId,
		type DropKindId,
		type StatId
	} from '#lib/game/steelarena/config.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import type { CoopOffer } from '#lib/game/coop/session.svelte.js';
	import type { SteelInfo } from '#lib/game/steelarena/online.js';
	import { SteelarenaGame } from '#lib/stores/steelarenaGame.svelte.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import CoopJoinButton from '#lib/components/CoopJoinButton.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import SquadSheet from '#lib/components/SquadSheet.svelte';
	import SteelarenaCanvas from '#lib/components/SteelarenaCanvas.svelte';
	import IconBomb from '~icons/lucide/bomb';
	import IconChevronsUp from '~icons/lucide/chevrons-up';
	import IconCloudFog from '~icons/lucide/cloud-fog';
	import IconCrosshair from '~icons/lucide/crosshair';
	import IconEyeOff from '~icons/lucide/eye-off';
	import IconHeart from '~icons/lucide/heart';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconCoins from '~icons/lucide/coins';
	import IconCarFront from '~icons/lucide/car-front';
	import IconFlame from '~icons/lucide/flame';
	import IconGauge from '~icons/lucide/gauge';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconPlus from '~icons/lucide/plus';
	import IconRefreshCw from '~icons/lucide/refresh-cw';
	import IconRocket from '~icons/lucide/rocket';
	import IconShield from '~icons/lucide/shield';
	import IconSkull from '~icons/lucide/skull';
	import IconSwords from '~icons/lucide/swords';
	import IconWrench from '~icons/lucide/wrench';
	import IconSliders from '~icons/lucide/sliders-horizontal';
	import IconSiren from '~icons/lucide/siren';
	import IconUsers from '~icons/lucide/users';
	import IconX from '~icons/lucide/x';
	import IconZap from '~icons/lucide/zap';

	const game = new SteelarenaGame();
	const modeName = m.mode_steelarena_name();
	let showTutorial = $state(false);
	let levelBump = $state(0);
	let squadOpen = $state(false);

	onMount(() => {
		showTutorial = firstPlay('steelarena');
		// Squad mates' matches show up to join, and a match started here is open to them
		game.online();
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_steelarena?: SteelarenaGame }).__ww3_steelarena = game;
		}
	});

	onDestroy(() => {
		game.offline();
		leaveLandscape();
	});

	// The tap that picks a battle is also the gesture full screen needs
	function start(mode: ArenaMode) {
		void enterLandscape();
		game.start(mode);
	}

	/** Into a squad mate's running match, from the start or the result screen */
	function join(offer: CoopOffer<SteelInfo>) {
		void enterLandscape();
		game.join(offer);
	}

	/** Who else is in this match, for the HUD and the result sheet */
	const mateNames = $derived(game.coop.peers.map((id) => game.coop.nameOf(id)).join(', '));

	// A little pulse on the upgrade button when a point is waiting
	let lastPoints = 0;
	$effect(() => {
		if (game.statPoints > lastPoints) levelBump += 1;
		lastPoints = game.statPoints;
	});

	// A shared squad link opened this page: open the sheet with the join offer
	$effect(() => {
		if (squad().joinCode) openSquad();
	});

	/** True while the squad sheet itself paused the match, so closing it resumes */
	let pausedForSquad = false;

	/** The squad sheet is a menu: the arena waits while it is open, like for the workshop */
	function openSquad() {
		if (!squadOpen && game.status === 'playing') {
			game.pause();
			pausedForSquad = true;
		}
		squadOpen = true;
	}

	function closeSquad() {
		squadOpen = false;
		squad().dismissJoin();
		if (pausedForSquad) {
			pausedForSquad = false;
			game.resume();
		}
	}

	const CLASS_LABELS: Record<ClassId, () => string> = {
		scout: m.steelarena_class_scout,
		bmp: m.steelarena_class_bmp,
		t72: m.steelarena_class_t72,
		ram: m.steelarena_class_ram,
		pantsir: m.steelarena_class_pantsir,
		grad: m.steelarena_class_grad,
		t90: m.steelarena_class_t90,
		msta: m.steelarena_class_msta,
		camo: m.steelarena_class_camo,
		miner: m.steelarena_class_miner
	};

	const CLASS_BLURBS: Record<ClassId, () => string> = {
		scout: m.steelarena_class_scout_blurb,
		bmp: m.steelarena_class_bmp_blurb,
		t72: m.steelarena_class_t72_blurb,
		ram: m.steelarena_class_ram_blurb,
		pantsir: m.steelarena_class_pantsir_blurb,
		grad: m.steelarena_class_grad_blurb,
		t90: m.steelarena_class_t90_blurb,
		msta: m.steelarena_class_msta_blurb,
		camo: m.steelarena_class_camo_blurb,
		miner: m.steelarena_class_miner_blurb
	};

	const STAT_LABELS: Record<StatId, () => string> = {
		damage: m.steelarena_stat_damage,
		reload: m.steelarena_stat_reload,
		bulletSpeed: m.steelarena_stat_bullet_speed,
		bulletHealth: m.steelarena_stat_bullet_health,
		health: m.steelarena_stat_health,
		regen: m.steelarena_stat_regen,
		speed: m.steelarena_stat_speed,
		ram: m.steelarena_stat_ram
	};

	const STAT_ICONS: Record<StatId, Component> = {
		damage: IconSwords,
		reload: IconRefreshCw,
		bulletSpeed: IconRocket,
		bulletHealth: IconShield,
		health: IconHeartPulse,
		regen: IconWrench,
		speed: IconGauge,
		ram: IconCarFront
	};

	const STAT_TONE: Record<StatId, { tile: string; pip: string }> = {
		damage: { tile: 'bg-tie-red', pip: 'bg-tie-red' },
		reload: { tile: 'bg-mustard', pip: 'bg-mustard' },
		bulletSpeed: { tile: 'bg-sky', pip: 'bg-sky' },
		bulletHealth: { tile: 'bg-khaki', pip: 'bg-khaki' },
		health: { tile: 'bg-heart', pip: 'bg-heart' },
		regen: { tile: 'bg-flag-blue', pip: 'bg-flag-blue' },
		speed: { tile: 'bg-explosion-yellow', pip: 'bg-explosion-yellow' },
		ram: { tile: 'bg-banner-slate', pip: 'bg-banner-slate' }
	};

	const ABILITY_LABELS: Record<AbilityId, () => string> = {
		dash: m.steelarena_ability_dash,
		shield: m.steelarena_ability_shield,
		barrage: m.steelarena_ability_barrage,
		smoke: m.steelarena_ability_smoke
	};

	const ABILITY_ICONS: Record<AbilityId, Component> = {
		dash: IconChevronsUp,
		shield: IconShield,
		barrage: IconBomb,
		smoke: IconCloudFog
	};

	const DROP_LABELS: Record<DropKindId, () => string> = {
		repair: m.steelarena_drop_repair,
		overdrive: m.steelarena_drop_overdrive,
		shield: m.steelarena_drop_shield
	};

	/** What the announcer shouts */
	const shout = $derived.by(() => {
		const callout = game.callout;
		if (!callout) return '';
		switch (callout.kind) {
			case 'boss':
				return m.steelarena_boss_incoming();
			case 'boss-down':
				return m.steelarena_boss_down();
			case 'drop':
				return DROP_LABELS[callout.drop]();
			case 'streak':
				if (callout.count === 2) return m.steelarena_streak_double();
				if (callout.count === 3) return m.steelarena_streak_triple();
				return m.steelarena_streak_many({ count: callout.count });
		}
	});

	const AbilityIcon = $derived(ABILITY_ICONS[game.ability]);

	const healthShare = $derived(game.maxHp > 0 ? Math.max(0, Math.min(1, game.hp / game.maxHp)) : 0);
	const xpShare = $derived(game.xpNext > 0 ? Math.max(0, Math.min(1, game.xp / game.xpNext)) : 0);
</script>

<GameShell
	title={modeName}
	score={game.score}
	best={game.bestScore}
	immersive
	landscape
	confirmLeave={game.status === 'playing' || game.status === 'paused'}
	onQuit={() => game.forfeit()}
>
	{#snippet actions()}
		{#if game.status !== 'over'}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={m.squad_title()}
				title={m.squad_title()}
				onclick={openSquad}
			>
				<IconUsers class="size-4" aria-hidden="true" />
				<span class="hidden sm:inline">{m.squad_title()}</span>
			</button>
		{/if}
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

		<!-- The combat console: a slim strip under the top bar, so the whole bottom edge stays
		     free for the arena and the touch sticks -->
		<div
			class="pointer-events-none absolute inset-x-0 top-(--hud-top) z-10 flex flex-col items-center gap-1 px-2"
		>
			<div class="relative w-full max-w-xl rotate-[-0.3deg]">
				<div
					class="hazard-strip absolute inset-x-0 top-0 z-10 h-1 rounded-t-[10px_4px_12px_6px]"
					aria-hidden="true"
				></div>
				<div
					class="steel-console relative flex flex-wrap items-center gap-x-1.5 gap-y-1 overflow-hidden rounded-[10px_4px_12px_6px] border-2 border-ink px-1.5 pt-1.5 pb-1 text-paper shadow-[3px_3px_0_var(--color-ink)]"
				>
					<span
						class="rounded-[6px_3px_7px_4px] border border-paper/40 bg-mustard px-1 py-0.5 font-display text-[11px] leading-none font-bold text-ink"
					>
						{m.steelarena_level({ level: game.level })}
					</span>
					<span
						class="rounded-[6px_3px_7px_4px] border border-paper/25 bg-paper/10 px-1 py-0.5 text-[11px] leading-none font-bold"
						dir="auto"
					>
						{CLASS_LABELS[game.classId]()}
					</span>
					{#if game.camouflaged}
						<span
							class="flex items-center rounded-[6px_3px_7px_4px] border border-paper/25 bg-khaki px-1 py-0.5 text-ink"
							title={m.steelarena_camo()}
						>
							<IconEyeOff class="size-3" aria-hidden="true" />
							<span class="sr-only">{m.steelarena_camo()}</span>
						</span>
					{/if}
					{#if game.mode === 'tdm'}
						<span
							class="flex items-center gap-0.5 rounded-full border border-paper/25 bg-flag-blue px-1 py-0.5 text-[10px] leading-none font-bold text-ink"
						>
							<span class="sr-only">{m.steelarena_team_blue()}</span>
							<span aria-hidden="true">B</span>
							{game.teamScores[0]}
						</span>
						<span class="text-[10px] font-bold text-paper/50" aria-hidden="true">:</span>
						<span
							class="flex items-center gap-0.5 rounded-full border border-paper/25 bg-tie-red px-1 py-0.5 text-[10px] leading-none font-bold text-paper"
						>
							{game.teamScores[1]}
							<span aria-hidden="true">R</span>
							<span class="sr-only">{m.steelarena_team_red()}</span>
						</span>
					{/if}
					<span
						class="flex items-center gap-0.5 rounded-[6px_3px_7px_4px] border border-paper/25 bg-paper/10 px-1 py-0.5 text-[11px] leading-none font-bold"
					>
						<IconCrosshair class="size-3" aria-hidden="true" />
						<span class="sr-only">{m.steelarena_kills_label()}</span>
						{game.kills}
					</span>
					{#if game.statPoints > 0}
						<button
							type="button"
							class="pointer-events-auto flex min-h-6 min-w-6 items-center justify-center gap-0.5 rounded-[6px_3px_7px_4px] border border-ink bg-explosion-yellow px-1 py-0.5 text-[11px] leading-none font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
							aria-label={m.steelarena_stats()}
							onclick={() => game.togglePanel(true)}
						>
							<IconPlus class="size-3" aria-hidden="true" />
							{game.statPoints}
						</button>
					{/if}

					<!-- Hull and experience, thin bars sharing the rest of the row -->
					<div class="ms-auto flex min-w-0 flex-1 items-center gap-1.5">
						<div class="flex min-w-0 flex-1 items-center gap-1">
							<IconHeart class="size-3 shrink-0 text-tie-red" aria-hidden="true" />
							<div
								class="relative h-2 min-w-8 flex-1 overflow-hidden rounded-sm border border-paper/30 bg-paper/10"
								role="progressbar"
								aria-label={m.steelarena_hp()}
								aria-valuemin={0}
								aria-valuemax={game.maxHp}
								aria-valuenow={Math.round(game.hp)}
							>
								<div
									class="absolute inset-y-0 left-0 bg-tie-red transition-[width] duration-150"
									style:width="{healthShare * 100}%"
								>
									<div class="absolute inset-x-0 top-0 h-1/2 bg-white/20"></div>
								</div>
								{#each Array.from({ length: 10 }, (_, index) => index) as index (index)}
									<span
										class="absolute inset-y-0 w-px bg-ink/50"
										style:left="{(index + 1) * 10}%"
										aria-hidden="true"
									></span>
								{/each}
							</div>
							<span
								class="w-10 shrink-0 truncate text-end text-[9px] leading-none font-bold tabular-nums"
							>
								{Math.ceil(game.hp)}/{game.maxHp}
							</span>
						</div>
						<div class="flex min-w-0 flex-1 items-center gap-1">
							<IconZap class="size-3 shrink-0 text-explosion-yellow" aria-hidden="true" />
							<div
								class="relative h-1.5 min-w-8 flex-1 overflow-hidden rounded-sm border border-paper/30 bg-paper/10"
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
							</div>
							<span
								class="w-10 shrink-0 truncate text-end text-[9px] leading-none font-bold tabular-nums"
							>
								{game.xp}/{game.xpNext}
							</span>
						</div>
					</div>
				</div>
			</div>
			{#if game.boss && game.status !== 'ready'}
				<div
					class="pop-in flex w-full max-w-xs items-center gap-1.5 rounded-[6px_3px_7px_4px] border-2 border-ink bg-ink px-1.5 py-1 text-paper shadow-[2px_2px_0_rgb(17_17_17/0.4)]"
				>
					<IconSkull class="size-3.5 shrink-0 text-tie-red" aria-hidden="true" />
					<span class="shrink-0 text-[10px] leading-none font-bold" dir="auto"
						>{m.steelarena_boss_name()}</span
					>
					<div
						class="relative h-2 flex-1 overflow-hidden rounded-sm border border-paper/30 bg-paper/10"
						role="progressbar"
						aria-label={m.steelarena_boss_name()}
						aria-valuemin={0}
						aria-valuemax={game.boss.maxHp}
						aria-valuenow={game.boss.hp}
					>
						<div
							class="absolute inset-y-0 left-0 bg-tie-red transition-[width] duration-150"
							style:width="{(game.boss.hp / game.boss.maxHp) * 100}%"
						></div>
					</div>
				</div>
			{/if}
			{#if game.status === 'playing' && (game.overdriveLeft > 0 || game.shieldLeft > 0 || game.streak > 1)}
				<div class="flex gap-1 text-[10px] leading-none font-bold text-ink tabular-nums">
					{#if game.streak > 1}
						<span
							class="flex items-center gap-0.5 rounded-full border-2 border-ink bg-tie-red px-1.5 py-0.5 text-paper"
						>
							<IconFlame class="size-3" aria-hidden="true" />×{game.streak}
						</span>
					{/if}
					{#if game.overdriveLeft > 0}
						<span
							class="flex items-center gap-0.5 rounded-full border-2 border-ink bg-mustard px-1.5 py-0.5"
						>
							<IconZap class="size-3" aria-hidden="true" />{game.overdriveLeft}
						</span>
					{/if}
					{#if game.shieldLeft > 0}
						<span
							class="flex items-center gap-0.5 rounded-full border-2 border-ink bg-sky px-1.5 py-0.5"
						>
							<IconShield class="size-3" aria-hidden="true" />{game.shieldLeft}
						</span>
					{/if}
				</div>
			{/if}
			{#if game.coop.shared && game.status !== 'ready'}
				<p
					class="flex max-w-full items-center gap-1 truncate rounded-[6px_3px_7px_4px] border-2 border-ink bg-khaki px-2 py-0.5 text-[10px] leading-none font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
					dir="auto"
				>
					<IconUsers class="size-3 shrink-0" aria-hidden="true" />
					<span class="truncate">{m.coop_with({ names: mateNames })}</span>
				</p>
			{/if}
			{#if game.bonus && game.bonusMs > 0}
				<p
					class="pop-in rounded-[6px_3px_7px_4px] border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-[10px] leading-none font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
					dir="auto"
					role="status"
				>
					{game.bonus.coins > 0
						? m.steelarena_field_bonus({ xp: game.bonus.xp, coins: game.bonus.coins })
						: m.steelarena_field_bonus_xp({ xp: game.bonus.xp })}
				</p>
			{/if}
			{#if game.inEnemyZone && game.mode === 'tdm'}
				<p
					role="status"
					class="rounded-[6px_3px_7px_4px] border-2 border-ink bg-tie-red px-2 py-0.5 text-[10px] leading-none font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
					dir="auto"
				>
					<span class="flex items-center justify-center gap-1">
						<IconSiren class="size-3" aria-hidden="true" />
						{m.steelarena_zone_warning()}
					</span>
				</p>
			{/if}
		</div>
		{#if game.callout && game.status === 'playing' && !game.choice && !game.panelOpen}
			{#key game.callout.id}
				<p
					class="callout pointer-events-none absolute inset-x-0 top-[30%] z-10 px-4 text-center font-display text-3xl leading-tight font-extrabold sm:text-4xl {game
						.callout.kind === 'boss'
						? 'text-tie-red'
						: game.callout.kind === 'drop'
							? 'text-sky'
							: 'text-explosion-yellow'}"
					role="status"
					dir="auto"
				>
					{shout}
				</p>
			{/key}
		{/if}

		<!-- The hull's own trick: one big button under the right thumb, filling up as it cools -->
		{#if game.status === 'playing' && !game.choice && !game.panelOpen}
			{@const ready = game.abilityReady >= 1}
			<button
				type="button"
				class="ability absolute right-[calc(0.75rem+env(safe-area-inset-right))] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-10 grid size-18 touch-none place-items-center rounded-full border-3 border-ink text-ink shadow-[3px_4px_0_var(--color-ink)] select-none active:translate-y-0.5"
				class:ready
				style:--fill="{game.abilityReady * 360}deg"
				aria-label={ABILITY_LABELS[game.ability]()}
				aria-disabled={!ready}
				onpointerdown={(event) => {
					event.preventDefault();
					game.useAbility();
				}}
				onclick={(event) => {
					// Keyboard and assistive tools click without a pointer
					if (event.detail === 0) game.useAbility();
				}}
			>
				<span class="flex flex-col items-center gap-0.5">
					<AbilityIcon class="size-7" aria-hidden="true" />
					<span class="max-w-14 truncate text-[10px] leading-none font-bold" dir="auto"
						>{ABILITY_LABELS[game.ability]()}</span
					>
				</span>
			</button>
		{/if}
		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-20 flex overflow-y-auto bg-ink/35 p-3"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div
					class="sticker pop-in relative m-auto flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden px-4 pt-5 pb-4 text-center"
					style:--tilt="-1.5deg"
				>
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<p class="relative text-sm leading-snug font-semibold" dir="auto">
						{m.steelarena_how_to()}
					</p>
					<div class="relative grid w-full gap-2">
						<CoopJoinButton session={game.coop} onjoin={join} />
						<button
							type="button"
							class="btn-chunky flex-col items-start gap-0.5 bg-flag-blue px-3 py-2 text-left"
							onclick={() => start('tdm')}
						>
							<span class="flex items-center gap-1.5 font-display text-lg leading-tight">
								<IconUsers class="size-5" aria-hidden="true" />
								{m.steelarena_mode_tdm()}
							</span>
							<span
								class="text-xs leading-snug font-normal [@media(max-height:430px)]:hidden"
								dir="auto"
							>
								{m.steelarena_mode_tdm_blurb()}
							</span>
						</button>
						<button
							type="button"
							class="btn-chunky flex-col items-start gap-0.5 bg-mustard px-3 py-2 text-left"
							onclick={() => start('ffa')}
						>
							<span class="flex items-center gap-1.5 font-display text-lg leading-tight">
								<IconCrosshair class="size-5" aria-hidden="true" />
								{m.steelarena_mode_ffa()}
							</span>
							<span
								class="text-xs leading-snug font-normal [@media(max-height:430px)]:hidden"
								dir="auto"
							>
								{m.steelarena_mode_ffa_blurb()}
							</span>
						</button>
					</div>
					{#if showTutorial}
						<p class="relative hidden text-xs leading-snug sm:block" dir="auto">
							{m.steelarena_keyboard_hint()}
						</p>
						<p class="relative text-xs leading-snug sm:hidden" dir="auto">
							{m.steelarena_touch_hint()}
						</p>
					{/if}
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay
				hint={game.coop.shared ? m.coop_paused_hint() : undefined}
				onResume={() => game.resume()}
			/>
		{/if}

		<!-- Hull choice: the arena is frozen until one is picked -->
		{#if game.choice && game.status === 'playing'}
			<div
				class="absolute inset-0 z-30 flex overflow-y-auto bg-ink/55 p-4"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div class="sticker relative m-auto w-full max-w-lg px-4 pt-5 pb-4" style:--tilt="0.8deg">
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<h2 class="mb-3 text-center font-display text-xl font-bold" dir="auto">
						{m.steelarena_choose_hull()}
					</h2>
					<div class="grid gap-2 sm:grid-cols-2">
						{#each game.choice as id (id)}
							{@const Trick = ABILITY_ICONS[CLASSES[id].ability]}
							<button
								type="button"
								class="flex flex-col gap-1 rounded-[12px_6px_13px_8px] border-3 border-ink bg-sand p-3 text-left text-ink shadow-[3px_3px_0_var(--color-ink)] transition-transform hover:-translate-y-0.5 hover:bg-explosion-yellow/40 focus-visible:bg-explosion-yellow/40"
								onclick={() => game.choose(id)}
							>
								<span class="font-display text-lg leading-tight font-bold" dir="auto">
									{CLASS_LABELS[id]()}
								</span>
								<span class="text-sm leading-snug" dir="auto">{CLASS_BLURBS[id]()}</span>
								<span class="mt-1 flex items-center gap-3 text-xs font-bold">
									<span class="flex items-center gap-1">
										<IconCrosshair class="size-3" aria-hidden="true" />
										{CLASSES[id].barrels}×
									</span>
									<span class="flex items-center gap-1">
										<Trick class="size-3.5" aria-hidden="true" />
										{ABILITY_LABELS[CLASSES[id].ability]()}
									</span>
								</span>
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/if}

		<!-- Upgrade workshop: the arena waits while a point is fitted -->
		{#if game.panelOpen && game.status === 'playing'}
			<div
				class="absolute inset-0 z-30 flex overflow-y-auto bg-ink/55 p-3"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div
					class="sticker relative m-auto w-full max-w-md px-3 pt-4 pb-3 sm:max-w-2xl"
					style:--tilt="-0.6deg"
				>
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-1.5 opacity-60"
						aria-hidden="true"
					></div>
					<div class="mb-2 flex items-center gap-2">
						<span
							class="grid size-8 shrink-0 place-items-center rounded-[9px_4px_10px_5px] border-3 border-ink bg-explosion-yellow shadow-[2px_2px_0_var(--color-ink)]"
						>
							<IconSliders class="size-4" aria-hidden="true" />
						</span>
						<div class="min-w-0 flex-1">
							<h2 class="font-display text-lg leading-none font-bold" dir="auto">
								{m.steelarena_stats()}
							</h2>
							<p class="mt-0.5 truncate text-[11px] leading-none font-bold opacity-70" dir="auto">
								{CLASS_LABELS[game.classId]()} · {m.steelarena_stat_points({
									count: game.statPoints
								})}
							</p>
						</div>
						<span
							class="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-sm font-bold tabular-nums"
						>
							<IconCoins class="size-4" aria-hidden="true" />
							{m.career_coins({ count: game.coins })}
						</span>
					</div>

					<div class="grid gap-1.5 sm:grid-cols-2">
						{#each STAT_IDS as stat (stat)}
							{@const Icon = STAT_ICONS[stat]}
							{@const tone = STAT_TONE[stat]}
							<div
								class="flex items-center gap-2 rounded-[10px_5px_11px_6px] border-2 border-ink bg-sand/80 p-1.5 shadow-[2px_2px_0_rgba(17,17,17,0.25)]"
							>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-[7px_3px_8px_4px] border-2 border-ink {tone.tile}"
								>
									<Icon class="size-4" aria-hidden="true" />
								</span>
								<div class="min-w-0 flex-1">
									<div class="flex items-baseline justify-between gap-1">
										<span class="truncate text-xs leading-tight font-bold" dir="auto">
											{STAT_LABELS[stat]()}
										</span>
										<span
											class="shrink-0 text-[10px] leading-none font-bold tabular-nums opacity-60"
										>
											{game.stats[stat]}/{game.statCaps[stat]}
										</span>
									</div>
									<div class="mt-1 flex gap-0.5" aria-hidden="true">
										{#each Array.from({ length: game.statCaps[stat] }, (_, index) => index) as index (index)}
											<span
												class="h-1.5 flex-1 rounded-sm border border-ink/25 {index <
												game.stats[stat]
													? tone.pip
													: 'bg-ink/10'}"
											></span>
										{/each}
									</div>
								</div>
								{#if game.capOffers[stat]}
									{@const offer = game.capOffers[stat]}
									<button
										type="button"
										class="btn-chunky flex h-8 min-w-8 shrink-0 items-center justify-center gap-0.5 px-1 text-[10px] leading-none"
										disabled={game.coins < offer.price}
										aria-label={m.steelarena_stat_cap_buy({
											cap: offer.cap,
											price: offer.price
										})}
										title={m.steelarena_stat_cap_buy({ cap: offer.cap, price: offer.price })}
										onclick={() => game.buyStatCap(stat)}
									>
										<IconCoins class="size-3.5" aria-hidden="true" />
										{offer.price}
									</button>
								{/if}
								<button
									type="button"
									class="btn-chunky grid size-8 shrink-0 place-items-center p-0"
									disabled={game.statPoints <= 0 || game.stats[stat] >= game.statCaps[stat]}
									aria-label={m.steelarena_add_point_to({ stat: STAT_LABELS[stat]() })}
									onclick={() => game.spend(stat)}
								>
									<IconPlus class="size-4" aria-hidden="true" />
								</button>
							</div>
						{/each}
					</div>

					<div
						class="mt-2 flex items-center gap-1.5 rounded-[8px_4px_9px_5px] border-2 border-dashed border-ink/50 bg-paper/60 p-1.5"
					>
						<IconCoins class="size-4 shrink-0" aria-hidden="true" />
						<span class="text-[10px] leading-tight font-semibold opacity-70" dir="auto">
							{m.steelarena_stat_cap_hint()}
						</span>
					</div>

					<button
						type="button"
						class="btn-chunky mt-2 min-h-9 w-full justify-center"
						onclick={() => game.togglePanel(false)}
					>
						<IconX class="size-4" aria-hidden="true" />
						{m.steelarena_back_to_fight()}
					</button>
				</div>
			</div>
		{/if}

		<RotateHint onportrait={(upright) => upright && game.pause()} />

		<SquadSheet open={squadOpen} onclose={closeSquad} />

		<GameOverModal
			open={game.status === 'over'}
			score={game.score}
			mode="steelarena"
			{modeName}
			isNewBest={game.isNewBest}
			drawBoard={game.drawBoard}
			onRetry={() => game.retry()}
			onRevive={() => game.revive()}
		>
			{#if game.coop.shared}
				<p class="mb-2 text-center text-sm leading-snug font-bold" dir="auto">
					{m.coop_with({ names: mateNames })}
				</p>
			{:else}
				<CoopJoinButton session={game.coop} onjoin={join} class="mb-2" />
			{/if}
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
	</div></GameShell
>

<style>
	.steel-console {
		background:
			linear-gradient(180deg, rgb(255 255 255 / 0.07), transparent 38%),
			repeating-linear-gradient(135deg, transparent 0 7px, rgb(255 255 255 / 0.025) 7px 8px),
			var(--color-ink);
	}

	.callout {
		-webkit-text-stroke: 6px var(--color-ink);
		paint-order: stroke fill;
		animation: callout 1.7s both;
	}

	@keyframes callout {
		0% {
			opacity: 0;
			transform: scale(2) rotate(-6deg);
		}
		12% {
			opacity: 1;
			transform: scale(0.94) rotate(-2deg);
		}
		20%,
		75% {
			opacity: 1;
			transform: scale(1) rotate(-2deg);
		}
		100% {
			opacity: 0;
			transform: translateY(-1.5rem) rotate(-2deg);
		}
	}

	.ability {
		background: conic-gradient(var(--color-mustard) var(--fill), #8d8a7c 0);
	}

	.ability.ready {
		background: var(--color-explosion-yellow);
		animation: ready 0.35s ease-out;
	}

	@keyframes ready {
		40% {
			transform: scale(1.16);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.callout,
		.ability.ready {
			animation: none;
		}
	}

	.hazard-strip {
		background: repeating-linear-gradient(
			135deg,
			var(--color-mustard) 0 6px,
			var(--color-ink) 6px 12px
		);
	}
</style>
