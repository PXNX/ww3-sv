<!--
	Great Firewall: get Novideo GPU crates through four tunnels before Xi's censors sweep them.
	Higher tiers pay more but leave more heat; waiting cools the sensors and ages the order;
	two proxy chains slip a crate through without a trace.
	Features Alice Huang, a Chinese spy, and Jensen Huang's ghostly leather jacket that floats around
	and occasionally possesses him.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import FirewallCheckpoint from '#lib/components/FirewallCheckpoint.svelte';
	import FirewallCrate from '#lib/components/FirewallCrate.svelte';
	import FirewallSuspicionGauge from '#lib/components/FirewallSuspicionGauge.svelte';
	import FirewallTunnel from '#lib/components/FirewallTunnel.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import {
		createFirewall,
		FIREWALL_MODES,
		deliveryHeat,
		LANE_TIERS,
		MAX_SUSPICION,
		MAX_TURNS,
		proxy,
		QUOTA,
		reviveFirewall,
		send,
		wait,
		type FirewallMode,
		type FirewallState
	} from '#lib/game/firewall/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { cameoPortrait, guestPortrait } from '#lib/theme/cameos.js';
	import { leaderById } from '#lib/theme/leaders.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import IconHelp from '~icons/lucide/circle-help';
	import { tutorialSteps } from './tutorial.js';

	const modeName = m.mode_firewall_name();
	const jensen = leaderById('huang');
	const alicePortrait = guestPortrait('alice-huang');
	const jacketSrc = '/assets/cameos/leather-jacket.svg';

	let mode = $state<FirewallMode>('gfw');
	const KEY = $derived(
		mode === 'gfw' ? (['firewall', 'score'] as const) : (['firewall', mode, 'score'] as const)
	);

	let game = $state(createFirewall(createRandom(randomSeed()), 'gfw'));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let showResult = $state(false);
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showTutorial = $state(false);
	let fx = $state<'none' | 'shake' | 'pop' | 'proxy'>('none');
	let fxTimer: ReturnType<typeof setTimeout> | null = null;
	let floatText = $state<{ text: string; key: number } | null>(null);
	let floatKey = 0;
	let catchStreak = $state(0);

	// Ghost jacket + possession state
	let jacket = $state({
		x: 68,
		y: 18,
		rot: -8,
		scale: 1,
		possessed: false,
		target: 'float' as 'float' | 'jensen'
	});
	let aliceLine = $state('');
	let jensenLine = $state('');
	let possessedMs = $state(0);
	let floatTimer: ReturnType<typeof setInterval> | null = null;
	let possessTimer: ReturnType<typeof setInterval> | null = null;
	let aliceTimer: ReturnType<typeof setTimeout> | null = null;
	let jensenTimer: ReturnType<typeof setTimeout> | null = null;
	let possessEndTimer: ReturnType<typeof setTimeout> | null = null;

	const aliceLines = () => [
		m.firewall_alice_1(),
		m.firewall_alice_2(),
		m.firewall_alice_3(),
		m.firewall_alice_4(),
		m.firewall_alice_5(),
		m.firewall_alice_6()
	];
	const jensenLines = () => [
		m.firewall_jensen_1(),
		m.firewall_jensen_2(),
		m.firewall_jensen_3(),
		m.firewall_jensen_4()
	];
	const possessedLines = () => [
		m.firewall_possessed_1(),
		m.firewall_possessed_2(),
		m.firewall_possessed_3()
	];

	function pick<T>(arr: T[]): T {
		return arr[Math.floor(Math.random() * arr.length)]!;
	}

	function sayAlice(line?: string) {
		aliceLine = line ?? pick(aliceLines());
		if (aliceTimer) clearTimeout(aliceTimer);
		aliceTimer = setTimeout(() => {
			aliceLine = '';
		}, 3200);
	}
	function sayJensen(line?: string) {
		jensenLine = line ?? pick(jensenLines());
		if (jensenTimer) clearTimeout(jensenTimer);
		jensenTimer = setTimeout(() => {
			jensenLine = '';
		}, 3200);
	}

	function floatJacket() {
		if (jacket.possessed) return;
		// random float around the scene
		jacket.x = 15 + Math.random() * 70;
		jacket.y = 5 + Math.random() * 45;
		jacket.rot = -18 + Math.random() * 36;
		jacket.scale = 0.85 + Math.random() * 0.3;
	}

	function triggerPossession() {
		if (jacket.possessed || game.status !== 'playing') return;
		jacket.possessed = true;
		jacket.target = 'jensen';
		jacket.x = 18;
		jacket.y = 8;
		jacket.rot = 0;
		jacket.scale = 1.05;
		possessedMs = 2600;
		sayJensen(pick(possessedLines()));
		sayAlice(m.firewall_alice_possessed());
		if (possessEndTimer) clearTimeout(possessEndTimer);
		possessEndTimer = setTimeout(() => {
			jacket.possessed = false;
			jacket.target = 'float';
			floatJacket();
		}, possessedMs);
	}

	onMount(() => {
		best = highscores().get(KEY);
		showTutorial = firstPlay('firewall');
		sayAlice(m.firewall_alice_intro());
		if (import.meta.env.DEV) {
			(window as unknown as { __ww3_firewall?: unknown }).__ww3_firewall = {
				get game() {
					return game;
				},
				get catchStreak() {
					return catchStreak;
				},
				set catchStreak(v: number) {
					catchStreak = v;
				}
			};
		}
		// The drifting jacket is ambient motion: it stays put when the player asked for less motion
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!still)
			floatTimer = setInterval(() => {
				if (!jacket.possessed) floatJacket();
			}, 1800);
		possessTimer = setInterval(() => {
			const chance = 0.18 + (game.suspicion / 100) * 0.35;
			if (!jacket.possessed && Math.random() < chance) triggerPossession();
		}, 4200);
		return () => {
			if (floatTimer) clearInterval(floatTimer);
			if (possessTimer) clearInterval(possessTimer);
			if (aliceTimer) clearTimeout(aliceTimer);
			if (jensenTimer) clearTimeout(jensenTimer);
			if (possessEndTimer) clearTimeout(possessEndTimer);
			if (fxTimer) clearTimeout(fxTimer);
		};
	});

	const kindText = {
		a100: m.firewall_kind_a100,
		gaming: m.firewall_kind_gaming,
		h100: m.firewall_kind_h100,
		blackwell: m.firewall_kind_blackwell,
		temu: m.firewall_kind_temu,
		tiktok: m.firewall_kind_tiktok,
		winnie: m.firewall_kind_winnie
	};

	function pulse(nextFx: 'shake' | 'pop' | 'proxy') {
		fx = nextFx;
		if (fxTimer) clearTimeout(fxTimer);
		fxTimer = setTimeout(() => {
			fx = 'none';
		}, 450);
	}

	function finish(next: FirewallState) {
		const prevCrate = game.crate;
		game = next;
		if (next.last?.outcome === 'seized') {
			catchStreak = 0;
			pulse('shake');
			haptic().play(0.35);
			if (prevCrate?.kind === 'winnie') {
				sayAlice(m.firewall_xi_seized());
				sayJensen(m.firewall_jensen_seized());
			} else {
				sayAlice(m.firewall_alice_seized());
				sayJensen(m.firewall_jensen_seized());
			}
		} else if (next.last?.outcome === 'delivered') {
			pulse('pop');
			haptic().play(0.08);
			catchStreak += 1;
			floatKey += 1;
			const k = floatKey;
			floatText = { text: `+${next.last.points}`, key: k };
			setTimeout(() => {
				if (floatText?.key === k) floatText = null;
			}, 900);
			if (prevCrate?.kind === 'winnie') {
				sayAlice(m.firewall_xi_winnie_delivered());
				if (Math.random() < 0.5) sayJensen(pick(jensenLines()));
			} else if (prevCrate?.kind === 'tiktok') {
				sayAlice(m.firewall_tiktok_delivered());
				if (Math.random() < 0.35) sayJensen(pick(jensenLines()));
			} else if (prevCrate?.kind === 'temu') {
				sayAlice(m.firewall_temu_delivered());
				if (Math.random() < 0.25) sayJensen(pick(jensenLines()));
			} else {
				sayAlice(pick(aliceLines()));
				if (Math.random() < 0.4) sayJensen(pick(jensenLines()));
			}
		} else if (next.last?.outcome === 'proxy') {
			pulse('proxy');
			haptic().play(0.06);
			catchStreak += 1;
			floatKey += 1;
			const k = floatKey;
			floatText = { text: `+${next.last.points}`, key: k };
			setTimeout(() => {
				if (floatText?.key === k) floatText = null;
			}, 900);
			sayAlice(m.firewall_alice_proxy());
		} else if (next.last?.outcome === 'expired') {
			pulse('shake');
			haptic().play(0.2);
			catchStreak = 0;
			sayAlice(m.firewall_alice_expired());
		} else if (next.last?.outcome === 'wait') {
			catchStreak = 0;
			sayAlice(m.firewall_alice_wait());
		}
		if (next.status !== 'playing') {
			const result = highscores().submit(KEY, next.score);
			best = result.best;
			isNewBest = result.isNewBest;
			showResult = true;
			if (next.status === 'won') sayJensen(m.firewall_jensen_win());
			else sayAlice(m.firewall_alice_lost());
		}
	}

	function choose(lane: number) {
		if (!started || game.status !== 'playing') return;
		finish(send(game, lane, createRandom(randomSeed())));
	}
	function waitTurn() {
		if (!started || game.status !== 'playing') return;
		finish(wait(game, createRandom(randomSeed())));
	}
	function useProxy() {
		if (!started || game.status !== 'playing') return;
		finish(proxy(game, createRandom(randomSeed())));
	}
	function startRun() {
		started = true;
	}

	/** Gets a busted run going again with a cooled-down sensor */
	function revive() {
		game = reviveFirewall(game, createRandom(randomSeed()));
		showResult = false;
		sayAlice(m.firewall_alice_intro());
	}

	function restart() {
		game = createFirewall(createRandom(randomSeed()), mode);
		isNewBest = false;
		showResult = false;
		catchStreak = 0;
		jacket.possessed = false;
		floatJacket();
		sayAlice(m.firewall_alice_intro());
		best = highscores().get(KEY);
	}

	function setMode(next: FirewallMode) {
		if (mode === next) return;
		mode = next;
		game = createFirewall(createRandom(randomSeed()), mode);
		isNewBest = false;
		showResult = false;
		catchStreak = 0;
		jacket.possessed = false;
		floatJacket();
		best = highscores().get(KEY);
		sayAlice(m.firewall_alice_intro());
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

	<section
		class="relative mx-auto flex w-full max-w-xl flex-col gap-3 rounded-[16px_10px_18px_12px] p-2 sm:p-3"
		class:fx-shake={fx === 'shake'}
		class:fx-pop={fx === 'pop' || fx === 'proxy'}
		style="background-image: linear-gradient(rgba(18,12,16,0.72), rgba(18,12,16,0.72)), url('/assets/backgrounds/firewall.svg'); background-size: cover; background-position: center;"
	>
		{#if fx === 'pop'}
			<div
				class="deliver-flash pointer-events-none absolute inset-0 rounded-[16px_10px_18px_12px] bg-[#39d98a]/20"
				aria-hidden="true"
			></div>
		{/if}
		{#if fx === 'proxy'}
			<div
				class="proxy-flash pointer-events-none absolute inset-0 rounded-[16px_10px_18px_12px] bg-sky/25"
				aria-hidden="true"
			></div>
		{/if}
		{#if fx === 'shake'}
			<div
				class="bust-flash pointer-events-none absolute inset-0 rounded-[16px_10px_18px_12px] bg-tie-red/20"
				aria-hidden="true"
			></div>
		{/if}
		<div class="flex flex-wrap items-center gap-2">
			<span class="font-display text-xs font-bold text-paper" dir="auto"
				>{m.firewall_mode_label()}</span
			>
			<div class="flex flex-wrap gap-1">
				{#each FIREWALL_MODES as opt (opt)}
					<button
						type="button"
						class="btn-chunky px-2 py-1.5 text-xs {mode === opt
							? 'bg-explosion-yellow'
							: 'bg-paper opacity-80'}"
						aria-pressed={mode === opt}
						onclick={() => setMode(opt)}
					>
						{opt === 'gfw' ? m.firewall_mode_gfw() : m.firewall_mode_silicon()}
					</button>
				{/each}
			</div>
		</div>
		<p class="text-xs text-paper/80" dir="auto">
			{mode === 'gfw' ? m.firewall_mode_gfw_desc() : m.firewall_mode_silicon_desc()}
		</p>
		<!-- Character scene: Jensen, ghost jacket, Alice spy -->
		<div
			class="scene relative overflow-hidden rounded-[18px_10px_20px_12px] border-3 border-ink bg-gradient-to-b from-[#1a1f2e] via-[#2a2238] to-[#1f2937] p-3 shadow-[4px_4px_0_var(--color-ink)]"
			style="min-height: 170px;"
			dir="ltr"
		>
			<div
				class="absolute inset-0 opacity-20"
				style="background-image: radial-gradient(circle at 20% 30%, #7dd3fc 0, transparent 35%), radial-gradient(circle at 80% 20%, #f0c44c 0, transparent 28%), radial-gradient(circle at 60% 80%, #ef4444 0, transparent 30%);"
			></div>
			<div class="relative flex items-end justify-between gap-2">
				<!-- Jensen -->
				<div class="relative flex w-[38%] flex-col items-center">
					<div class="relative">
						<img
							src={jensen.portrait}
							alt={jensen.name()}
							class="size-20 rounded-[18px] border-3 border-ink bg-paper object-cover shadow-[3px_3px_0_rgba(0,0,0,0.4)] sm:size-24 {jacket.possessed
								? 'possessed-jensen'
								: ''}"
							width="96"
							height="96"
						/>
						{#if jacket.possessed}
							<div
								class="absolute -inset-2 rounded-[22px] border-2 border-[#7dd3fc] opacity-80 motion-safe:animate-pulse"
							></div>
							<div
								class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#7dd3fc] px-2 py-0.5 text-[10px] font-bold text-ink shadow"
							>
								{m.firewall_possessed_badge()}
							</div>
						{/if}
					</div>
					<p
						class="mt-1 rounded bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white"
						dir="auto"
					>
						{jensen.name()}
					</p>
					{#if jensenLine}
						<div
							class="speech-bubble mt-1 max-w-[10rem] rounded-xl border-2 border-ink bg-paper p-1.5 text-[10px] font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
							dir="auto"
						>
							{jensenLine}
						</div>
					{/if}
				</div>

				<!-- Floating ghost jacket -->
				<div
					class="pointer-events-none absolute z-20 transition-all duration-[1600ms] ease-in-out motion-reduce:transition-none {jacket.possessed
						? 'jacket-possess'
						: 'jacket-float'}"
					style="left:{jacket.x}%; top:{jacket.y}%; transform: translate(-50%, -50%) rotate({jacket.rot}deg) scale({jacket.scale});"
				>
					<img
						src={jacketSrc}
						alt=""
						class="h-16 w-20 drop-shadow-[0_0_12px_rgba(125,211,252,0.8)] sm:h-20 sm:w-24"
						width="96"
						height="80"
					/>
					{#if !jacket.possessed}
						<div
							class="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-black/50 px-1.5 text-[9px] font-bold whitespace-nowrap text-[#7dd3fc]"
						>
							{m.firewall_jacket_label()}
						</div>
					{/if}
				</div>

				<!-- Alice Huang -->
				<div class="relative flex w-[38%] flex-col items-center">
					<div class="relative">
						<img
							src={alicePortrait}
							alt={m.firewall_alice_name()}
							class="size-20 rounded-[18px] border-3 border-[#b3263a] bg-paper object-cover shadow-[3px_3px_0_rgba(179,38,58,0.5)] sm:size-24"
							width="96"
							height="96"
						/>
						<div
							class="absolute -top-1 -right-1 rounded-full bg-[#b3263a] px-1.5 py-0.5 text-[9px] font-bold text-white shadow"
						>
							{m.firewall_spy_badge()}
						</div>
					</div>
					<p
						class="mt-1 rounded bg-[#b3263a]/80 px-2 py-0.5 text-[11px] font-bold text-white"
						dir="auto"
					>
						{m.firewall_alice_name()}
					</p>
					{#if aliceLine}
						<div
							class="speech-bubble mt-1 max-w-[10rem] rounded-xl border-2 border-[#b3263a] bg-paper p-1.5 text-[10px] font-bold text-ink shadow-[2px_2px_0_var(--color-ink)]"
							dir="auto"
						>
							{aliceLine}
						</div>
					{/if}
				</div>
			</div>
		</div>

		<p class="text-sm leading-snug" dir="auto">
			{m.firewall_goal({ quota: QUOTA, turns: MAX_TURNS })}
		</p>

		<!-- The checkpoint itself: tower, lanterns, tunnel mouths, censor drones and quota board -->
		<div class="checkpoint-art">
			<FirewallCheckpoint
				swept={game.swept}
				suspicion={game.suspicion}
				delivered={game.delivered}
				quota={QUOTA}
				proxies={game.proxies}
			/>
		</div>

		{#if !started}
			<StartCard
				title={m.firewall_start_title()}
				body={m.firewall_start_body()}
				button={m.firewall_start_button()}
				onstart={startRun}
			/>
		{:else}
			<div
				data-tutorial="hud"
				class="flex flex-col gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-3 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<div
					class="flex items-center justify-between gap-2 font-display text-xs font-bold tabular-nums"
				>
					<span dir="auto"
						>{m.firewall_round({
							round: Math.min(game.turn + 1, MAX_TURNS),
							total: MAX_TURNS
						})}</span
					>
					{#key game.delivered}
						<span
							dir="auto"
							class="pop-in delivered-pop {game.delivered >= QUOTA ? 'quota-met' : ''}"
							style:color={game.delivered >= QUOTA ? '#1f9d55' : undefined}
							>{m.firewall_delivered({ count: game.delivered, quota: QUOTA })}</span
						>
					{/key}
					{#key game.proxies}
						<span dir="auto" class="pop-in proxies-pop"
							>{m.firewall_proxies({ count: game.proxies })}</span
						>
					{/key}
				</div>
				<div
					class="flex items-center justify-between gap-2 font-display text-xs font-bold tabular-nums"
				>
					<span dir="auto">{m.firewall_suspicion({ value: Math.round(game.suspicion) })}</span>
					<span>{MAX_SUSPICION}%</span>
				</div>
				<FirewallSuspicionGauge
					value={game.suspicion}
					max={MAX_SUSPICION}
					label={m.firewall_suspicion({ value: Math.round(game.suspicion) })}
				/>
			</div>

			{#if game.status === 'playing' && game.crate}
				{#key game.crate}
					<div
						class="sticker pop-in rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand p-4 shadow-(--shadow-hard) {game
							.crate.heat >= 12
							? 'crate-hot'
							: ''}"
					>
						<div class="flex items-start gap-3">
							<FirewallCrate
								kind={game.crate.kind}
								size={game.crate.size}
								heat={game.crate.heat}
								class="w-20 shrink-0 sm:w-24"
							/>
							<div class="min-w-0 flex-1">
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
						</div>
						{#if game.crate.kind === 'winnie'}
							<div
								class="mt-2 flex items-center gap-2 rounded-[10px_6px_12px_8px] border-2 border-tie-red bg-tie-red/10 p-2"
							>
								<img
									src={cameoPortrait('xi')}
									alt={m.firewall_xi_name()}
									class="size-10 rounded-full border-2 border-ink object-cover"
									width="40"
									height="40"
								/>
								<p class="text-xs font-bold text-tie-red" dir="auto">🐻 {m.firewall_xi_winnie()}</p>
							</div>
						{:else if game.crate.kind === 'tiktok'}
							<div
								class="mt-2 rounded-[10px_6px_12px_8px] border-2 border-ink bg-black px-2 py-1.5 text-xs font-bold text-white"
								dir="auto"
							>
								♪ {m.firewall_tiktok_hint()}
							</div>
						{:else if game.crate.kind === 'temu'}
							<div
								class="mt-2 rounded-[10px_6px_12px_8px] border-2 border-ink bg-[#f97316]/20 px-2 py-1.5 text-xs font-bold text-ink"
								dir="auto"
							>
								🛒 {m.firewall_temu_hint()}
							</div>
						{/if}
					</div>
				{/key}

				<div data-tutorial="tunnels" class="grid grid-cols-4 gap-2">
					{#each LANE_TIERS as tier, lane (lane)}
						{@const swept = game.swept.includes(lane)}
						<button
							type="button"
							class="btn-chunky flex min-h-24 flex-col items-center justify-center gap-1 px-1 py-2 text-center {swept
								? 'bg-tie-red text-paper motion-safe:animate-pulse'
								: 'bg-paper'}"
							aria-label={m.firewall_gate({
								number: lane + 1,
								tier,
								heat: deliveryHeat(tier, game.crate)
							})}
							onclick={() => choose(lane)}
						>
							<FirewallTunnel
								{tier}
								{swept}
								heat={deliveryHeat(tier, game.crate)}
								class="w-full max-w-16 sm:max-w-20"
							/>
							<span class="font-display text-lg leading-none font-bold">{lane + 1}</span>
							<span class="text-xs leading-none">{m.firewall_tier({ tier })}</span>
							<span class="text-xs leading-none">+{deliveryHeat(tier, game.crate)}</span>
							{#if swept}<span class="rounded border border-current px-1 text-[10px] font-bold"
									>{m.firewall_scan()}</span
								>{/if}
						</button>
					{/each}
				</div>

				<div class="grid grid-cols-2 gap-2">
					<button
						type="button"
						data-tutorial="wait"
						class="btn-chunky bg-khaki px-2 py-2 text-xs"
						class:wait-pulse={game.suspicion >= 70}
						onclick={waitTurn}>{m.firewall_wait()}</button
					>
					<button
						type="button"
						data-tutorial="proxy"
						class="btn-chunky bg-sky px-2 py-2 text-xs"
						class:proxy-ready={game.proxies > 0 && game.suspicion >= 70}
						disabled={game.proxies <= 0}
						onclick={useProxy}>{m.firewall_proxy({ count: game.proxies })}</button
					>
				</div>

				{#if game.last}
					<p
						class="rounded-[10px_6px_12px_8px] border-2 border-ink px-3 py-2 text-center text-sm font-bold {game
							.last.outcome === 'seized' || game.last.outcome === 'expired'
							? 'bg-tie-red/15 text-tie-red'
							: game.last.outcome === 'delivered'
								? 'bg-[#86efac]/40 text-ink'
								: game.last.outcome === 'proxy'
									? 'bg-sky/60 text-ink'
									: 'bg-sand text-ink'}"
						dir="auto"
						aria-live="polite"
					>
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
				{#if floatText}
					{#key floatText.key}
						<div
							class="float-score pointer-events-none absolute top-1/2 left-1/2 z-30 -translate-x-1/2 font-display text-4xl font-bold text-explosion-yellow drop-shadow-[2px_2px_0_#111]"
						>
							{floatText.text}
						</div>
					{/key}
				{/if}
				{#if catchStreak >= 2 && game.status === 'playing'}
					{#key catchStreak}
						<div
							class="streak-pop pointer-events-none absolute top-[38%] left-1/2 z-30 -translate-x-1/2 rounded-full border-2 border-ink px-3 py-1 font-display text-sm font-bold shadow-[2px_2px_0_var(--color-ink)] {catchStreak >=
							5
								? 'streak-hot bg-tie-red text-paper'
								: 'bg-explosion-yellow'}"
							dir="auto"
						>
							{m.firewall_streak({ count: catchStreak })}
						</div>
					{/key}
				{/if}
			{/if}
		{/if}
	</section>

	<GameOverModal
		open={showResult}
		score={game.score}
		mode="firewall"
		{modeName}
		outcome={game.status === 'won' ? 'won' : 'lost'}
		{isNewBest}
		title={game.status === 'won'
			? m.firewall_result_win({ quota: QUOTA })
			: m.firewall_result_lose()}
		onRetry={restart}
		onRevive={game.status === 'lost' ? revive : undefined}
	>
		<p class="text-sm font-bold" dir="auto">
			{m.firewall_delivered({ count: game.delivered, quota: QUOTA })}
		</p>
	</GameOverModal>
</GameShell>

<InteractiveTutorial
	open={showTutorial}
	title={m.firewall_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.firewall_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>

<style>
	/*
	 * On a short window the controls come before the checkpoint art, and on a laptop screen the
	 * character scene gives way entirely, so the tunnels and the start button stay above the fold.
	 * The checkpoint is decorative (aria-hidden), so moving it below the controls loses nothing.
	 */
	@media (max-height: 1100px) {
		.checkpoint-art {
			order: 99;
		}
	}

	@media (max-height: 820px) {
		.scene {
			display: none;
		}
	}

	.jacket-float {
		animation: jacket-float 2.8s ease-in-out infinite alternate;
		filter: drop-shadow(0 0 10px rgba(125, 211, 252, 0.7));
	}
	.jacket-possess {
		filter: drop-shadow(0 0 18px rgba(125, 211, 252, 1));
		z-index: 30;
	}
	.possessed-jensen {
		animation: possessed-shake 0.18s linear infinite alternate;
		filter: saturate(1.4) drop-shadow(0 0 10px rgba(125, 211, 252, 0.9));
	}
	.speech-bubble {
		animation: pop-in 180ms ease-out;
	}
	@keyframes jacket-float {
		from {
			margin-top: 0px;
		}
		to {
			margin-top: -10px;
		}
	}
	@keyframes possessed-shake {
		from {
			transform: rotate(-1.5deg) translateY(0);
		}
		to {
			transform: rotate(1.5deg) translateY(-1px);
		}
	}
	@keyframes pop-in {
		from {
			opacity: 0;
			transform: scale(0.92);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}
	.fx-shake {
		animation: firewall-shake 0.42s linear;
	}
	.fx-pop {
		animation: firewall-pop 0.38s ease-out;
	}
	@keyframes firewall-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		20% {
			transform: translateX(-6px) rotate(-0.5deg);
		}
		40% {
			transform: translateX(6px) rotate(0.5deg);
		}
		60% {
			transform: translateX(-4px);
		}
		80% {
			transform: translateX(4px);
		}
	}
	@keyframes firewall-pop {
		0% {
			transform: scale(1);
		}
		35% {
			transform: scale(1.015);
		}
		100% {
			transform: scale(1);
		}
	}
	.float-score {
		animation: float-score 950ms cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
	}
	@keyframes float-score {
		0% {
			opacity: 0;
			transform: translate(-50%, 14px) scale(0.7) rotate(-6deg);
		}
		18% {
			opacity: 1;
			transform: translate(-50%, -22px) scale(1.18) rotate(3deg);
		}
		40% {
			opacity: 1;
			transform: translate(-50%, -34px) scale(1) rotate(-2deg);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -76px) scale(0.96) rotate(0deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fx-shake,
		.fx-pop,
		.jacket-float,
		.possessed-jensen,
		.speech-bubble,
		.float-score,
		.streak-pop,
		.deliver-flash,
		.bust-flash,
		.wait-pulse {
			animation: none;
		}
	}
	.quota-met {
		color: #1f9d55;
		text-shadow: 0 0 8px rgba(57, 217, 138, 0.35);
	}
	.streak-hot {
		box-shadow:
			2px 2px 0 var(--color-ink),
			0 0 12px rgba(229, 72, 77, 0.75);
	}
	.streak-pop {
		animation: streak-pop 700ms cubic-bezier(0.2, 1.3, 0.4, 1) forwards;
	}
	@keyframes streak-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 10px) scale(0.7);
		}
		25% {
			opacity: 1;
			transform: translate(-50%, -6px) scale(1.12);
		}
		55% {
			transform: translate(-50%, 2px) scale(0.96);
		}
		100% {
			opacity: 0.95;
			transform: translate(-50%, 0) scale(1);
		}
	}
	.proxy-flash {
		animation: deliver-flash 420ms ease-out forwards;
	}
	.deliver-flash {
		animation: deliver-flash 420ms ease-out forwards;
	}
	.bust-flash {
		animation: bust-flash 420ms ease-out forwards;
	}
	@keyframes deliver-flash {
		0% {
			opacity: 0;
			box-shadow: inset 0 0 0 0 rgba(57, 217, 138, 0);
		}
		20% {
			opacity: 1;
			box-shadow: inset 0 0 0 4px rgba(57, 217, 138, 0.7);
		}
		100% {
			opacity: 0;
			box-shadow: inset 0 0 0 0 rgba(57, 217, 138, 0);
		}
	}
	@keyframes bust-flash {
		0% {
			opacity: 0;
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	.proxy-ready {
		animation: proxy-ready 1s ease-in-out infinite;
	}
	@keyframes proxy-ready {
		0%,
		100% {
			transform: scale(1);
			box-shadow: 4px 4px 0 var(--color-ink);
		}
		50% {
			transform: scale(1.04);
			box-shadow:
				4px 4px 0 var(--color-ink),
				0 0 0 3px rgba(112, 184, 255, 0.45);
		}
	}
	.wait-pulse {
		animation: wait-pulse 1s ease-in-out infinite;
	}
	@keyframes wait-pulse {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.04);
			box-shadow:
				4px 4px 0 var(--color-ink),
				0 0 0 3px rgba(245, 200, 58, 0.35);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wait-pulse {
			animation: none;
		}
		.proxy-ready {
			animation: none;
		}
	}
	.proxies-pop {
		animation: delivered-pop 500ms cubic-bezier(0.2, 1.3, 0.4, 1);
	}
	.delivered-pop {
		animation: delivered-pop 500ms cubic-bezier(0.2, 1.3, 0.4, 1);
	}
	@keyframes delivered-pop {
		0% {
			transform: scale(0.85);
			filter: brightness(1);
		}
		40% {
			transform: scale(1.25);
			filter: brightness(1.2);
		}
		100% {
			transform: scale(1);
			filter: brightness(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.delivered-pop,
		.proxies-pop {
			animation: none;
		}
	}
	.crate-hot {
		border-color: var(--color-tie-red);
		animation: crate-hot 1.1s ease-in-out infinite;
	}
	@keyframes crate-hot {
		0%,
		100% {
			box-shadow: var(--shadow-hard);
		}
		50% {
			box-shadow:
				4px 4px 0 var(--color-ink),
				0 0 0 3px rgba(229, 72, 77, 0.2);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.crate-hot {
			animation: none;
		}
	}
</style>
