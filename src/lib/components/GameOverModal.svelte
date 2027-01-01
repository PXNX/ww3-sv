<!--
	Result screen shared by every mode (requirements Section 10): final score, a random cameo
	portrait with its matching message, the game's character reacting to whether the player won or
	lost, and a Try Again button. On a new personal best it adds confetti and a Share button. A run
	opened from a chat's game message is about that chat: its leaderboard sits right under the
	score (with the rush past an overtaken player), and Share, the cameo and the shop link, which do
	not fit Telegram's game browser, are left out.
-->
<script lang="ts" module>
	import type { CameoId } from '#lib/theme/cameos.js';

	// Remembered across game overs so the same cameo never appears twice in a row
	let lastCameo: CameoId | undefined;
</script>

<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { modeById, type ModeId } from '#lib/modes/registry.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { AD_COINS, isCareerMode, isNearBest } from '#lib/game/career/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import StarsOffer from '#lib/components/StarsOffer.svelte';
	import type { RunReward } from '#lib/game/career/profile.js';
	import type { ScoreCard } from '#lib/services/share.js';
	import {
		CAMEO_PLACEHOLDER,
		CAMEOS,
		cameoFlag,
		cameoPortrait,
		pickCameo,
		pickCameoMessage,
		type Cameo,
		type CameoOverride
	} from '#lib/theme/cameos.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { telemetry } from '#lib/services/telemetry.js';
	import { modeNews } from '#lib/game/modeNews.js';
	import { juice } from '#lib/game/juice.svelte.js';
	import '#lib/styles/hackers.css';
	import Avatar from './Avatar.svelte';
	import Confetti from './Confetti.svelte';
	import GroupLeaderboard from './GroupLeaderboard.svelte';
	import ResultCharacter from './ResultCharacter.svelte';
	import RewardedAdModal from './RewardedAdModal.svelte';
	import ShareButton from './ShareButton.svelte';
	import IconGift from '~icons/lucide/gift';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconMedal from '~icons/lucide/medal';
	import IconNewspaper from '~icons/lucide/newspaper';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconTv from '~icons/lucide/tv';
	import IconZap from '~icons/lucide/zap';

	let {
		open,
		score,
		mode,
		modeName,
		outcome = 'lost',
		withCharacter = true,
		isNewBest = false,
		wide = false,
		terminal = false,
		title,
		drawBoard,
		customCameo,
		onRetry,
		onRevive,
		children
	}: {
		open: boolean;
		score: number;
		/** Picks the character that reacts: the first leader the mode features */
		mode: ModeId;
		modeName: string;
		/** Whether the player won or lost, which decides how the character reacts */
		outcome?: 'won' | 'lost';
		/** Turn off when the mode's own cameo already is that character */
		withCharacter?: boolean;
		isNewBest?: boolean;
		/** A wider card on larger screens, for extra stats laid out in columns */
		wide?: boolean;
		/** Green-on-black terminal look without the score, cameo, character and share button */
		terminal?: boolean;
		/** Defaults to "Game over" */
		title?: string;
		drawBoard?: ScoreCard['drawBoard'];
		/**
		 * Image slot: a mode-specific cameo (image from static/assets/cameos/, alt text and message)
		 * shown instead of the random one; null hides the cameo. Omit it for the shared roster.
		 */
		customCameo?: CameoOverride | null;
		onRetry: () => void;
		/** Modes that can be continued pass this: it shows the button to buy a revival */
		onRevive?: () => void;
		/** Mode-specific extra stats, shown under the score */
		children?: Snippet;
	} = $props();

	const uid = $props.id();

	const isCameoId = (id: string | undefined): id is CameoId =>
		CAMEOS.some((candidate) => candidate.id === id);

	// How much of the sheet stays on screen when it is slid away to show the board underneath
	const PEEK_VISIBLE = 56;

	let dialog: HTMLDialogElement | undefined = $state();
	let box: HTMLDivElement | undefined = $state();
	// Slid down so the board shows; the handle stays reachable to bring the sheet back
	let peeked = $state(false);
	// Pixels the sheet is pulled down while a finger or mouse is dragging the handle
	let dragOffset: number | null = $state(null);
	let dragStartY = 0;
	let dragStartOffset = 0;
	let dragMoved = false;

	const peekDistance = () => Math.max(0, (box?.offsetHeight ?? 0) - PEEK_VISIBLE);
	const offset = $derived(dragOffset ?? (peeked ? peekDistance() : 0));
	// The dim backdrop fades out as the sheet slides away
	const backdropAlpha = $derived(0.4 * (1 - offset / Math.max(1, peekDistance())));

	function startDrag(event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		dragStartY = event.clientY;
		dragStartOffset = offset;
		dragMoved = false;
		dragOffset = offset;
	}

	function moveDrag(event: PointerEvent) {
		if (dragOffset === null) return;
		const delta = event.clientY - dragStartY;
		if (Math.abs(delta) > 4) dragMoved = true;
		dragOffset = Math.min(peekDistance(), Math.max(0, dragStartOffset + delta));
	}

	function endDrag() {
		if (dragOffset === null) return;
		// A plain tap is left to the click handler; a drag settles on whichever end is nearer
		if (dragMoved) peeked = dragOffset > peekDistance() / 2;
		dragOffset = null;
	}

	function cancelDrag() {
		dragOffset = null;
		dragMoved = false;
	}

	function togglePeek() {
		if (dragMoved) {
			dragMoved = false;
			return;
		}
		peeked = !peeked;
	}
	let cameo: Cameo | undefined = $state();
	let cameoLine = $state(0);
	let portraitFailed = $state(false);
	/** A made-up headline fitted to this run, next to the cameo's own line */
	let news = $state('');
	$effect(() => {
		news = open ? modeNews({ mode, outcome, isNewBest, random: Math.random }) : '';
	});

	const portrait = $derived(
		customCameo
			? portraitFailed
				? CAMEO_PLACEHOLDER
				: customCameo.image
			: cameo && !portraitFailed
				? cameoPortrait(cameo.id)
				: CAMEO_PLACEHOLDER
	);
	const showCameo = $derived(customCameo ? true : customCameo === undefined && cameo !== undefined);
	const cameoAlt = $derived(
		portrait === CAMEO_PLACEHOLDER
			? m.cameo_placeholder_alt()
			: customCameo
				? customCameo.alt
				: m.cameo_portrait_alt({ name: cameo?.name() ?? '' })
	);
	const flag = $derived(customCameo ? customCameo.flag : cameo ? cameoFlag(cameo.id) : undefined);
	const cameoLabel = $derived(customCameo?.label ?? m.gameover_cameo_label());
	const cameoMessage = $derived(
		customCameo
			? customCameo.message
			: (cameo?.messages[cameoLine]({ characterName: CHARACTER_NAME[getLocale()] }) ?? '')
	);

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			if (customCameo === undefined) {
				// The host already fills the character slot, so the roster pick is someone else
				const host = modeById(mode).leaders[0];
				const taken = withCharacter && isCameoId(host) ? [host] : [];
				cameo = pickCameo(Math.random, lastCameo, taken);
				cameoLine = pickCameoMessage(Math.random, cameo);
				lastCameo = cameo.id;
			}
			portraitFailed = false;
			peeked = false;
			dragOffset = null;
			dialog.showModal();
			soundManager().play(isNewBest ? 'new-best' : 'game-over');
			// Every result gets a small pop of confetti; a new best gets a full celebration
			const x = window.innerWidth / 2;
			const y = window.innerHeight * 0.32;
			if (isNewBest) juice.celebrate(x, y, `+${score}`);
			else juice.burst(x, y, 'confetti', 12);
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	// The career payout happens once per opening of the sheet; a re-mounted result sheet for the
	// same run is filtered out by the store's duplicate guard as well.
	const careerState = career();
	const account = telegram();
	/** Opened from a chat's game message: the sheet shows that chat's leaderboard instead of Share */
	const groupGame = $derived(account.isGroupGame(mode));
	let reviving = $state(false);
	// The contest board is fetched from the bot, so it needs a connection as well as a login
	let online = $state(true);
	onMount(() => {
		online = navigator.onLine;
		const up = () => (online = true);
		const down = () => (online = false);
		window.addEventListener('online', up);
		window.addEventListener('offline', down);
		return () => {
			window.removeEventListener('online', up);
			window.removeEventListener('offline', down);
		};
	});

	/** Revival tokens on hand: the ones earned on this device plus the ones bought with Stars */
	const revivesLeft = $derived(
		careerState.profile.revives + (account.status === 'verified' ? account.wallet.revives : 0)
	);
	let reward = $state<RunReward | null>(null);
	let adOpen = $state(false);
	/** What the open advert pays: Fake News after a win, or continuing the run */
	let adReward = $state<'coins' | 'continue'>('coins');
	let adCoins = $state(0);
	// An advert continues a run once; the flag outlives the sheet closing on the revival and is
	// cleared when the player starts a new run with Retry
	let adContinueUsed = $state(false);
	let awarded = false;
	// The best before this run; the award below raises it, so the near-miss test needs the old one
	let previousBest = $state<number | null>(null);

	$effect(() => {
		if (!open) {
			awarded = false;
			reward = null;
			adOpen = false;
			adCoins = 0;
			previousBest = null;
			// The next result must not show this run's leaderboard while its own is loading
			if (untrack(() => groupGame)) account.groupBoardStatus = 'idle';
			return;
		}
		if (awarded) return;
		awarded = true;
		telemetry.track('game_end', { mode, outcome, score });
		// Opened from a chat's game message: the run also counts on that chat's leaderboard
		void untrack(() => account.reportGroupScore(mode, score));
		// A run of today's contest game also enters the contest's ranked list
		if (
			untrack(() => careerState.profile.contest.mode) === mode &&
			untrack(() => account.status) === 'verified'
		) {
			void untrack(() => account.reportContestScore(mode, score));
		}
		const careerMode = isCareerMode(mode) ? mode : null;
		if (!careerMode) return;
		previousBest = untrack(() => careerState.profile.modes[careerMode]?.best ?? null);
		reward = untrack(() => careerState.awardRun({ mode: careerMode, score, outcome, isNewBest }));
	});

	// A lost run close to the previous best is the one moment a revival is worth offering loudly:
	// the advert line used to sit in the same corner and compete with it, so it now only appears
	// after a win.
	const isContestRun = $derived(careerState.profile.contest.mode === mode);
	const nearBest = $derived(outcome === 'lost' && !isNewBest && isNearBest(score, previousBest));
	const nearBestGap = $derived(previousBest === null ? 0 : Math.max(0, previousBest - score));

	// Coins paid by this run fly from the reward chip into the wallet counter
	let coinChip = $state<HTMLElement>();
	let walletChip = $state<HTMLElement>();
	let flyingCoins = $state<
		{ id: number; x: number; y: number; dx: number; dy: number; delay: number }[]
	>([]);
	let coinId = 0;
	// Kept in step with the delay of the wallet chip's pop in the styles below
	const COIN_SETTLE_MS = 320;

	$effect(() => {
		const source = coinChip;
		const wallet = walletChip;
		const coins = reward?.coins ?? 0;
		if (!open || !source || !wallet || coins <= 0 || prefersReducedMotion()) {
			flyingCoins = [];
			return;
		}
		// Measure once the sheet has slid in (daisyUI eases the box in over 300ms); measured any
		// earlier, the chips are still far below where the player sees them
		const frame = setTimeout(() => {
			const from = source.getBoundingClientRect();
			const to = wallet.getBoundingClientRect();
			const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
			const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
			const count = Math.min(8, Math.max(3, Math.round(coins / 20)));
			flyingCoins = Array.from({ length: count }, (_, index) => ({
				id: ++coinId,
				x: start.x,
				y: start.y,
				dx: end.x - start.x + (index - (count - 1) / 2) * 7,
				dy: end.y - start.y,
				delay: index * 55
			}));
		}, COIN_SETTLE_MS);
		const clear = setTimeout(() => (flyingCoins = []), COIN_SETTLE_MS + 1600);
		// The ching lands when the coins reach the wallet
		const walletSound = setTimeout(() => soundManager().play('coin'), COIN_SETTLE_MS + 700);
		return () => {
			clearTimeout(frame);
			clearTimeout(clear);
			clearTimeout(walletSound);
		};
	});

	async function revive() {
		if (reviving) return;
		// Modes outside the career layer have no token to spend. Earned tokens go first; a token
		// bought with Stars is taken by the bot before the run continues, so it cannot be used twice.
		if (isCareerMode(mode) && !careerState.useRevive()) {
			reviving = true;
			const spent = await account.spendRevive(mode);
			reviving = false;
			if (!spent) return;
		}
		soundManager().play('ui-toggle');
		onRevive?.();
	}

	function openAd(reward: 'coins' | 'continue') {
		adReward = reward;
		adOpen = true;
	}

	function retry() {
		adContinueUsed = false;
		onRetry();
	}

	function claimAd() {
		if (adReward === 'continue') {
			adOpen = false;
			adContinueUsed = true;
			soundManager().play('ui-toggle');
			onRevive?.();
			return;
		}
		const result = careerState.watchAd(AD_COINS);
		adOpen = false;
		adCoins = result.coins;
	}
</script>

<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle {terminal ? 'hk-theme' : ''}"
	aria-labelledby="{uid}-title"
	style:background-color={offset > 0 ? `oklch(0% 0 0 / ${backdropAlpha})` : undefined}
	oncancel={(event) => event.preventDefault()}
>
	<div
		bind:this={box}
		style:translate={offset > 0 ? `0 ${offset}px` : undefined}
		style:transition={dragOffset === null ? undefined : 'none'}
		class="result-sheet sticker modal-box {wide
			? 'sm:max-w-3xl'
			: ''} flex max-h-[calc(100dvh_-_var(--top-inset)_-_env(safe-area-inset-bottom)_-_0.75rem)] flex-col items-center overflow-y-auto overscroll-contain rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center shadow-(--shadow-hard) sm:max-h-[92dvh] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pb-5"
		style:--tilt="-1deg"
	>
		<div class="relative -mt-1 flex h-8 w-full shrink-0 items-center justify-center">
			<button
				type="button"
				class="group flex h-8 w-full cursor-grab touch-none items-center justify-center rounded-md border-0 bg-transparent p-0 active:cursor-grabbing"
				aria-label={peeked ? m.gameover_peek_show() : m.gameover_peek_hide()}
				aria-expanded={!peeked}
				aria-controls="{uid}-content"
				onpointerdown={startDrag}
				onpointermove={moveDrag}
				onpointerup={endDrag}
				onpointercancel={cancelDrag}
				onclick={togglePeek}
			>
				<span
					class="h-1.5 w-14 rounded-full bg-ink/40 transition-colors group-hover:bg-ink/65 group-focus-visible:bg-ink/70 motion-reduce:transition-none"
				></span>
			</button>
			<!-- A quiet share of a new best, tucked into the top corner instead of the action row -->
			{#if isNewBest && !groupGame && !terminal && score > 0}
				<div class="absolute end-0 -top-1 z-10">
					<ShareButton iconOnly {modeName} {score} {drawBoard} />
				</div>
			{/if}
		</div>

		{#if reward && reward.coins > 0}
			<!-- Where the coins fly to: the wallet after this run's payout -->
			<span
				bind:this={walletChip}
				class="wallet-chip absolute end-3 top-9 z-10 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-xs font-bold tabular-nums"
				aria-live="polite"
			>
				<IconNewspaper class="size-3.5" aria-hidden="true" />
				{careerState.profile.coins}
			</span>
		{/if}

		<div id="{uid}-content" class="flex w-full flex-col items-center gap-3" inert={peeked}>
			{#if isNewBest && !terminal}
				<Confetti />
			{/if}

			<!-- One hero block: how it went, how much it scored, and who reacts to it -->
			<header class="flex w-full flex-col items-center gap-1.5">
				<h2
					id="{uid}-title"
					dir="auto"
					class="font-display text-lg leading-tight font-extrabold opacity-75 sm:text-xl"
				>
					{title ?? m.gameover_title()}
				</h2>
				{#if !terminal}
					<div class="flex max-w-full flex-wrap items-center justify-center gap-3 sm:gap-4">
						{#if withCharacter && open}
							<ResultCharacter {mode} {outcome} class="w-16 shrink-0 sm:w-20" />
						{:else}
							<Avatar
								size={56}
								reaction={outcome}
								class="shrink-0 drop-shadow-[2px_2px_0_var(--color-ink)]"
							/>
						{/if}
						<div
							class="flex flex-col items-center rounded-[14px_8px_12px_6px] border-2 border-ink bg-sand px-4 py-1.5 shadow-(--shadow-hard-small)"
						>
							<span class="text-[0.65rem] font-bold tracking-wider uppercase opacity-70">
								{m.gameover_final_score()}
							</span>
							<span
								class="pop-in font-display text-5xl leading-none font-bold text-tie-red tabular-nums sm:text-6xl"
								>{score}</span
							>
						</div>
					</div>
					{#if isNewBest}
						<span
							class="new-best-ribbon mt-1 inline-flex items-center gap-1 rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5 text-sm font-bold"
						>
							{m.gameover_new_best()}
						</span>
					{/if}
				{/if}
			</header>

			{#if groupGame || isContestRun}
				{#if !online}
					<p class="text-center text-sm font-bold opacity-70">{m.gameover_contest_offline()}</p>
				{:else if account.status !== 'verified'}
					<p class="text-center text-sm font-bold opacity-70">{m.gameover_contest_login()}</p>
				{:else}
					<GroupLeaderboard
						rows={groupGame ? account.groupBoard : account.contestBoard}
						status={groupGame ? account.groupBoardStatus : account.contestBoardStatus}
						overtaken={groupGame ? account.groupOvertaken : account.contestOvertaken}
						title={groupGame ? undefined : m.contest_board_title()}
					/>
				{/if}
			{/if}

			{#if children}
				<div class="w-full">{@render children()}</div>
			{/if}

			{#if showCameo && !terminal && !groupGame}
				<!-- Flavour, not a card: a round portrait and one line, no box around it -->
				<figure class="flex w-full items-center gap-3 px-1 text-start">
					<img
						src={portrait}
						alt={cameoAlt}
						class="size-12 shrink-0 -rotate-3 rounded-full border-2 border-ink bg-paper object-cover sm:size-14"
						style:background={flag ? `url(${flag}) center / 100% 100%` : undefined}
						onerror={() => (portraitFailed = true)}
					/>
					<figcaption class="flex min-w-0 flex-col gap-0.5">
						<span class="text-[0.65rem] font-bold tracking-wide uppercase opacity-70">
							{cameoLabel}
						</span>
						<span class="text-sm leading-snug" dir="auto">{cameoMessage}</span>
						{#if news}
							<span class="text-xs leading-snug italic opacity-70" dir="auto">{news}</span>
						{/if}
					</figcaption>
				</figure>
			{/if}

			{#if nearBest}
				<p
					class="pop-in flex w-full items-center justify-center gap-2 rounded-lg border-2 border-ink bg-explosion-yellow px-3 py-2 text-sm leading-snug font-bold"
				>
					<IconHeartPulse class="size-4 shrink-0" aria-hidden="true" />
					{m.gameover_near_best({ gap: nearBestGap, best: previousBest ?? 0 })}
				</p>
			{/if}

			{#if reward}
				<!-- What the run paid, as slim chips instead of another boxed section -->
				<div class="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
					{#if reward.coins > 0}
						<span
							bind:this={coinChip}
							class="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sand px-2 py-0.5"
						>
							<IconNewspaper class="size-3.5 text-mustard" aria-hidden="true" />
							{m.gameover_reward_coins({ count: reward.coins })}
						</span>
					{/if}
					{#if reward.xp > 0}
						<span
							class="xp-reward inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sand px-2 py-0.5"
						>
							<IconZap class="size-3.5" aria-hidden="true" />
							{m.gameover_reward_xp({ count: reward.xp })}
						</span>
					{/if}
					{#if reward.levelsGained > 0}
						<span
							class="inline-flex -rotate-1 items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5"
						>
							<IconGift class="size-3.5" aria-hidden="true" />
							{m.gameover_level_up({ level: reward.level, coins: reward.levelCoins })}
						</span>
					{/if}
					{#if reward.challengeCompleted}
						<span
							class="inline-flex rotate-1 items-center gap-1 rounded-full border-2 border-ink bg-khaki px-2 py-0.5 text-paper"
						>
							<IconGift class="size-3.5" aria-hidden="true" />
							{m.gameover_challenge_done()}
						</span>
					{/if}
					{#if reward.contest?.improved}
						<span
							class="inline-flex -rotate-1 items-center gap-1 rounded-full border-2 border-ink bg-explosion-yellow px-2 py-0.5"
						>
							<IconMedal class="size-3.5" aria-hidden="true" />
							{m.contest_medal_won({
								tier:
									reward.contest.tier === 'gold'
										? m.contest_tier_gold()
										: reward.contest.tier === 'silver'
											? m.contest_tier_silver()
											: m.contest_tier_bronze()
							})}
						</span>
					{/if}
					{#if reward.capped}
						<span class="text-[0.65rem] font-semibold opacity-70">{m.gameover_daily_cap()}</span>
					{/if}
				</div>
			{/if}

			<!-- The way on: one clear primary action, then the offers and links in a quieter row -->
			<div class="mt-1 flex w-full flex-col items-center gap-2">
				{#if onRevive}
					{#if !isCareerMode(mode) || revivesLeft > 0}
						<button
							type="button"
							class="btn-chunky revive-pulse min-h-11 w-full max-w-xs justify-center px-5 text-center text-base {nearBest
								? 'bg-explosion-yellow'
								: 'bg-khaki'}"
							disabled={reviving}
							onclick={revive}
						>
							<IconHeartPulse class="size-5 shrink-0" aria-hidden="true" />
							{#if isCareerMode(mode)}
								{m.gameover_revive_left({ count: revivesLeft })}
							{:else}
								{m.gameover_revive_free()}
							{/if}
						</button>
					{:else}
						{#if !adContinueUsed}
							<button
								type="button"
								class="btn-chunky min-h-11 w-full max-w-xs justify-center px-5 text-center text-base {nearBest
									? 'bg-explosion-yellow'
									: 'bg-khaki'}"
								onclick={() => openAd('continue')}
							>
								<IconTv class="size-5 shrink-0" aria-hidden="true" />
								{m.gameover_continue_ad()}
							</button>
						{/if}
						{#if account.status === 'verified' && account.reviveItem}
							<!-- One tap inside Telegram: once the revival arrives, the button above takes over -->
							<StarsOffer item={account.reviveItem} compact />
						{:else if !groupGame}
							<a
								href={resolve('/shop')}
								class="btn-chunky min-h-11 w-full max-w-xs justify-center bg-khaki px-5 text-center text-base"
							>
								<IconHeartPulse class="size-5 shrink-0" aria-hidden="true" />
								{m.gameover_revive_none()}
							</a>
						{/if}
					{/if}
				{/if}

				<!-- One row of actions: the main way on, the menu and the share of a new best -->
				<div class="flex w-full flex-wrap items-center justify-center gap-2">
					<!-- Focus lands on the main action, not on the drag handle above it -->
					<!-- svelte-ignore a11y_autofocus -->
					<button
						type="button"
						class="btn-chunky min-h-10 min-w-32 bg-tie-red px-4 py-1.5 text-sm sm:px-5 sm:text-base"
						autofocus
						onclick={retry}
					>
						<IconRotate class="size-4 shrink-0" aria-hidden="true" />
						{m.gameover_try_again()}
					</button>
					{#if !groupGame}
						<a
							href={resolve('/')}
							class="btn-chunky min-h-10 min-w-28 px-4 py-1.5 text-sm sm:text-base"
						>
							{m.gameover_next()}
						</a>
					{/if}
				</div>

				{#if !groupGame}
					<div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-bold">
						{#if outcome === 'won' && reward && careerState.adsLeft > 0}
							<button
								type="button"
								class="inline-flex min-h-8 items-center gap-1 rounded-md px-1 underline decoration-2 underline-offset-2"
								onclick={() => openAd('coins')}
							>
								<IconTv class="size-4 shrink-0" aria-hidden="true" />
								{m.gameover_double({ coins: AD_COINS })}
							</button>
						{/if}
					</div>
				{/if}

				{#if adCoins > 0}
					<p role="status" class="pop-in text-sm font-bold text-khaki">
						{m.shop_ad_done({ coins: adCoins })}
					</p>
				{/if}
			</div>
		</div>
	</div>
	<!--
			The coins of a reward, flying to the wallet chip. They stay inside the dialog, which sits in
			the top layer (anything outside it renders underneath), but outside the tilted sheet, so
			`position: fixed` is measured against the viewport.
		-->
	{#each flyingCoins as coin (coin.id)}
		<span
			class="flying-coin"
			aria-hidden="true"
			style:left="{coin.x}px"
			style:top="{coin.y}px"
			style:--dx="{coin.dx}px"
			style:--dy="{coin.dy}px"
			style:animation-delay="{coin.delay}ms"
		>
			<IconNewspaper class="size-3" />
		</span>
	{/each}
</dialog>
<!-- Outside the result dialog: a second modal inside the top layer is unreliable in older Safari -->
<RewardedAdModal
	open={adOpen}
	coins={AD_COINS}
	claimLabel={adReward === 'continue' ? m.ad_claim_continue() : undefined}
	onClaim={claimAd}
	onClose={() => (adOpen = false)}
/>

<style>
	.xp-reward {
		animation: xp-pop 0.6s ease-out forwards;
	}
	@keyframes xp-pop {
		0% {
			transform: scale(1);
			opacity: 0.5;
		}
		40% {
			transform: scale(1.15);
			opacity: 1;
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}
	.revive-pulse {
		animation: revive-pulse 1.4s ease-in-out infinite;
	}
	@keyframes revive-pulse {
		0%,
		100% {
			transform: translateY(0);
			box-shadow: 4px 4px 0 var(--color-ink);
		}
		50% {
			transform: translateY(-2px);
			box-shadow: 6px 6px 0 var(--color-ink);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.revive-pulse {
			animation: none;
		}
	}

	/* Coins flying from the reward chip into the wallet chip */
	.flying-coin {
		position: fixed;
		z-index: 60;
		display: flex;
		width: 20px;
		height: 20px;
		margin: -10px 0 0 -10px;
		align-items: center;
		justify-content: center;
		border: 2px solid var(--color-ink);
		border-radius: 999px;
		background: var(--color-explosion-yellow);
		pointer-events: none;
		animation: coin-fly 720ms cubic-bezier(0.3, 0.7, 0.4, 1) both;
	}
	@keyframes coin-fly {
		0% {
			transform: translate(0, 0) scale(1);
			opacity: 1;
		}
		70% {
			transform: translate(calc(var(--dx) * 0.8), calc(var(--dy) * 0.8 - 34px)) scale(1.05);
			opacity: 1;
		}
		100% {
			transform: translate(var(--dx), var(--dy)) scale(0.35);
			opacity: 0;
		}
	}
	.wallet-chip {
		animation: wallet-pop 320ms ease-out 1020ms both;
	}
	@keyframes wallet-pop {
		0% {
			transform: scale(1);
		}
		40% {
			transform: scale(1.18);
		}
		100% {
			transform: scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flying-coin,
		.wallet-chip {
			animation: none;
		}
	}
</style>
