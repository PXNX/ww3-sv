<!--
	The player's profile dashboard: the agent hero with the dress-up editor, the career strip with
	rank, XP and wallets, the Telegram account when the game runs as a Mini App, and the referral
	and friends panels. Links to the service record, supply depot and settings sit in the header.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import AvatarEditor from '#lib/components/AvatarEditor.svelte';
	import CareerBar from '#lib/components/CareerBar.svelte';
	import FriendsPanel from '#lib/components/FriendsPanel.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ReferralCard from '#lib/components/ReferralCard.svelte';
	import IconBadgeCheck from '~icons/lucide/badge-check';
	import IconChartColumn from '~icons/lucide/chart-column';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconRefresh from '~icons/lucide/refresh-cw';
	import IconSend from '~icons/lucide/send';
	import IconSettings from '~icons/lucide/settings';
	import IconShirt from '~icons/lucide/shirt';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconStore from '~icons/lucide/store';

	const session = telegram();
	const avatarState = avatar();

	const displayName = $derived.by(() => {
		const user = session.user;
		if (!user) return '';
		return user.username ? `@${user.username}` : user.firstName;
	});
	const proUntil = $derived.by(() => {
		const until = session.proUntil ? new Date(session.proUntil) : null;
		return until && Number.isFinite(until.getTime())
			? until.toLocaleDateString(getLocale(), { dateStyle: 'medium' })
			: null;
	});
</script>

<svelte:head>
	<title>{m.profile_title()} | {APP_NAME}</title>
</svelte:head>

<main class="page-shell">
	<PageHeader title={m.profile_title()} description={m.profile_local_note()}>
		{#snippet actions()}
			<a
				href={resolve('/profile/stats')}
				class="btn-chunky bg-explosion-yellow px-3 py-1.5 text-sm"
			>
				<IconChartColumn class="size-4 shrink-0" aria-hidden="true" />
				{m.profile_stats()}
			</a>
			<a href={resolve('/shop')} class="btn-chunky px-3 py-1.5 text-sm">
				<IconStore class="size-4 shrink-0" aria-hidden="true" />
				{m.career_shop()}
			</a>
			<a href={resolve('/settings')} class="btn-chunky px-3 py-1.5 text-sm">
				<IconSettings class="size-4 shrink-0" aria-hidden="true" />
				{m.settings_title()}
			</a>
		{/snippet}
	</PageHeader>

	<div class="grid gap-5 lg:grid-cols-12 lg:items-start">
		<div class="flex min-w-0 flex-col gap-5 lg:col-span-7">
			<!-- Identity hero: the agent big and editable -->
			<section class="panel panel-pad flex flex-col gap-4" aria-labelledby="profile-agent">
				<div class="section-heading">
					<h2 id="profile-agent" class="section-title flex items-center gap-2">
						<span
							class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
							aria-hidden="true"
						>
							<IconShirt class="size-5 text-flag-blue" />
						</span>
						{m.avatar_title()}
					</h2>
				</div>
				{#if avatarState.anonymous}
					<div class="flex flex-wrap items-center gap-4">
						<div
							class="shrink-0 rounded-[18px_10px_16px_8px] border-3 border-ink bg-flag-blue/25 p-2"
						>
							<Avatar size={120} />
						</div>
						<div class="flex min-w-0 flex-1 flex-col items-start gap-3">
							<p class="text-sm leading-relaxed opacity-80">{m.avatar_anonymous()}</p>
							<a
								href="https://t.me/game_ww3_bot?startapp=profile"
								target="_blank"
								rel="noopener"
								class="btn-chunky bg-flag-blue px-3 py-1.5 text-sm"
							>
								<IconSend class="size-4 shrink-0" aria-hidden="true" />
								{m.profile_telegram_open()}
							</a>
						</div>
					</div>
				{:else}
					<AvatarEditor large />
				{/if}
			</section>

			<a
				href={resolve('/profile/stats')}
				class="panel panel-pad sticker-interactive flex items-center justify-between gap-3 text-inherit no-underline"
			>
				<span class="flex min-w-0 items-center gap-3">
					<span
						class="grid size-11 shrink-0 -rotate-3 place-items-center rounded-[14px_6px_12px_8px] border-3 border-ink bg-explosion-yellow"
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
		</div>

		<div class="flex min-w-0 flex-col gap-5 lg:col-span-5">
			<CareerBar />

			<section class="panel panel-pad flex flex-col gap-3" aria-labelledby="profile-telegram">
				<h2 id="profile-telegram" class="section-title flex items-center gap-2">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-paper"
						aria-hidden="true"
					>
						<IconSend class="size-5 text-flag-blue" />
					</span>
					{m.profile_telegram()}
				</h2>

				{#if session.user}
					<div class="panel-muted flex items-center gap-3 p-3">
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
						<p class="flex min-w-0 items-center gap-1.5 text-sm font-bold">
							{#if session.status === 'verified'}
								<IconBadgeCheck class="size-5 shrink-0 text-khaki" aria-hidden="true" />
							{/if}
							<span class="[overflow-wrap:anywhere]">
								{m.profile_telegram_signed_in({ name: displayName })}
							</span>
						</p>
					</div>
				{/if}

				{#if session.status === 'verified'}
					<div class="flex flex-col items-start gap-2">
						<p class="text-sm">
							{m.profile_telegram_wallet({ revives: session.wallet.revives })}
						</p>
						{#if session.pro}
							<p
								class="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-explosion-yellow px-2.5 py-1 text-sm font-bold"
							>
								<IconSparkles class="size-4 shrink-0" aria-hidden="true" />
								{proUntil
									? m.profile_telegram_pro_until({ date: proUntil })
									: m.profile_telegram_pro()}
							</p>
						{/if}
					</div>
				{:else if session.status === 'checking'}
					<p class="panel-muted p-3 text-sm opacity-80" role="status">
						{m.profile_telegram_checking()}
					</p>
				{:else if session.status === 'rejected' || session.status === 'error'}
					<div class="panel-muted flex flex-col gap-3 p-3">
						<p class="text-sm" role="alert">
							{session.status === 'rejected'
								? m.profile_telegram_rejected()
								: m.profile_telegram_offline()}
						</p>
						<button
							type="button"
							class="btn-chunky self-start px-3 py-1.5 text-sm"
							onclick={() => session.refresh()}
						>
							<IconRefresh class="size-4 shrink-0" aria-hidden="true" />
							{m.profile_telegram_retry()}
						</button>
					</div>
				{:else}
					<div class="panel-muted flex flex-col gap-3 p-3">
						<p class="text-sm leading-relaxed opacity-80">{m.profile_telegram_browser()}</p>
						<a
							href="https://t.me/game_ww3_bot?startapp=profile"
							target="_blank"
							rel="noopener"
							class="btn-chunky self-start bg-flag-blue px-3 py-1.5 text-sm"
						>
							<IconSend class="size-4 shrink-0" aria-hidden="true" />
							{m.profile_telegram_open()}
						</a>
					</div>
				{/if}
			</section>

			<ReferralCard />
		</div>
	</div>

	{#if session.inTelegram}
		<FriendsPanel />
	{/if}
</main>
