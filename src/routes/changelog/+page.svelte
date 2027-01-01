<!--
	Public version history, the one place the release list opens: from the automatic "what's new"
	nudge on the start screen, the settings, the About page and link previews. Opening it counts as
	seeing the newest release, so the nudge comes back only with the next one.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { APP_NAME } from '#lib/config.js';
	import { dayAnchor, dayTitle, utcDay } from '#lib/changelog.js';
	import { markDaySeen } from '#lib/changelogSeen.js';
	import { days } from '#lib/releases.js';
	import ChangelogList from '#lib/components/ChangelogList.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';

	function dayLabel(date: string): string {
		return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			timeZone: 'UTC'
		});
	}

	function openDay(date: string) {
		const target = document.getElementById(dayAnchor(date));
		if (target instanceof HTMLDetailsElement) target.open = true;
	}

	onMount(() => {
		const newest = days[0];
		if (newest) markDaySeen(newest.date);

		function openFromHash() {
			const id = location.hash.slice(1);
			if (!id.startsWith('day-')) return;
			const target = document.getElementById(id);
			if (target instanceof HTMLDetailsElement) target.open = true;
		}

		openFromHash();
		window.addEventListener('hashchange', openFromHash);
		return () => window.removeEventListener('hashchange', openFromHash);
	});
</script>

<svelte:head>
	<title>{m.changelog_page_title()} | {APP_NAME}</title>
</svelte:head>

<main class="page-shell">
	<PageHeader
		eyebrow={m.changelog_title()}
		title={m.changelog_page_title()}
		description={m.changelog_intro()}
	/>

	<div
		class="grid gap-6 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] xl:gap-8"
	>
		<aside
			class="hidden min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto lg:pe-1"
		>
			{#if days[0]}
				<div class="panel-flat p-4">
					<p class="page-kicker">{m.changelog_title()}</p>
					<p class="mt-1.5 font-display text-lg leading-tight font-bold" lang="en" dir="ltr">
						{dayTitle(days[0])}
					</p>
					<p class="mt-1 text-xs font-bold opacity-60" lang="en" dir="ltr">
						{dayLabel(days[0].date)}
					</p>
				</div>
			{/if}

			<nav class="panel-flat overflow-hidden" aria-labelledby="changelog-index-heading">
				<div class="section-heading border-b-2 border-ink/10 px-4 py-3">
					<h2 id="changelog-index-heading" class="section-title text-base">
						{m.changelog_all()}
					</h2>
				</div>
				<ol class="flex flex-col divide-y-2 divide-ink/10">
					{#each days as day (day.date)}
						<li>
							<a
								href={`#${dayAnchor(day.date)}`}
								onclick={() => openDay(day.date)}
								class="flex flex-col gap-0.5 px-4 py-2.5 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
								lang="en"
								dir="ltr"
							>
								<span class="text-[0.68rem] font-bold tracking-wide uppercase opacity-60">
									{dayLabel(day.date)}
								</span>
								<span class="text-sm leading-snug font-semibold">{dayTitle(day)}</span>
							</a>
						</li>
					{/each}
				</ol>
			</nav>
		</aside>

		<div class="timeline min-w-0 max-w-4xl border-s-2 border-ink/15 ps-3 sm:ps-5">
			<ChangelogList {days} today={utcDay()} />
		</div>
	</div>
</main>

<style>
	.timeline :global(details) {
		scroll-margin-top: 6rem;
		border: var(--outline);
		border-radius: var(--panel-radius);
		background: var(--color-paper);
		padding: 1rem 1rem 1.1rem;
		box-shadow: var(--shadow-hard-small);
	}

	@media (min-width: 640px) {
		.timeline :global(details) {
			padding: 1.15rem 1.35rem 1.3rem;
		}
	}

	.timeline :global(details[open]) {
		box-shadow: var(--shadow-hard);
	}
</style>
