<!--
	Oil Tycoon Idle Clicker (roadmap 3.16): tap the derrick to pump barrels, buy pumpjacks, tankers,
	lobbyists and a shadow fleet that pump for you in cycles, survive random crises (price spikes,
	sanctions, pipeline maintenance, protests) with a quick decision, unlock achievements with small
	boosts, and nationalize and restart for a permanent multiplier and points to invest. The game saves itself, credits the time away, and has no lives and no
	game over, so there is no end screen and no pause overlay: the help screen simply pauses it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import TycoonDerrick from '#lib/components/TycoonDerrick.svelte';
	import TycoonEventCard from '#lib/components/TycoonEventCard.svelte';
	import TycoonPrestige from '#lib/components/TycoonPrestige.svelte';
	import TycoonProducerRow from '#lib/components/TycoonProducerRow.svelte';
	import {
		effectIsGood,
		effectLabel,
		upgradeEffect,
		upgradeName
	} from '#lib/components/tycoonText.js';
	import TycoonAchievements from '#lib/components/TycoonAchievements.svelte';
	import { createFixedLoop, prefersReducedMotion } from '#lib/game/loop.js';
	import {
		OFFLINE_CAP_MS,
		OFFLINE_EFFICIENCY,
		PRODUCERS,
		STEP_MS
	} from '#lib/game/tycoon/config.js';
	import { upgradeDef } from '#lib/game/tycoon/economy.js';
	import {
		formatBig,
		formatCount,
		formatDuration,
		formatMultiplier
	} from '#lib/game/tycoon/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { TycoonGame, type BuyAmount } from '#lib/stores/tycoonGame.svelte.js';
	import IconCrown from '~icons/lucide/crown';
	import IconFuel from '~icons/lucide/fuel';
	import IconHelp from '~icons/lucide/circle-help';
	import IconSparkles from '~icons/lucide/sparkles';
	import IconTrophy from '~icons/lucide/trophy';
	import { tutorialSteps } from './tutorial.js';

	const game = new TycoonGame({ reducedMotion: prefersReducedMotion() });
	const modeName = m.mode_tycoon_name();
	const locale = getLocale();

	type Tab = 'producers' | 'upgrades' | 'achievements' | 'prestige';
	let tab = $state<Tab>('producers');
	let showTutorial = $state(false);
	let showBreakdown = $state(false);

	const loop = createFixedLoop({
		stepMs: STEP_MS,
		update: (dtMs) => game.update(dtMs),
		render: () => {}
	});

	$effect(() => {
		if (game.status === 'playing') loop.start();
		else loop.pause();
	});

	onMount(() => {
		game.load();
		showTutorial = firstPlay('tycoon');
		if (showTutorial) game.pause();

		// A hidden tab stops drawing frames, so the loop stops by itself; on return the time away is
		// credited like offline progress
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') {
				loop.pause();
				game.away();
			} else {
				game.back();
				if (game.status === 'playing') loop.start();
			}
		};
		const onPageHide = () => game.save();
		document.addEventListener('visibilitychange', onVisibility);
		window.addEventListener('pagehide', onPageHide);
		return () => {
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener('pagehide', onPageHide);
			loop.pause();
			game.save();
		};
	});

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function closeHelp() {
		showTutorial = false;
		game.resume();
	}

	const amounts: { value: BuyAmount; label: () => string }[] = [
		{ value: 1, label: () => '×1' },
		{ value: 10, label: () => '×10' },
		{ value: 'max', label: () => m.tycoon_buy_max() },
		{ value: 'next', label: () => m.tycoon_buy_next() }
	];

	const tabs: { id: Tab; label: () => string }[] = [
		{ id: 'producers', label: () => m.tycoon_tab_producers() },
		{ id: 'upgrades', label: () => m.tycoon_tab_upgrades() },
		{ id: 'achievements', label: () => m.tycoon_tab_achievements() },
		{ id: 'prestige', label: () => m.tycoon_tab_prestige() }
	];

	// The tabs follow the ARIA tabs pattern: one tab stop, arrows move between tabs
	function onTabKey(event: KeyboardEvent) {
		const index = tabs.findIndex((entry) => entry.id === tab);
		let next = index;
		if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
		else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = tabs.length - 1;
		else return;
		event.preventDefault();
		tab = tabs[next].id;
		document.getElementById(`tycoon-tab-${tab}`)?.focus();
	}

	// The welcome-back overview is the only thing on screen when it opens: focus its button,
	// keep Tab there (it is the only focusable) and let Escape dismiss it
	let welcomeButton: HTMLButtonElement | undefined = $state();
	$effect(() => {
		// The tutorial, when it opens too, owns the focus until it is closed
		if (game.welcome && !showTutorial) welcomeButton?.focus();
	});

	function onWelcomeKey(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			game.dismissWelcome();
		} else if (event.key === 'Tab') {
			event.preventDefault();
			welcomeButton?.focus();
		}
	}

	const availableUpgrades = $derived(
		game.availableIds.flatMap((id) => {
			const def = upgradeDef(id);
			return def ? [def] : [];
		})
	);
	/** The upgrades on offer that the bank covers right now, for the tab badge */
	const affordableUpgrades = $derived(
		availableUpgrades.filter(
			(upgrade) => game.barrels >= (game.upgradePrices[upgrade.id] ?? upgrade.cost)
		)
	);
	// Only the producers within reach are drawn: the ones owned and the next few, so the list stays
	// short and light however far the game has come
	const REACH = 3;
	const lastOwnedIndex = $derived(
		PRODUCERS.reduce((last, producer, index) => (game.owned[producer.id] > 0 ? index : last), -1)
	);
	const shownProducers = $derived(PRODUCERS.slice(0, lastOwnedIndex + 1 + REACH));
	const hiddenProducers = $derived(PRODUCERS.length - shownProducers.length);
	const secondsLeft = (ms: number) => Math.max(1, Math.ceil(ms / 1000));
</script>

<GameShell title={modeName}>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.tycoon_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.tycoon_help_button()}</span>
		</button>
	{/snippet}

	<section class="mx-auto flex w-full max-w-none flex-col gap-3">
		{#if game.welcome}
			<div
				class="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 backdrop-blur-md"
				role="dialog"
				aria-modal="true"
				aria-label={m.tycoon_welcome_title()}
				tabindex="-1"
				onkeydown={onWelcomeKey}
			>
				<div
					class="relative mx-4 w-full max-w-xl animate-[popIn_0.7s_ease-out] rounded-3xl border-3 border-ink bg-paper p-6 shadow-[8px_8px_0_var(--color-ink)]"
				>
					<div
						class="border-chartreuse/30 absolute -top-6 -right-6 h-32 w-32 animate-pulse rounded-full border-[6px]"
					></div>
					<div
						class="absolute -bottom-4 -left-4 h-24 w-24 animate-bounce rounded-full bg-explosion-yellow/20"
					></div>
					<h2 dir="auto" class="mb-2 font-display text-3xl font-extrabold tracking-tight text-ink">
						{m.tycoon_welcome_title()}
					</h2>
					<p dir="auto" class="mb-6 font-display text-sm text-ink/70">
						{m.tycoon_welcome_text({
							time: formatDuration(game.welcome.creditedMs, locale),
							barrels: formatBig(game.welcome.barrels, locale)
						})}
					</p>
					<div class="mb-6 grid grid-cols-3 gap-3">
						<div class="rounded-2xl bg-ink p-4 text-center text-paper shadow-[4px_4px_0_#000]">
							<div class="font-display text-3xl font-bold tabular-nums">
								{formatDuration(game.welcome.creditedMs, locale)}
							</div>
							<div class="text-[0.65rem] tracking-widest uppercase opacity-80">Offline</div>
						</div>
						<div class="bg-chartreuse rounded-2xl p-4 text-center text-ink shadow-[4px_4px_0_#000]">
							<div class="font-display text-3xl font-bold tabular-nums">
								{formatBig(game.welcome.barrels, locale)}
							</div>
							<div class="text-[0.65rem] tracking-widest uppercase opacity-80">Barrels</div>
						</div>
						<div
							class="rounded-2xl bg-explosion-yellow p-4 text-center text-ink shadow-[4px_4px_0_#000]"
						>
							<div class="font-display text-3xl font-bold tabular-nums">
								{game.welcome.capped
									? '~' + formatCount(Math.round(OFFLINE_EFFICIENCY * 100), locale) + '%'
									: '100%'}
							</div>
							<div class="text-[0.65rem] tracking-widest uppercase opacity-80">Efficiency</div>
						</div>
					</div>
					{#if game.welcome.capped}
						<p dir="auto" class="mb-4 text-xs leading-snug font-semibold text-ink/70">
							{m.tycoon_welcome_capped({
								hours: formatCount(OFFLINE_CAP_MS / 3_600_000, locale),
								percent: formatCount(OFFLINE_EFFICIENCY * 100, locale)
							})}
						</p>
					{/if}
					<button
						bind:this={welcomeButton}
						type="button"
						class="btn-chunky w-full bg-ink px-4 py-3 text-base text-paper shadow-[4px_4px_0_var(--color-chartreuse)] transition hover:scale-[1.02] active:scale-[0.98]"
						onclick={() => game.dismissWelcome()}>{m.tycoon_welcome_close()}</button
					>
				</div>
			</div>
		{/if}

		<!-- The bank: barrels, output per second, per tap and the multiplier -->
		<div
			class="flex flex-col gap-2 rounded-2xl border-3 border-ink bg-paper px-4 py-3 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex items-end justify-between gap-3">
				<div class="flex min-w-0 flex-col" data-tutorial="hud-barrels">
					<p
						class="flex items-center gap-1.5 font-display text-xs font-bold tracking-wide uppercase"
					>
						<svg viewBox="0 0 16 20" class="tycoon-hud-barrel size-4 shrink-0" aria-hidden="true">
							<rect
								x="1"
								y="2"
								width="14"
								height="16"
								rx="5"
								fill="#2a2a2a"
								stroke="#111111"
								stroke-width="2"
							/>
							<path d="M1 7 h14 M1 13 h14" stroke="#f5c83a" stroke-width="2" />
							<ellipse
								cx="8"
								cy="2"
								rx="7"
								ry="2"
								fill="#777777"
								stroke="#111111"
								stroke-width="1.5"
							/>
						</svg>
						{m.tycoon_hud_barrels()}
					</p>
					<p class="truncate font-display text-4xl leading-none font-bold tabular-nums" dir="ltr">
						{formatBig(game.barrels, locale)}
					</p>
				</div>
				<p
					class="shrink-0 rounded-xl border-3 border-ink bg-explosion-yellow px-2.5 py-1 text-end font-display text-sm leading-tight font-bold tabular-nums"
					dir="auto"
				>
					{m.tycoon_hud_per_second({ amount: formatBig(game.perSecond, locale, 1) })}
				</p>
			</div>
			{#if game.state.contract}
				{@const contract = game.state.contract}
				<div
					class="bg-chartreuse/40 flex items-center gap-2 rounded-lg border-2 border-ink px-2 py-1 font-display text-xs font-bold tabular-nums"
					data-tutorial="contract"
				>
					<span>{m.tycoon_contract_label()}</span>
					<span dir="auto" class="min-w-0 flex-1 truncate">
						{m.tycoon_contract_progress({
							delivered: formatBig(contract.delivered, locale),
							target: formatBig(contract.target, locale),
							seconds: Math.max(0, Math.ceil(contract.remainingMs / 1000))
						})}
					</span>
					<div
						class="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-ink/15"
						aria-hidden="true"
					>
						<div
							class="h-full bg-ink"
							style:width="{Math.min(
								100,
								Math.round((contract.delivered / contract.target) * 100)
							)}%"
						></div>
					</div>
				</div>
			{/if}
			<div class="flex flex-wrap gap-1.5 font-display text-xs font-bold tabular-nums">
				<span class="rounded-full border-2 border-ink bg-sand px-2 py-0.5" dir="auto">
					{m.tycoon_hud_per_tap({ amount: formatBig(game.tapGain, locale, 1) })}
				</span>
				<button
					type="button"
					class="relative inline-flex min-h-8 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-sand px-2 py-0.5 tabular-nums transition after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] hover:scale-105"
					onclick={() => (showBreakdown = !showBreakdown)}
					aria-expanded={showBreakdown}
					dir="auto"
					title={m.tycoon_hud_breakdown_title()}
				>
					{m.tycoon_hud_multiplier({ value: formatMultiplier(game.totalMultiplier, locale) })}
				</button>
				{#if showBreakdown}
					<div
						class="w-full rounded-xl border-3 border-ink bg-paper p-3 font-display text-xs leading-snug shadow-[3px_3px_0_var(--color-ink)]"
						dir="ltr"
					>
						<p class="font-bold tracking-wide uppercase">{m.tycoon_hud_breakdown_title()}</p>
						<div class="flex justify-between gap-2">
							<span>{m.tycoon_hud_breakdown_base()}</span>
							<span
								>×{formatMultiplier(
									game.state.prestigePoints ? 1 + game.state.prestigePoints * 0.05 : 1,
									locale
								)}</span
							>
						</div>
						<div class="flex justify-between gap-2">
							<span>{m.tycoon_hud_breakdown_out()}</span>
							<span
								>×{formatMultiplier(
									game.totalMultiplier /
										(game.state.prestigePoints ? 1 + game.state.prestigePoints * 0.05 : 1),
									locale
								)}</span
							>
						</div>
						<div class="flex justify-between gap-2">
							<span>{m.tycoon_hud_breakdown_maxed()}</span>
							<span
								>×{formatMultiplier(
									game.state.owned
										? Object.values(game.state.owned || {}).some((n: number) => n >= 1000)
											? 1.05
											: 1
										: 1,
									locale
								)}</span
							>
						</div>
						<div class="flex justify-between gap-2">
							<span>{m.tycoon_hud_breakdown_globals()}</span>
							<span>×{formatMultiplier(1, locale)}</span>
						</div>
					</div>
				{/if}
				<span class="rounded-full border-2 border-ink bg-sand px-2 py-0.5" dir="auto">
					{m.tycoon_hud_lifetime({ amount: formatBig(game.lifetime, locale) })}
				</span>
				{#if game.best !== null}
					<span class="rounded-full border-2 border-ink bg-sand px-2 py-0.5" dir="auto">
						{m.tycoon_hud_best({ amount: formatBig(game.best, locale) })}
					</span>
				{/if}
			</div>
		</div>

		<!-- The playfield: the derrick, active crisis effects and the crisis card -->
		<div data-playfield dir="ltr" class="flex flex-col gap-2" style:touch-action="none">
			<div class="relative mx-auto w-full" aria-label={m.tycoon_playfield_label()} role="group">
				<TycoonDerrick {game} />
				{#if game.toast}
					{#key game.toast.id}
						<p
							dir="auto"
							class="tycoon-toast pointer-events-none absolute inset-x-2 top-2 z-10 text-center font-display text-xl leading-tight font-bold text-paper [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke] sm:text-2xl"
							aria-live="polite"
						>
							{game.toast.text}
						</p>
					{/key}
				{/if}
			</div>
			{#if game.effects.length > 0}
				<ul class="flex flex-wrap gap-2">
					{#each game.effects as effect (effect.id + (effect.producer ?? ''))}
						<li
							class="rounded-full border-3 border-ink px-3 py-0.5 font-display text-xs font-bold tabular-nums {effectIsGood(
								effect.id
							)
								? 'bg-khaki'
								: 'bg-tie-red text-paper'}"
							dir="auto"
						>
							{effectLabel(effect.id, effect.producer)} · {secondsLeft(effect.remainingMs)}s
						</li>
					{/each}
				</ul>
			{/if}
		</div>
		<TycoonEventCard {game} />

		<!-- The shop -->
		{#snippet tabIcon(id: Tab)}
			{#if id === 'producers'}
				<IconFuel class="size-4" aria-hidden="true" />
			{:else if id === 'upgrades'}
				<IconSparkles class="size-4" aria-hidden="true" />
			{:else if id === 'achievements'}
				<IconTrophy class="size-4" aria-hidden="true" />
			{:else}
				<IconCrown class="size-4" aria-hidden="true" />
			{/if}
		{/snippet}
		<div
			role="tablist"
			aria-label={m.tycoon_tabs_label()}
			class="grid grid-cols-4 gap-1.5"
			tabindex="-1"
			onkeydown={onTabKey}
		>
			{#each tabs as entry (entry.id)}
				<button
					type="button"
					role="tab"
					id="tycoon-tab-{entry.id}"
					tabindex={tab === entry.id ? 0 : -1}
					data-tutorial="tab-{entry.id}"
					aria-selected={tab === entry.id}
					aria-controls="tycoon-panel-{entry.id}"
					class="btn-chunky justify-center px-1 py-1.5 text-center text-xs leading-tight sm:text-sm {tab ===
					entry.id
						? 'bg-explosion-yellow'
						: 'bg-paper'}"
					onclick={() => (tab = entry.id)}
				>
					<span class="flex flex-col items-center gap-0.5">
						{@render tabIcon(entry.id)}
						<span dir="auto">
							{entry.label()}
							{#if entry.id === 'upgrades' && affordableUpgrades.length > 0}
								({affordableUpgrades.length})
							{:else if entry.id === 'prestige' && (game.pendingPoints >= 1 || game.canInvest)}
								!
							{/if}
						</span>
					</span>
				</button>
			{/each}
		</div>

		<div
			role="tabpanel"
			id="tycoon-panel-{tab}"
			aria-labelledby="tycoon-tab-{tab}"
			class="flex flex-col gap-2 pb-4"
		>
			{#if tab === 'producers'}
				<div class="flex items-center justify-between gap-2">
					<p dir="auto" class="font-display text-sm font-bold">{m.tycoon_buy_amount_label()}</p>
					<div class="flex gap-1.5" role="group" aria-label={m.tycoon_buy_amount_label()}>
						{#each amounts as amount (amount.value)}
							<button
								type="button"
								class="btn-chunky min-w-12 justify-center px-2 py-1 text-sm {game.buyAmount ===
								amount.value
									? 'bg-explosion-yellow'
									: 'bg-paper'}"
								aria-pressed={game.buyAmount === amount.value}
								onclick={() => game.setBuyMode(amount.value)}
							>
								{amount.label()}
							</button>
						{/each}
					</div>
				</div>
				<ul class="flex flex-col gap-2">
					{#each shownProducers as producer (producer.id)}
						<TycoonProducerRow {game} id={producer.id} />
					{/each}
				</ul>
				{#if hiddenProducers > 0}
					<p dir="auto" class="text-center text-xs font-semibold opacity-70">
						{m.tycoon_producers_locked({ count: formatCount(hiddenProducers, locale) })}
					</p>
				{/if}
			{:else if tab === 'upgrades'}
				{#if availableUpgrades.length === 0}
					<p dir="auto" class="sticker bg-paper p-3 text-sm leading-snug">
						{m.tycoon_upgrades_empty()}
					</p>
				{:else}
					<ul class="flex flex-col gap-2">
						{#each availableUpgrades as upgrade (upgrade.id)}
							{@const price = game.upgradePrices[upgrade.id] ?? upgrade.cost}
							{@const affordable = game.barrels >= price}
							<li class="tycoon-upgrade">
								<button
									type="button"
									class="btn-chunky flex w-full items-center gap-3 rounded-2xl bg-paper px-3 py-2 text-start"
									class:opacity-60={!affordable}
									disabled={!affordable}
									aria-label={m.tycoon_upgrade_buy_label({
										name: upgradeName(upgrade),
										cost: formatBig(price, locale)
									})}
									onclick={() => game.buyUpgrade(upgrade.id)}
								>
									<span class="flex min-w-0 flex-1 flex-col">
										<span dir="auto" class="font-display text-base leading-tight font-bold">
											{upgradeName(upgrade)}
										</span>
										<span dir="auto" class="text-xs leading-tight">{upgradeEffect(upgrade)}</span>
									</span>
									<span class="shrink-0 font-display text-base font-bold tabular-nums" dir="ltr">
										{formatBig(price, locale)}
									</span>
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			{:else if tab === 'achievements'}
				<TycoonAchievements {game} />
			{:else}
				<TycoonPrestige {game} />
			{/if}
		</div>
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.tycoon_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.tycoon_tutorial_close()}
		onclose={closeHelp}
	/>
</GameShell>

<style>
	/* Upgrades far off screen are not laid out or painted, which keeps a long list light */
	.tycoon-upgrade {
		content-visibility: auto;
		contain-intrinsic-size: auto 60px;
	}

	.tycoon-toast {
		animation: tycoon-toast 2600ms ease-out forwards;
	}

	.tycoon-hud-barrel {
		transform-origin: 50% 100%;
		animation: tycoon-barrel-bob 2.4s ease-in-out infinite;
	}

	@keyframes tycoon-barrel-bob {
		0%,
		100% {
			rotate: -3deg;
		}
		50% {
			rotate: 3deg;
		}
	}

	@keyframes tycoon-toast {
		0% {
			opacity: 0;
			transform: translateY(8px) scale(0.9);
		}
		10% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
		80% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-10px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tycoon-toast {
			animation: none;
		}

		.tycoon-hud-barrel {
			animation: none;
		}
	}
</style>
