<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { APP_NAME } from '#lib/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { continueMode } from '#lib/game/career/profile.js';
	import { MODES, modeById } from '#lib/modes/registry.js';
	import { rankLabel } from '#lib/game/career/rankText.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import type { LeaderId } from '#lib/theme/leaders.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import CameoLineup from '#lib/components/CameoLineup.svelte';
	import ClipPreloadLine from '#lib/components/ClipPreloadLine.svelte';
	import CloudSaveHint from '#lib/components/CloudSaveHint.svelte';
	import DailyPanel from '#lib/components/DailyPanel.svelte';
	import InstallPwaHint from '#lib/components/InstallPwaHint.svelte';
	import ModeSelect from '#lib/components/ModeSelect.svelte';
	import UpdatePwaHint from '#lib/components/UpdatePwaHint.svelte';
	import IconChevronRight from '~icons/lucide/chevron-right';
	import IconSettings from '~icons/lucide/settings';

	let leader: LeaderId | null = $state(null);

	const careerState = career();
	const account = telegram();

	// The badge under the title: who is playing, how far they got, and the way into the profile
	const playerName = $derived(account.user?.firstName || m.avatar_title());
	const lastMode = $derived(continueMode(careerState.profile));
	const lastGame = $derived(lastMode ? modeById(lastMode) : null);
	const playerRank = $derived(
		m.career_title({ rank: rankLabel(careerState.rank), level: careerState.level })
	);

	const featured = $derived.by(() => {
		const playable = MODES.filter((mode) => mode.status === 'playable');
		const day = Math.floor(Date.now() / 86400000);
		return playable[day % playable.length] ?? null;
	});

	function playRandom() {
		const playable = MODES.filter((mode) => mode.status === 'playable');
		const pick = playable[Math.floor(Math.random() * playable.length)];
		if (pick) void goto(pick.href);
	}
</script>

<main
	class="mx-auto flex max-w-5xl flex-col gap-8 px-4 pt-[calc(1rem+var(--top-inset))] pb-[calc(3rem+env(safe-area-inset-bottom))]"
>
	<ClipPreloadLine class="mx-auto w-full max-w-xs" />

	<header class="flex flex-col items-center gap-3 text-center">
		<h1
			class="game-banner pop-in inline-block rotate-1 rounded-[16px_8px_14px_10px] border-3 border-ink bg-banner-slate px-4 pt-2 pb-1 text-4xl leading-none font-bold text-paper shadow-[4px_4px_0_var(--color-ink)] sm:text-5xl"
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

	<button
		type="button"
		class="btn-chunky sticker-interactive mx-auto flex items-center justify-center gap-2 bg-paper px-4 py-2 text-sm font-bold"
		onclick={playRandom}
	>
		<span>{m.home_random()}</span>
	</button>

	{#if featured && featured.status === 'playable'}
		{@const FIcon = featured.icon}
		<a
			href={featured.href}
			class="sticker sticker-interactive pop-in flex w-full items-center gap-3 bg-sand p-3"
			style:--tilt="0.6deg"
		>
			<span class="grid size-10 shrink-0 place-items-center rounded-[10px_6px_8px_6px] border-2 border-ink bg-explosion-yellow/40">
				<FIcon class="size-5" aria-hidden="true" />
			</span>
			<span class="min-w-0 text-start">
				<span class="block text-xs font-bold uppercase opacity-70">{m.home_featured()}</span>
				<span class="block truncate font-display text-lg font-bold">{featured.name()}</span>
			</span>
			<IconChevronRight class="ms-auto size-5 shrink-0 opacity-70 rtl:rotate-180" aria-hidden="true" />
		</a>
	{/if}

	<CloudSaveHint />

	<!-- The two daily cards sit side by side on a wide screen, stacked on a phone -->
	<div class="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
		<DailyPanel />
	</div>

	<section class="flex flex-col gap-4" aria-labelledby="choose-mode">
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

	<footer class="flex flex-wrap items-center justify-center gap-3 text-center text-sm">
		<a href={resolve('/shop')} class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
			>{m.career_shop()}</a
		>

		<a href={resolve('about')} class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
			>{m.about_link()}</a
		>
		<a
			href={resolve('/settings')}
			class="btn-chunky rounded-full px-3 py-1 text-sm font-bold"
			aria-label={m.settings_title()}
		>
			<IconSettings class="size-4" aria-hidden="true" />
			{m.settings_title()}
		</a>
	</footer>

	<div
		class="relative z-50 mx-auto w-full max-w-5xl px-4 pt-2 pb-[calc(2rem+env(safe-area-inset-bottom))]"
	>
		<!-- Telegram installs and updates the Mini App itself -->
		{#if !account.inTelegram}
			<InstallPwaHint />
			<UpdatePwaHint />
		{/if}
	</div>
</main>
