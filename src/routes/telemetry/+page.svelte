<!--
	Local-only diagnostics. The event log lives in this browser; the dashboard reads the very same
	service the app writes to, and offers export and delete. Nothing here talks to a server.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import {
		telemetry,
		type TelemetryEvent,
		type TelemetryInsights
	} from '#lib/services/telemetry.js';
	import { playStats, type ModePlayStat } from '#lib/services/playStats.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconClipboard from '~icons/lucide/clipboard-copy';
	import IconClock from '~icons/lucide/clock';
	import IconEraser from '~icons/lucide/eraser';
	import IconLoaderCircle from '~icons/lucide/loader-circle';
	import IconRadar from '~icons/lucide/radar';

	let events = $state<TelemetryEvent[]>([]);
	let insights = $state<TelemetryInsights | null>(null);
	let counts = $state<{ name: string; count: number }[]>([]);
	let modes = $state<ModePlayStat[]>([]);
	let totalPlayMs = $state(0);
	let session = $state('');
	let startedAt = $state(0);
	let notice = $state('');
	let ready = $state(false);

	function refresh() {
		events = telemetry.events();
		counts = telemetry.counts();
		insights = telemetry.insights();
		modes = playStats.modes();
		totalPlayMs = playStats.totalMs();
		session = telemetry.session();
		const first = events.at(-1);
		startedAt = first?.at ?? Date.now();
		ready = true;
	}

	function formatDuration(ms: number): string {
		const totalSec = Math.floor(ms / 1000);
		const h = Math.floor(totalSec / 3600);
		const min = Math.floor((totalSec % 3600) / 60);
		const sec = totalSec % 60;
		if (h > 0) return `${h}h ${min}m`;
		if (min > 0) return `${min}m ${sec}s`;
		return `${sec}s`;
	}

	// One formatter for the whole list instead of one per row and render
	const stampFormat = new Intl.DateTimeFormat(getLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short'
	});
	function stamp(at: number) {
		return stampFormat.format(at);
	}

	const peak = $derived(Math.max(0, ...(insights?.hours ?? [])));

	function propsOf(event: TelemetryEvent) {
		return Object.entries(event.props)
			.map(([key, value]) => `${key}: ${value}`)
			.join(' · ');
	}

	onMount(() => {
		telemetry.track('telemetry_view');
		refresh();
		// Nothing else writes the log while this page is open (other tabs keep their own copy in
		// memory), so refreshing on focus is enough; a 2 s poll re-rendered up to 500 rows for nothing
		const onFocus = () => refresh();
		window.addEventListener('focus', onFocus);
		return () => window.removeEventListener('focus', onFocus);
	});

	async function copy() {
		telemetry.track('telemetry_export');
		refresh();
		try {
			await navigator.clipboard.writeText(telemetry.exportJson());
			notice = m.telemetry_copied();
		} catch {
			notice = m.telemetry_copy_failed();
		}
	}

	function clear() {
		if (!window.confirm(m.telemetry_clear_confirm())) return;
		telemetry.track('telemetry_clear');
		telemetry.clear();
		playStats.clear();
		refresh();
	}
</script>

<svelte:head>
	<title>{m.telemetry_title()} | {APP_NAME}</title>
</svelte:head>

<main class="page-shell page-shell-wide">
	<PageHeader title={m.telemetry_title()} description={m.telemetry_subtitle()}>
		{#snippet actions()}
			{#if ready && session}
				<span class="stat-chip max-w-full">
					<IconRadar class="size-4 shrink-0" aria-hidden="true" />
					<span class="min-w-0 max-w-[16rem] truncate font-mono text-xs" dir="ltr" title={session}
						>{session}</span
					>
				</span>
			{/if}
		{/snippet}
	</PageHeader>

	{#if !ready}
		<section class="panel panel-pad flex items-center justify-center gap-3" role="status">
			<IconLoaderCircle class="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
			<span class="text-sm font-bold">{m.admin_loading()}</span>
		</section>
	{:else}
		<section class="panel-muted flex flex-wrap items-center gap-x-4 gap-y-2 p-3 text-xs">
			<p class="flex min-w-0 items-center gap-2">
				<IconRadar class="size-4 shrink-0" aria-hidden="true" />
				<span class="font-bold uppercase tracking-wide opacity-80">{m.telemetry_session()}</span>
				<code class="min-w-0 truncate font-mono" dir="ltr" title={session}>{session}</code>
			</p>
			<p class="inline-flex items-center gap-1.5 opacity-80">
				<IconClock class="size-4 shrink-0" aria-hidden="true" />
				{m.telemetry_since({ time: stamp(startedAt) })}
			</p>
			<p class="basis-full leading-snug opacity-75">{m.telemetry_note()}</p>
		</section>

		<dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="panel-flat flex min-w-0 flex-col gap-1 p-3 shadow-[var(--shadow-hard-small)]">
				<dt class="text-[11px] leading-tight font-bold uppercase tracking-wide opacity-75">
					{m.telemetry_events()}
				</dt>
				<dd
					class="font-display text-2xl leading-none font-bold tabular-nums break-words sm:text-3xl"
				>
					{insights?.events ?? events.length}
				</dd>
			</div>
			<div class="panel-flat flex min-w-0 flex-col gap-1 p-3 shadow-[var(--shadow-hard-small)]">
				<dt class="text-[11px] leading-tight font-bold uppercase tracking-wide opacity-75">
					{m.telemetry_sessions()}
				</dt>
				<dd
					class="font-display text-2xl leading-none font-bold tabular-nums break-words sm:text-3xl"
				>
					{insights?.sessions ?? 0}
				</dd>
			</div>
			<div class="panel-flat flex min-w-0 flex-col gap-1 p-3 shadow-[var(--shadow-hard-small)]">
				<dt class="text-[11px] leading-tight font-bold uppercase tracking-wide opacity-75">
					{m.telemetry_active_days()}
				</dt>
				<dd
					class="font-display text-2xl leading-none font-bold tabular-nums break-words sm:text-3xl"
				>
					{insights?.activeDays ?? 0}
				</dd>
			</div>
			<div class="panel-flat flex min-w-0 flex-col gap-1 p-3 shadow-[var(--shadow-hard-small)]">
				<dt class="text-[11px] leading-tight font-bold uppercase tracking-wide opacity-75">
					{m.telemetry_events_per_session()}
				</dt>
				<dd
					class="font-display text-2xl leading-none font-bold tabular-nums break-words sm:text-3xl"
				>
					{insights?.avgEventsPerSession ?? 0}
				</dd>
			</div>
		</dl>

		<div class="grid gap-4 lg:grid-cols-2">
			<section class="panel panel-pad flex min-w-0 flex-col gap-3">
				<div class="section-heading">
					<h2 class="section-title">{m.telemetry_hours()}</h2>
					<span class="section-hint">{m.telemetry_events()}: {insights?.events ?? 0}</span>
				</div>
				<div
					class="flex h-32 items-end gap-0.5 border-b-2 border-ink/40"
					role="img"
					aria-label={`${m.telemetry_hours()}, ${m.telemetry_events()}: ${insights?.events ?? 0}`}
				>
					{#each insights?.hours ?? [] as count, hour (hour)}
						<div
							class="group relative flex h-full min-w-0 flex-1 items-end"
							title={`${String(hour).padStart(2, '0')}:00 · ${count}`}
						>
							<div
								class="w-full rounded-t-[4px] bg-banner-slate transition-colors group-hover:bg-ink dark:bg-flag-blue"
								style:height="{peak > 0 && count > 0 ? Math.max(3, (count / peak) * 100) : 0}%"
							></div>
						</div>
					{/each}
				</div>
				<div
					class="flex justify-between text-[11px] font-bold tabular-nums opacity-75"
					aria-hidden="true"
				>
					<span dir="ltr">0</span><span dir="ltr">6</span><span dir="ltr">12</span><span dir="ltr"
						>18</span
					><span dir="ltr">23</span>
				</div>
				{#if insights?.hours?.length}
					<ul class="sr-only" aria-label={m.telemetry_hours()}>
						{#each insights?.hours ?? [] as count, hour (hour)}
							<li>{String(hour).padStart(2, '0')}:00 · {count}</li>
						{/each}
					</ul>
				{/if}
			</section>

			<section class="panel panel-pad flex min-w-0 flex-col gap-3">
				<div class="section-heading">
					<h2 class="section-title">{m.telemetry_play_stats()}</h2>
					<span class="stat-chip max-w-full">
						{m.telemetry_total_play()}: {formatDuration(totalPlayMs)}
					</span>
				</div>
				{#if modes.length === 0}
					<p class="panel-muted px-4 py-6 text-center text-sm opacity-80" role="status">
						{m.telemetry_no_play()}
					</p>
				{:else}
					<div class="min-w-0 overflow-x-auto">
						<table class="w-full text-xs tabular-nums sm:text-sm">
							<caption class="sr-only">{m.telemetry_play_stats()}</caption>
							<thead>
								<tr class="border-b-2 border-ink/30 text-start">
									<th scope="col" class="py-2 pe-2 text-start font-bold">{m.telemetry_mode()}</th>
									<th scope="col" class="py-2 pe-2 text-start font-bold"
										>{m.telemetry_play_time()}</th
									>
									<th scope="col" class="py-2 pe-2 text-start font-bold"
										>{m.telemetry_sessions()}</th
									>
									<th scope="col" class="py-2 text-start font-bold">{m.telemetry_last_played()}</th>
								</tr>
							</thead>
							<tbody>
								{#each modes as mode (mode.mode)}
									<tr class="border-b border-ink/15">
										<th
											scope="row"
											class="py-2 pe-2 font-mono text-xs text-start font-normal break-words"
											>{mode.mode}</th
										>
										<td class="py-2 pe-2 font-bold whitespace-nowrap">
											{formatDuration(mode.totalMs)}
										</td>
										<td class="py-2 pe-2 tabular-nums whitespace-nowrap">{mode.sessions}</td>
										<td class="py-2 text-xs tabular-nums opacity-75 whitespace-nowrap"
											>{stamp(mode.lastAt)}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</section>
		</div>

		<div class="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
			<section class="panel panel-pad flex min-w-0 flex-col gap-3">
				<div class="section-heading">
					<h2 class="section-title">{m.telemetry_summary()}</h2>
					<span class="section-hint">{m.telemetry_events()}: {events.length}</span>
				</div>

				{#if counts.length === 0}
					<p class="panel-muted px-4 py-6 text-center text-sm opacity-80" role="status">
						{m.telemetry_empty()}
					</p>
				{:else}
					<ul class="flex flex-wrap gap-2">
						{#each counts as { name, count } (name)}
							<li
								class="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border-2 border-ink bg-explosion-yellow/30 px-2.5 py-1 text-sm font-bold"
							>
								<code class="truncate font-mono text-xs">{name}</code>
								<span
									class="shrink-0 rounded-full border-2 border-ink bg-mustard px-1.5 text-xs tabular-nums"
									dir="ltr">{count}</span
								>
							</li>
						{/each}
					</ul>
				{/if}

				{#if insights && insights.modes.length > 0}
					<div class="border-t-2 border-dashed border-ink/20 pt-3">
						<div class="min-w-0 overflow-x-auto">
							<table class="w-full text-xs tabular-nums sm:text-sm">
								<caption class="sr-only">{m.telemetry_summary()}</caption>
								<thead>
									<tr class="border-b-2 border-ink/30 text-start">
										<th scope="col" class="py-2 pe-2 text-start font-bold">{m.telemetry_mode()}</th>
										<th scope="col" class="py-2 pe-2 text-start font-bold"
											>{m.telemetry_mode_opens()}</th
										>
										<th scope="col" class="py-2 pe-2 text-start font-bold"
											>{m.telemetry_mode_ends()}</th
										>
										<th scope="col" class="py-2 text-start font-bold">{m.telemetry_mode_best()}</th>
									</tr>
								</thead>
								<tbody>
									{#each insights.modes as mode (mode.mode)}
										<tr class="border-b border-ink/15">
											<th
												scope="row"
												class="py-2 pe-2 font-mono text-xs text-start font-normal break-words"
												>{mode.mode}</th
											>
											<td class="py-2 pe-2 tabular-nums whitespace-nowrap">{mode.opens}</td>
											<td class="py-2 pe-2 tabular-nums whitespace-nowrap">{mode.ends}</td>
											<td class="py-2 font-bold tabular-nums whitespace-nowrap">{mode.bestScore}</td
											>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				{/if}
			</section>

			<section class="panel panel-pad flex min-w-0 flex-col gap-3">
				<div class="section-heading">
					<h2 class="section-title">{m.telemetry_recent()}</h2>
					<div class="flex flex-wrap items-center gap-2">
						<button
							type="button"
							class="btn-chunky min-h-9 bg-flag-blue px-3 py-1.5 text-sm"
							onclick={copy}
						>
							<IconClipboard class="size-4 shrink-0" aria-hidden="true" />
							{m.telemetry_export()}
						</button>
						<button
							type="button"
							class="btn-chunky min-h-9 bg-tie-red px-3 py-1.5 text-sm"
							onclick={clear}
						>
							<IconEraser class="size-4 shrink-0" aria-hidden="true" />
							{m.telemetry_clear()}
						</button>
					</div>
				</div>

				{#if notice}
					<p class="text-sm font-bold" role="status">{notice}</p>
				{/if}

				{#if events.length === 0}
					<p class="panel-muted px-4 py-8 text-center text-sm opacity-80" role="status">
						{m.telemetry_empty()}
					</p>
				{:else}
					<ul class="flex flex-col gap-2">
						{#each events as event (event.id)}
							<li
								class="panel-muted flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-2 text-sm"
							>
								<span class="font-mono text-xs tabular-nums opacity-75">{stamp(event.at)}</span>
								<code class="font-mono text-sm font-bold break-all">{event.name}</code>
								{#if propsOf(event)}
									<span class="min-w-0 font-mono text-xs break-all opacity-80"
										>{propsOf(event)}</span
									>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		</div>
	{/if}
</main>
