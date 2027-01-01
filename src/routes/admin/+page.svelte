<!--
	Statistics for the game's admins: players, Stars, revivals and group games from the bot, and the
	house adverts from litfass. Counts only; the bot refuses the call for everyone else.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { call } from '#lib/services/telegram.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconLoaderCircle from '~icons/lucide/loader-circle';
	import IconLock from '~icons/lucide/lock';
	import IconRefresh from '~icons/lucide/refresh-cw';

	type Events = { view: number; click: number; reward: number };
	type Day = Events & { day: string };
	type AdStats = {
		totals: Record<'7' | '30', Events>;
		days: Day[];
		ads: (Events & { id: string; title: string | null; live?: boolean })[];
		placements?: (Events & { id: number; name: string; kind: string; blocked: boolean })[];
	};
	type ModeStat = {
		mode: string;
		sessions: number;
		total_ms: number;
		users: number;
		last_at: number;
	};
	type PlayDay = { day: string; sessions: number; total_ms: number; users: number };
	type Report = {
		ww3: {
			totals: Record<string, number>;
			signups: Record<string, number>;
			group_games: { game: string; chats: number; players: number }[];
			gifts: { code: string; redeemed: number; revives: number }[];
			mode_stats?: ModeStat[];
			play_daily?: PlayDay[];
		};
		ads: { placement: AdStats | null; network: AdStats | null };
		generated_at: number;
	};

	const account = telegram();
	let report = $state<Report | null>(null);
	let failed = $state(false);

	// The bot does not send every total (signups, referrals, … are not collected yet): a missing
	// one shows a dash instead of NaN
	const number = (value: number | undefined) =>
		typeof value === 'number' && Number.isFinite(value)
			? new Intl.NumberFormat(getLocale()).format(value)
			: '–';
	const rate = (e: Events) => (e.view ? `${((e.click / e.view) * 100).toFixed(1)}%` : '–');

	/** The last 30 UTC days, oldest first, so missing days show as empty bars */
	function lastDays(count = 30): string[] {
		const today = Date.UTC(
			new Date().getUTCFullYear(),
			new Date().getUTCMonth(),
			new Date().getUTCDate()
		);
		return Array.from({ length: count }, (_, i) =>
			new Date(today - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10)
		);
	}

	const signupDays = $derived(
		report ? lastDays().map((day) => ({ day, value: report!.ww3.signups[day] ?? 0 })) : []
	);
	const adDays = $derived(
		(report?.ads.network ?? report?.ads.placement)?.days.map((d) => ({
			day: d.day,
			value: d.view
		})) ?? []
	);
	const playDays = $derived(
		report?.ww3.play_daily?.length
			? lastDays().map((day) => {
					const row = report!.ww3.play_daily!.find((d) => d.day === day);
					return { day, value: Math.round((row?.total_ms ?? 0) / 60000) };
				})
			: []
	);

	function formatMs(ms: number): string {
		const totalMin = Math.floor(ms / 60000);
		const h = Math.floor(totalMin / 60);
		const min = totalMin % 60;
		if (h > 0) return `${h}h ${min}m`;
		return `${min}m`;
	}

	async function load() {
		failed = false;
		try {
			report = await call<Report>('admin_stats');
		} catch {
			if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
				report = {
					ww3: {
						totals: {
							accounts: 120,
							purchases: 12,
							stars: 3400,
							pro: 9,
							revives_spent_30d: 22,
							revives_spent_7d: 5,
							referrals: 14,
							referrals_30d: 4,
							active_streaks: 18,
							group_players_7d: 33,
							group_chats_7d: 7,
							group_chats: 20,
							accounts_7d: 11,
							accounts_30d: 40,
							active_players_7d: 27,
							play_sessions: 531,
							play_time_ms: 97200000
						},
						signups: {},
						group_games: [],
						gifts: [],
						mode_stats: [
							{ mode: 'blocks', sessions: 210, total_ms: 36000000, users: 44, last_at: Date.now() },
							{ mode: 'whack', sessions: 120, total_ms: 18000000, users: 31, last_at: Date.now() },
							{ mode: 'firewall', sessions: 80, total_ms: 14400000, users: 19, last_at: Date.now() }
						],
						play_daily: [
							{ day: '2026-12-03', sessions: 30, total_ms: 3600000, users: 10 },
							{ day: '2026-12-04', sessions: 50, total_ms: 7200000, users: 15 },
							{ day: '2026-12-05', sessions: 70, total_ms: 10800000, users: 20 }
						]
					},
					ads: { placement: null, network: null },
					generated_at: Math.floor(Date.now() / 1000)
				};
				return;
			}
			failed = true;
		}
	}

	const demo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');
	// Set once the account check has run (or was already running when the page opened)
	let started = $state(false);
	let requested = false;

	onMount(async () => {
		await account.start();
		started = true;
	});

	// start() returns at once when the layout already began it, so the admin flag may only arrive
	// later: load as soon as it does
	$effect(() => {
		if (requested || !(account.admin || demo)) return;
		requested = true;
		void load();
	});

	const tiles = $derived(
		report
			? ([
					[
						m.admin_accounts(),
						report.ww3.totals.accounts,
						m.admin_new({
							week: number(report.ww3.totals.accounts_7d),
							month: number(report.ww3.totals.accounts_30d)
						})
					],
					[m.admin_pro(), report.ww3.totals.pro, null],
					[
						m.admin_stars(),
						report.ww3.totals.stars,
						m.admin_last_30({ value: number(report.ww3.totals.stars_30d) })
					],
					[m.admin_purchases(), report.ww3.totals.purchases, null],
					[
						m.admin_revives_spent(),
						report.ww3.totals.revives_spent_30d,
						m.admin_last_7({ value: number(report.ww3.totals.revives_spent_7d) })
					],
					[
						m.admin_referrals(),
						report.ww3.totals.referrals,
						m.admin_last_30({ value: number(report.ww3.totals.referrals_30d) })
					],
					[m.admin_streaks(), report.ww3.totals.active_streaks, null],
					[
						m.admin_group_players(),
						report.ww3.totals.group_players_7d,
						m.admin_group_chats({
							chats: number(report.ww3.totals.group_chats_7d),
							total: number(report.ww3.totals.group_chats)
						})
					],
					[m.admin_active_players(), report.ww3.totals.active_players_7d ?? 0, null],
					[
						m.admin_play_sessions(),
						report.ww3.totals.play_sessions ?? 0,
						m.admin_play_time() + ': ' + formatMs(report.ww3.totals.play_time_ms ?? 0)
					]
				] as [string, number | undefined, string | null][])
			: []
	);

	const stampFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});
	const reportTime = $derived(report ? stampFormat.format(report.generated_at * 1000) : '');
</script>

<svelte:head>
	<title>{m.admin_title()} | {APP_NAME}</title>
</svelte:head>

{#snippet bars(label: string, days: { day: string; value: number }[])}
	{@const top = Math.max(1, ...days.map((d) => d.value))}
	<figure class="flex min-w-0 flex-col gap-2">
		<figcaption class="text-xs font-bold uppercase tracking-wide opacity-80">{label}</figcaption>
		<div
			class="flex h-28 items-end gap-0.5 border-b-2 border-ink/40"
			role="img"
			aria-label={`${label}. ${m.admin_peak({ value: number(top) })}`}
		>
			{#each days as d (d.day)}
				<div
					class="group relative flex h-full min-w-0 flex-1 items-end"
					title={`${d.day}: ${number(d.value)}`}
				>
					<div
						class="w-full rounded-t-[4px] bg-banner-slate transition-colors group-hover:bg-ink dark:bg-flag-blue"
						style:height={`${(d.value / top) * 100}%`}
						style:min-height={d.value ? '2px' : '0'}
					></div>
				</div>
			{/each}
		</div>
		<div
			class="flex justify-between gap-2 text-[11px] font-semibold tabular-nums opacity-75"
			aria-hidden="true"
		>
			<span dir="ltr">{days[0]?.day.slice(5)}</span>
			<span>{m.admin_peak({ value: number(top) })}</span>
			<span dir="ltr">{days.at(-1)?.day.slice(5)}</span>
		</div>
		<ul class="sr-only" aria-label={label}>
			{#each days as d (d.day)}
				<li>{d.day}: {number(d.value)}</li>
			{/each}
		</ul>
	</figure>
{/snippet}

{#snippet adTable(stats: AdStats, network: boolean)}
	<div class="grid grid-cols-2 gap-2 text-sm">
		{#each ['7', '30'] as const as span (span)}
			<div class="panel-muted min-w-0 p-2.5">
				<div class="text-[11px] font-bold uppercase tracking-wide opacity-80">
					{span === '7' ? m.admin_days_7() : m.admin_days_30()}
				</div>
				<div class="font-display text-2xl leading-none font-bold tabular-nums break-words">
					{number(stats.totals[span].view)} <span class="text-base">👁</span>
				</div>
				<div
					class="mt-1 flex flex-wrap items-center gap-x-1 text-xs leading-snug tabular-nums opacity-80"
				>
					<span>👆 {number(stats.totals[span].click)} ({rate(stats.totals[span])})</span>
					<span aria-hidden="true">·</span>
					<span>🎁 {number(stats.totals[span].reward)}</span>
				</div>
			</div>
		{/each}
	</div>
	<div class="min-w-0 overflow-x-auto">
		<table class="w-full text-sm tabular-nums">
			<caption class="sr-only">{m.admin_advert()}</caption>
			<thead class="text-xs uppercase opacity-75">
				<tr>
					<th scope="col" class="py-1.5 pe-2 text-start">{m.admin_advert()}</th>
					<th scope="col" class="py-1.5 ps-2 text-end">👁</th>
					<th scope="col" class="py-1.5 ps-2 text-end">👆</th>
					<th scope="col" class="py-1.5 ps-2 text-end">🎁</th>
				</tr>
			</thead>
			<tbody>
				{#if stats.ads.length === 0}
					<tr>
						<td colspan="4" class="py-3 text-center text-xs opacity-75">–</td>
					</tr>
				{:else}
					{#each stats.ads as ad (ad.id)}
						<tr class="border-t border-ink/20">
							<th
								scope="row"
								class="max-w-44 truncate py-1.5 pe-2 text-start font-normal"
								title={ad.title ?? `#${ad.id}`}
							>
								{ad.live === false ? '⏸ ' : ''}{ad.title ?? `#${ad.id}`}
							</th>
							<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(ad.view)}</td>
							<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(ad.click)}</td>
							<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(ad.reward)}</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>
	{#if network && stats.placements}
		<div class="min-w-0 overflow-x-auto">
			<table class="w-full text-sm tabular-nums">
				<caption class="sr-only">{m.admin_placement()}</caption>
				<thead class="text-xs uppercase opacity-75">
					<tr>
						<th scope="col" class="py-1.5 pe-2 text-start">{m.admin_placement()}</th>
						<th scope="col" class="py-1.5 ps-2 text-end">👁</th>
						<th scope="col" class="py-1.5 ps-2 text-end">👆</th>
						<th scope="col" class="py-1.5 ps-2 text-end">🎁</th>
					</tr>
				</thead>
				<tbody>
					{#if stats.placements.length === 0}
						<tr>
							<td colspan="4" class="py-3 text-center text-xs opacity-75">–</td>
						</tr>
					{:else}
						{#each stats.placements as p (p.id)}
							<tr class="border-t border-ink/20">
								<th
									scope="row"
									class="max-w-44 truncate py-1.5 pe-2 text-start font-normal"
									title={`${p.name} (${p.kind})`}
								>
									{p.blocked ? '⛔ ' : ''}{p.name} <span class="opacity-75">({p.kind})</span>
								</th>
								<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(p.view)}</td>
								<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(p.click)}</td>
								<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(p.reward)}</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	{/if}
{/snippet}

<main class="page-shell page-shell-wide">
	<PageHeader title={m.admin_title()} description={m.admin_link_hint()}>
		{#snippet actions()}
			{#if report}
				<span class="stat-chip max-w-full">{m.admin_generated({ time: reportTime })}</span>
				<button
					type="button"
					class="btn-chunky min-h-9 min-w-9 p-2"
					onclick={load}
					aria-label={m.admin_retry()}
					title={m.admin_retry()}
				>
					<IconRefresh class="size-4 shrink-0" aria-hidden="true" />
				</button>
			{/if}
		{/snippet}
	</PageHeader>

	{#if !demo && !account.admin && started && account.status !== 'checking'}
		<section class="panel panel-pad flex flex-col items-center gap-3 text-center" role="status">
			<span class="rounded-xl border-2 border-ink bg-tie-red/20 p-3">
				<IconLock class="size-6" aria-hidden="true" />
			</span>
			<p class="max-w-md text-sm font-bold sm:text-base">{m.admin_forbidden()}</p>
		</section>
	{:else if failed}
		<section class="panel panel-pad flex flex-col items-center gap-3 text-center" role="alert">
			<p class="max-w-md text-sm font-bold sm:text-base">{m.admin_failed()}</p>
			<button
				type="button"
				class="btn-chunky min-h-9 bg-flag-blue px-4 py-1.5 text-sm"
				onclick={load}
			>
				<IconRefresh class="size-4 shrink-0" aria-hidden="true" />
				{m.admin_retry()}
			</button>
		</section>
	{:else if !report}
		<section class="panel panel-pad flex items-center justify-center gap-3" role="status">
			<IconLoaderCircle class="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
			<span class="text-sm font-bold">{m.admin_loading()}</span>
		</section>
	{:else}
		<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
			{#each tiles as [label, value, note] (label)}
				<div class="panel-flat flex min-w-0 flex-col gap-1 p-3 shadow-[var(--shadow-hard-small)]">
					<dt class="text-[11px] leading-tight font-bold uppercase tracking-wide opacity-75">
						{label}
					</dt>
					<dd
						class="font-display text-2xl leading-none font-bold tabular-nums break-words sm:text-3xl"
					>
						{number(value)}
					</dd>
					{#if note}
						<dd class="text-xs leading-snug opacity-75 break-words">{note}</dd>
					{/if}
				</div>
			{/each}
		</dl>

		<div class="grid gap-4 lg:grid-cols-2">
			<section class="panel panel-pad flex min-w-0 flex-col gap-4">
				<div class="section-heading">
					<h2 class="section-title">World War 3</h2>
				</div>
				{@render bars(m.admin_signups_chart(), signupDays)}

				{#if report.ww3.group_games.length}
					<div class="min-w-0 overflow-x-auto">
						<table class="w-full text-sm tabular-nums">
							<caption class="sr-only">{m.admin_group_game()}</caption>
							<thead class="text-xs uppercase opacity-75">
								<tr>
									<th scope="col" class="py-1.5 pe-2 text-start">{m.admin_group_game()}</th>
									<th scope="col" class="py-1.5 ps-2 text-end">{m.admin_chats()}</th>
									<th scope="col" class="py-1.5 ps-2 text-end">{m.admin_players()}</th>
								</tr>
							</thead>
							<tbody>
								{#each report.ww3.group_games as g (g.game)}
									<tr class="border-t border-ink/20">
										<th scope="row" class="py-1.5 pe-2 text-start font-normal break-words"
											>{g.game}</th
										>
										<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(g.chats)}</td>
										<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(g.players)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}

				{#if report.ww3.gifts.length}
					<div class="panel-muted p-3">
						<ul class="flex flex-col divide-y-2 divide-ink/15">
							{#each report.ww3.gifts as gift (gift.code)}
								<li
									class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-1.5 text-sm first:pt-0 last:pb-0"
								>
									<span aria-hidden="true">🎁</span>
									<code class="min-w-0 font-mono text-xs font-bold break-all">{gift.code}</code>
									<span class="opacity-80">
										{m.admin_gift({
											redeemed: number(gift.redeemed),
											revives: number(gift.revives)
										})}
									</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</section>

			<section class="panel panel-pad flex min-w-0 flex-col gap-4">
				<div class="section-heading">
					<h2 class="section-title">{m.admin_mode_stats()}</h2>
				</div>
				{#if playDays.length > 0}
					{@render bars(m.admin_daily_play(), playDays)}
				{/if}
				{#if (report.ww3.mode_stats?.length ?? 0) > 0}
					<div class="min-w-0 overflow-x-auto">
						<table class="w-full text-sm tabular-nums">
							<caption class="sr-only">{m.admin_mode_stats()}</caption>
							<thead class="text-xs uppercase opacity-75">
								<tr>
									<th scope="col" class="py-1.5 pe-2 text-start">{m.admin_mode()}</th>
									<th scope="col" class="py-1.5 ps-2 text-end">{m.admin_time()}</th>
									<th scope="col" class="py-1.5 ps-2 text-end">{m.admin_play_sessions()}</th>
									<th scope="col" class="py-1.5 ps-2 text-end">{m.admin_users()}</th>
								</tr>
							</thead>
							<tbody>
								{#each report.ww3.mode_stats ?? [] as row (row.mode)}
									<tr class="border-t border-ink/20">
										<th
											scope="row"
											class="py-1.5 pe-2 font-mono text-xs text-start font-normal break-words"
											>{row.mode}</th
										>
										<td class="py-1.5 ps-2 text-end whitespace-nowrap">{formatMs(row.total_ms)}</td>
										<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(row.sessions)}</td>
										<td class="py-1.5 ps-2 text-end whitespace-nowrap">{number(row.users)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="panel-muted px-4 py-6 text-center text-sm opacity-80" role="status">
						{m.telemetry_no_play()}
					</p>
				{/if}
			</section>
		</div>

		<section class="flex min-w-0 flex-col gap-3">
			<div class="section-heading">
				<h2 class="section-title">litfass</h2>
			</div>
			{#if !report.ads.network && !report.ads.placement}
				<p class="panel-muted px-4 py-6 text-center text-sm opacity-80" role="status">
					{m.admin_ads_unavailable()}
				</p>
			{:else}
				{#if adDays.length > 0}
					<div class="panel panel-pad min-w-0">
						{@render bars(m.admin_ad_views_chart(), adDays)}
					</div>
				{/if}
				<div
					class="grid gap-4 {report.ads.network && report.ads.placement ? 'xl:grid-cols-2' : ''}"
				>
					{#if report.ads.network}
						<div class="panel panel-pad flex min-w-0 flex-col gap-3">
							<h3 class="font-display text-lg font-bold">{m.admin_network()}</h3>
							{@render adTable(report.ads.network, true)}
						</div>
					{/if}
					{#if report.ads.placement}
						<div class="panel panel-pad flex min-w-0 flex-col gap-3">
							<h3 class="font-display text-lg font-bold">{m.admin_this_game()}</h3>
							{@render adTable(report.ads.placement, false)}
						</div>
					{/if}
				</div>
			{/if}
		</section>
	{/if}
</main>
