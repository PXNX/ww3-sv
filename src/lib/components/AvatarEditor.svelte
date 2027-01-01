<!--
	The agent editor: the agent big on the left (it wobbles on every change), a tab per part and
	the choices for that part. Shape choices are drawn as small agents wearing that option, so the
	editor needs no word for "mohawk" in six languages; colours are plain swatches. Every tap saves.

	A few options are extra looks that unlock from playing a particular game, keeping the daily
	reward streak or climbing the career levels. On the profile the full collection is shown in
	place, dimmed with a lock, so the player can see what is still missing; tapping one says what
	unlocks it. The small editor on the start screen only offers what is already open.

	A few more are sold for Telegram Stars: they carry a star instead of a lock, and tapping one
	opens the purchase right under the choices (inside Telegram) and puts the look on once it is paid.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { career } from '#lib/game/career/store.svelte.js';
	import { readGameProgress } from '#lib/game/avatar/gameProgress.js';
	import { SAVE_KEY as TYCOON_SAVE_KEY } from '#lib/game/tycoon/save.js';
	import { localStore } from '#lib/services/storage.js';
	import { playStats } from '#lib/services/playStats.js';
	import {
		LOOK_PARTS,
		LOOK_PRESETS,
		withPart,
		type AvatarLook,
		type LookPart
	} from '#lib/game/avatar/look.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import CosmeticDelivery from './CosmeticDelivery.svelte';
	import {
		firstLockedPart,
		GIFT_LOOKS,
		giftCodeFor,
		giftLookFor,
		isUnlocked,
		LOOK_UNLOCKS,
		unlockFor,
		unlockProgress,
		unlockedCount,
		type LookUnlock
	} from '#lib/game/avatar/unlocks.js';
	import { m } from '#lib/paraglide/messages.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { paidLookName, paidSku, requirementText } from './unlockText.js';
	import { telegramAppLink, type PendingLookGift } from '#lib/services/telegram.js';
	import type { LookGiftClaim } from '#lib/stores/telegram.svelte.js';
	import Avatar from './Avatar.svelte';
	import StarsOffer from './StarsOffer.svelte';
	import IconStar from '~icons/lucide/star';
	import IconSend from '~icons/lucide/send';
	import PlayCubeIcon from './PlayCubeIcon.svelte';
	import IconLock from '~icons/lucide/lock';
	import IconRotateCcw from '~icons/lucide/rotate-ccw';
	import IconSparkles from '~icons/lucide/sparkles';

	interface Props {
		/** Bigger preview for the profile page */
		large?: boolean;
		/** The full collection with locked extra looks; the start screen keeps the quick editor */
		showUnlocks?: boolean;
	}

	let { large = false, showUnlocks = true }: Props = $props();

	const uid = $props.id();
	const avatarState = avatar();
	const careerState = career();

	const PART_LABELS: Record<LookPart, () => string> = {
		shirt: m.avatar_part_shirt,
		shirtColor: m.avatar_part_shirt_color,
		face: m.avatar_part_face,
		skin: m.avatar_part_skin,
		eyes: m.avatar_part_eyes,
		nose: m.avatar_part_nose,
		hair: m.avatar_part_hair,
		hairColor: m.avatar_part_hair_color,
		hat: m.avatar_part_hat,
		facial: m.avatar_part_facial
	};
	const COLOR_PARTS: readonly LookPart[] = ['shirtColor', 'skin', 'hairColor'];
	const PARTS = Object.keys(LOOK_PARTS) as LookPart[];
	const TOTAL_UNLOCKS = LOOK_UNLOCKS.length;

	let part = $state<LookPart>('hair');
	/** Bumped on every change to replay the wobble */
	let wobble = $state(0);
	/** True for one spin of the play cube while the new look is already being drawn */
	let rolling = $state(false);
	/** What tapping a locked option said, cleared after a moment */
	let lockNote = $state('');
	let lockTimer: ReturnType<typeof setTimeout> | undefined;

	onDestroy(() => clearTimeout(lockTimer));

	// What the other games have recorded, for the looks they unlock
	const gameProgress = readGameProgress();
	// The Oil Tycoon keeps its own save, so its achievements are read from there
	const tycoonSave = localStore().read<{ achievements?: unknown } | null>(TYCOON_SAVE_KEY, null);
	const tycoonAchievements = Array.isArray(tycoonSave?.achievements)
		? tycoonSave.achievements.filter((id): id is string => typeof id === 'string')
		: [];
	function readRedeemedCodes(): string[] {
		return localStore().read<string[]>(
			'career:gift-codes',
			[],
			(value): value is string[] =>
				Array.isArray(value) && value.every((entry) => typeof entry === 'string')
		);
	}
	let redeemedCodes = $state<string[]>(readRedeemedCodes());
	const account = telegram();
	// A gift link claimed while this screen is already open updates the local codes from the store
	$effect(() => {
		const codes = account.giftCodes;
		if (codes.length || account.giftClaimNotice?.status === 'ok')
			redeemedCodes = readRedeemedCodes();
	});
	const referralCount = $derived(account.invite?.friends ?? 0);
	// Every mode played is recorded locally, also the ones the career does not reward
	const playedModes = playStats.modes().map((entry) => entry.mode);
	const progress = $derived(
		unlockProgress(
			careerState.profile,
			careerState.level,
			tycoonAchievements,
			gameProgress,
			referralCount,
			account.owned,
			redeemedCodes,
			playedModes
		)
	);

	/** The look sold for Stars whose purchase is open under the choices */
	let offer = $state<LookUnlock | null>(null);
	let giftTarget = $state<LookUnlock | null>(null);
	let delivery = $state<{ open: boolean; name: string; friend: string }>({
		open: false,
		name: '',
		friend: ''
	});
	let giftLink = $state('');
	/** The gift claim code currently waiting for the bot */
	let claiming = $state<string | null>(null);

	async function claim(gift: PendingLookGift) {
		if (claiming) return;
		claiming = gift.code;
		const result = await account.claimGift(gift.code);
		claiming = null;
		redeemedCodes = readRedeemedCodes();
		if (result.status === 'ok') {
			const look = giftLookFor(gift.part, gift.value);
			if (look) part = look.part;
			soundManager().play('chime');
		} else {
			soundManager().play('ui-error');
		}
	}

	function giftName(part: string, value: string): string {
		const code = giftCodeFor(part, value);
		if (code) return paidLookName(code);
		const label = part in PART_LABELS ? PART_LABELS[part as LookPart]() : part;
		return `${label}: ${value}`;
	}

	function senderName(from: number): string {
		const friend = squad().friends.find((entry) => Number(entry.id) === from);
		if (friend) return friend.name;
		return Number.isFinite(from) && from > 0 ? String(from) : m.gift_friend_generic();
	}

	function claimNoticeText(notice: LookGiftClaim | null): string {
		if (!notice) return '';
		switch (notice.status) {
			case 'ok':
				return m.avatar_gift_claim_ok({ name: paidLookName(notice.giftCode) });
			case 'used':
				return m.avatar_gift_already_claimed();
			case 'unknown':
				return m.avatar_gift_unsupported();
			case 'error':
				return m.avatar_gift_unavailable();
		}
	}

	async function sendGift(look: LookUnlock, friendId: number | null, friendName = '') {
		const result = await account.giftLook(friendId, look.part, look.value);
		if (!result) return;
		giftTarget = null;
		giftLink = result.link ?? '';
		const code = look.requirement.kind === 'gift' ? look.requirement.code : look.id;
		delivery = { open: true, name: paidLookName(code), friend: friendName };
		soundManager().play('chime');
	}
	const offerSku = $derived(paidSku(offer ?? undefined));
	const offerItem = $derived(offerSku ? account.item(offerSku) : undefined);
	const collected = $derived(unlockedCount(progress));

	const options = $derived(
		showUnlocks
			? (LOOK_PARTS[part] as readonly string[])
			: (LOOK_PARTS[part] as readonly string[]).filter(
					(value) => avatarState.look[part] === value || isUnlocked(part, value, progress)
				)
	);
	const isColor = $derived(COLOR_PARTS.includes(part));

	/** True while the option is locked and not already the look being worn */
	function isLocked(part: LookPart, value: string): boolean {
		return avatarState.look[part] !== value && !isUnlocked(part, value, progress);
	}

	function changed(sound: 'pop' | 'sparkle' | 'ui-tap' = 'pop') {
		wobble += 1;
		soundManager().play(sound);
	}

	function showLocked(value: string) {
		const unlock = unlockFor(part, value);
		if (!unlock) return;
		if (paidSku(unlock)) {
			offer = unlock;
			lockNote = '';
			soundManager().play('ui-tap');
			return;
		}
		showUnlock(unlock);
	}

	/** The bought look goes on at once */
	function bought() {
		if (!offer) return;
		avatarState.set(offer.part, offer.value);
		offer = null;
		changed('sparkle');
	}

	function showUnlock(unlock: LookUnlock) {
		lockNote = m.avatar_locked_hint({ requirement: requirementText(unlock.requirement) });
		clearTimeout(lockTimer);
		lockTimer = setTimeout(() => (lockNote = ''), 2800);
		soundManager().play('ui-error');
	}

	function pick(value: string) {
		if (isLocked(part, value)) {
			showLocked(value);
			return;
		}
		offer = null;
		if (avatarState.look[part] === value) return;
		avatarState.set(part, value);
		lockNote = '';
		changed();
	}

	/** True when the whole look on screen is this preset */
	function wearing(look: AvatarLook): boolean {
		return (Object.keys(LOOK_PARTS) as LookPart[]).every(
			(entry) => avatarState.look[entry] === look[entry]
		);
	}

	function wearPreset(look: AvatarLook) {
		const blocked = firstLockedPart(look, progress);
		if (blocked) {
			showUnlock(blocked.unlock);
			return;
		}
		avatarState.setLook(look);
		lockNote = '';
		changed('sparkle');
	}

	function surprise() {
		avatarState.randomize((entry, value) => isUnlocked(entry, value, progress));
		lockNote = '';
		changed('sparkle');
		// Restart the spin even when the player taps twice quickly
		rolling = false;
		requestAnimationFrame(() => (rolling = true));
	}

	function reset() {
		avatarState.reset();
		lockNote = '';
		changed('ui-tap');
	}

	function onTabKeydown(event: KeyboardEvent) {
		if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
		const tablist = event.currentTarget as HTMLElement;
		const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
		if (tabs.length === 0) return;
		event.preventDefault();
		const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
		let next = current < 0 ? 0 : current;
		if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else {
			const rtl = getComputedStyle(tablist).direction === 'rtl';
			const forward = event.key === 'ArrowRight' ? !rtl : event.key === 'ArrowLeft' ? rtl : false;
			next = (next + (forward ? 1 : -1) + tabs.length) % tabs.length;
		}
		part = PARTS[next];
		tabs[next]?.focus();
	}

	function onOptionKeydown(event: KeyboardEvent) {
		if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key))
			return;
		const group = event.currentTarget as HTMLElement;
		const radios = [...group.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
		const target = event.target as HTMLElement | null;
		const current = target?.closest<HTMLButtonElement>('[role="radio"]') ?? null;
		const index = current ? radios.indexOf(current) : -1;
		if (index < 0) return;
		event.preventDefault();
		let next = index;
		if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = radios.length - 1;
		else {
			const rtl = getComputedStyle(group).direction === 'rtl';
			const forward =
				event.key === 'ArrowDown' ||
				(event.key === 'ArrowRight' && !rtl) ||
				(event.key === 'ArrowLeft' && rtl);
			next = (index + (forward ? 1 : -1) + radios.length) % radios.length;
		}
		const value = options[next];
		if (value === undefined) return;
		// Locked options take focus only; Space or Enter opens their hint or purchase panel
		if (!isLocked(part, value)) pick(value);
		radios[next]?.focus();
	}
</script>

<div class="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
	<div class="flex shrink-0 flex-col items-center gap-2">
		<div class="relative">
			{#key wobble}
				<div
					class="avatar-wobble rounded-[18px_10px_16px_8px] border-3 border-ink bg-flag-blue/25 p-2"
				>
					<Avatar size={large ? 180 : 120} label={m.avatar_title()} />
				</div>
			{/key}
			<!-- Sits on the corner of the preview like the roll button in the word game: one tap
			     redraws a whole new agent, and the cube spins so the tap lands before the wobble -->
			<button
				type="button"
				class="avatar-roll btn-chunky absolute -end-2 -top-2 size-9 rounded-full bg-explosion-yellow p-0"
				class:rolling
				onclick={surprise}
				onanimationend={() => (rolling = false)}
				aria-label={m.avatar_randomize()}
				title={m.avatar_randomize()}
			>
				<PlayCubeIcon class="size-5" />
			</button>
		</div>
		<button
			type="button"
			class="btn-chunky size-9 rounded-full p-0"
			onclick={reset}
			aria-label={m.avatar_reset()}
			title={m.avatar_reset()}
		>
			<IconRotateCcw class="size-4" aria-hidden="true" />
		</button>
	</div>

	<div class="flex min-w-0 flex-1 flex-col gap-2.5">
		<div
			class="flex flex-wrap gap-1.5"
			role="tablist"
			tabindex="-1"
			aria-label={m.avatar_title()}
			onkeydown={onTabKeydown}
		>
			{#each PARTS as entry (entry)}
				<button
					type="button"
					role="tab"
					id="{uid}-tab-{entry}"
					aria-selected={part === entry}
					aria-controls="{uid}-panel"
					tabindex={part === entry ? 0 : -1}
					class="min-h-8 rounded-[8px_4px_7px_5px] border-2 border-ink px-2.5 py-1 text-xs font-bold transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tie-red focus-visible:outline-dashed motion-reduce:transition-none active:scale-95 {part ===
					entry
						? '-rotate-2 bg-explosion-yellow'
						: 'bg-paper'}"
					onclick={() => (part = entry)}
				>
					{PART_LABELS[entry]()}
				</button>
			{/each}
		</div>

		{#if showUnlocks}
			<div class="panel-muted flex items-center gap-2 px-2.5 py-2">
				<IconSparkles class="size-4 shrink-0 text-mustard" aria-hidden="true" />
				<p class="min-w-0 flex-1 text-xs leading-tight font-bold" role="status" aria-live="polite">
					{collected === TOTAL_UNLOCKS
						? m.avatar_unlocked_all()
						: m.avatar_unlocked_progress({ done: collected, total: TOTAL_UNLOCKS })}
				</p>
				<div
					class="h-1.5 w-14 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-sand"
					aria-hidden="true"
				>
					<div
						class="h-full bg-banner-slate dark:bg-mustard"
						style:width="{(collected / TOTAL_UNLOCKS) * 100}%"
					></div>
				</div>
			</div>
		{/if}

		{#if showUnlocks}
			<div class="flex flex-col gap-1">
				<p class="text-xs font-bold opacity-70">{m.avatar_presets()}</p>
				<div class="flex flex-wrap gap-2">
					{#each LOOK_PRESETS as preset (preset.id)}
						{@const blocked = firstLockedPart(preset.look, progress)}
						<button
							type="button"
							class="flex min-h-8 items-center gap-2 rounded-[10px_5px_9px_6px] border-2 border-ink px-1.5 py-1 text-xs font-bold transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tie-red focus-visible:outline-dashed motion-reduce:transition-none active:scale-95 {wearing(
								preset.look
							)
								? '-rotate-1 bg-explosion-yellow'
								: 'bg-paper'} {blocked ? 'opacity-45 grayscale' : ''}"
							aria-pressed={wearing(preset.look)}
							aria-label={blocked
								? m.avatar_locked_option({
										name: preset.name,
										requirement: requirementText(blocked.unlock.requirement)
									})
								: preset.name}
							onclick={() => wearPreset(preset.look)}
						>
							<span class="relative flex">
								<Avatar look={preset.look} size={34} />
								{#if blocked}
									<span class="absolute inset-0 grid place-items-center">
										<IconLock class="size-4 text-ink" aria-hidden="true" />
									</span>
								{/if}
							</span>
							{preset.name}
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<div id="{uid}-panel" role="tabpanel" aria-labelledby="{uid}-tab-{part}">
			<div
				class="grid gap-2 {isColor
					? 'grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))]'
					: 'grid-cols-[repeat(auto-fill,minmax(4rem,1fr))]'}"
				role="radiogroup"
				tabindex="-1"
				aria-label={PART_LABELS[part]()}
				onkeydown={onOptionKeydown}
			>
				{#each options as value, index (value)}
					{@const selected = avatarState.look[part] === value}
					{@const locked = isLocked(part, value)}
					{@const unlock = locked ? unlockFor(part, value) : undefined}
					{@const requirement = unlock ? requirementText(unlock.requirement) : ''}
					{@const label = m.avatar_option({
						part: PART_LABELS[part](),
						number: index + 1,
						total: options.length
					})}
					{@const name = locked ? m.avatar_locked_option({ name: label, requirement }) : label}
					{#if isColor}
						<button
							type="button"
							role="radio"
							aria-checked={selected}
							aria-disabled={locked}
							aria-label={name}
							title={name}
							tabindex={selected ? 0 : -1}
							class="relative aspect-square rounded-full border-3 border-ink transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tie-red focus-visible:outline-dashed motion-reduce:transition-none hover:-rotate-6 active:scale-90 {selected
								? 'scale-110 shadow-[2px_2px_0_var(--color-ink)] outline-3 outline-offset-2 outline-tie-red'
								: ''} {locked ? 'opacity-45 grayscale' : ''}"
							style:background={value}
							onclick={() => pick(value)}
						>
							{#if locked}
								<span class="absolute inset-0 grid place-items-center">
									{#if paidSku(unlock)}
										<IconStar class="size-4 fill-mustard text-ink drop-shadow" aria-hidden="true" />
									{:else}
										<IconLock class="size-4 text-paper drop-shadow" aria-hidden="true" />
									{/if}
								</span>
							{/if}
						</button>
					{:else}
						<button
							type="button"
							role="radio"
							aria-checked={selected}
							aria-disabled={locked}
							aria-label={name}
							title={name}
							tabindex={selected ? 0 : -1}
							class="relative flex items-center justify-center overflow-hidden rounded-[10px_5px_9px_6px] border-2 border-ink p-0.5 transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tie-red focus-visible:outline-dashed motion-reduce:transition-none hover:-rotate-3 active:scale-90 {selected
								? 'bg-explosion-yellow shadow-[2px_2px_0_var(--color-ink)]'
								: 'bg-paper'}"
							onclick={() => pick(value)}
						>
							<span class="flex" class:opacity-40={locked}>
								<Avatar look={withPart(avatarState.look, part, value)} size={56} />
							</span>
							{#if locked}
								<span class="absolute inset-0 grid place-items-center bg-paper/45">
									{#if paidSku(unlock)}
										<IconStar class="size-5 fill-mustard text-ink" aria-hidden="true" />
									{:else}
										<IconLock class="size-5 text-ink" aria-hidden="true" />
									{/if}
								</span>
							{/if}
						</button>
					{/if}
				{/each}
			</div>
		</div>

		{#if offer && offerSku}
			<div class="panel-muted pop-in flex flex-col gap-2 p-3" aria-live="polite">
				<p class="flex items-center gap-1.5 text-sm font-bold">
					<IconStar class="size-4 shrink-0 text-mustard" aria-hidden="true" />
					{m.avatar_paid_title({ name: paidLookName(offerSku) })}
				</p>
				{#if account.status === 'verified' && offerItem}
					{#key offerSku}
						<StarsOffer item={offerItem} compact onDone={bought} />
					{/key}
				{:else}
					<p class="text-xs leading-snug">{m.avatar_paid_browser()}</p>
					{#if !account.inTelegram}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external page -->
						<a href={telegramAppLink('shop')} class="btn-chunky self-start bg-flag-blue text-sm">
							<IconSend class="size-4" aria-hidden="true" />
							{m.profile_telegram_open()}
						</a>
					{/if}
				{/if}
			</div>
		{/if}

		{#if account.giftedLooks.length}
			<div class="panel-muted flex flex-col gap-2 p-3">
				<h3 class="font-display text-sm font-bold">{m.avatar_gift_pending_title()}</h3>
				<ul class="flex flex-col gap-2">
					{#each account.giftedLooks as gift, index (gift.code)}
						<li class="flex flex-wrap items-center gap-2">
							<span class="min-w-0 flex-1 text-xs leading-snug">
								<span id="{uid}-gift-{index}" class="block font-bold">
									{giftName(gift.part, gift.value)}
								</span>
								<span class="block opacity-70">
									{m.avatar_gift_pending_from({ name: senderName(gift.from) })}
								</span>
							</span>
							<button
								type="button"
								class="btn-chunky min-h-8 bg-explosion-yellow px-2.5 py-1 text-xs"
								disabled={claiming !== null}
								aria-busy={claiming === gift.code}
								aria-describedby="{uid}-gift-{index}"
								onclick={() => claim(gift)}
							>
								{m.avatar_gift_claim()}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		<p
			role="status"
			class={account.giftClaimNotice
				? `text-xs leading-snug font-bold ${
						account.giftClaimNotice.status === 'ok' ? 'text-khaki' : 'text-tie-red'
					}`
				: 'sr-only'}
		>
			{claimNoticeText(account.giftClaimNotice)}
		</p>

		{#if GIFT_LOOKS.length}
			<div class="panel-muted flex flex-col gap-2 p-3">
				<h3 class="font-display text-sm font-bold">{m.avatar_gift_title()}</h3>
				<p class="text-xs leading-snug opacity-80">{m.avatar_gift_hint()}</p>
				<div class="flex flex-wrap gap-1.5">
					{#each GIFT_LOOKS as look (look.id)}
						{@const unlocked = isUnlocked(look.part, look.value, progress)}
						<button
							type="button"
							class="btn-chunky min-h-8 px-2.5 py-1 text-xs {unlocked
								? 'bg-explosion-yellow'
								: 'bg-paper opacity-50'}"
							disabled={!unlocked || account.status !== 'verified'}
							aria-expanded={giftTarget?.id === look.id}
							aria-controls={giftTarget?.id === look.id ? `${uid}-gift-targets` : undefined}
							onclick={() => (giftTarget = look)}
						>
							{paidLookName(look.requirement.kind === 'gift' ? look.requirement.code : look.id)}
						</button>
					{/each}
				</div>
				{#if giftTarget}
					<div
						id="{uid}-gift-targets"
						class="flex flex-wrap gap-1.5"
						role="group"
						aria-label={m.avatar_gift_title()}
					>
						<button
							type="button"
							class="btn-chunky min-h-8 bg-paper px-2.5 py-1 text-xs"
							onclick={() => sendGift(giftTarget!, null)}
						>
							{m.avatar_gift_anyone()}
						</button>
						{#each squad().friends as friend (friend.id)}
							<button
								type="button"
								class="btn-chunky min-h-8 bg-paper px-2.5 py-1 text-xs"
								onclick={() => sendGift(giftTarget!, Number(friend.id), friend.name)}
							>
								{friend.name}
							</button>
						{/each}
					</div>
				{/if}
				{#if giftLink}
					<button
						type="button"
						class="btn-chunky min-h-8 self-start bg-flag-blue px-2.5 py-1 text-xs"
						onclick={() => navigator.clipboard?.writeText(giftLink)}
					>
						{m.avatar_gift_link()}
					</button>
				{/if}
			</div>
		{/if}

		{#if lockNote}
			<p class="lock-note flex items-center gap-1.5 text-xs font-bold text-tie-red" role="status">
				<IconLock class="size-3.5 shrink-0" aria-hidden="true" />
				{lockNote}
			</p>
		{/if}
	</div>
</div>

<CosmeticDelivery
	open={delivery.open}
	lookName={delivery.name}
	friendName={delivery.friend}
	onDone={() => (delivery = { ...delivery, open: false })}
/>

<style>
	/* A rubbery wiggle when the agent changes; skipped for reduced motion */
	@keyframes avatar-wobble {
		0% {
			rotate: 0deg;
			scale: 1;
		}
		25% {
			rotate: -5deg;
			scale: 1.08 0.94;
		}
		50% {
			rotate: 4deg;
			scale: 0.96 1.05;
		}
		75% {
			rotate: -2deg;
		}
		100% {
			rotate: 0deg;
			scale: 1;
		}
	}

	.avatar-wobble {
		animation: avatar-wobble 420ms var(--ease-spring);
	}

	/* The play cube turns over once per roll; the spin belongs to the face, not the button */
	.avatar-roll :global(svg) {
		transform-origin: 50% 50%;
	}

	.avatar-roll.rolling :global(svg) {
		animation: avatar-roll 520ms var(--ease-spring);
	}

	@keyframes avatar-roll {
		0% {
			transform: rotate(0deg) scale(1);
		}
		50% {
			transform: rotate(200deg) scale(1.22);
		}
		100% {
			transform: rotate(360deg) scale(1);
		}
	}

	.lock-note {
		animation: lock-note 2800ms ease-out forwards;
	}

	@keyframes lock-note {
		0% {
			opacity: 0;
			transform: translateY(-0.2rem);
		}
		10% {
			opacity: 1;
			transform: translateY(0);
		}
		85% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.avatar-wobble,
		.avatar-roll.rolling :global(svg),
		.lock-note {
			animation: none;
		}
	}
</style>
