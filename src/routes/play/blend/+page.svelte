<!--
	Heavy Crude Blend (backlog 3.16, Venezuela): the loading terminal. Heavy crude is too thick to
	move, so diluent is blended in; keep the mix inside the customer's quality band while the tank
	fills. Patience drains while the blend is off spec and ends the run at zero. Trim the pumps
	with the buttons or the arrow keys (up/down crude, left/right diluent).
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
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
			frame = requestAnimationFrame(loop);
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
		if (!started) return;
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

	const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
	const at = (steps: number) => `${(steps / SCALE) * 100}%`;
	const round = (value: number) => Math.round(value * 10) / 10;
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} score={Math.round(game.score)} {best} compact>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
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

			<div
				class="relative flex flex-col gap-3 overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand p-3 shadow-(--shadow-hard)"
			>
				<!-- The quality gauge: the customer's band and the needle of the mix -->
				<div class="relative h-16" aria-hidden="true">
					<div class="absolute inset-x-0 top-9 h-4 rounded-full border-2 border-ink bg-paper">
						<span
							class="absolute inset-y-0 bg-explosion-yellow/80"
							style:left={at(clamp(game.target - game.bandHalf, 0, SCALE))}
							style:width={at(Math.min(SCALE, game.bandHalf * 2))}
						></span>
						<span class="absolute inset-y-0 w-0.5 bg-ink/60" style:left={at(game.target)}></span>
					</div>
					<div
						class="absolute top-1 -translate-x-1/2 transition-[left] duration-150"
						style:left={at(clamp(game.quality, 0, SCALE))}
					>
						<span
							class="block h-12 w-1.5 rounded-full {game.inBand
								? 'bg-explosion-yellow'
								: 'bg-tie-red'} shadow-[0_0_0_2px_var(--color-ink)]"
						></span>
					</div>
					<span class="absolute bottom-0 left-0 text-[0.65rem] font-bold opacity-70"
						>{m.blend_heavy()} {HEAVY}°</span
					>
					<span class="absolute right-0 bottom-0 text-[0.65rem] font-bold opacity-70"
						>{m.blend_light()} {LIGHT}°</span
					>
				</div>

				<!-- The two pumps -->
				<div class="flex gap-3">
					{#each [{ pump: 'crude' as const, value: game.crude, title: m.blend_crude(), color: 'bg-ink' }, { pump: 'diluent' as const, value: game.diluent, title: m.blend_diluent(), color: 'bg-flag-blue' }] as entry (entry.pump)}
						<div class="flex flex-1 flex-col items-center gap-1">
							<p class="text-xs font-bold">{entry.title}</p>
							<div
								class="relative h-36 w-full overflow-hidden rounded-lg border-2 border-ink bg-paper"
								aria-hidden="true"
							>
								<span
									class="absolute inset-x-0 bottom-0 {entry.color}"
									style:height="{entry.value * 100}%"
								></span>
								<span class="absolute inset-x-0 bottom-0 h-1 bg-ink/30"></span>
							</div>
							<div class="flex w-full gap-1">
								<button
									type="button"
									class="btn-chunky flex-1 justify-center px-1 py-0.5 disabled:opacity-50"
									aria-label="{entry.title} −"
									disabled={game.status !== 'playing' || entry.value <= 0}
									onclick={() => trim(entry.pump, -0.1)}
								>
									<IconMinus class="size-4" aria-hidden="true" />
								</button>
								<button
									type="button"
									class="btn-chunky flex-1 justify-center px-1 py-0.5 disabled:opacity-50"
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

				<!-- Tank and patience -->
				<div class="flex flex-col gap-1">
					<div class="flex items-center gap-2 text-xs font-bold">
						<span class="w-20 shrink-0">{m.blend_tank_label()}</span>
						<div class="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-paper">
							<div class="h-full bg-khaki" style:width="{game.filled * 100}%"></div>
						</div>
					</div>
					<div class="flex items-center gap-2 text-xs font-bold">
						<span class="w-20 shrink-0">{m.blend_patience_label()}</span>
						<div class="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-paper">
							<div
								class="h-full {game.patience < 0.3 ? 'bg-tie-red' : 'bg-mustard'}"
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
