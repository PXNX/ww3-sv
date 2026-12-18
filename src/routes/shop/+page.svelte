<!--
	The supply depot. A short wallet strip on top, then one card per thing the player can get:
	revival tokens (with every way to pay in one place: Fake News, a crate of five, or Telegram Stars
	inside the Mini App), the Pro subscription (Stars), looks for the agent (Stars, bought once),
	free Fake News from the sponsor break, and a gift code. Outside Telegram the Stars offers are replaced by one note that points to Telegram.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import {
		AD_COINS,
		ADS_PER_DAY,
		REVIVE_COST,
		REVIVE_PACK_COST,
		REVIVE_PACK_SIZE
	} from '#lib/game/career/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import GiftCodeCard from '#lib/components/GiftCodeCard.svelte';
	import RewardedAdModal from '#lib/components/RewardedAdModal.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import StarsConsent from '#lib/components/StarsConsent.svelte';
	import StarsOffer from '#lib/components/StarsOffer.svelte';
	import { paidLookName } from '#lib/components/unlockText.js';
	import { LOOK_PARTS, withPart, type LookPart } from '#lib/game/avatar/look.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import type { CatalogueItem } from '#lib/services/telegram.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import IconArrowLeft from '~icons/lucide/arrow-left';
	import IconCheck from '~icons/lucide/check';
	import IconShirt from '~icons/lucide/shirt';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconNewspaper from '~icons/lucide/newspaper';
	import IconSend from '~icons/lucide/send';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconStar from '~icons/lucide/star';
	import IconTv from '~icons/lucide/tv';

	const careerState = career();
	const account = telegram();
	const avatarState = avatar();

	/** The looks on sale whose part and value this game version can draw */
	const looks = $derived(
		account.lookItems.filter((item) => {
			const look = item.look;
			return (
				look !== null &&
				look.part in LOOK_PARTS &&
				(LOOK_PARTS[look.part as LookPart] as readonly string[]).includes(look.value)
			);
		})
	);

	/** One consent box serves the single revival and the pack */
	let reviveAgreed = $state(false);

	/** One consent box serves every look on the list */
	let lookAgreed = $state(false);
	const lookConsent = $derived(!account.consented && looks.some((item) => !account.owns(item.sku)));

	function wearing(item: CatalogueItem): boolean {
		return item.look !== null && avatarState.look[item.look.part as LookPart] === item.look.value;
	}

	function wear(item: CatalogueItem) {
		if (!item.look) return;
		avatarState.set(item.look.part as LookPart, item.look.value);
		soundManager().play('sparkle');
	}

	const starter = $derived(account.item('starter_pack'));
	const proGift = $derived(account.item('pro_gift'));
	const verified = $derived(account.status === 'verified');
	// Earned on this device plus bought with Stars, which live on the Telegram account
	const revives = $derived(careerState.profile.revives + (verified ? account.wallet.revives : 0));
	const proDate = $derived(
		account.proUntil
			? new Date(account.proUntil).toLocaleDateString(getLocale(), { dateStyle: 'medium' })
			: ''
	);

	let adOpen = $state(false);
	let notice = $state<{ text: string; ok: boolean } | null>(null);

	const singleAffordable = $derived(careerState.profile.coins >= REVIVE_COST);
	const packAffordable = $derived(careerState.profile.coins >= REVIVE_PACK_COST);

	function buy(count: number) {
		if (careerState.buyRevives(count)) {
			soundManager().play('chime-big');
			notice = { text: m.shop_bought(), ok: true };
		} else {
			soundManager().play('ui-error');
			notice = { text: m.shop_not_enough(), ok: false };
		}
	}

	function claimAd() {
		const result = careerState.watchAd(AD_COINS);
		adOpen = false;
		notice = result.watched
			? { text: m.shop_ad_done({ coins: result.coins }), ok: true }
			: { text: m.shop_ad_limit(), ok: false };
		if (result.watched) soundManager().play('chime-big');
	}
</script>

<svelte:head>
	<title>{m.shop_title()} | {APP_NAME}</title>
</svelte:head>

<main
	class="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-[calc(1rem+var(--top-inset))] pb-[calc(3rem+env(safe-area-inset-bottom))]"
>
	<div class="flex items-center gap-2 pr-(--top-right-inset) pl-(--top-left-inset)">
		<a href={resolve('/')} class="btn-chunky px-3 py-1 text-sm">
			<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
			{m.game_back()}
		</a>
	</div>

	<div class="flex flex-col items-center gap-2 text-center">
		<h1
			class="inline-block rounded-[16px_8px_14px_10px] border-3 border-ink bg-banner-slate px-4 py-2 text-3xl font-bold text-paper shadow-[4px_4px_0_var(--color-ink)] sm:text-4xl"
		>
			{m.shop_title()}
		</h1>
		<p class="max-w-xl text-sm leading-snug">{m.shop_intro()}</p>
	</div>

	<!-- One wallet strip: what there is to spend today. Pro has its own card further down. -->
	<div
		role="group"
		class="flex flex-wrap items-center justify-around gap-3 rounded-2xl border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
		aria-label={m.shop_wallet_label()}
	>
		<div class="flex items-center gap-2">
			<IconNewspaper class="size-6 shrink-0" aria-hidden="true" />
			<span class="font-display text-lg leading-tight font-bold tabular-nums">
				{m.career_coins({ count: careerState.profile.coins })}
			</span>
		</div>
		<div class="flex items-center gap-2">
			<IconHeartPulse class="size-6 shrink-0 text-tie-red" aria-hidden="true" />
			<span class="font-display text-lg leading-tight font-bold tabular-nums">
				{m.career_revives({ count: revives })}
			</span>
		</div>
		<div class="flex items-center gap-2">
			<IconTv class="size-6 shrink-0" aria-hidden="true" />
			<span class="font-display text-lg leading-tight font-bold tabular-nums">
				{m.shop_wallet_ads({ left: careerState.adsLeft, max: ADS_PER_DAY })}
			</span>
		</div>
	</div>

	{#if notice}
		<p
			role="status"
			class="pop-in self-center rounded-xl border-3 border-ink px-3 py-1 text-sm font-bold {notice.ok
				? 'bg-khaki text-paper'
				: 'bg-tie-red text-paper'}"
		>
			{notice.text}
		</p>
	{/if}

	<!-- Revival tokens: described once, every way to get them as a row -->
	<section class="sticker flex flex-col gap-3 p-4" aria-labelledby="shop-revive">
		<h2 id="shop-revive" class="flex items-center gap-2 font-display text-xl font-bold">
			<IconHeartPulse class="size-5 text-tie-red" aria-hidden="true" />
			{m.shop_revive_name()}
		</h2>
		<p class="text-sm leading-snug">{m.shop_revive_body()}</p>

		<ul class="flex flex-col gap-2">
			<li class="flex items-center gap-3 rounded-xl border-2 border-ink bg-sand/70 px-3 py-2">
				<span class="shrink-0 font-bold" dir="ltr">×1</span>
				<button
					type="button"
					class="btn-chunky ms-auto bg-khaki px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-55"
					disabled={!singleAffordable}
					onclick={() => buy(1)}
				>
					<IconNewspaper class="size-4" aria-hidden="true" />
					{m.shop_buy({ cost: m.career_coins({ count: REVIVE_COST }) })}
				</button>
			</li>
			<!-- The button moves under the text when both do not fit, instead of crushing the text -->
			<li
				class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border-2 border-ink bg-sand/70 px-3 py-2"
			>
				<span class="flex min-w-0 flex-[1_1_9rem] flex-col">
					<span class="font-bold">{m.shop_pack_name()}</span>
					<span class="text-xs leading-snug opacity-75">{m.shop_pack_body()}</span>
				</span>
				<button
					type="button"
					class="btn-chunky ms-auto bg-explosion-yellow px-3 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-55"
					disabled={!packAffordable}
					onclick={() => buy(REVIVE_PACK_SIZE)}
				>
					<IconNewspaper class="size-4" aria-hidden="true" />
					{m.shop_pack_buy({
						count: REVIVE_PACK_SIZE,
						cost: m.career_coins({ count: REVIVE_PACK_COST })
					})}
				</button>
			</li>
			{#if verified && account.reviveItem}
				<li class="flex flex-col gap-2 rounded-xl border-2 border-ink bg-sand/70 px-3 py-2">
					<span class="flex items-center gap-1.5 font-bold">
						<IconStar class="size-4 text-mustard" aria-hidden="true" />
						{m.stars_title()}
					</span>
					{#if account.revivePackItem}
						<!-- One consent box for the single token and the pack -->
						{#if !account.consented && account.consent !== null}
							<StarsConsent bind:agreed={reviveAgreed} />
						{/if}
						{#each [account.reviveItem, account.revivePackItem] as item (item.sku)}
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-sm font-semibold">
									{m.shop_stars_revives({ count: item.revives })}
								</span>
								<StarsOffer {item} showConsent={false} bind:agreed={reviveAgreed} />
							</div>
						{/each}
					{:else}
						<StarsOffer item={account.reviveItem} />
					{/if}
					<span class="text-xs leading-snug opacity-75">{m.stars_intro()}</span>
				</li>
			{/if}
		</ul>
		{#if !singleAffordable}
			<p class="text-xs font-semibold text-tie-red">{m.shop_not_enough()}</p>
		{/if}
	</section>

	{#if starter && !account.starterBought}
		<section class="sticker flex flex-col gap-2 p-4" aria-labelledby="shop-starter">
			<h2 id="shop-starter" class="font-display text-xl font-bold">{m.shop_starter_name()}</h2>
			<p class="text-sm leading-snug">{m.shop_starter_body()}</p>
			{#if verified}
				<StarsOffer item={starter} compact agreed={reviveAgreed} showConsent={false} />
			{:else}
				<p class="text-xs leading-snug">{m.avatar_paid_browser()}</p>
			{/if}
		</section>
	{/if}

	{#if proGift}
		<section class="sticker flex flex-col gap-2 p-4" aria-labelledby="shop-pro-gift">
			<h2 id="shop-pro-gift" class="font-display text-xl font-bold">{m.shop_pro_gift_name()}</h2>
			<p class="text-sm leading-snug">{m.shop_pro_gift_body()}</p>
			{#if verified}
				<StarsOffer item={proGift} compact />
			{:else}
				<p class="text-xs leading-snug">{m.avatar_paid_browser()}</p>
			{/if}
		</section>
	{/if}

	<!-- Pro, or the one note about Telegram Stars when they cannot be used here -->
	{#if verified}
		{#if account.proItem}
			<section class="sticker flex flex-col gap-3 p-4" aria-labelledby="shop-pro">
				<h2 id="shop-pro" class="flex items-center gap-2 font-display text-xl font-bold">
					<IconSparkles class="size-5 text-mustard" aria-hidden="true" />
					{m.shop_pro_name()}
				</h2>
				<p class="text-sm leading-snug">{m.shop_pro_body()}</p>
				{#if account.pro}
					<p
						class="rounded-xl border-2 border-ink bg-khaki px-2 py-1 text-center text-sm font-bold text-paper"
					>
						{m.stars_pro_active({ date: proDate })}
					</p>
				{:else}
					<StarsOffer item={account.proItem} />
				{/if}
				<p class="text-xs leading-snug opacity-70">{m.stars_pro_renews()}</p>
			</section>
		{/if}
		{#if looks.length > 0}
			<section class="sticker flex flex-col gap-3 p-4" aria-labelledby="shop-looks">
				<h2 id="shop-looks" class="flex items-center gap-2 font-display text-xl font-bold">
					<IconShirt class="size-5 text-mustard" aria-hidden="true" />
					{m.shop_looks_name()}
				</h2>
				<p class="text-sm leading-snug">{m.shop_looks_body()}</p>
				{#if lookConsent}
					<StarsConsent bind:agreed={lookAgreed} />
				{/if}
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each looks as item (item.sku)}
						{@const look = item.look!}
						<li class="flex items-center gap-3 rounded-xl border-2 border-ink bg-sand/70 p-2">
							<span class="shrink-0 rounded-lg border-2 border-ink bg-flag-blue/25 p-0.5">
								<Avatar
									look={withPart(avatarState.look, look.part as LookPart, look.value)}
									size={56}
								/>
							</span>
							<span class="flex min-w-0 flex-1 flex-col gap-1.5">
								<span class="font-bold">{paidLookName(item.sku)}</span>
								{#if account.owns(item.sku)}
									{#if wearing(item)}
										<span
											class="inline-flex items-center gap-1 self-start rounded-md border-2 border-ink bg-khaki px-2 py-0.5 text-xs font-bold text-paper"
										>
											<IconCheck class="size-3.5" aria-hidden="true" />
											{m.shop_look_worn()}
										</span>
									{:else}
										<button
											type="button"
											class="btn-chunky self-start bg-khaki px-3 py-1 text-sm"
											onclick={() => wear(item)}
										>
											<IconShirt class="size-4" aria-hidden="true" />
											{m.shop_look_wear()}
										</button>
									{/if}
								{:else}
									<StarsOffer
										{item}
										compact
										showConsent={false}
										bind:agreed={lookAgreed}
										onDone={() => wear(item)}
									/>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{:else}
		<section class="sticker flex flex-col gap-3 p-4" aria-labelledby="shop-stars">
			<h2 id="shop-stars" class="flex items-center gap-2 font-display text-xl font-bold">
				<IconStar class="size-5 text-mustard" aria-hidden="true" />
				{m.stars_title()}
			</h2>
			{#if account.status === 'checking'}
				<p class="text-sm font-semibold opacity-70">{m.profile_telegram_checking()}</p>
			{:else if account.inTelegram}
				<p class="text-sm font-semibold text-tie-red">{m.stars_unavailable()}</p>
				<button
					type="button"
					class="btn-chunky self-start bg-paper"
					onclick={() => account.refresh()}
				>
					{m.profile_telegram_retry()}
				</button>
			{:else}
				<p class="text-sm leading-snug">{m.profile_telegram_browser()}</p>
				<a
					href="https://t.me/game_ww3_bot?startapp=shop"
					class="btn-chunky self-start bg-flag-blue"
				>
					<IconSend class="size-5" aria-hidden="true" />
					{m.profile_telegram_open()}
				</a>
			{/if}
		</section>
	{/if}

	<!-- Free Fake News -->
	<section class="sticker flex flex-col gap-3 p-4" aria-labelledby="shop-ad">
		<h2 id="shop-ad" class="flex items-center gap-2 font-display text-xl font-bold">
			<IconTv class="size-5" aria-hidden="true" />
			{m.shop_ad_name()}
		</h2>
		<p class="text-sm leading-snug">
			{m.shop_ad_body({ coins: AD_COINS, left: careerState.adsLeft, max: ADS_PER_DAY })}
		</p>
		{#if careerState.adsLeft > 0}
			<button
				type="button"
				class="btn-chunky self-start bg-flag-blue"
				onclick={() => (adOpen = true)}
			>
				<IconTv class="size-5" aria-hidden="true" />
				{m.shop_ad_button()}
			</button>
		{:else}
			<p
				class="rounded-xl border-2 border-dashed border-ink/50 px-3 py-1 text-center text-sm font-bold opacity-70"
			>
				{m.shop_ad_limit()}
			</p>
		{/if}
	</section>

	<GiftCodeCard />

	<p class="text-center text-xs leading-snug opacity-75">{m.shop_demo()}</p>
</main>

<RewardedAdModal
	open={adOpen}
	coins={AD_COINS}
	onClaim={claimAd}
	onClose={() => (adOpen = false)}
/>
