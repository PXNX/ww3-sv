<!--
	Local-only diagnostics. The event log lives in this browser; the dashboard reads the very same
	service the app writes to, and offers export and delete. Nothing here talks to a server.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import {
		telemetry,
		type TelemetryEvent,
		type TelemetryInsights
	} from '#lib/services/telemetry.js';
	import { playStats, type ModePlayStat } from '#lib/services/playStats.js';
	import GameShell from '#lib/components/GameShell.svelte';
	import IconClipboard from '~icons/lucide/clipboard-copy';
	import IconEraser from '~icons/lucide/eraser';
	import IconRadar from '~icons/lucide/radar';

	let events = $state<TelemetryEvent[]>([]);
	let insights = $state<TelemetryInsights | null>(null);
	let counts = $state<{ name: string; count: number }[]>([]);
	let modes = $state<ModePlayStat[]>([]);
	let totalPlayMs = $state(0);
	let session = $state('');
	let startedAt = $state(0);
	let notice = $state('');

	function refresh() {
		events = telemetry.events();
		counts = telemetry.counts();
		insights = telemetry.insights();
		modes = playStats.modes();
		totalPlayMs = playStats.totalMs();
		session = telemetry.session();
		const first = events.at(-1);
		startedAt = first?.at ?? Date.now();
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

<GameShell title={m.telemetry_title()}>
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-4 overflow-x-hidden pb-6">
		<section class="sticker bg-paper p-4" style:--tilt="-0.4deg">
			<div class="flex items-start gap-3">
				<span class="rounded-xl border-3 border-ink bg-flag-blue/25 p-2">
					<IconRadar class="size-7" aria-hidden="true" />
				</span>
				<div class="min-w-0">
					<h2 class="text-2xl leading-tight font-bold">{m.telemetry_title()}</h2>
					<p class="text-sm leading-snug opacity-80">{m.telemetry_subtitle()}</p>
				</div>
			</div>
			<div class="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
				<dl class="contents">
					<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
						<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_events()}</dt>
						<dd class="font-display text-2xl leading-none font-bold tabular-nums">
							{events.length}
						</dd>
					</div>
					<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
						<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_session()}</dt>
						<dd class="truncate font-mono text-xs leading-6" title={session}>{session}</dd>
					</div>
				</dl>
				<p
					class="col-span-2 rounded-lg border-2 border-ink bg-sand/60 p-2 text-xs font-bold sm:col-span-1"
				>
					{m.telemetry_since({ time: stamp(startedAt) })}
				</p>
			</div>
			<p class="mt-3 text-xs leading-snug opacity-60">{m.telemetry_note()}</p>
		</section>

		<!-- Overview: what the log adds up to, not every single event -->
		<section class="sticker bg-paper p-4" style:--tilt="-0.25deg">
			<h3 class="font-display text-xl font-bold">{m.telemetry_summary()}</h3>
			<div class="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
				<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
					<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_sessions()}</dt>
					<dd class="font-display text-2xl leading-none font-bold tabular-nums">
						{insights?.sessions ?? 0}
					</dd>
				</div>
				<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
					<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_active_days()}</dt>
					<dd class="font-display text-2xl leading-none font-bold tabular-nums">
						{insights?.activeDays ?? 0}
					</dd>
				</div>
				<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
					<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_events_per_session()}</dt>
					<dd class="font-display text-2xl leading-none font-bold tabular-nums">
						{insights?.avgEventsPerSession ?? 0}
					</dd>
				</div>
				<div class="rounded-lg border-2 border-ink bg-sand/60 p-2">
					<dt class="text-xs font-bold uppercase opacity-70">{m.telemetry_events()}</dt>
					<dd class="font-display text-2xl leading-none font-bold tabular-nums">
						{insights?.events ?? 0}
					</dd>
				</div>
			</div>

			<h4 class="mt-4 font-display text-lg font-bold">{m.telemetry_hours()}</h4>
			<div class="mt-1 flex h-16 items-end gap-0.5" aria-hidden="true">
				{#each insights?.hours ?? [] as count, hour (hour)}
					<div
						class="flex-1 rounded-t-sm bg-flag-blue/60"
						style:height="{peak > 0 ? Math.max(2, (count / peak) * 100) : 0}%"
					></div>
				{/each}
			</div>
			<div class="mt-0.5 flex justify-between text-[10px] font-bold tabular-nums opacity-60">
				<span>0</span><span>6</span><span>12</span><span>18</span><span>23</span>
			</div>

			{#if insights && insights.modes.length > 0}
				<div class="mt-3 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b-2 border-ink/30 text-start">
								<th class="py-2 pe-2 font-bold">{m.telemetry_mode()}</th>
								<th class="py-2 pe-2 font-bold">{m.telemetry_mode_opens()}</th>
								<th class="py-2 pe-2 font-bold">{m.telemetry_mode_ends()}</th>
								<th class="py-2 font-bold">{m.telemetry_mode_best()}</th>
							</tr>
						</thead>
						<tbody>
							{#each insights.modes as mode (mode.mode)}
								<tr class="border-b border-ink/15">
									<td class="py-2 pe-2 font-mono text-xs">{mode.mode}</td>
									<td class="py-2 pe-2 tabular-nums">{mode.opens}</td>
									<td class="py-2 pe-2 tabular-nums">{mode.ends}</td>
									<td class="py-2 font-bold tabular-nums">{mode.bestScore}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>

		<section class="sticker bg-paper p-4" style:--tilt="0.35deg">
			<div class="flex items-center justify-between gap-3">
				<h3 class="font-display text-xl font-bold">{m.telemetry_play_stats()}</h3>
				<span
					class="rounded-full border-2 border-ink bg-sand/70 px-3 py-1 text-sm font-bold tabular-nums"
				>
					{m.telemetry_total_play()}: {formatDuration(totalPlayMs)}
				</span>
			</div>
			{#if modes.length === 0}
				<p class="mt-3 text-sm opacity-70">{m.telemetry_no_play()}</p>
			{:else}
				<div class="mt-3 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b-2 border-ink/30 text-start">
								<th class="py-2 pe-2 font-bold">{m.telemetry_mode()}</th>
								<th class="py-2 pe-2 font-bold">{m.telemetry_play_time()}</th>
								<th class="py-2 pe-2 font-bold">{m.telemetry_sessions()}</th>
								<th class="py-2 font-bold">{m.telemetry_last_played()}</th>
							</tr>
						</thead>
						<tbody>
							{#each modes as mode (mode.mode)}
								<tr class="border-b border-ink/15">
									<td class="py-2 pe-2 font-mono text-xs">{mode.mode}</td>
									<td class="py-2 pe-2 font-bold tabular-nums">{formatDuration(mode.totalMs)}</td>
									<td class="py-2 pe-2 tabular-nums">{mode.sessions}</td>
									<td class="py-2 text-xs tabular-nums opacity-70">{stamp(mode.lastAt)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>

		{#if counts.length > 0}
			<section class="flex flex-col gap-2" aria-label={m.telemetry_summary()}>
				<h3 class="font-display text-xl font-bold">{m.telemetry_summary()}</h3>
				<div class="flex flex-wrap gap-2">
					{#each counts as { name, count } (name)}
						<span
							class="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-explosion-yellow/30 px-2.5 py-1 text-sm font-bold"
						>
							<code class="font-mono text-xs">{name}</code>
							<span class="rounded-full border-2 border-ink bg-mustard px-1.5 text-xs tabular-nums"
								>{count}</span
							>
						</span>
					{/each}
				</div>
			</section>
		{/if}

		<section class="flex flex-col gap-2">
			<h3 class="font-display text-xl font-bold">{m.telemetry_recent()}</h3>
			{#if events.length === 0}
				<p
					class="rounded-xl border-3 border-dashed border-ink/40 bg-paper/60 p-6 text-center text-sm"
				>
					{m.telemetry_empty()}
				</p>
			{:else}
				<ul class="flex flex-col gap-2">
					{#each events as event (event.id)}
						<li
							class="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm"
						>
							<span class="font-mono text-xs tabular-nums opacity-60">{stamp(event.at)}</span>
							<code class="font-mono text-sm font-bold">{event.name}</code>
							{#if propsOf(event)}
								<span class="min-w-0 font-mono text-xs break-all opacity-75">{propsOf(event)}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<div class="flex flex-wrap items-center gap-2">
			<button type="button" class="btn-chunky bg-flag-blue px-3 py-2 text-sm" onclick={copy}>
				<IconClipboard class="size-4" aria-hidden="true" />
				{m.telemetry_export()}
			</button>
			<button type="button" class="btn-chunky bg-tie-red px-3 py-2 text-sm" onclick={clear}>
				<IconEraser class="size-4" aria-hidden="true" />
				{m.telemetry_clear()}
			</button>
			{#if notice}
				<span class="text-sm font-bold" role="status">{notice}</span>
			{/if}
		</div>
	</div>
</GameShell>
