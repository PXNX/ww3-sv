<!--
	The service record: the career's numbers and the local play statistics merged into one page.
	The career knows runs, streaks and per-mode bests; the play stats know time and sessions per
	mode. Together they answer what the profile's two little boxes could not: what is played most,
	how long a session lasts, which modes were never touched. Everything stays on this device.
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
	import IconArrowLeft from '~icons/lucide/arrow-left';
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

<main
	class="mx-auto flex max-w-3xl flex-col gap-6 px-4 pt-[calc(1rem+var(--top-inset))] pb-[calc(3rem+env(safe-area-inset-bottom))]"
>
	<div class="flex items-center justify-between gap-2 pr-(--top-right-inset) pl-(--top-left-inset)">
		<a href={resolve('/profile')} class="btn-chunky px-3 py-1 text-sm">
			<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
			{m.profile_title()}
		</a>
	</div>

	<h1
		class="inline-block self-start rounded-[16px_8px_14px_10px] border-3 border-ink bg-banner-slate px-4 py-2 text-3xl font-bold text-paper shadow-[4px_4px_0_var(--color-ink)]"
	>
		{m.profile_stats()}
	</h1>

	<section class="sticker flex flex-col gap-3 p-4" style:--tilt="-0.3deg">
		<h2 class="flex items-center gap-2 font-display text-xl font-bold">
			<IconChartColumn class="size-5 text-flag-blue" aria-hidden="true" />
			{m.stats_glance()}
		</h2>
		<p class="-mt-2 text-sm leading-snug opacity-70">{m.stats_subtitle()}</p>

		<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
			<!-- Total play time -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconClock class="size-5 opacity-70" aria-hidden="true" />
				<div class="font-display text-2xl leading-none font-bold tabular-nums">
					{formatDuration(totalPlayMs)}
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.telemetry_total_play()}</div>
				<div class="text-xs tabular-nums opacity-60">
					{m.telemetry_sessions()}: {totalSessions}
				</div>
			</div>
			<!-- Favourite mode -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconStar class="size-5 opacity-70" aria-hidden="true" />
				<div
					class="font-display text-lg leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto"
				>
					{favourite ? favourite.name : '–'}
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.stats_favourite()}</div>
				<div class="text-xs tabular-nums opacity-60">
					{#if favourite}
						{m.stats_share({ percent: share(favourite) })}
					{:else}
						{m.telemetry_no_play()}
					{/if}
				</div>
			</div>
			<!-- Average session -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconRepeat class="size-5 opacity-70" aria-hidden="true" />
				<div class="font-display text-2xl leading-none font-bold tabular-nums">
					{formatDuration(averageSessionMs)}
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.stats_avg_session()}</div>
			</div>
			<!-- Runs -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconGamepad class="size-5 opacity-70" aria-hidden="true" />
				<div class="font-display text-2xl leading-none font-bold tabular-nums">
					{careerState.profile.runs}
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.profile_runs()}</div>
			</div>
			<!-- Streak -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconFlame class="size-5 opacity-70" aria-hidden="true" />
				<div class="font-display text-2xl leading-none font-bold tabular-nums">
					{careerState.profile.streak}
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.profile_streak()}</div>
				<div class="text-xs tabular-nums opacity-60">
					{m.stats_streak_best({ best: careerState.profile.bestStreak })}
				</div>
			</div>
			<!-- Coverage -->
			<div class="rounded-[10px_5px_9px_6px] border-2 border-ink bg-sand/60 p-2">
				<IconTrophy class="size-5 opacity-70" aria-hidden="true" />
				<div class="font-display text-2xl leading-none font-bold tabular-nums">
					{tried}
					<span class="text-base opacity-60">/ {MODES.length}</span>
				</div>
				<div class="text-xs font-bold uppercase opacity-70">{m.stats_modes_tried()}</div>
			</div>
		</div>
	</section>

	<section class="sticker flex flex-col gap-3 p-4" style:--tilt="0.35deg">
		<h2 class="font-display text-xl font-bold">{m.stats_every_mode()}</h2>

		{#if empty}
			<p
				class="rounded-xl border-3 border-dashed border-ink/40 bg-paper/60 p-6 text-center text-sm"
			>
				{m.stats_empty()}
			</p>
		{:else if rows.length === 0}
			<p class="text-sm opacity-70">{m.telemetry_no_play()}</p>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each rows as row, index (row.id)}
					<li class="rounded-[12px_6px_10px_8px] border-2 border-ink bg-paper p-3">
						<div class="flex items-baseline justify-between gap-2">
							<span class="flex min-w-0 items-baseline gap-2">
								<span class="shrink-0 font-display text-xs font-bold tabular-nums opacity-50"
									>{index + 1}.</span
								>
								<span class="truncate font-bold">{row.name}</span>
							</span>
							<span class="shrink-0 font-display text-sm font-bold tabular-nums">
								{formatDuration(row.playMs)}
							</span>
						</div>
						<div
							class="mt-1.5 h-2 overflow-hidden rounded-full border-2 border-ink bg-sand"
							aria-hidden="true"
						>
							<div class="h-full bg-khaki" style:width="{share(row)}%"></div>
						</div>
						<div class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-75">
							<span class="tabular-nums">{m.telemetry_sessions()}: {row.sessions}</span>
							{#if row.plays > 0}
								<span class="tabular-nums">{m.profile_runs()}: {row.plays}</span>
							{/if}
							{#if row.best !== null}
								<span class="tabular-nums">{m.game_best()}: {row.best}</span>
							{/if}
							{#if row.lastAt > 0}
								<span>{m.stats_last_played()}: {stamp(row.lastAt)}</span>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
