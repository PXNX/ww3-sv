<!--
	The service record: the career's numbers and the local play statistics merged into one
	dashboard. Summary cards cover play time, streaks and coverage; the mode list shows time,
	share, sessions, runs, bests and when each mode was last played. Everything stays on this device.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { MODES } from '#lib/modes/registry.js';
	import { playStats, type ModePlayStat } from '#lib/services/playStats.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconChartColumn from '~icons/lucide/chart-column';
	import IconClock from '~icons/lucide/clock';
	import IconFlame from '~icons/lucide/flame';
	import IconGamepad from '~icons/lucide/gamepad-2';
	import IconRepeat from '~icons/lucide/repeat';
	import IconStar from '~icons/lucide/star';
	import IconTrophy from '~icons/lucide/trophy';

	const careerState = career();

	/** The name of every mode, resolved by id: the registry keeps the name as a function */
	const modeNames = new Map<string, () => string>(
		MODES.map((mode) => [mode.id, mode.name] as const)
	);
	const modeName = (id: string) => modeNames.get(id)?.() ?? id;

	let playModes = $state<ModePlayStat[]>([]);
	onMount(() => {
		playModes = playStats.modes();
	});

	const totalPlayMs = $derived(playModes.reduce((sum, mode) => sum + mode.totalMs, 0));
	const totalSessions = $derived(playModes.reduce((sum, mode) => sum + mode.sessions, 0));
	const averageSessionMs = $derived(totalSessions > 0 ? totalPlayMs / totalSessions : 0);

	interface RecordRow {
		id: string;
		name: string;
		playMs: number;
		sessions: number;
		lastAt: number;
		/** Finished runs the career counted for this mode */
		plays: number;
		best: number | null;
	}

	/** Both sources as one row per mode: the play log for time, the career for bests and runs */
	const rows = $derived.by(() => {
		const byId = new Map<string, RecordRow>();
		for (const mode of playModes) {
			byId.set(mode.mode, {
				id: mode.mode,
				name: modeName(mode.mode),
				playMs: mode.totalMs,
				sessions: mode.sessions,
				lastAt: mode.lastAt,
				plays: 0,
				best: null
			});
		}
		for (const [id, progress] of Object.entries(careerState.profile.modes)) {
			if (!progress) continue;
			const row = byId.get(id) ?? {
				id,
				name: modeName(id),
				playMs: 0,
				sessions: 0,
				lastAt: 0,
				plays: 0,
				best: null
			};
			row.plays = progress.plays;
			row.best = progress.best > 0 ? progress.best : null;
			row.lastAt = Math.max(row.lastAt, progress.lastPlayed);
			byId.set(id, row);
		}
		return [...byId.values()].sort(
			(a, b) => b.playMs - a.playMs || b.plays - a.plays || b.lastAt - a.lastAt
		);
	});

	const favourite = $derived(rows.find((row) => row.playMs > 0) ?? null);
	const share = (row: RecordRow) =>
		totalPlayMs > 0 ? Math.round((row.playMs / totalPlayMs) * 100) : 0;
	const tried = $derived(rows.length);
	const empty = $derived(rows.length === 0 && careerState.profile.runs === 0);

	function formatDuration(ms: number): string {
		const totalSec = Math.floor(ms / 1000);
		const h = Math.floor(totalSec / 3600);
		const min = Math.floor((totalSec % 3600) / 60);
		if (h > 0) return `${h}h ${min}m`;
		if (min > 0) return `${min}m`;
		return `${totalSec}s`;
	}

	const dateFormat = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' });
	const stamp = (at: number) => dateFormat.format(at);
</script>

<svelte:head>
	<title>{m.profile_stats()} | {APP_NAME}</title>
</svelte:head>

<main class="page-shell">
	<PageHeader
		title={m.profile_stats()}
		eyebrow={m.profile_title()}
		description={m.stats_subtitle()}
		backHref={resolve('/profile')}
		backLabel={m.profile_title()}
	/>

	<section class="flex flex-col gap-4" aria-labelledby="stats-glance">
		<div class="section-heading">
			<h2 id="stats-glance" class="section-title flex items-center gap-2">
				<span
					class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink bg-explosion-yellow"
					aria-hidden="true"
				>
					<IconChartColumn class="size-5" />
				</span>
				{m.stats_glance()}
			</h2>
		</div>

		<dl class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconClock class="size-4 shrink-0" aria-hidden="true" />
					{m.telemetry_total_play()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span class="font-display text-2xl leading-none font-bold tabular-nums">
						{formatDuration(totalPlayMs)}
					</span>
					<span class="text-xs tabular-nums opacity-70">
						{m.telemetry_sessions()}: {totalSessions}
					</span>
				</dd>
			</div>

			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconStar class="size-4 shrink-0" aria-hidden="true" />
					{m.stats_favourite()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span
						class="font-display text-lg leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto"
					>
						{favourite ? favourite.name : '–'}
					</span>
					<span class="text-xs tabular-nums opacity-70">
						{#if favourite}
							{m.stats_share({ percent: share(favourite) })}
						{:else}
							{m.telemetry_no_play()}
						{/if}
					</span>
				</dd>
			</div>

			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconRepeat class="size-4 shrink-0" aria-hidden="true" />
					{m.stats_avg_session()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span class="font-display text-2xl leading-none font-bold tabular-nums">
						{formatDuration(averageSessionMs)}
					</span>
				</dd>
			</div>

			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconGamepad class="size-4 shrink-0" aria-hidden="true" />
					{m.profile_runs()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span class="font-display text-2xl leading-none font-bold tabular-nums">
						{careerState.profile.runs}
					</span>
				</dd>
			</div>

			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconFlame class="size-4 shrink-0" aria-hidden="true" />
					{m.profile_streak()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span class="font-display text-2xl leading-none font-bold tabular-nums">
						{careerState.profile.streak}
					</span>
					<span class="text-xs tabular-nums opacity-70">
						{m.stats_streak_best({ best: careerState.profile.bestStreak })}
					</span>
				</dd>
			</div>

			<div class="panel panel-pad flex flex-col gap-2">
				<dt class="flex items-center gap-2 text-xs font-bold tracking-wide uppercase opacity-75">
					<IconTrophy class="size-4 shrink-0" aria-hidden="true" />
					{m.stats_modes_tried()}
				</dt>
				<dd class="flex flex-col gap-1">
					<span class="font-display text-2xl leading-none font-bold tabular-nums">
						{tried}
						<span class="text-base opacity-60">/ {MODES.length}</span>
					</span>
				</dd>
			</div>
		</dl>
	</section>

	<section class="panel panel-pad flex flex-col gap-4" aria-labelledby="stats-modes">
		<div class="section-heading">
			<h2 id="stats-modes" class="section-title">{m.stats_every_mode()}</h2>
			<p class="section-hint tabular-nums">{m.stats_modes_tried()}: {tried} / {MODES.length}</p>
		</div>

		{#if empty}
			<div class="panel-muted flex flex-col items-center gap-3 p-6 text-center sm:p-8">
				<span
					class="grid size-12 place-items-center rounded-2xl border-2 border-ink bg-paper"
					aria-hidden="true"
				>
					<IconGamepad class="size-6 opacity-70" />
				</span>
				<p class="max-w-md text-sm leading-relaxed opacity-80">{m.stats_empty()}</p>
			</div>
		{:else if rows.length === 0}
			<p class="panel-muted p-4 text-sm opacity-75">{m.telemetry_no_play()}</p>
		{:else}
			<ul class="grid gap-3 lg:grid-cols-2" aria-label={m.stats_every_mode()}>
				{#each rows as row, index (row.id)}
					<li class="panel-muted flex flex-col gap-2.5 p-4">
						<div class="flex items-start justify-between gap-3">
							<span class="flex min-w-0 items-baseline gap-2">
								<span
									class="grid size-6 shrink-0 place-items-center rounded-md border-2 border-ink bg-paper font-display text-xs font-bold tabular-nums"
									aria-hidden="true">{index + 1}</span
								>
								<span
									class="min-w-0 font-display text-lg leading-tight font-bold [overflow-wrap:anywhere]"
								>
									{row.name}
								</span>
							</span>
							<span class="shrink-0 font-display text-base font-bold tabular-nums">
								{formatDuration(row.playMs)}
							</span>
						</div>

						<div class="flex flex-col gap-1">
							<div
								class="h-2.5 overflow-hidden rounded-full border-2 border-ink bg-sand"
								role="progressbar"
								aria-valuemin={0}
								aria-valuemax={100}
								aria-valuenow={share(row)}
								aria-label={row.name}
								aria-valuetext={m.stats_share({ percent: share(row) })}
							>
								<div
									class="h-full bg-banner-slate dark:bg-khaki"
									style:width="{share(row)}%"
									aria-hidden="true"
								></div>
							</div>
							<span class="text-xs tabular-nums opacity-70">
								{m.stats_share({ percent: share(row) })}
							</span>
						</div>

						<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-75">
							<span class="tabular-nums">{m.telemetry_sessions()}: {row.sessions}</span>
							{#if row.plays > 0}
								<span class="tabular-nums">{m.profile_runs()}: {row.plays}</span>
							{/if}
							{#if row.best !== null}
								<span class="tabular-nums">{m.game_best()}: {row.best}</span>
							{/if}
							{#if row.lastAt > 0}
								<span>
									{m.stats_last_played()}:
									<time datetime={new Date(row.lastAt).toISOString()}>{stamp(row.lastAt)}</time>
								</span>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
