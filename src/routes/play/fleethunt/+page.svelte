<!--
	Black Sea Fleet Hunt: ships of the Russian Black Sea Fleet (from Tarantul corvettes to the
	cruiser Moskva) hide on a 10 by 10 grid, horizontally or vertically. The player strikes cells with
	Neptune missiles and sea drones, which are handed out again every local day; the fleet and the
	shots stay in local storage until every ship is sunk, so a hunt can last several days. Once a
	day a button adds two extra Neptune missiles. Every sunk ship earns points by its class.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import FleetHuntGrid from '#lib/components/FleetHuntGrid.svelte';
	import FleetHuntShip from '#lib/components/FleetHuntShip.svelte';
	import FleetHuntWeaponToken from '#lib/components/FleetHuntWeaponToken.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { SHIP_NAMES, WEAPON_NAMES } from '#lib/components/fleethuntText.js';
	import { SHIP_CLASSES, WEAPONS } from '#lib/game/fleethunt/fleet.js';
	import { comboMultiplier } from '#lib/game/fleethunt/scoring.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import { BONUS_SHOTS, DAILY_AMMO, dailyAmmo, strikesLeft } from '#lib/game/fleethunt/save.js';
	import { formatCountdown } from '#lib/game/wordle/daily.js';
	import { m } from '#lib/paraglide/messages.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { FleetHuntGame } from '#lib/stores/fleethuntGame.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import IconStar from '~icons/lucide/star';
	import IconTv from '~icons/lucide/tv';
	import { tutorialSteps } from './tutorial.js';

	const game = new FleetHuntGame();
	const modeName = m.mode_fleethunt_name();
	const NOTICE_MS = 2200;

	let showTutorial = $state(false);
	/** Tomorrow's manifest, shown while today's strikes are used up; only for display */
	const tomorrow = $derived(dailyAmmo(telegram().pro));
	const manifest = $derived(WEAPONS.map((weapon) => ({ weapon, count: tomorrow[weapon] })));

	onMount(() => {
		showTutorial = firstPlay('fleethunt');
		const timer = setInterval(() => game.tick(), 1000);
		const onVisible = () => {
			if (document.visibilityState === 'visible') game.tick();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	// Notices fade away by themselves
	$effect(() => {
		const notice = game.notice;
		if (!notice) return;
		const timer = setTimeout(() => {
			if (game.notice?.id === notice.id) game.notice = null;
		}, NOTICE_MS);
		return () => clearTimeout(timer);
	});

	const noticeText = $derived.by(() => {
		const notice = game.notice;
		switch (notice?.kind) {
			case 'miss':
				return notice.contacts === null
					? m.fleethunt_notice_miss()
					: m.fleethunt_notice_contacts({ count: notice.contacts });
			case 'hit':
				return notice.combo > 1
					? m.fleethunt_notice_hit_combo({ streak: notice.combo })
					: m.fleethunt_notice_hit();
			case 'sunk':
				return m.fleethunt_notice_sunk({ ship: SHIP_NAMES[notice.ship]() });
			case 'decoy':
				return m.fleethunt_notice_decoy();
			case 'ping':
				return m.fleethunt_notice_ping({ count: notice.count });
			case 'bonus':
				return m.fleethunt_notice_bonus();
			case 'newDay':
				return m.fleethunt_notice_new_day();
			default:
				return '';
		}
	});

	function strike(cell: number) {
		if (game.fire(cell)) return;
		soundManager().play('ui-error');
		haptic().play(0.1);
	}

	// TODO: show a rewarded advertisement here and only claim the bonus once it was watched
	function claimBonus() {
		game.claimBonus();
	}
</script>

<GameShell title={modeName} score={game.points}>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.fleethunt_help_button()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.fleethunt_help_button()}</span>
		</button>
	{/snippet}

	<section class="mx-auto flex w-full flex-col gap-2 pb-2">
		<!-- Sunk fleets and the strikes left for today, above the water they apply to -->
		<div
			class="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]"
		>
			<p dir="auto" class="tabular-nums">{m.fleethunt_hud_fleets({ count: game.fleetsSunk })}</p>
			<p dir="auto" class="tabular-nums">
				{m.fleethunt_hud_strikes({ count: strikesLeft(game.ammo) })}
				{#if telegram().pro}
					<span
						class="ms-1 rounded-full bg-explosion-yellow px-1 text-[0.65rem]"
						title={m.fleethunt_pro_ammo()}>PRO</span
					>
				{/if}
			</p>
			<p dir="auto" class="flex items-center gap-1 tabular-nums">
				<IconStar class="size-4" aria-hidden="true" />{game.stars}
			</p>
			{#if game.run.streak > 1}
				<p dir="auto" class="pop-in rounded-md bg-explosion-yellow px-1.5 tabular-nums">
					{m.fleethunt_hud_streak({
						streak: game.run.streak,
						multiplier: comboMultiplier(game.run.streak).toFixed(2).replace(/.?0+$/, '')
					})}
				</p>
			{/if}
		</div>

		<!-- The board is the game, so it takes the whole width and sits between the status line and
		     the result of the last strike. On a wide screen its width is capped by the height left
		     over, so the tenth row and the armory below it stay on screen. -->
		<div
			data-playfield
			data-tutorial="board"
			dir="ltr"
			class="mx-auto w-full overflow-x-auto sm:max-w-[max(23.125rem,calc(100dvh-26.75rem))]"
			style:touch-action="manipulation"
		>
			<div class="min-w-[369px]">
				<FleetHuntGrid
					ships={game.ships}
					decoys={game.decoys}
					shots={game.shots}
					pings={game.pings}
					volley={game.volley}
					weapon={game.weapon}
					interactive={game.status === 'playing'}
					onstrike={strike}
				/>
			</div>
		</div>

		<p
			class="min-h-7 text-center font-display text-lg font-bold"
			role="status"
			aria-live="polite"
			dir="auto"
		>
			{#if game.notice}
				{#key game.notice.id}
					<span class="pop-in inline-block rounded-md border-2 border-ink bg-explosion-yellow px-2">
						{noticeText}
					</span>
				{/key}
			{/if}
		</p>

		{#if game.volley?.evasion && game.status === 'playing'}
			{#key game.volley.id}
				<p class="pop-in text-center text-sm font-bold" dir="auto">{m.fleethunt_notice_evade()}</p>
			{/key}
		{/if}

		{#if game.status === 'won'}
			<div
				class="pop-in flex flex-col items-center gap-2 rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-3 text-center shadow-[4px_4px_0_var(--color-ink)]"
			>
				<h2 class="text-2xl font-bold">{m.fleethunt_won_title()}</h2>
				<!-- The sunk fleet, hull by hull -->
				<div class="flex flex-wrap items-end justify-center gap-1.5" aria-hidden="true">
					{#each game.ships as ship, index (index)}
						<span
							class="block h-5 rounded-[3px] bg-[#2f6f94] p-px"
							style="width: {SHIP_CLASSES[ship.class].length * 1.3}rem"
						>
							<FleetHuntShip shipClass={ship.class} sunk class="size-full" />
						</span>
					{/each}
				</div>
				{#if game.result}
					{@const result = game.result}
					<p
						class="flex gap-1"
						role="img"
						aria-label={m.fleethunt_result_stars({ count: result.stars })}
					>
						{#each [1, 2, 3] as star (star)}
							<IconStar
								class="pop-in size-8 {star <= result.stars
									? 'fill-explosion-yellow text-ink'
									: 'text-ink/30'}"
								style="animation-delay: {star * 160}ms"
								stroke-width="2.5"
								aria-hidden="true"
							/>
						{/each}
					</p>
					<dl
						class="grid w-full grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 text-start text-sm"
						dir="auto"
					>
						<dt>{m.fleethunt_result_strikes()}</dt>
						<dd class="font-display font-bold tabular-nums">{result.strikes}</dd>
						<dt>{m.fleethunt_result_accuracy()}</dt>
						<dd class="font-display font-bold tabular-nums">
							{Math.round(result.accuracy * 100)}%
						</dd>
						<dt>{m.fleethunt_result_streak()}</dt>
						<dd class="font-display font-bold tabular-nums">{result.bestStreak}</dd>
						<dt>{m.fleethunt_result_bonus()}</dt>
						<dd class="font-display font-bold tabular-nums">+{result.bonus}</dd>
						<dt class="font-bold">{m.fleethunt_result_points()}</dt>
						<dd class="font-display font-bold tabular-nums">{result.points}</dd>
					</dl>
				{/if}
				<p dir="auto">{m.fleethunt_won_body({ points: game.points })}</p>
				<button
					type="button"
					class="btn-chunky bg-explosion-yellow"
					onclick={() => game.nextFleet()}
				>
					{m.fleethunt_next_fleet()}
				</button>
			</div>
		{:else}
			{#if game.status === 'resupply'}
				<div
					class="flex flex-col items-center gap-1.5 rounded-[12px_6px_14px_8px] border-3 border-dashed border-ink/60 bg-paper/80 px-3 py-2 text-center"
				>
					<p class="text-sm font-bold" dir="auto">
						{m.fleethunt_resupply()}
						<span class="font-display text-lg tabular-nums" dir="ltr">
							{formatCountdown(game.msLeft)}
						</span>
					</p>
					<!-- Tomorrow's manifest: the same daily supply the rules hand out at midnight -->
					<div
						class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
						aria-hidden="true"
					>
						{#each manifest as entry (entry.weapon)}
							<span class="flex items-center gap-0.5 text-ink/70">
								<FleetHuntWeaponToken weapon={entry.weapon} class="size-4" />
								<span class="font-display text-xs font-bold tabular-nums">{entry.count}</span>
							</span>
						{/each}
					</div>
				</div>
			{/if}

			<!-- The daily ammo card under the board, within reach of the thumb that just fired -->
			<div
				class="relative overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper p-2 shadow-[4px_4px_0_var(--color-ink)]"
				data-tutorial="armory"
				role="group"
				aria-label={m.fleethunt_weapons_label()}
			>
				<div class="mb-1.5 flex items-baseline justify-between gap-2 px-0.5">
					<p class="font-display text-xs font-bold tracking-wide uppercase" dir="auto">
						{m.fleethunt_weapons_label()}
					</p>
					<p class="font-display text-[0.65rem] font-bold text-ink/55 tabular-nums" dir="auto">
						{game.day}
					</p>
				</div>
				<div class="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
					{#each WEAPONS as weapon (weapon)}
						{@const left = game.ammo[weapon]}
						{@const share = Math.min(100, Math.round((left / DAILY_AMMO[weapon]) * 100))}
						<button
							type="button"
							class="relative flex min-w-0 flex-col items-center gap-1 rounded-[7px_4px_8px_5px] border-2 border-ink px-1 py-1 transition-[background-color,translate] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 {game.weapon ===
							weapon
								? 'bg-explosion-yellow shadow-[2px_2px_0_var(--color-ink)]'
								: 'bg-sand/55 hover:bg-explosion-yellow/40'}"
							aria-pressed={game.weapon === weapon}
							aria-label="{WEAPON_NAMES[weapon]()}, {m.fleethunt_ammo_left({
								count: left
							})}"
							disabled={left === 0}
							onclick={() => game.selectWeapon(weapon)}
						>
							<span class="flex w-full items-center justify-between gap-1">
								<FleetHuntWeaponToken {weapon} class="size-5 shrink-0" />
								<span
									class="min-w-5 rounded-full bg-ink px-1 text-center font-display text-[0.65rem] leading-tight text-paper tabular-nums"
									aria-hidden="true">{left}</span
								>
							</span>
							<span
								dir="auto"
								class="w-full truncate text-center text-[0.68rem] leading-tight font-bold sm:text-xs"
								>{WEAPON_NAMES[weapon]()}</span
							>
							<span class="h-1 w-full overflow-hidden rounded-full bg-ink/20" aria-hidden="true">
								<span
									class="block h-full rounded-full {game.weapon === weapon ? 'bg-ink' : 'bg-khaki'}"
									style:width="{share}%"
								></span>
							</span>
						</button>
					{/each}
				</div>
			</div>

			<button
				type="button"
				class="btn-chunky justify-center bg-khaki px-2 py-1 text-sm"
				disabled={game.bonusClaimed}
				onclick={claimBonus}
			>
				<IconTv class="size-4" aria-hidden="true" />
				{game.bonusClaimed
					? m.fleethunt_bonus_claimed()
					: m.fleethunt_bonus_button({ count: BONUS_SHOTS })}
			</button>
		{/if}
	</section>

	<InteractiveTutorial
		open={showTutorial}
		title={m.fleethunt_tutorial_title()}
		steps={tutorialSteps()}
		closeLabel={m.fleethunt_tutorial_close()}
		onclose={() => (showTutorial = false)}
	/>
</GameShell>
