<!--
	Great Firewall: get Novideo GPU crates through four tunnels before Xi's censors sweep them.
	Higher tiers pay more but leave more heat; waiting cools the sensors and ages the order;
	two proxy chains slip a crate through without a trace.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import {
		createFirewall,
		LANE_TIERS,
		laneHeat,
		MAX_SUSPICION,
		MAX_TURNS,
		proxy,
		QUOTA,
		send,
		wait,
		type FirewallState
	} from '#lib/game/firewall/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import IconHelp from '~icons/lucide/circle-help';
	import { tutorialSteps } from './tutorial.js';

	const KEY = ['firewall', 'score'] as const;
	const modeName = m.mode_firewall_name();

	let game = $state(createFirewall(createRandom(randomSeed())));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showTutorial = $state(false);

	onMount(() => {
		best = highscores().get(KEY);
		showTutorial = firstPlay('firewall');
	});

	const kindText = {
		a100: m.firewall_kind_a100,
		gaming: m.firewall_kind_gaming,
		h100: m.firewall_kind_h100,
		blackwell: m.firewall_kind_blackwell
	};

	function finish(next: FirewallState) {
		game = next;
		if (next.status !== 'playing') {
			const result = highscores().submit(KEY, next.score);
			best = result.best;
			isNewBest = result.isNewBest;
		}
	}

	function choose(lane: number) {
		if (game.status !== 'playing') return;
		finish(send(game, lane, createRandom(randomSeed())));
	}

	function waitTurn() {
		if (game.status !== 'playing') return;
		finish(wait(game, createRandom(randomSeed())));
	}

	function useProxy() {
		if (game.status !== 'playing') return;
		finish(proxy(game, createRandom(randomSeed())));
	}

	function restart() {
		game = createFirewall(createRandom(randomSeed()));
		isNewBest = false;
	}
</script>

<GameShell title={modeName} score={game.score} {best}>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.firewall_tutorial_title()}
			onclick={() => (showTutorial = true)}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.firewall_tutorial_title()}</span>
		</button>
	{/snippet}

	<section class="mx-auto flex w-full max-w-xl flex-col gap-3">
		<p class="text-sm leading-snug" dir="auto">
			{m.firewall_goal({ quota: QUOTA, turns: MAX_TURNS })}
		</p>

		<div
			data-tutorial="hud"
			class="flex flex-col gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-3 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div
				class="flex items-center justify-between gap-2 font-display text-xs font-bold tabular-nums"
			>
				<span dir="auto">{m.firewall_round({ round: game.turn + 1, total: MAX_TURNS })}</span>
				<span dir="auto">{m.firewall_delivered({ count: game.delivered, quota: QUOTA })}</span>
				<span dir="auto">{m.firewall_proxies({ count: game.proxies })}</span>
			</div>
			<div
				class="flex items-center justify-between gap-2 font-display text-xs font-bold tabular-nums"
			>
				<span dir="auto">{m.firewall_suspicion({ value: Math.round(game.suspicion) })}</span>
				<span>{MAX_SUSPICION}%</span>
			</div>
			<div
				class="h-3 overflow-hidden rounded-full border-2 border-ink bg-ink/15"
				role="meter"
				aria-label={m.firewall_suspicion({ value: Math.round(game.suspicion) })}
				aria-valuemin={0}
				aria-valuemax={MAX_SUSPICION}
				aria-valuenow={Math.round(game.suspicion)}
			>
				<div class="h-full bg-tie-red" style:width="{game.suspicion}%"></div>
			</div>
		</div>

		{#if game.status === 'playing' && game.crate}
			<div
				class="sticker rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand p-4 shadow-(--shadow-hard)"
			>
				<p class="text-lg leading-snug font-bold" dir="auto">
					{m.firewall_crate({
						kind: kindText[game.crate.kind](),
						count: game.crate.size,
						value: game.crate.points,
						heat: game.crate.heat
					})}
				</p>
				<p class="text-sm font-bold text-tie-red" dir="auto">
					{m.firewall_ttl({ count: game.crate.ttl })}
				</p>
			</div>

			<div data-tutorial="tunnels" class="grid grid-cols-4 gap-2">
				{#each LANE_TIERS as tier, lane (lane)}
					{@const swept = game.swept.includes(lane)}
					<button
						type="button"
						class="btn-chunky flex min-h-24 flex-col items-center justify-center gap-1 px-1 py-2 text-center {swept
							? 'bg-tie-red text-paper'
							: 'bg-paper'}"
						aria-label={m.firewall_gate({
							number: lane + 1,
							tier,
							heat: laneHeat(tier, game.crate.heat)
						})}
						onclick={() => choose(lane)}
					>
						<span class="font-display text-lg font-bold">{lane + 1}</span>
						<span class="text-xs">{m.firewall_tier({ tier })}</span>
						<span class="text-xs">+{laneHeat(tier, game.crate.heat)}</span>
						{#if swept}
							<span class="rounded border border-current px-1 text-[10px] font-bold">
								{m.firewall_scan()}
							</span>
						{/if}
					</button>
				{/each}
			</div>

			<div class="grid grid-cols-2 gap-2">
				<button
					type="button"
					data-tutorial="wait"
					class="btn-chunky bg-khaki px-2 py-2 text-xs"
					onclick={waitTurn}
				>
					{m.firewall_wait()}
				</button>
				<button
					type="button"
					data-tutorial="proxy"
					class="btn-chunky bg-sky px-2 py-2 text-xs"
					disabled={game.proxies <= 0}
					onclick={useProxy}
				>
					{m.firewall_proxy({ count: game.proxies })}
				</button>
			</div>

			{#if game.last}
				<p class="text-center text-sm font-bold" dir="auto" aria-live="polite">
					{#if game.last.outcome === 'delivered'}
						{m.firewall_last_delivered({
							lane: game.last.lane + 1,
							points: game.last.points,
							heat: game.last.heat
						})}
					{:else if game.last.outcome === 'seized'}
						{m.firewall_last_seized({ lane: game.last.lane + 1 })}
					{:else if game.last.outcome === 'expired'}
						{m.firewall_last_expired()}
					{:else if game.last.outcome === 'proxy'}
						{m.firewall_last_proxy({ lane: game.last.lane + 1, points: game.last.points })}
					{:else}
						{m.firewall_last_wait()}
					{/if}
				</p>
			{/if}
		{:else}
			<div
				class="sticker flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
			>
				<h2 class="font-display text-2xl font-bold" dir="auto">
					{game.status === 'won' ? m.firewall_result_win({ quota: QUOTA }) : m.firewall_result_lose()}
				</h2>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button type="button" class="btn-chunky bg-explosion-yellow px-4 py-2" onclick={restart}>
					{m.firewall_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>

<InteractiveTutorial
	open={showTutorial}
	title={m.firewall_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.firewall_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>
