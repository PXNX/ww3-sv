<!--
	The player's profile: the agent big and editable, the career at a glance, and the Telegram
	account when the game runs as a Mini App. The Telegram card shows the account the Mini App was
	opened with right away (name and photo), and what the player bought once the bot confirmed it;
	buying happens elsewhere.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import AvatarEditor from '#lib/components/AvatarEditor.svelte';
	import CareerBar from '#lib/components/CareerBar.svelte';
	import FriendsPanel from '#lib/components/FriendsPanel.svelte';
	import ReferralCard from '#lib/components/ReferralCard.svelte';
	import IconArrowLeft from '~icons/lucide/arrow-left';
	import IconBadgeCheck from '~icons/lucide/badge-check';
	import IconChartColumn from '~icons/lucide/chart-column';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconRefresh from '~icons/lucide/refresh-cw';
	import IconSend from '~icons/lucide/send';

	const session = telegram();
	const avatarState = avatar();

	const displayName = $derived.by(() => {
		const user = session.user;
		if (!user) return '';
		return user.username ? `@${user.username}` : user.firstName;
	});
	const proUntil = $derived.by(() => {
		const until = session.proUntil ? new Date(session.proUntil) : null;
		return until && Number.isFinite(until.getTime()) ? until.toLocaleDateString() : null;
	});
</script>

<svelte:head>
	<title>{m.profile_title()} | {APP_NAME}</title>
</svelte:head>

<main
	class="mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-[calc(1rem+var(--top-inset))] pb-[calc(3rem+env(safe-area-inset-bottom))]"
>
	<div class="flex items-center justify-between gap-2 pr-(--top-right-inset) pl-(--top-left-inset)">
		<a href={resolve('/')} class="btn-chunky px-3 py-1 text-sm">
			<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
			{m.game_back()}
		</a>
	</div>

	<h1
		class="inline-block self-start rounded-[16px_8px_14px_10px] border-3 border-ink bg-banner-slate px-4 py-2 text-3xl font-bold text-paper shadow-[4px_4px_0_var(--color-ink)]"
	>
		{m.profile_title()}
	</h1>

	<section class="sticker flex flex-col gap-3 p-4" style:--tilt="-0.4deg">
		<h2 class="font-display text-xl font-bold">{m.avatar_title()}</h2>
		{#if avatarState.anonymous}
			<div class="flex items-center gap-4">
				<Avatar size={120} />
				<div class="flex flex-col gap-2">
					<p class="text-sm leading-relaxed">{m.avatar_anonymous()}</p>
					<a
						href="https://t.me/game_ww3_bot?startapp=profile"
						target="_blank"
						rel="noopener"
						class="btn-chunky self-start bg-flag-blue px-3 py-1 text-sm"
					>
						<IconSend class="size-4" aria-hidden="true" />
						{m.profile_telegram_open()}
					</a>
				</div>
			</div>
		{:else}
			<AvatarEditor large />
		{/if}
	</section>

	<CareerBar />

	{#if session.inTelegram}
		<FriendsPanel />
	{/if}

	<ReferralCard />

	<section class="sticker flex flex-col gap-2 p-4" style:--tilt="-0.3deg">
		<h2 class="flex items-center gap-2 font-display text-xl font-bold">
			<IconSend class="size-5 text-flag-blue" aria-hidden="true" />
			{m.profile_telegram()}
		</h2>

		{#if session.user}
			<div class="flex items-center gap-3">
				{#if session.user.photoUrl}
					<img
						src={session.user.photoUrl}
						alt=""
						class="size-12 shrink-0 rounded-full border-2 border-ink object-cover"
						referrerpolicy="no-referrer"
					/>
				{:else}
					<span
						class="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-flag-blue font-display text-xl font-bold text-paper"
						aria-hidden="true">{session.user.firstName.slice(0, 1).toUpperCase()}</span
					>
				{/if}
				<p class="flex items-center gap-1.5 font-bold">
					{#if session.status === 'verified'}
						<IconBadgeCheck class="size-5 shrink-0 text-khaki" aria-hidden="true" />
					{/if}
					{m.profile_telegram_signed_in({ name: displayName })}
				</p>
			</div>
		{/if}

		{#if session.status === 'verified'}
			<p class="text-sm">{m.profile_telegram_wallet({ revives: session.wallet.revives })}</p>
			{#if session.pro}
				<p class="text-sm font-bold">
					{proUntil ? m.profile_telegram_pro_until({ date: proUntil }) : m.profile_telegram_pro()}
				</p>
			{/if}
		{:else if session.status === 'checking'}
			<p class="text-sm opacity-80">{m.profile_telegram_checking()}</p>
		{:else if session.status === 'rejected' || session.status === 'error'}
			<p class="text-sm">
				{session.status === 'rejected'
					? m.profile_telegram_rejected()
					: m.profile_telegram_offline()}
			</p>
			<button
				type="button"
				class="btn-chunky self-start px-3 py-1 text-sm"
				onclick={() => session.refresh()}
			>
				<IconRefresh class="size-4" aria-hidden="true" />
				{m.profile_telegram_retry()}
			</button>
		{:else}
			<p class="text-sm leading-relaxed">{m.profile_telegram_browser()}</p>
			<a
				href="https://t.me/game_ww3_bot?startapp=profile"
				target="_blank"
				rel="noopener"
				class="btn-chunky self-start bg-flag-blue px-3 py-1 text-sm"
			>
				<IconSend class="size-4" aria-hidden="true" />
				{m.profile_telegram_open()}
			</a>
		{/if}
		<p class="text-xs opacity-70">{m.profile_local_note()}</p>
	</section>

	<a
		href={resolve('/profile/stats')}
		class="sticker flex items-center justify-between gap-3 p-4 no-underline"
		style:--tilt="0.5deg"
	>
		<span class="flex min-w-0 items-center gap-3">
			<span
				class="flex size-11 shrink-0 -rotate-3 items-center justify-center rounded-[14px_6px_12px_8px] border-3 border-ink bg-explosion-yellow"
				aria-hidden="true"
			>
				<IconChartColumn class="size-6" stroke-width="2.5" />
			</span>
			<span class="min-w-0">
				<span class="block font-display text-lg leading-tight font-bold">
					{m.profile_stats_open()}
				</span>
				<span class="block text-sm leading-snug opacity-70">
					{m.profile_stats_open_body()}
				</span>
			</span>
		</span>
		<IconChevronRight class="size-6 shrink-0 rtl:rotate-180" aria-hidden="true" />
	</a>
</main>
