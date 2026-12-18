<!--
	Meat Grinder: 3-lane defense. Soviet soldiers march down, you send your soldiers up through
	gates that modify the batch. Defend the base, survive waves. The field is drawn on the canvas
	by MeatGrinderRenderer (mud, trenches, wire, gate banners, marching sprites, weather), while
	the send buttons below it mirror each lane's gate effect.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { createRestingLoop, prefersReducedMotion } from '#lib/game/loop.js';
	import {
		BASE_HP,
		LANES,
		MAX_READY,
		applyGate,
		heatMultiplier,
		isPositiveGate
	} from '#lib/game/meatgrinder/engine.js';
	import {
		DIVIDER,
		FIELD_PAD,
		MeatGrinderRenderer,
		compactCount,
		gateText
	} from '#lib/game/meatgrinder/render.js';
	import { m } from '#lib/paraglide/messages.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { MeatGrinderGame } from '#lib/stores/meatgrinderGame.svelte.js';
	import IconArrowUp from '~icons/lucide/arrow-up';
	import IconDivide from '~icons/lucide/divide';
	import IconFlag from '~icons/lucide/flag';
	import IconFlame from '~icons/lucide/flame';
	import IconHeart from '~icons/lucide/heart';
	import IconHelp from '~icons/lucide/circle-help';
	import IconMinus from '~icons/lucide/minus';
	import IconPause from '~icons/lucide/pause';
	import IconPlane from '~icons/lucide/plane';
	import IconPlay from '~icons/lucide/play';
	import IconPlus from '~icons/lucide/plus';
	import IconRotate from '~icons/lucide/rotate-ccw';
	import IconUsers from '~icons/lucide/users';
	import IconX from '~icons/lucide/x';
	import { tutorialSteps } from './tutorial.js';

	const reducedMotion = typeof window !== 'undefined' && prefersReducedMotion();
	const game = new MeatGrinderGame({ reducedMotion });
	const renderer = new MeatGrinderRenderer(reducedMotion);
	const modeName = m.mode_meatgrinder_name();
	// Phones need every pixel of height for the field: the slim banner there (and on any short,
	// sideways screen), the full one elsewhere
	const narrow = new MediaQuery('max-width: 639px', false);
	const short = new MediaQuery('max-height: 520px', false);
	const waveLabel = (number: number) => m.meatgrinder_wave_label({ number });
	onDestroy(() => game.destroy());

	let showTutorial = $state(false);
	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	// The field moves on the start screen and during a battle; paused or over, the loop lets the
	// last shake and smoke settle and then rests until the status changes
	const animating = $derived(game.status === 'ready' || game.status === 'playing');
	const loop = createRestingLoop(
		() => draw(),
		() => animating,
		1500
	);
	let prevBaseHp = BASE_HP;
	let prevWave = 1;
	let hurtCount = $state(0);
	let scorePop = $state<{ text: string; key: number } | null>(null);
	let scorePopKey = 0;

	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('meatgrinder');
		if (import.meta.env.DEV)
			(window as unknown as { __ww3_meatgrinder?: MeatGrinderGame }).__ww3_meatgrinder = game;
		loop.wake();
		// A resting loop still repaints when the field changes size (a resize clears the canvas)
		const observer = new ResizeObserver(() => {
			if (loop.resting) draw();
		});
		if (wrap) observer.observe(wrap);
		return () => {
			observer.disconnect();
			loop.stop();
		};
	});

	const CONFIRM_MS = 3000;
	let confirmingRestart = $state(false);
	let confirmTimer: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(confirmTimer));

	function newGame() {
		clearTimeout(confirmTimer);
		if (confirmingRestart || game.status === 'ready' || game.status === 'over') {
			confirmingRestart = false;
			game.start();
			return;
		}
		confirmingRestart = true;
		confirmTimer = setTimeout(() => (confirmingRestart = false), CONFIRM_MS);
	}

	const running = $derived(game.status === 'playing' || game.status === 'paused');
	const canSend = $derived(game.status === 'playing' && game.ready > 0);
	const strikePct = $derived(Math.floor(game.strikeCharge * 100));
	const strikeReady = $derived(game.status === 'playing' && game.strikeCharge >= 1);
	const hpRatio = $derived(Math.max(0, game.baseHp / BASE_HP));
	// Lines the send buttons up under the lanes: same padding as the field, a trench-wide gap
	const laneGrid = `padding-inline: ${FIELD_PAD + DIVIDER / 2}px; column-gap: ${DIVIDER}px;`;
	// One little icon per gate effect, so a lane's outcome reads at a glance
	const GATE_ICONS = {
		add: IconPlus,
		subtract: IconMinus,
		multiply: IconX,
		divide: IconDivide
	};

	function openHelp() {
		game.pause();
		showTutorial = true;
	}

	function sendLane(lane: number) {
		if (!canSend) return;
		game.sendLane(lane);
	}

	function callAirstrike() {
		if (!strikeReady) return;
		game.airstrike();
		renderer.airstrike();
	}

	function onKeyDown(event: KeyboardEvent) {
		if (showTutorial || event.altKey || event.ctrlKey || event.metaKey) return;
		if (event.key === 'p' || event.key === 'Escape') {
			if (game.status === 'playing' || game.status === 'paused') {
				event.preventDefault();
				game.togglePause();
			}
			return;
		}
		if (game.status !== 'playing') return;
		const map: Record<string, number> = {
			'1': 0,
			'2': 1,
			'3': 2,
			a: 0,
			s: 1,
			d: 2,
			ArrowLeft: 0,
			ArrowDown: 1,
			ArrowRight: 2
		};
		const lane = map[event.key];
		if (lane !== undefined) {
			event.preventDefault();
			sendLane(lane);
		}
	}

	$effect(() => {
		if (animating) loop.wake();
	});

	function draw() {
		const c = canvas;
		const w = wrap;
		if (!c || !w) return;
		const ctx = c.getContext('2d');
		if (!ctx) return;

		if (game.status === 'ready') {
			prevBaseHp = game.baseHp;
			prevWave = game.wave;
		}
		if (game.baseHp < prevBaseHp) {
			hurtCount += 1;
			haptic().play(0.3);
		}
		if (game.wave > prevWave && game.status === 'playing') {
			scorePopKey += 1;
			const k = scorePopKey;
			// Same bonus as the engine's wave clear, heat multiplier included
			scorePop = { text: `+${Math.round(game.wave * 50 * heatMultiplier(game.heat))}`, key: k };
			setTimeout(() => {
				if (scorePop?.key === k) scorePop = null;
			}, 1100);
		}
		prevBaseHp = game.baseHp;
		prevWave = game.wave;

		renderer.frame(
			c,
			ctx,
			w.clientWidth,
			w.clientHeight,
			{
				status: game.status,
				units: game.units,
				gates: game.gates,
				baseHp: game.baseHp,
				maxHp: BASE_HP,
				wave: game.wave,
				waveLabel
			},
			performance.now()
		);
	}
</script>

<svelte:window onkeydown={onKeyDown} />

<GameShell
	title={modeName}
	score={game.score}
	best={game.best}
	confirmLeave={running}
	onQuit={() => game.forfeit()}
	compact={narrow.current || short.current}
>
	{#snippet actions()}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			aria-label={m.meatgrinder_help_button()}
			onclick={openHelp}
		>
			<IconHelp class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline">{m.meatgrinder_help_button()}</span>
		</button>
		{#if running}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}<IconPlay class="size-4" aria-hidden="true" /><span
						class="hidden sm:inline">{m.game_resume()}</span
					>{:else}<IconPause class="size-4" aria-hidden="true" /><span class="hidden sm:inline"
						>{m.game_pause()}</span
					>{/if}
			</button>
		{/if}
		<button
			type="button"
			class="btn-chunky px-2 py-1 text-sm sm:px-3"
			class:bg-explosion-yellow={confirmingRestart}
			aria-label={confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()}
			onclick={newGame}
		>
			<IconRotate class="size-4" aria-hidden="true" />
			<span class="hidden sm:inline"
				>{confirmingRestart ? m.meatgrinder_new_game_confirm() : m.meatgrinder_new_game()}</span
			>
		</button>
	{/snippet}

	<!-- A sideways phone puts the HUD and the airstrike beside the field instead of above and below it -->
	<div
		class="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-2 pb-1 lg:max-w-lg [@media(max-height:520px)]:grid [@media(max-height:520px)]:max-w-2xl [@media(max-height:520px)]:grid-cols-[minmax(0,1fr)_11rem] [@media(max-height:520px)]:grid-rows-[auto_minmax(0,1fr)] [@media(max-height:520px)]:gap-x-3"
	>
		<!-- HUD: wave, troops ready to send, base HP -->
		<div
			data-tutorial="hud"
			class="flex items-stretch gap-1.5 font-display font-bold [@media(max-height:520px)]:col-start-2 [@media(max-height:520px)]:flex-wrap"
		>
			<div
				class="hud-chip"
				title={m.meatgrinder_wave_label({ number: game.wave })}
				aria-label={m.meatgrinder_wave_label({ number: game.wave })}
				role="group"
			>
				<IconFlag class="size-4 shrink-0 text-tie-red" aria-hidden="true" />
				{#key game.wave}<span class="pop-in tabular-nums" aria-hidden="true">{game.wave}</span
					>{/key}
			</div>
			<div
				class="hud-chip"
				title={m.meatgrinder_soldiers()}
				aria-label="{m.meatgrinder_soldiers()}: {game.ready}"
				role="group"
			>
				<IconUsers class="size-4 shrink-0 text-flag-blue" aria-hidden="true" />
				<span class="relative flex flex-col leading-none" aria-hidden="true">
					<span class="tabular-nums">{game.ready}</span>
					<span class="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-ink/15">
						<span
							class="block h-full bg-flag-blue"
							style:width="{Math.round((game.ready / MAX_READY) * 100)}%"
						></span>
					</span>
				</span>
			</div>
			<div
				class="hud-chip min-w-0 flex-1 [@media(max-height:520px)]:basis-full"
				role="meter"
				aria-label={m.meatgrinder_base_hp({ hp: game.baseHp })}
				aria-valuemin={0}
				aria-valuemax={BASE_HP}
				aria-valuenow={game.baseHp}
			>
				<IconHeart class="size-4 shrink-0 fill-tie-red text-ink" aria-hidden="true" />
				<span
					class="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-ink bg-ink/15"
				>
					<span
						class="hp-fill absolute inset-y-0 start-0 {hpRatio > 0.5
							? 'bg-[#3f9d55]'
							: hpRatio > 0.25
								? 'bg-explosion-yellow'
								: 'bg-tie-red'}"
						style:width="{Math.round(hpRatio * 100)}%"
					></span>
				</span>
				{#key game.baseHp}<span class="pop-in w-7 text-end tabular-nums" aria-hidden="true"
						>{game.baseHp}</span
					>{/key}
			</div>
		</div>

		<!-- The field and its lane controls, one sticker card; lanes are spatial, so always LTR -->
		<div
			data-playfield
			class="relative flex flex-[1_0_auto] flex-col overflow-hidden [@media(max-height:520px)]:col-start-1 [@media(max-height:520px)]:row-span-2 [@media(max-height:520px)]:row-start-1 rounded-[12px_6px_14px_8px] border-3 border-ink bg-[#8b7a52] shadow-[3px_3px_0_var(--color-ink)]"
		>
			<!-- A sideways phone has no room for the full-height field; the lane buttons must stay on screen -->
			<div
				class="relative min-h-64 flex-1 [@media(max-height:520px)]:min-h-32 bg-[url(/assets/backgrounds/meatgrinder.svg)] bg-size-[100%_100%]"
				bind:this={wrap}
				data-tutorial="field"
			>
				<canvas
					bind:this={canvas}
					class="absolute inset-0 h-full w-full"
					aria-label={m.mode_meatgrinder_name()}
				></canvas>
				{#key hurtCount}
					{#if hurtCount > 0 && game.status === 'playing'}
						<div class="hurt pointer-events-none absolute inset-0 border-8 border-tie-red"></div>
					{/if}
				{/key}
				{#if scorePop}
					{#key scorePop.key}
						<div
							class="score-pop pointer-events-none absolute top-[calc(30%+34px)] left-1/2 z-20 -translate-x-1/2 font-display text-3xl font-bold text-explosion-yellow drop-shadow-[2px_2px_0_#111]"
						>
							{scorePop.text}
						</div>
					{/key}
				{/if}
				{#if game.status === 'ready'}
					<div
						class="absolute inset-0 flex overflow-y-auto bg-[#1a1208]/35 p-4 [@media(max-height:520px)]:p-2"
					>
						<div
							class="sticker pop-in m-auto flex max-w-xs flex-col items-center gap-3 bg-paper p-5 text-center text-ink [@media(max-height:520px)]:max-w-md [@media(max-height:520px)]:gap-1.5 [@media(max-height:520px)]:p-3"
							style="--tilt: -1.5deg"
						>
							<h2 class="font-display text-2xl leading-tight font-bold">
								{m.meatgrinder_start_title()}
							</h2>
							<!-- No room on a sideways phone: the rules stay one tap away under How to play -->
							<p class="text-sm leading-relaxed opacity-80 [@media(max-height:520px)]:hidden">
								{m.meatgrinder_start_body()}
							</p>
							<button
								type="button"
								class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold"
								onclick={() => game.start()}>{m.meatgrinder_start_button()}</button
							>
						</div>
					</div>
				{:else if game.status === 'paused'}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#1a1208]/55 text-[#fffdf4]"
					>
						<p class="font-display text-2xl font-bold">{m.game_paused()}</p>
						<button
							type="button"
							class="btn-chunky bg-explosion-yellow px-6 py-2 font-display font-bold"
							onclick={() => game.resume()}>{m.game_resume()}</button
						>
					</div>
				{/if}
			</div>

			<!-- One send button under each lane: what the gate turns the ready troops into -->
			<div
				data-tutorial="gates"
				class="trench-strip grid grid-cols-3 border-t-3 border-[#111] pt-2 pb-2.5"
				style={laneGrid}
			>
				{#each { length: LANES }, lane}
					{@const g = game.gates[lane]}
					{@const positive = g ? isPositiveGate(g) : true}
					{@const result = g ? applyGate(game.ready, g) : game.ready}
					{@const GateIcon = g ? GATE_ICONS[g.kind] : IconPlus}
					<button
						type="button"
						class="send-btn btn-chunky relative flex min-w-0 flex-col items-center gap-0 px-1 py-1 leading-none {positive
							? 'bg-flag-blue'
							: 'bg-tie-red'}"
						disabled={!canSend}
						aria-label="{m.meatgrinder_send_lane({ lane: lane + 1 })}: {g
							? gateText(g)
							: ''} → {result}"
						onclick={() => sendLane(lane)}
					>
						<span
							class="absolute start-1 -top-1.5 rounded-[4px] border-2 border-[#111] bg-[#fffdf4] px-1 font-display text-[10px] leading-3 font-bold text-[#111]"
							aria-hidden="true">{lane + 1}</span
						>
						<span
							class="flex items-center gap-0.5 font-display text-2xl font-bold"
							aria-hidden="true"
						>
							<IconArrowUp class="size-4 shrink-0" />
							<span class="tabular-nums">{compactCount(result)}</span>
						</span>
						<span
							class="flex items-center justify-center gap-0.5 font-display text-xs font-bold tabular-nums opacity-90"
							dir="ltr"
							aria-hidden="true"
						>
							{#if g}<GateIcon class="size-3 shrink-0" />{/if}
							<span>{compactCount(game.ready)} {g ? gateText(g) : ''}</span>
						</span>
					</button>
				{/each}
			</div>
		</div>

		<!-- Grind multiplier and the airstrike charge -->
		<div
			class="flex items-stretch gap-2 [@media(max-height:520px)]:col-start-2 [@media(max-height:520px)]:row-start-2 [@media(max-height:520px)]:flex-col [@media(max-height:520px)]:self-start"
		>
			<div
				class="hud-chip"
				role="meter"
				aria-label={m.meatgrinder_heat()}
				title={m.meatgrinder_heat()}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(game.heat * 100)}
			>
				<IconFlame
					class="size-5 shrink-0 {game.heat > 0.5 ? 'text-tie-red' : 'text-mustard'}"
					aria-hidden="true"
				/>
				<span class="tabular-nums" dir="ltr" aria-hidden="true"
					>×{heatMultiplier(game.heat).toFixed(1)}</span
				>
			</div>
			<button
				type="button"
				class="strike-btn btn-chunky relative flex-1 justify-between overflow-hidden px-3 py-1.5"
				class:strike-ready={strikeReady}
				disabled={!strikeReady}
				onclick={callAirstrike}
			>
				<span
					class="strike-fill absolute inset-y-0 start-0 bg-explosion-yellow"
					style:width="{strikePct}%"
					aria-hidden="true"
				></span>
				<span class="relative flex items-center gap-2 font-display font-bold">
					<IconPlane class="size-5 shrink-0 -rotate-45 rtl:rotate-[-135deg]" aria-hidden="true" />
					{m.meatgrinder_airstrike()}
				</span>
				<span class="relative font-display font-bold tabular-nums">{strikePct}%</span>
			</button>
		</div>
	</div>
</GameShell>

<GameOverModal
	open={game.status === 'over'}
	score={game.score}
	mode="meatgrinder"
	{modeName}
	isNewBest={game.isNewBest}
	title={m.meatgrinder_gameover_title()}
	onRetry={() => game.start()}
>
	<dl class="grid grid-cols-3 gap-2 text-sm">
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_waves()}</dt>
			<dd class="font-display text-2xl font-bold">{Math.max(0, game.wave - 1)}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_kills()}</dt>
			<dd class="font-display text-2xl font-bold">{game.kills}</dd>
		</div>
		<div class="flex flex-col items-center gap-1 rounded-md border-2 border-ink bg-sand p-2">
			<dt class="font-bold">{m.meatgrinder_stat_lost()}</dt>
			<dd class="font-display text-2xl font-bold">{BASE_HP - game.baseHp}</dd>
		</div>
	</dl>
</GameOverModal>

<InteractiveTutorial
	open={showTutorial}
	title={m.meatgrinder_tutorial_title()}
	steps={tutorialSteps()}
	closeLabel={m.meatgrinder_tutorial_close()}
	onclose={() => (showTutorial = false)}
/>

<style>
	.hud-chip {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.25rem 0.6rem;
		border: 3px solid var(--color-ink);
		border-radius: 10px 6px 12px 8px;
		background: var(--color-paper);
		box-shadow: 3px 3px 0 var(--color-ink);
		font-size: 0.95rem;
		line-height: 1;
	}
	.hp-fill,
	.strike-fill {
		transition: width 200ms ease-out;
	}
	/* The strip under the field: dark trench mud with plank shadows */
	.trench-strip {
		background-color: #3a2e1f;
		background-image:
			repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.045) 0 2px, transparent 2px 9px),
			repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.2) 0 1px, transparent 1px 7px);
	}
	/* The lane buttons sit on the dark trench strip, so their ink stays ink in both themes */
	.send-btn {
		color: #fffdf4;
		border-color: #111;
		box-shadow: 3px 3px 0 #111;
		text-shadow: 1px 1px 0 #111;
	}
	.send-btn:disabled {
		filter: saturate(0.35) brightness(0.85);
		box-shadow: 1px 1px 0 #111;
		translate: 1px 1px;
		cursor: not-allowed;
	}
	.strike-btn:disabled {
		cursor: not-allowed;
	}
	.strike-btn:disabled .strike-fill {
		opacity: 0.55;
	}
	.strike-ready {
		animation: strike-ready 900ms ease-in-out infinite;
	}
	@keyframes strike-ready {
		50% {
			transform: scale(1.03) rotate(-0.6deg);
		}
	}
	.hurt {
		animation: hurt 420ms ease-out forwards;
	}
	.score-pop {
		animation: score-pop 1100ms ease-out forwards;
	}

	@keyframes score-pop {
		0% {
			opacity: 0;
			transform: translate(-50%, 10px) scale(0.8);
		}
		15% {
			opacity: 1;
			transform: translate(-50%, 0) scale(1.05);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -36px) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.hurt,
		.score-pop,
		.strike-ready {
			animation: none;
		}
	}
</style>
