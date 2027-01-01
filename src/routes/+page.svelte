<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { APP_NAME } from '#lib/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { continueMode } from '#lib/game/career/profile.js';
	import { modeById } from '#lib/modes/registry.js';
	import { rankLabel } from '#lib/game/career/rankText.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { squad } from '#lib/stores/squad.svelte.js';
	import type { LeaderId } from '#lib/theme/leaders.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import CameoLineup from '#lib/components/CameoLineup.svelte';
	import ClipPreloadLine from '#lib/components/ClipPreloadLine.svelte';
	import CloudSaveHint from '#lib/components/CloudSaveHint.svelte';
	import DailyPanel from '#lib/components/DailyPanel.svelte';
	import InstallPwaHint from '#lib/components/InstallPwaHint.svelte';
	import ModeSelect from '#lib/components/ModeSelect.svelte';
	import SquadSheet from '#lib/components/SquadSheet.svelte';
	import UpdateScreen from '#lib/components/UpdateScreen.svelte';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconSettings from '~icons/lucide/settings';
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

	// The badge under the title: who is playing, how far they got, and the way into the profile
	const playerName = $derived(account.user?.firstName || m.avatar_title());
	const lastMode = $derived(continueMode(careerState.profile));
	const lastGame = $derived(lastMode ? modeById(lastMode) : null);
	const playerRank = $derived(
		m.career_title({ rank: rankLabel(careerState.rank), level: careerState.level })
	);
</script>

<main class="home">
	<!-- Everything about the player and the day: one pane on a sideways screen -->
	<div class="home-side">
		<ClipPreloadLine class="mx-auto w-full max-w-xs" />

		<header class="home-heading">
			<h1
				class="home-title game-banner pop-in ink-stamp inline-block rotate-1 border-3 border-ink bg-banner-slate px-4 pt-2 pb-1 text-4xl leading-none font-bold text-paper shadow-[4px_4px_0_var(--color-ink)] sm:text-5xl"
			>
				{APP_NAME}
			</h1>

			<!-- Straight under the title: who is playing and how far they got, one tap into the profile -->
			<a
				href={resolve('/profile')}
				class="sticker sticker-interactive flex max-w-full items-center gap-3 bg-paper p-2 ps-2 pe-3"
				style:--tilt="-0.8deg"
			>
				<span
					class="shrink-0 -rotate-3 rounded-[10px_5px_9px_6px] border-3 border-ink bg-flag-blue/25 p-0.5"
				>
					<Avatar size={40} />
				</span>
				<span class="min-w-0 text-start">
					<span class="block max-w-52 truncate font-display text-lg leading-tight font-bold">
						{playerName}
					</span>
					<span class="block max-w-52 truncate text-xs font-semibold opacity-75">
						{playerRank}
					</span>
					<span class="sr-only">{m.profile_link()}</span>
				</span>
				<IconChevronRight class="size-5 shrink-0 opacity-70 rtl:rotate-180" aria-hidden="true" />
			</a>
		</header>

		{#if lastGame && lastGame.status === 'playable'}
			{@const Icon = lastGame.icon}
			<a
				href={lastGame.href}
				class="btn-chunky sticker-interactive flex w-full items-center justify-center gap-2 bg-explosion-yellow px-4 py-3 text-base font-bold"
			>
				<Icon class="size-5 shrink-0" aria-hidden="true" />
				<span>{m.home_continue({ game: lastGame.name() })}</span>
				<IconChevronRight class="size-5 rtl:rotate-180" aria-hidden="true" />
			</a>
		{/if}

		<CloudSaveHint />

		<DailyPanel />

		<footer class="home-footer">
			<a href={resolve('/shop')} class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
				>{m.career_shop()}</a
			>

			<button
				type="button"
				class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
				aria-haspopup="dialog"
				aria-expanded={squadOpen}
				onclick={() => (squadOpen = true)}
			>
				<IconUsers class="size-4" aria-hidden="true" />
				{m.squad_title()}
			</button>

			<a
				href={resolve('/settings')}
				class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
				aria-label={m.settings_title()}
			>
				<IconSettings class="size-4" aria-hidden="true" />
				{m.settings_title()}
			</a>
		</footer>

		<!-- Telegram installs and updates the Mini App itself -->
		{#if !account.inTelegram}
			<div class="relative z-50 mx-auto w-full pt-2">
				<InstallPwaHint />
				<UpdateScreen />
			</div>
		{/if}
	</div>

	<!-- The roster: it gets the full height of a sideways screen -->
	<section class="home-games" aria-labelledby="choose-mode">
		<h2 id="choose-mode" class="flex items-center gap-2 font-display text-2xl font-bold">
			<span class="hazard-dot" aria-hidden="true"></span>
			{m.home_choose_mode()}
		</h2>
		<!-- Tapping a leader narrows the list to their games; the highlight is the only marker -->
		<div class="sticker w-full bg-sand p-0" style:--tilt="-1deg">
			<CameoLineup bind:selected={leader} />
		</div>
		<ModeSelect bind:leader />
	</section>

	<SquadSheet open={squadOpen} onclose={closeSquad} />
</main>

<style>
	/* Stacked on a portrait screen: the original single column */
	.home {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		max-width: 64rem;
		margin-inline: auto;
		padding: calc(1rem + var(--top-inset)) 1rem calc(3rem + env(safe-area-inset-bottom));
	}

	.home-side {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 2rem;
	}

	.home-heading {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		text-align: center;
	}

	.home-title {
		border-radius: 16px 8px 14px 10px;
	}

	.home-footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		text-align: center;
		font-size: 0.875rem;
	}

	.home-games {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 1rem;
	}

	/*
	 * Sideways phones and tablets: two panes that each scroll on their own. The player and the day
	 * sit in the left rail, the game roster gets the rest of the width and the full height.
	 */
	@media (orientation: landscape) and (max-height: 620px) {
		.home {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(220px, 260px);
			gap: 0;
			max-width: none;
			height: 100dvh;
			padding: 0;
			overflow: hidden;
		}

		/* The roster leads; the player and the day keep the right rail */
		.home-games {
			order: 0;
			overflow-y: auto;
			padding: calc(0.5rem + var(--top-inset)) 0.75rem calc(0.75rem + env(safe-area-inset-bottom));
		}

		.home-side {
			order: 1;
			gap: 0.75rem;
			overflow-y: auto;
			padding: calc(0.5rem + var(--top-inset)) 0.6rem calc(0.75rem + env(safe-area-inset-bottom));
			border-inline-start: 3px solid var(--color-ink);
			background: color-mix(in srgb, var(--color-sand) 40%, transparent);
		}

		.home-heading {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			justify-content: center;
			gap: 0.5rem;
			text-align: start;
		}

		.home-title {
			padding: 0.4rem 0.8rem 0.25rem;
			font-size: 1.9rem;
		}

		/* The roster heading stays in view while the list scrolls */
		.home-games > h2 {
			position: sticky;
			top: 0;
			z-index: 4;
			padding-block: 0.25rem;
			background: var(--color-sand);
		}

		/* The leader filter becomes one scrollable row instead of a tall grid */
		.home-games :global(.sticker > ul) {
			display: flex;
			gap: 0.4rem;
			overflow-x: auto;
			padding: 0.4rem;
		}

		.home-games :global(.sticker > ul > li) {
			width: 2.75rem;
			flex: none;
		}

		/* Two cards a row in the narrower pane, a little shorter than on the full page */
		.home-games :global(ul.grid) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.75rem;
		}

		.home-games :global(ul.grid > li > a),
		.home-games :global(ul.grid > li > div) {
			min-height: 8rem;
		}

		/* A smaller badge on each card, so two full rows fit a short pane */
		.home-games :global(ul.grid .tile-icon) {
			padding: 0.5rem;
		}

		.home-games :global(ul.grid .tile-icon svg) {
			width: 2rem;
			height: 2rem;
		}

		/* Tighter style groups: the hint is nice once, not on every scroll */
		.home-games :global(section) {
			gap: 0.5rem;
		}

		.home-games :global(section > div > p) {
			display: none;
		}

		.home-games :global(section h3) {
			font-size: 1.1rem;
		}
	}
</style>
