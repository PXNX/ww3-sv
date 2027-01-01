<!--
	The supply depot: a wallet overview on top, then the storefront cards for revival tokens,
	Telegram Stars offers (Pro, starter pack, gifted Pro), agent looks, the sponsor break and the
	gift code. Outside Telegram the Stars offers are replaced by one note that points to Telegram,
	while the starter pack and gift card still explain where they can be bought.
-->
<script lang="ts">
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
	import Avatar from '#lib/components/Avatar.svelte';
	import GiftCodeCard from '#lib/components/GiftCodeCard.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import RewardedAdModal from '#lib/components/RewardedAdModal.svelte';
	import StarsConsent from '#lib/components/StarsConsent.svelte';
	import StarsOffer from '#lib/components/StarsOffer.svelte';
	import { paidLookName } from '#lib/components/unlockText.js';
	import { LOOK_PARTS, withPart, type LookPart } from '#lib/game/avatar/look.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import type { CatalogueItem } from '#lib/services/telegram.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import IconCheck from '~icons/lucide/check';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconNewspaper from '~icons/lucide/newspaper';
	import IconSend from '~icons/lucide/send';
	import IconShirt from '~icons/lucide/shirt';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconStar from '~icons/lucide/star';
	import IconTv from '~icons/lucide/tv';
	import IconWallet from '~icons/lucide/wallet';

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

<main class="page-shell page-shell-wide">
	<PageHeader title={m.shop_title()} description={m.shop_intro()} />

	<!-- Wallet strip: everything there is to spend today, one cell per currency -->
	<section class="panel panel-pad flex flex-col gap-4" aria-labelledby="shop-wallet-title">
		<div class="section-heading">
			<h2 id="shop-wallet-title" class="section-title flex items-center gap-2">
				<span
					class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
					aria-hidden="true"
				>
					<IconWallet class="size-5 text-flag-blue" />
				</span>
				{m.shop_wallet_label()}
			</h2>
		</div>

		<div class="grid gap-3 sm:grid-cols-3">
			<div class="panel-muted flex items-center gap-3 p-3">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink bg-paper"
					aria-hidden="true"
				>
					<IconNewspaper class="size-5" />
				</span>
				<span class="font-display text-base leading-tight font-bold tabular-nums sm:text-lg">
					{m.career_coins({ count: careerState.profile.coins })}
				</span>
			</div>
			<div class="panel-muted flex items-center gap-3 p-3">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink bg-paper"
					aria-hidden="true"
				>
					<IconHeartPulse class="size-5 text-tie-red" />
				</span>
				<span class="font-display text-base leading-tight font-bold tabular-nums sm:text-lg">
					{m.career_revives({ count: revives })}
				</span>
			</div>
			<div class="panel-muted flex items-center gap-3 p-3">
				<span
					class="grid size-10 shrink-0 place-items-center rounded-[12px_6px_10px_7px] border-2 border-ink bg-paper"
					aria-hidden="true"
				>
					<IconTv class="size-5" />
				</span>
				<span class="font-display text-base leading-tight font-bold tabular-nums sm:text-lg">
					{m.shop_wallet_ads({ left: careerState.adsLeft, max: ADS_PER_DAY })}
				</span>
			</div>
		</div>
	</section>

	<p
		role="status"
		aria-live="polite"
		class={notice
			? `pop-in flex items-center justify-center gap-2 rounded-xl border-2 border-ink px-4 py-2 text-center text-sm font-bold ${
					notice.ok ? 'bg-khaki text-paper' : 'bg-tie-red text-paper'
				}`
			: 'sr-only'}
	>
		{notice?.text ?? ''}
	</p>

	<div class="grid gap-5 lg:grid-cols-12 lg:items-start">
		<!-- Revival tokens: described once, every way to get them in one card -->
		<section
			class="panel panel-pad flex flex-col gap-4 lg:col-span-7"
			aria-labelledby="shop-revive"
		>
			<header class="flex flex-col gap-1.5">
				<h2 id="shop-revive" class="section-title flex items-center gap-2">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
						aria-hidden="true"
					>
						<IconHeartPulse class="size-5 text-tie-red" />
					</span>
					{m.shop_revive_name()}
				</h2>
				<p class="text-sm leading-snug opacity-80">{m.shop_revive_body()}</p>
			</header>

			<ul class="flex flex-col gap-3">
				<li class="panel-muted flex flex-wrap items-center gap-3 p-3">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-lg border-2 border-ink bg-paper font-display text-sm font-bold"
						dir="ltr">×1</span
					>
					<button
						type="button"
						class="btn-chunky ms-auto max-w-full bg-khaki px-3 py-1.5 text-start text-sm whitespace-normal disabled:cursor-not-allowed disabled:opacity-55"
						disabled={!singleAffordable}
						aria-describedby={!singleAffordable ? 'shop-revive-unaffordable' : undefined}
						onclick={() => buy(1)}
					>
						<IconNewspaper class="size-4 shrink-0" aria-hidden="true" />
						{m.shop_buy({ cost: m.career_coins({ count: REVIVE_COST }) })}
					</button>
				</li>
				<!-- The button moves under the text when both do not fit, instead of crushing the text -->
				<li class="panel-muted flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
					<span class="flex min-w-0 flex-[1_1_10rem] flex-col">
						<span class="font-display text-base leading-tight font-bold">{m.shop_pack_name()}</span>
						<span class="text-xs leading-snug opacity-75">{m.shop_pack_body()}</span>
					</span>
					<button
						type="button"
						class="btn-chunky ms-auto max-w-full bg-explosion-yellow px-3 py-1.5 text-start text-sm whitespace-normal disabled:cursor-not-allowed disabled:opacity-55"
						disabled={!packAffordable}
						aria-describedby={!singleAffordable ? 'shop-revive-unaffordable' : undefined}
						onclick={() => buy(REVIVE_PACK_SIZE)}
					>
						<IconNewspaper class="size-4 shrink-0" aria-hidden="true" />
						{m.shop_pack_buy({
							count: REVIVE_PACK_SIZE,
							cost: m.career_coins({ count: REVIVE_PACK_COST })
						})}
					</button>
				</li>
				{#if verified && account.reviveItem}
					<li class="panel-muted flex flex-col gap-2.5 p-3">
						<span class="flex items-center gap-1.5 font-display text-base font-bold">
							<IconStar class="size-4 shrink-0 text-mustard" aria-hidden="true" />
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
				<p id="shop-revive-unaffordable" class="text-xs font-semibold text-tie-red">
					{m.shop_not_enough()}
				</p>
			{/if}
		</section>

		<!-- Telegram Stars: Pro, starter pack and gifted Pro, or the note pointing to Telegram -->
		<section class="panel panel-pad flex flex-col gap-4 lg:col-span-5" aria-labelledby="shop-stars">
			<header class="flex flex-col gap-1.5">
				<h2 id="shop-stars" class="section-title flex items-center gap-2">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
						aria-hidden="true"
					>
						<IconStar class="size-5 text-mustard" />
					</span>
					{m.stars_title()}
				</h2>
			</header>

			{#if verified}
				{#if account.proItem}
					<div class="panel-muted flex flex-col gap-3 p-3.5">
						<div class="flex flex-col gap-1">
							<h3 class="flex items-center gap-2 font-display text-lg leading-tight font-bold">
								<IconSparkles class="size-4 shrink-0 text-mustard" aria-hidden="true" />
								{m.shop_pro_name()}
							</h3>
							<p class="text-sm leading-snug opacity-80">{m.shop_pro_body()}</p>
						</div>
						{#if account.pro}
							<p
								class="flex items-center gap-2 rounded-xl border-2 border-ink bg-khaki px-3 py-2 text-sm font-bold text-paper"
							>
								<IconCheck class="size-4 shrink-0" aria-hidden="true" />
								{m.stars_pro_active({ date: proDate })}
							</p>
						{:else}
							<StarsOffer item={account.proItem} />
						{/if}
						<p class="text-xs leading-snug opacity-70">{m.stars_pro_renews()}</p>
					</div>
				{/if}
			{:else}
				<div class="panel-muted flex flex-col gap-3 p-3.5">
					{#if account.status === 'checking'}
						<p class="text-sm font-semibold opacity-75" role="status">
							{m.profile_telegram_checking()}
						</p>
					{:else if account.inTelegram}
						<p class="text-sm font-semibold text-tie-red" role="alert">
							{m.stars_unavailable()}
						</p>
						<button
							type="button"
							class="btn-chunky self-start bg-paper px-3 py-1.5 text-sm"
							onclick={() => account.refresh()}
						>
							{m.profile_telegram_retry()}
						</button>
					{:else}
						<p class="text-sm leading-snug opacity-80">{m.profile_telegram_browser()}</p>
						<a
							href="https://t.me/game_ww3_bot?startapp=shop"
							target="_blank"
							rel="noopener"
							class="btn-chunky self-start bg-flag-blue px-3 py-1.5 text-sm"
						>
							<IconSend class="size-4 shrink-0" aria-hidden="true" />
							{m.profile_telegram_open()}
						</a>
					{/if}
				</div>
			{/if}

			{#if starter && !account.starterBought}
				<div class="panel-muted flex flex-col gap-2 p-3.5">
					<h3 class="font-display text-lg leading-tight font-bold">{m.shop_starter_name()}</h3>
					<p class="text-sm leading-snug opacity-80">{m.shop_starter_body()}</p>
					{#if verified}
						<StarsOffer item={starter} compact agreed={reviveAgreed} showConsent={false} />
					{:else}
						<p class="text-xs leading-snug opacity-75">{m.avatar_paid_browser()}</p>
					{/if}
				</div>
			{/if}

			{#if proGift}
				<div class="panel-muted flex flex-col gap-2 p-3.5">
					<h3 class="font-display text-lg leading-tight font-bold">{m.shop_pro_gift_name()}</h3>
					<p class="text-sm leading-snug opacity-80">{m.shop_pro_gift_body()}</p>
					{#if verified}
						<StarsOffer item={proGift} compact />
					{:else}
						<p class="text-xs leading-snug opacity-75">{m.avatar_paid_browser()}</p>
					{/if}
				</div>
			{/if}
		</section>
	</div>

	{#if verified && looks.length > 0}
		<section class="panel panel-pad flex flex-col gap-4" aria-labelledby="shop-looks">
			<header class="flex flex-col gap-1.5">
				<h2 id="shop-looks" class="section-title flex items-center gap-2">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
						aria-hidden="true"
					>
						<IconShirt class="size-5 text-mustard" />
					</span>
					{m.shop_looks_name()}
				</h2>
				<p class="text-sm leading-snug opacity-80">{m.shop_looks_body()}</p>
			</header>
			{#if lookConsent}
				<StarsConsent bind:agreed={lookAgreed} />
			{/if}
			<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
				{#each looks as item (item.sku)}
					{@const look = item.look!}
					<li class="panel-muted flex items-center gap-3 p-3">
						<span class="shrink-0 rounded-xl border-2 border-ink bg-flag-blue/25 p-1">
							<Avatar
								look={withPart(avatarState.look, look.part as LookPart, look.value)}
								size={56}
							/>
						</span>
						<span class="flex min-w-0 flex-1 flex-col items-start gap-2">
							<span class="font-display text-base leading-tight font-bold">
								{paidLookName(item.sku)}
							</span>
							{#if account.owns(item.sku)}
								{#if wearing(item)}
									<span
										class="inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-khaki px-2 py-1 text-xs font-bold text-paper"
									>
										<IconCheck class="size-3.5 shrink-0" aria-hidden="true" />
										{m.shop_look_worn()}
									</span>
								{:else}
									<button
										type="button"
										class="btn-chunky min-h-8 bg-khaki px-3 py-1 text-sm"
										onclick={() => wear(item)}
									>
										<IconShirt class="size-4 shrink-0" aria-hidden="true" />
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

	<!-- Free Fake News and the gift code side by side on wide screens -->
	<div class="grid gap-5 md:grid-cols-2">
		<section class="panel panel-pad flex flex-col gap-4" aria-labelledby="shop-ad">
			<header class="flex flex-col gap-1.5">
				<h2 id="shop-ad" class="section-title flex items-center gap-2">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
						aria-hidden="true"
					>
						<IconTv class="size-5" />
					</span>
					{m.shop_ad_name()}
				</h2>
				<p class="text-sm leading-snug opacity-80">
					{m.shop_ad_body({ coins: AD_COINS, left: careerState.adsLeft, max: ADS_PER_DAY })}
				</p>
			</header>
			{#if careerState.adsLeft > 0}
				<button
					type="button"
					class="btn-chunky self-start bg-flag-blue px-3 py-1.5 text-sm"
					onclick={() => (adOpen = true)}
				>
					<IconTv class="size-4 shrink-0" aria-hidden="true" />
					{m.shop_ad_button()}
				</button>
			{:else}
				<p
					class="rounded-xl border-2 border-dashed border-ink/50 px-3 py-2 text-center text-sm font-bold opacity-70"
				>
					{m.shop_ad_limit()}
				</p>
			{/if}
		</section>

		<GiftCodeCard />
	</div>

	<p class="text-center text-xs leading-snug opacity-75">{m.shop_demo()}</p>
</main>

<RewardedAdModal
	open={adOpen}
	coins={AD_COINS}
	onClaim={claimAd}
	onClose={() => (adOpen = false)}
/>
