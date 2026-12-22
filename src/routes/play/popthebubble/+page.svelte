<!--
	Pop the Bubble: an Agar.io-style arena on a circuit board. The canvas draws the bubble world;
	this page frames it, keeps the size, rank and boost in view and shows the start, pause and
	result cards. Played sideways like the other wide games.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { enterLandscape, leaveLandscape } from '#lib/game/landscape.js';
	import { growthShare, shownSize } from '#lib/game/popthebubble/render.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { PopthebubbleGame } from '#lib/stores/popthebubbleGame.svelte.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import CoopJoinButton from '#lib/components/CoopJoinButton.svelte';
	import type { CoopOffer } from '#lib/game/coop/session.svelte.js';
	import type { BubbleInfo } from '#lib/game/popthebubble/online.js';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import PopthebubbleCanvas from '#lib/components/PopthebubbleCanvas.svelte';
	import RotateHint from '#lib/components/RotateHint.svelte';
	import SquadSheet from '#lib/components/SquadSheet.svelte';
	import IconChevronsRight from '~icons/lucide/chevrons-right';
	import IconCrosshair from '~icons/lucide/crosshair';
	import IconMagnet from '~icons/lucide/magnet';
	import IconSend from '~icons/lucide/send';
	import IconShield from '~icons/lucide/shield';
	import IconSplit from '~icons/lucide/split';
	import IconUsers from '~icons/lucide/users';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconTrophy from '~icons/lucide/trophy';
	import IconZap from '~icons/lucide/zap';
	import { POWER_COLORS } from '#lib/game/popthebubble/props.js';
	import { POWER_KINDS, type PowerKind } from '#lib/game/popthebubble/config.js';

	const game = new PopthebubbleGame();
	const modeName = m.mode_popthebubble_name();
	let showTutorial = $state(false);
	let squadOpen = $state(false);

	// A shared squad link opened this page: open the sheet with the join offer
	$effect(() => {
		if (squad().joinCode) openSquad();
	});

	/** True while the squad sheet itself paused the match, so closing it resumes */
	let pausedForSquad = false;

	/** The squad sheet is a menu: the arena waits while it is open */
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

	/** Circumference of the growth ring (r = 18 in a 44 viewBox) */
	const RING = 2 * Math.PI * 18;
	/** The size in the readout, capped, and how far the next growth step is */
	const size = $derived(Math.floor(shownSize(game.radius)));
	const sizeShare = $derived(growthShare(game.radius));

	/** Who else is in this world, for the HUD */
	const mateNames = $derived(
		game.session.shared ? game.session.peers.map((id) => game.session.nameOf(id)).join(', ') : ''
	);

	onMount(() => {
		showTutorial = firstPlay('popthebubble');
		// Squad mates' worlds show up as a join button; starting a world lets them join this one
		game.online();
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_popthebubble?: PopthebubbleGame }).__ww3_popthebubble = game;
		}
	});

	onDestroy(() => {
		game.offline();
		leaveLandscape();
	});

	// The tap that starts the run is the gesture full screen needs
	function start() {
		void enterLandscape();
		game.start();
	}

	function join(offer: CoopOffer<BubbleInfo>) {
		void enterLandscape();
		game.join(offer);
	}

	const POWER_LABELS: Record<PowerKind, () => string> = {
		magnet: m.popthebubble_power_magnet,
		shield: m.popthebubble_power_shield,
		turbo: m.popthebubble_power_turbo
	};
	const POWER_ICONS = { magnet: IconMagnet, shield: IconShield, turbo: IconZap } as const;

	/** What the board shouts right now */
	const shout = $derived.by(() => {
		const callout = game.callout;
		if (!callout) return '';
		switch (callout.kind) {
			case 'power':
				return POWER_LABELS[callout.power]();
			case 'golden':
				return m.popthebubble_golden();
			case 'jackpot':
				return m.popthebubble_jackpot();
			case 'burst':
				return m.popthebubble_burst();
			case 'streak':
				return m.popthebubble_streak({ count: callout.count });
		}
	});

	function dashDown(event: PointerEvent) {
		event.preventDefault();
		game.dash();
	}

	function splitDown(event: PointerEvent) {
		event.preventDefault();
		game.split();
	}

	function feedDown(event: PointerEvent) {
		event.preventDefault();
		game.feed();
	}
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
	{/snippet}

	<div class="relative min-h-0 flex-1" data-playfield>
		<PopthebubbleCanvas {game} />

		<!-- The readout: how big you are, where you rank, and how many models you ate -->
		<div
			class="pointer-events-none absolute top-0 left-0 z-10 flex items-center gap-1.5"
			style:top="var(--hud-top)"
			style:left="var(--hud-left)"
		>
			<div
				class="relative grid size-10 shrink-0 place-items-center rounded-full border-3 border-ink bg-paper/90 shadow-[2px_2px_0_var(--color-ink)]"
			>
				<svg viewBox="0 0 44 44" class="absolute inset-0 size-full -rotate-90" aria-hidden="true">
					<circle
						cx="22"
						cy="22"
						r="18"
						fill="none"
						stroke="var(--color-ink)"
						stroke-opacity="0.12"
						stroke-width="4"
					/>
					<circle
						cx="22"
						cy="22"
						r="18"
						fill="none"
						stroke="var(--color-mustard)"
						stroke-width="4"
						stroke-linecap="round"
						stroke-dasharray={RING}
						stroke-dashoffset={RING * (1 - sizeShare)}
					/>
				</svg>
				<span
					class="relative font-display text-xs leading-none font-bold"
					aria-label={m.popthebubble_size({ size })}
				>
					{size}
				</span>
			</div>
			<span
				class="rounded-[8px_4px_9px_5px] border-3 border-ink bg-sand px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
			>
				{m.popthebubble_rank({ rank: game.rank, total: game.total })}
			</span>
			<span
				class="flex items-center gap-1 rounded-[8px_4px_9px_5px] border-3 border-ink bg-banner-slate px-1.5 py-0.5 text-sm leading-none font-bold text-paper shadow-[2px_2px_0_var(--color-ink)]"
			>
				<IconCrosshair class="size-3.5" aria-hidden="true" />
				<span class="sr-only">{m.popthebubble_kills_label()}</span>
				{game.kills}
			</span>
			{#if game.pieces > 1}
				<span
					class="flex items-center gap-1 rounded-[8px_4px_9px_5px] border-3 border-ink bg-flag-blue px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
				>
					<IconSplit class="size-3.5" aria-hidden="true" />×{game.pieces}
				</span>
			{/if}
			{#if mateNames}
				<span
					class="flex max-w-56 sm:max-w-80 items-center gap-1 truncate rounded-[8px_4px_9px_5px] border-3 border-ink bg-khaki px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
					dir="auto"
				>
					<IconUsers class="size-3.5 shrink-0" aria-hidden="true" />
					<span class="truncate">{m.coop_with({ names: mateNames })}</span>
				</span>
			{/if}
			{#if game.combo > 1}
				<span
					class="pop-in relative overflow-hidden rounded-[8px_4px_9px_5px] border-3 border-ink bg-explosion-yellow px-1.5 py-0.5 text-sm leading-none font-bold shadow-[2px_2px_0_var(--color-ink)]"
					aria-label={m.popthebubble_combo({ combo: game.combo })}
				>
					×{game.combo}
					<!-- The time left to swallow the next one -->
					<span
						class="absolute bottom-0 left-0 h-0.75 bg-tie-red"
						style:width="{game.comboLeft * 100}%"
						aria-hidden="true"
					></span>
				</span>
			{/if}
			{#if game.status === 'playing'}
				{#each POWER_KINDS as kind (kind)}
					{#if game.boosts[kind] > 0}
						{@const Icon = POWER_ICONS[kind]}
						<span
							class="pop-in flex items-center gap-0.5 rounded-full border-3 border-ink px-1.5 py-0.5 text-sm leading-none font-bold text-ink tabular-nums shadow-[2px_2px_0_var(--color-ink)]"
							style:background={POWER_COLORS[kind]}
						>
							<Icon class="size-3.5" aria-hidden="true" />{game.boosts[kind]}
						</span>
					{/if}
				{/each}
			{/if}
		</div>

		{#if game.callout && game.status === 'playing'}
			{#key game.callout.id}
				<p
					class="callout pointer-events-none absolute inset-x-0 top-[24%] z-10 px-4 text-center font-display text-3xl leading-tight font-extrabold sm:text-4xl {game
						.callout.kind === 'burst'
						? 'text-tie-red'
						: game.callout.kind === 'power'
							? 'text-sky'
							: 'text-explosion-yellow'}"
					role="status"
					dir="auto"
				>
					{shout}
				</p>
			{/key}
		{/if}

		<!-- Feed, split and dash, under the right thumb -->
		{#if game.status === 'playing'}
			<div
				class="absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 flex items-end gap-2"
			>
				<button
					type="button"
					class="grid size-12 touch-none place-items-center rounded-full border-3 border-ink bg-paper text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-y-0.5 disabled:opacity-40"
					disabled={!game.canFeed}
					onpointerdown={feedDown}
				>
					<IconSend class="size-5" aria-hidden="true" />
					<span class="sr-only">{m.popthebubble_feed()}</span>
				</button>
				<button
					type="button"
					class="grid size-12 touch-none place-items-center rounded-full border-3 border-ink bg-flag-blue text-ink shadow-[2px_2px_0_var(--color-ink)] active:translate-y-0.5 disabled:opacity-40"
					disabled={!game.canSplit}
					onpointerdown={splitDown}
				>
					<IconSplit class="size-5" aria-hidden="true" />
					<span class="sr-only">{m.popthebubble_split()}</span>
				</button>
				<button
					type="button"
					class="dash grid size-18 touch-none place-items-center rounded-full border-3 border-ink text-ink shadow-[3px_4px_0_var(--color-ink)] select-none active:translate-y-0.5"
					class:ready={game.dashReady >= 1}
					style:--fill="{game.dashReady * 360}deg"
					aria-disabled={game.dashReady < 1}
					onpointerdown={dashDown}
					onclick={(event) => {
						// Keyboard and assistive tools click without a pointer
						if (event.detail === 0) game.dash();
					}}
				>
					<span class="flex flex-col items-center gap-0.5">
						<IconChevronsRight class="size-7" aria-hidden="true" />
						<span class="max-w-14 truncate text-[10px] leading-none font-bold" dir="auto"
							>{m.popthebubble_dash()}</span
						>
					</span>
				</button>
			</div>
		{/if}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-ink/35 p-3"
				style:padding-top="calc(var(--hud-top) + 0.5rem)"
			>
				<div
					class="sticker pop-in relative flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden px-4 pt-5 pb-4 text-center"
					style:--tilt="1.2deg"
				>
					<div
						class="hazard-strip pointer-events-none absolute inset-x-0 top-0 h-2 opacity-70"
						aria-hidden="true"
					></div>
					<p class="relative text-sm leading-snug font-semibold" dir="auto">
						{m.popthebubble_how_to()}
					</p>
					{#if showTutorial}
						<p class="relative hidden text-xs leading-snug sm:block" dir="auto">
							{m.popthebubble_keyboard_hint()}
						</p>
						<p class="relative text-xs leading-snug sm:hidden" dir="auto">
							{m.popthebubble_touch_hint()}
						</p>
					{/if}
					<button type="button" class="btn-chunky relative bg-tie-red text-xl" onclick={start}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.popthebubble_start()}
					</button>
					<CoopJoinButton session={game.session} onjoin={join} class="relative" />
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay
				hint={game.session.shared ? m.coop_paused_hint() : undefined}
				onResume={() => game.resume()}
			/>
		{/if}

		<RotateHint onportrait={(upright) => upright && game.pause()} />
	</div>

	<SquadSheet open={squadOpen} onclose={closeSquad} />

	<GameOverModal
		open={game.status === 'over'}
		score={game.score}
		mode="popthebubble"
		{modeName}
		isNewBest={game.isNewBest}
		drawBoard={game.drawBoard}
		onRetry={() => game.retry()}
		onRevive={() => game.revive()}
	>
		<dl class="flex justify-center gap-6 font-display">
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.popthebubble_size_reached()}</dt>
				<dd class="text-2xl font-bold tabular-nums">{Math.round(game.peakRadius)}</dd>
			</div>
			<div class="flex flex-col items-center">
				<dt class="text-xs font-bold uppercase">{m.popthebubble_kills_label()}</dt>
				<dd class="flex items-center gap-1 text-2xl font-bold tabular-nums">
					<IconTrophy class="size-5" aria-hidden="true" />
					{game.kills}
				</dd>
			</div>
			{#if game.bestCombo > 1}
				<div class="flex flex-col items-center">
					<dt class="text-xs font-bold uppercase">{m.popthebubble_best_streak()}</dt>
					<dd class="text-2xl font-bold tabular-nums">×{game.bestCombo}</dd>
				</div>
			{/if}
		</dl>
		<CoopJoinButton session={game.session} onjoin={join} class="mt-3" />
	</GameOverModal>
</GameShell>

<style>
	.callout {
		-webkit-text-stroke: 6px var(--color-ink);
		paint-order: stroke fill;
		animation: callout 1.6s both;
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

	.dash {
		background: conic-gradient(var(--color-mustard) var(--fill), #8d8a7c 0);
	}

	.dash.ready {
		background: var(--color-explosion-yellow);
		animation: ready 0.35s ease-out;
	}

	@keyframes ready {
		40% {
			transform: scale(1.12);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.callout,
		.dash.ready {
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
