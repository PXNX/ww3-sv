<!--
	Heavy Crude Blend (backlog 3.16, Venezuela): the loading terminal. Heavy crude is too thick to
	move, so diluent is blended in; keep the mix inside the customer's quality band while the tank
	fills. Patience drains while the blend is off spec and ends the run at zero. Trim the pumps
	with the buttons or the arrow keys (up/down crude, left/right diluent).
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import BlendGauge from '#lib/components/BlendGauge.svelte';
	import BlendTerminalScene from '#lib/components/BlendTerminalScene.svelte';
	import BlendValveWheel from '#lib/components/BlendValveWheel.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import {
		HEAVY,
		LIGHT,
		TANK_QUOTA,
		adjustPump,
		createBlend,
		reviveBlend,
		stepBlend,
		type BlendState,
		type PumpKind
	} from '#lib/game/blend/state.js';
	import { juice } from '#lib/game/juice.svelte.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import IconDroplet from '~icons/lucide/droplet';
	import IconMinus from '~icons/lucide/minus';
	import IconPlus from '~icons/lucide/plus';
	import IconFlame from '~icons/lucide/flame';
	import IconTruck from '~icons/lucide/truck';
	import IconTriangleAlert from '~icons/lucide/triangle-alert';
	import IconCheck from '~icons/lucide/check';

	const KEY = ['blend', 'score'] as const;
	const modeName = m.mode_blend_name();
	const STEP_MS = 16;
	/** API degrees the gauge spans */
	const SCALE = 50;

	let game = $state<BlendState>(createBlend(createRandom(randomSeed())));
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let frame = 0;
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	let random = createRandom(randomSeed());

	onMount(() => {
		best = highscores().get(KEY);
	});

	onDestroy(() => cancelAnimationFrame(frame));

	function startLoop() {
		cancelAnimationFrame(frame);
		let last = performance.now();
		let carry = 0;
		frame = requestAnimationFrame(function loop(now: number) {
			carry = Math.min(200, carry + (now - last));
			last = now;
			while (carry >= STEP_MS && game.status === 'playing') {
				handle(stepBlend(game, STEP_MS, random));
				carry -= STEP_MS;
			}
			// No work left once the run is over: the next one restarts the loop
			frame = game.status === 'over' ? 0 : requestAnimationFrame(loop);
		});
	}

	function startRun() {
		started = true;
		startLoop();
	}

	function handle(events: ReturnType<typeof stepBlend>) {
		for (const event of events) {
			if (event.type === 'tank') {
				soundManager().play('chime');
				haptic().play(0.3);
				juice.celebrate(window.innerWidth / 2, window.innerHeight * 0.4, `+${event.bonus}`);
			} else if (event.type === 'out-of-spec') {
				soundManager().play('ui-error');
				haptic().play(0.4);
				juice.shake(5);
			} else if (event.type === 'back-in-spec') {
				soundManager().play('ding');
			} else if (event.type === 'over') {
				finish();
			}
		}
	}

	function finish() {
		const result = highscores().submit(KEY, Math.round(game.score));
		best = result.best;
		isNewBest = result.isNewBest;
		showResult = true;
	}

	/** Wins the customer back after a walkout */
	function revive() {
		game = reviveBlend(game);
		showResult = false;
		startLoop();
	}

	function restart() {
		startLoop();
		random = createRandom(randomSeed());
		game = createBlend(random);
		isNewBest = false;
		showResult = false;
	}

	function trim(pump: PumpKind, delta: number) {
		if (!started || game.status !== 'playing') return;
		game = adjustPump(game, pump, delta);
		soundManager().play('click', 0.4);
	}

	function onKey(event: KeyboardEvent) {
		if (!started || game.status !== 'playing') return;
		const pump =
			event.key === 'ArrowUp' || event.key === 'ArrowDown'
				? 'crude'
				: event.key === 'ArrowLeft' || event.key === 'ArrowRight'
					? 'diluent'
					: null;
		if (!pump) return;
		event.preventDefault();
		const minus = event.key === 'ArrowDown' || event.key === 'ArrowLeft';
		trim(pump, minus ? -0.1 : 0.1);
	}

	const round = (value: number) => Math.round(value * 10) / 10;
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} score={Math.round(game.score)} {best} compact>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
		<div class="sticker overflow-hidden p-1" style:--tilt="-0.6deg">
			<BlendTerminalScene class="w-full rounded-[4px_2px_5px_3px]" />
		</div>

		{#if !started}
			<StartCard
				title={m.blend_start_title()}
				body={m.blend_start_body()}
				button={m.blend_start_button()}
				onstart={startRun}
			/>
		{:else}
			<div
				class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
			>
				<span dir="auto">{m.blend_quality({ value: round(game.quality) })}</span>
				<span dir="auto">{m.blend_target({ target: round(game.target) })}</span>
				<span dir="auto">{m.blend_tanks({ tanks: game.tanks })} / {TANK_QUOTA}</span>
			</div>

			<!-- The loading terminal: the customer's console, the two pumps and the blend tank -->
			<div
				class="relative flex flex-col gap-2 overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-[linear-gradient(180deg,#cfe0e8,#e8e1bc)] p-3 shadow-(--shadow-hard)"
			>
				<!-- The quality console -->
				<div class="rounded-lg border-2 border-ink bg-paper px-2.5 pt-1.5 pb-2">
					<div class="flex items-center gap-2 font-display text-xs font-bold tabular-nums">
						<span class="flex items-center gap-1" dir="auto">
							<IconDroplet class="size-4" aria-hidden="true" />
							{m.blend_quality({ value: round(game.quality) })}
						</span>
						<span class="opacity-70" dir="auto">
							{m.blend_target({ target: round(game.target) })}
						</span>
						<span
							class="ms-auto grid size-6 place-items-center rounded-full border-2 border-ink {game.inBand
								? 'bg-khaki'
								: 'blend-alarm bg-tie-red text-paper'}"
							aria-hidden="true"
						>
							{#if game.inBand}
								<IconCheck class="size-4" />
							{:else}
								<IconTriangleAlert class="size-4" />
							{/if}
						</span>
					</div>
					<!-- The gauge: the customer's band and the mix's needle -->
					<BlendGauge
						quality={game.quality}
						target={game.target}
						bandHalf={game.bandHalf}
						inBand={game.inBand}
						scale={SCALE}
						heavy={HEAVY}
						light={LIGHT}
						heavyLabel={m.blend_heavy()}
						lightLabel={m.blend_light()}
					/>
				</div>

				<!-- The two pumps, feeding the tank below -->
				<div class="flex gap-3">
					{#each [{ pump: 'crude' as const, value: game.crude, angle: game.crude * 270, title: m.blend_crude(), color: 'var(--color-stage)' }, { pump: 'diluent' as const, value: game.diluent, angle: game.diluent * 270, title: m.blend_diluent(), color: 'var(--color-flag-blue)' }] as entry (entry.pump)}
						<div class="flex flex-1 flex-col items-center gap-1">
							<div class="flex items-center justify-center gap-1">
								<svg
									viewBox="-14 -14 28 28"
									class="size-5 shrink-0"
									aria-hidden="true"
									focusable="false"
								>
									<BlendValveWheel angle={entry.angle} />
								</svg>
								<p class="text-xs font-bold">{entry.title}</p>
							</div>
							<div
								class="relative h-36 w-full overflow-hidden rounded-[8px_4px_9px_5px] border-2 border-ink bg-paper"
								aria-hidden="true"
							>
								<span
									class="absolute inset-x-0 bottom-0 transition-[height] duration-200"
									style:height="{entry.value * 100}%"
									style:background={entry.color}
								></span>
								<span class="absolute inset-x-0 h-0.5 bg-ink/30" style:bottom="{entry.value * 100}%"
								></span>
								<!-- the sight-glass ticks -->
								{#each [20, 40, 60, 80] as tick (tick)}
									<span class="absolute right-1 h-px w-2.5 bg-ink/35" style:bottom="{tick}%"></span>
								{/each}
								<!-- bubbles rising in the liquid -->
								{#each [0, 1, 2, 3] as bubble (bubble)}
									<span
										class="blend-bubble absolute bottom-1 size-1.5 rounded-full bg-white/50"
										style:left="{18 + bubble * 22}%"
										style:animation-delay="{bubble * 0.45}s"
										style:animation-duration="{1.6 + bubble * 0.3}s"
									></span>
								{/each}
								<!-- the brass caps of the sight glass -->
								<span class="absolute inset-x-0 top-0 h-1.5 border-b-2 border-ink bg-mustard"
								></span>
								<span class="absolute inset-x-0 bottom-0 h-1.5 border-t-2 border-ink bg-mustard"
								></span>
								<span
									class="absolute top-2.5 right-1 rounded-full border border-ink bg-paper px-1 text-[0.6rem] font-bold tabular-nums"
								>
									{Math.round(entry.value * 100)}%
								</span>
							</div>
							<div class="flex w-full gap-1">
								<button
									type="button"
									class="btn-chunky flex-1 justify-center px-1 py-1.5 disabled:opacity-50"
									aria-label="{entry.title} −"
									disabled={game.status !== 'playing' || entry.value <= 0}
									onclick={() => trim(entry.pump, -0.1)}
								>
									<IconMinus class="size-4" aria-hidden="true" />
								</button>
								<button
									type="button"
									class="btn-chunky flex-1 justify-center px-1 py-1.5 disabled:opacity-50"
									aria-label="{entry.title} +"
									disabled={game.status !== 'playing' || entry.value >= 1}
									onclick={() => trim(entry.pump, 0.1)}
								>
									<IconPlus class="size-4" aria-hidden="true" />
								</button>
							</div>
						</div>
					{/each}
				</div>

				<!-- The blend tank, the loaded ones and the customer's patience burning down -->
				<div class="flex flex-col gap-1.5">
					<div class="flex items-center gap-2 text-xs font-bold">
						<IconTruck class="size-4 shrink-0" aria-hidden="true" />
						<span class="w-20 shrink-0">{m.blend_tank_label()}</span>
						<div class="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-paper">
							<div
								class="h-full"
								style:width="{game.filled * 100}%"
								style:background="linear-gradient(90deg, var(--color-stage) {game.crude * 60}%,
								var(--color-flag-blue))"
							></div>
						</div>
						<span class="shrink-0 tabular-nums">{game.tanks} / {TANK_QUOTA}</span>
					</div>
					<!-- one porthole per loaded tank -->
					<div class="flex gap-1" aria-hidden="true">
						{#each Array.from({ length: TANK_QUOTA }, (_, index) => index) as index (index)}
							<span
								class="h-2 flex-1 rounded-full border border-ink {index < game.tanks
									? 'bg-khaki'
									: 'bg-paper'}"
							></span>
						{/each}
					</div>
					<div class="flex items-center gap-2 text-xs font-bold">
						<IconFlame class="size-4 shrink-0 text-tie-red" aria-hidden="true" />
						<span class="w-20 shrink-0">{m.blend_patience_label()}</span>
						<div class="relative h-3 flex-1 rounded-full border-2 border-ink bg-paper">
							<div
								class="h-full rounded-full {game.patience < 0.3 ? 'bg-tie-red' : 'bg-mustard'}"
								style:width="{game.patience * 100}%"
							></div>
						</div>
					</div>
				</div>
			</div>

			{#if !showResult}
				<p
					class="flex items-center justify-center gap-1 text-center text-xs leading-snug font-bold opacity-70"
					dir="auto"
				>
					<IconDroplet class="size-3.5 shrink-0" aria-hidden="true" />
					{m.blend_hint()}
				</p>
			{/if}
		{/if}
	</section>

	<GameOverModal
		open={showResult}
		score={Math.round(game.score)}
		mode="blend"
		{modeName}
		outcome={game.status === 'won' ? 'won' : 'lost'}
		{isNewBest}
		title={game.status === 'won' ? m.blend_won_title() : m.blend_over_title()}
		onRetry={restart}
		onRevive={game.status === 'over' ? revive : undefined}
	>
		<p class="text-sm font-bold" dir="auto">
			{m.blend_over_line({ score: Math.round(game.score), tanks: game.tanks })}
		</p>
	</GameOverModal>
</GameShell>

<style>
	.blend-bubble {
		animation: blend-bubble 2s ease-in infinite;
	}
	.blend-alarm {
		animation: blend-alarm 0.7s ease-in-out infinite alternate;
	}

	@keyframes blend-bubble {
		0% {
			opacity: 0;
			translate: 0 0;
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: 0 -7rem;
		}
	}
	@keyframes blend-alarm {
		from {
			opacity: 0.5;
		}
		to {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.blend-bubble,
		.blend-alarm {
			animation: none;
		}
	}
</style>
