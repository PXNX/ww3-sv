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
	import { untrack, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { modeById, type ModeId } from '#lib/modes/registry.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { AD_COINS, isCareerMode, isNearBest } from '#lib/game/career/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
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
	import { resultTip } from '#lib/game/resultTips.js';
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
		const careerMode = isCareerMode(mode) ? mode : null;
		if (!careerMode) return;
		previousBest = untrack(() => careerState.profile.modes[careerMode]?.best ?? null);
		reward = untrack(() => careerState.awardRun({ mode: careerMode, score, outcome, isNewBest }));
	});

	// A lost run close to the previous best is the one moment a revival is worth offering loudly:
	// the advert line used to sit in the same corner and compete with it, so it now only appears
	// after a win.
	const nearBest = $derived(outcome === 'lost' && !isNewBest && isNearBest(score, previousBest));
	const nearBestGap = $derived(previousBest === null ? 0 : Math.max(0, previousBest - score));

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
	aria-labelledby="game-over-title"
	style:background-color={offset > 0 ? `oklch(0% 0 0 / ${backdropAlpha})` : undefined}
	oncancel={(event) => event.preventDefault()}
>
	<div
		bind:this={box}
		style:translate={offset > 0 ? `0 ${offset}px` : undefined}
		style:transition={dragOffset === null ? undefined : 'none'}
		class="sticker modal-box {wide
			? 'sm:max-w-3xl'
			: ''} flex max-h-[92dvh] flex-col items-center gap-2 overflow-y-auto rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-4 text-center shadow-(--shadow-hard) sm:gap-3 sm:p-5"
		style:--tilt="-1deg"
	>
		<button
			type="button"
			class="-mt-2 flex h-7 w-full shrink-0 cursor-grab touch-none items-center justify-center border-0 bg-transparent p-0 active:cursor-grabbing sm:-mt-3 sm:h-8"
			aria-label={peeked ? m.gameover_peek_show() : m.gameover_peek_hide()}
			aria-expanded={!peeked}
			onpointerdown={startDrag}
			onpointermove={moveDrag}
			onpointerup={endDrag}
			onpointercancel={endDrag}
			onclick={togglePeek}
		>
			<span class="h-1.5 w-14 rounded-full bg-ink/40"></span>
		</button>

		<div class="flex w-full flex-col items-center gap-2 sm:gap-3" inert={peeked}>
			{#if isNewBest && !terminal}
				<Confetti />
			{/if}

			<!-- The title keeps its own line and the score shares one with the reacting host, which
			     keeps the sheet roughly a hundred pixels shorter on a phone -->
			<div
				class="flex w-full flex-col items-center gap-2 {wide
					? 'sm:flex-row sm:justify-center sm:gap-8'
					: ''}"
			>
				<h2 id="game-over-title" class="text-3xl font-bold">{title ?? m.gameover_title()}</h2>

				{#if !terminal}
					<div class="flex items-center justify-center gap-3">
						<div class="flex flex-col items-center">
							<span class="text-xs font-bold uppercase sm:text-sm">{m.gameover_final_score()}</span>
							<span
								class="pop-in font-display text-4xl font-bold text-tie-red tabular-nums sm:text-5xl"
								>{score}</span
							>
							{#if isNewBest}
								<span
									class="pop-in mt-1 rotate-2 rounded-md border-2 border-ink bg-explosion-yellow px-2 font-bold"
								>
									{m.gameover_new_best()}
								</span>
							{/if}
						</div>

						<Avatar
							size={64}
							reaction={outcome}
							class="shrink-0 drop-shadow-[2px_2px_0_var(--color-ink)]"
						/>
						{#if withCharacter && open}
							<ResultCharacter {mode} {outcome} class="w-20 sm:w-24" />
						{/if}
					</div>
				{/if}
			</div>

			{#if groupGame}
				<GroupLeaderboard
					rows={account.groupBoard}
					status={account.groupBoardStatus}
					overtaken={account.groupOvertaken}
				/>
			{/if}

			{#if children}
				<div class="w-full">{@render children()}</div>
			{/if}

			{#if reward}
				<div
					class="pop-in flex w-full flex-col items-center gap-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-sand p-2 text-sm font-bold"
				>
					<div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
						{#if reward.coins > 0}
							<span class="inline-flex items-center gap-1">
								<IconNewspaper class="size-4 text-mustard" aria-hidden="true" />
								{m.gameover_reward_coins({ count: reward.coins })}
							</span>
						{/if}
						{#if reward.xp > 0}
							<span class="xp-reward inline-flex items-center gap-1">
								<IconZap class="size-4" aria-hidden="true" />
								{m.gameover_reward_xp({ count: reward.xp })}
							</span>
						{/if}
					</div>
					{#if reward.levelsGained > 0}
						<span
							class="inline-flex -rotate-1 items-center gap-1 rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5"
						>
							<IconGift class="size-4" aria-hidden="true" />
							{m.gameover_level_up({ level: reward.level, coins: reward.levelCoins })}
						</span>
					{/if}
					{#if reward.challengeCompleted}
						<span
							class="inline-flex rotate-1 items-center gap-1 rounded-md border-2 border-ink bg-khaki px-2 py-0.5 text-paper"
						>
							<IconGift class="size-4" aria-hidden="true" />
							{m.gameover_challenge_done()}
						</span>
					{/if}
					{#if reward.contest?.improved}
						<span
							class="inline-flex -rotate-1 items-center gap-1 rounded-md border-2 border-ink bg-explosion-yellow px-2 py-0.5"
						>
							<IconMedal class="size-4" aria-hidden="true" />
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
						<span class="text-xs font-semibold opacity-70">{m.gameover_daily_cap()}</span>
					{/if}
				</div>
			{/if}

			{#if showCameo && !terminal && !groupGame}
				<figure
					class="flex w-full items-center gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-sand p-2 text-start sm:gap-3 sm:p-3"
				>
					<img
						src={portrait}
						alt={cameoAlt}
						class="size-16 shrink-0 -rotate-2 rounded-lg border-3 border-ink bg-paper object-cover sm:size-20"
						style:background={flag ? `url(${flag}) center / 100% 100%` : undefined}
						onerror={() => (portraitFailed = true)}
					/>
					<figcaption class="flex flex-col gap-1">
						<span class="text-xs font-bold uppercase">{cameoLabel}</span>
						<span class="leading-snug">{cameoMessage}</span>
					</figcaption>
				</figure>
			{/if}

			{#if nearBest}
				<p
					class="pop-in flex w-full items-center justify-center gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-explosion-yellow p-2 text-sm font-bold"
				>
					<IconHeartPulse class="size-4 shrink-0" aria-hidden="true" />
					{m.gameover_near_best({ gap: nearBestGap, best: previousBest ?? 0 })}
				</p>
			{/if}

			{#if onRevive}
				{#if !isCareerMode(mode) || revivesLeft > 0}
					<button
						type="button"
						class="btn-chunky text-lg revive-pulse {nearBest ? 'bg-explosion-yellow' : 'bg-khaki'}"
						disabled={reviving}
						onclick={revive}
					>
						<IconHeartPulse class="size-5" aria-hidden="true" />
						{#if isCareerMode(mode)}
							{m.gameover_revive_left({ count: revivesLeft })}
						{:else}
							{m.gameover_revive()}
						{/if}
					</button>
				{:else}
					{#if !adContinueUsed}
						<button
							type="button"
							class="btn-chunky text-lg {nearBest ? 'bg-explosion-yellow' : 'bg-khaki'}"
							onclick={() => openAd('continue')}
						>
							<IconTv class="size-5" aria-hidden="true" />
							{m.gameover_continue_ad()}
						</button>
					{/if}
					{#if account.status === 'verified' && account.reviveItem}
						<!-- One tap inside Telegram: once the revival arrives, the button above takes over -->
						<StarsOffer item={account.reviveItem} compact />
					{:else if !groupGame}
						<a href={resolve('/shop')} class="btn-chunky bg-khaki text-lg">
							<IconHeartPulse class="size-5" aria-hidden="true" />
							{m.gameover_revive_none()}
						</a>
					{/if}
				{/if}
			{/if}

			{#if outcome === 'won' && reward && careerState.adsLeft > 0}
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow px-3 py-1 text-sm"
					onclick={() => openAd('coins')}
				>
					<IconTv class="size-4" aria-hidden="true" />
					{m.gameover_double({ coins: AD_COINS })}
				</button>
			{/if}
			{#if adCoins > 0}
				<p role="status" class="pop-in text-sm font-bold text-khaki">
					{m.shop_ad_done({ coins: adCoins })}
				</p>
			{/if}

			<div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
				<!-- Focus lands on the main action, not on the drag handle above it -->
				<!-- svelte-ignore a11y_autofocus -->
				<button
					type="button"
					class="btn-chunky bg-tie-red text-lg focus-visible:outline-none"
					autofocus
					onclick={retry}
				>
					<IconRotate class="size-5" aria-hidden="true" />
					{m.gameover_try_again()}
				</button>
				<!-- Telegram's game browser has no start screen to go on to -->
				{#if !groupGame}
					<a href={resolve('/')} class="btn-chunky">{m.gameover_next()}</a>
				{/if}
			</div>

			<!-- A run from a chat's game message is already on that chat's leaderboard -->
			{#if !groupGame && !terminal && score > 0}
				<ShareButton {modeName} {score} {drawBoard} />
			{/if}
		</div>
	</div>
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
		0%, 100% { transform: translateY(0) scale(1); box-shadow: 4px 4px 0 var(--color-ink); }
		50% { transform: translateY(-2px) scale(1.03); box-shadow: 6px 6px 0 var(--color-ink); }
	}
	@media (prefers-reduced-motion: reduce) {
		.revive-pulse { animation: none; }
	}
</style>
