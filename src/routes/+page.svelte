<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { continueMode } from '#lib/game/career/profile.js';
	import { modeById } from '#lib/modes/registry.js';
	import { rankLabel } from '#lib/game/career/rankText.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import type { LeaderId } from '#lib/theme/leaders.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import ClipPreloadLine from '#lib/components/ClipPreloadLine.svelte';
	import CloudSaveHint from '#lib/components/CloudSaveHint.svelte';
	import DailyPanel from '#lib/components/DailyPanel.svelte';
	import InstallPwaHint from '#lib/components/InstallPwaHint.svelte';
	import ModeSelect from '#lib/components/ModeSelect.svelte';
	import SquadSheet from '#lib/components/SquadSheet.svelte';
	import UpdateScreen from '#lib/components/UpdateScreen.svelte';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconNewspaper from '~icons/lucide/newspaper';
	import IconSettings from '~icons/lucide/settings';
	import IconShoppingBag from '~icons/lucide/shopping-bag';
	import IconUsers from '~icons/lucide/users';

	let leader: LeaderId | null = $state(null);
	let squadOpen = $state(false);

	// A squad link opened this page: show the join offer right away
	$effect(() => {
		if (squad().joinCode) squadOpen = true;
	});

	function closeSquad() {
		squadOpen = false;
		squad().dismissJoin();
	}

	const careerState = career();
	const account = telegram();

	const playerName = $derived(account.user?.firstName || m.avatar_title());
	const lastMode = $derived(continueMode(careerState.profile));
	const lastGame = $derived(lastMode ? modeById(lastMode) : null);
	const playerRank = $derived(
		m.career_title({ rank: rankLabel(careerState.rank), level: careerState.level })
	);
	const revives = $derived(
		careerState.profile.revives + (account.status === 'verified' ? account.wallet.revives : 0)
	);
</script>

<main class="page-shell page-shell-wide home">
	<div class="home-grid">
		<div class="home-rail">
			<!-- Player and the way back into the last game: the top of the rail on desktop, first on phones -->
			<section class="home-hero panel" aria-label={m.avatar_title()}>
				<a href={resolve('/profile')} class="home-player">
					<span class="home-avatar">
						<Avatar size={42} />
					</span>
					<div class="min-w-0 flex-1">
						<h1 class="truncate font-display text-xl leading-tight font-bold">{playerName}</h1>
						<p class="truncate text-xs font-semibold opacity-75">{playerRank}</p>
					</div>
					<IconChevronRight class="size-5 shrink-0 opacity-70 rtl:rotate-180" aria-hidden="true" />
				</a>

				<div class="home-stats">
					<span class="stat-chip" aria-label={m.career_coins({ count: careerState.profile.coins })}>
						<IconNewspaper class="size-3.5" aria-hidden="true" />
						<span class="tabular-nums">{careerState.profile.coins}</span>
					</span>
					<span class="stat-chip" aria-label={m.career_revives({ count: revives })}>
						<IconHeartPulse class="size-3.5 text-tie-red" aria-hidden="true" />
						<span class="tabular-nums">{revives}</span>
					</span>
				</div>

				{#if lastGame && lastGame.status === 'playable'}
					{@const Icon = lastGame.icon}
					<a
						href={lastGame.href}
						class="btn-chunky home-continue w-full bg-explosion-yellow px-4 py-2.5 text-base font-bold"
					>
						<Icon class="continue-nudge size-5 shrink-0" aria-hidden="true" />
						<span class="min-w-0 flex-1 text-start leading-tight">
							{m.home_continue({ game: lastGame.name() })}
						</span>
						<IconChevronRight class="size-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
					</a>
				{/if}

				<ClipPreloadLine class="w-full" />

				<div class="home-quick">
					<a
						href={resolve('/shop')}
						class="btn-chunky home-quick-btn rounded-full bg-sand px-3 py-1 text-sm font-bold"
					>
						<IconShoppingBag class="size-4" aria-hidden="true" />
						{m.career_shop()}
					</a>
					<button
						type="button"
						class="btn-chunky home-quick-btn rounded-full bg-sand px-3 py-1 text-sm font-bold"
						onclick={() => (squadOpen = true)}
					>
						<IconUsers class="size-4" aria-hidden="true" />
						{m.squad_title()}
					</button>
					<a
						href={resolve('/settings')}
						class="btn-chunky home-quick-btn rounded-full bg-sand px-3 py-1 text-sm font-bold"
					>
						<IconSettings class="size-4" aria-hidden="true" />
						{m.settings_title()}
					</a>
				</div>
			</section>

			<div class="home-daily">
				<DailyPanel />
			</div>

			<div class="home-extras">
				<CloudSaveHint />
				{#if !account.inTelegram}
					<InstallPwaHint />
				{/if}
			</div>
		</div>

		<section id="games" class="home-games" aria-labelledby="choose-mode">
			<header class="home-games-head">
				<p class="page-kicker">{m.nav_games()}</p>
				<h2 id="choose-mode" class="section-title flex items-center gap-2">
					<span class="hazard-dot" aria-hidden="true"></span>
					{m.home_choose_mode()}
				</h2>
			</header>
			<ModeSelect bind:leader />
		</section>
	</div>

	{#if !account.inTelegram}
		<UpdateScreen />
	{/if}
	<SquadSheet open={squadOpen} onclose={closeSquad} />
</main>

<style>
	.home-grid {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 1rem;
	}

	/* On phones the rail's cards join the page column in order: hero, daily, notices, games */
	.home-rail {
		display: contents;
	}

	.home-hero {
		order: 1;
	}

	.home-daily {
		order: 2;
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.9rem;
	}

	.home-extras {
		order: 3;
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.75rem;
	}

	.home-games {
		order: 4;
	}

	@media (min-width: 64rem) {
		.home-grid {
			display: grid;
			grid-template-columns: minmax(0, 1fr) clamp(15rem, 22vw, 19rem);
			align-items: start;
			gap: var(--shell-gap);
		}

		.home-rail {
			display: flex;
			min-width: 0;
			flex-direction: column;
			gap: 1rem;
			grid-column: 2;
			grid-row: 1;
		}

		.home-hero,
		.home-daily,
		.home-extras,
		.home-games {
			order: initial;
		}

		.home-games {
			grid-column: 1;
			grid-row: 1;
		}
	}

	.home-hero {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.95rem;
	}

	.home-player {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.75rem;
		margin: -0.35rem;
		border-radius: 12px;
		padding: 0.35rem;
		color: inherit;
		text-decoration: none;
		transition: background-color 150ms ease;
	}

	.home-player:hover {
		background: var(--panel-muted);
	}

	.home-player:focus-visible {
		outline: 3px dashed var(--color-tie-red);
		outline-offset: 2px;
	}

	.home-player h1,
	.home-player p {
		margin: 0;
	}

	.home-avatar {
		display: grid;
		flex: none;
		place-items: center;
		border: 2px solid var(--panel-border);
		border-radius: 12px;
		background: color-mix(in oklab, var(--color-flag-blue) 24%, var(--color-paper));
		padding: 2px;
		rotate: -2deg;
	}

	.home-stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.home-continue {
		min-height: 2.75rem;
	}

	.home-quick {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		border-block-start: 2px dashed color-mix(in oklab, var(--color-ink) 22%, transparent);
		padding-block-start: 0.7rem;
	}

	.home-quick-btn {
		flex: 1 1 auto;
		min-height: 2.25rem;
		min-width: 0;
	}

	.home-games {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.9rem;
		container-type: inline-size;
	}

	.home-games-head {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		border-block-end: 2px dashed color-mix(in oklab, var(--color-ink) 24%, transparent);
		padding-block-end: 0.65rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.home-player {
			transition: none;
		}
	}
</style>
