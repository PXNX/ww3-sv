<!--
	Dragon Container Stack (backlog 3.16, China): the gantry crane at the Port of Shanghai swings a
	container over the stack. The trolley runs back and forth and the hanging container lags and
	overshoots like a real pendulum; tap the field or press Space to release it. Only the part that
	overlaps the layer below stays, a nearly aligned drop is perfect and loses nothing, and three
	misses end the shift. Ten containers finish the port shift.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import RunModifierBadge from '#lib/components/RunModifierBadge.svelte';
	import {
		START_TRIES,
		TARGET,
		containerX,
		createCrane,
		releaseContainer,
		stackedLayers,
		stepCrane,
		topLayer,
		trolleyX,
		type CraneState,
		type Layer
	} from '#lib/game/dragonstack/state.js';
	import { juice } from '#lib/game/juice.svelte.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { dailyModifier, twistOf } from '#lib/game/runModifiers.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import IconFlame from '~icons/lucide/flame';

	const KEY = ['dragonstack', 'score'] as const;
	const modeName = m.mode_dragonstack_name();
	// The day's twist, shared by everyone: the same all UTC day, drawn from the mode and the date
	const modifier = dailyModifier('dragonstack');
	const twist = twistOf(modifier, START_TRIES);
	const freshCrane = () =>
		createCrane(createRandom(randomSeed()), {
			speed: twist.speed,
			tolerance: twist.tolerance,
			tries: twist.tries
		});

	// The field is a 100 by 120 box: x is the same 0..100 the rules use, y only matters visually
	const VIEW_WIDTH = 100;
	const VIEW_HEIGHT = 120;
	/** Top of the dock the stack stands on */
	const STACK_BASE = 112;
	const LAYER_H = 6;
	/** Top of the hanging container: the cable is the engine's 26 units long */
	const HOOK_Y = 35;
	const COLORS = ['#cfc693', '#d64541', '#3b6ea5', '#4f8a5b', '#ddb93c', '#e08a3c', '#8a5a9e'];
	const containerColor = (index: number) => COLORS[index % COLORS.length];

	let game = $state.raw<CraneState>(freshCrane());
	let score = $state(0);
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	/** Replays the shift-start beat on every new shift */
	let introKey = $state(0);
	/** The overhang (or the whole container on a miss) that fell off the last drop */
	let cut = $state<(Layer & { id: number; y: number; miss: boolean; color: string }) | null>(null);
	/** Counts drops so a repeated cut animation replays */
	let dropId = $state(0);
	let field = $state<SVGSVGElement>();
	let fieldButton = $state<HTMLButtonElement>();

	onMount(() => {
		best = highscores().get(KEY);
		let last = performance.now();
		let frame = requestAnimationFrame(function loop(now) {
			game = stepCrane(game, now - last);
			last = now;
			frame = requestAnimationFrame(loop);
		});
		return () => cancelAnimationFrame(frame);
	});

	const stacked = $derived(stackedLayers(game));
	const width = $derived(topLayer(game).width);
	const hangingLeft = $derived(containerX(game));
	const trolley = $derived(trolleyX(game));

	function drop() {
		if (game.status !== 'playing') return;
		const droppedWidth = topLayer(game).width;
		// The released container's colour, taken before a landing adds a layer
		const droppedColor = containerColor(game.layers.length);
		const result = releaseContainer(game);
		game = result.state;
		dropId += 1;
		score += Math.round(result.points * twist.reward);
		cut = result.cut
			? {
					...result.cut,
					id: dropId,
					y: result.kind === 'miss' ? HOOK_Y : STACK_BASE - game.layers.length * LAYER_H,
					miss: result.kind === 'miss',
					color: droppedColor
				}
			: null;

		const sound = soundManager();
		if (result.kind === 'miss') {
			sound.play('ui-error');
			haptic().play(0.9);
			juice.shake(9);
		} else if (result.kind === 'perfect') {
			sound.play(game.streak >= 2 ? 'combo-up' : 'chime', Math.min(1, game.streak / 8));
			haptic().play(0.35);
		} else {
			sound.play('blocks-place');
			haptic().play(0.2);
		}
		// Every third container speeds the crane up
		if (result.kind !== 'miss' && game.status === 'playing' && stacked > 0 && stacked % 3 === 0)
			sound.play('level-up', 0.7);

		// Celebrate where the container was let go, measured on the real field
		const rect = field?.getBoundingClientRect();
		if (rect) {
			const x = rect.left + ((result.x + droppedWidth / 2) / VIEW_WIDTH) * rect.width;
			const y = rect.top + (HOOK_Y / VIEW_HEIGHT) * rect.height;
			if (result.kind === 'perfect') {
				juice.burst(x, y, 'confetti', 16);
				juice.float(m.dragonstack_perfect(), x, y - 14, '#f5c83a');
			} else if (result.kind === 'trim') {
				juice.burst(x, y, 'spark', 8);
				juice.float(`+${result.points}`, x, y - 14);
			} else {
				juice.burst(x, y, 'smoke', 10);
			}
		}

		if (game.status !== 'playing') finish();
	}

	function finish() {
		const result = highscores().submit(KEY, score);
		best = result.best;
		isNewBest = result.isNewBest;
		showResult = true;
		soundManager().play(game.status === 'won' ? 'chime-big' : 'game-over');
	}

	function restart() {
		game = freshCrane();
		introKey += 1;
		score = 0;
		cut = null;
		isNewBest = false;
		showResult = false;
	}

	function onKey(event: KeyboardEvent) {
		if (event.key !== ' ' && event.key !== 'Enter') return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		// Leave Space/Enter to any other focused control (restart, shell buttons, dialogs)
		const target = event.target as HTMLElement | null;
		const control = target?.closest('button, a, input, select, textarea, [role="dialog"]');
		if (control && target !== fieldButton) return;
		event.preventDefault();
		// Holding the key must not machine-gun containers
		if (!event.repeat) drop();
	}
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} {score} {best} compact confirmLeave={game.status === 'playing'}>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
		<div
			class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
		>
			<span dir="auto">{m.dragonstack_containers({ done: stacked, target: TARGET })}</span>
			{#if game.streak >= 2}
				<span class="rounded-full border-2 border-ink bg-explosion-yellow px-2 text-xs">
					{m.dragonstack_streak({ count: game.streak })}
				</span>
			{/if}
			<span
				class="flex items-center gap-0.5"
				aria-label={m.dragonstack_tries({ count: game.tries })}
			>
				{#each Array.from({ length: Math.max(START_TRIES, game.tries) }, (_, i) => i) as i (i)}
					<IconFlame
						class="size-4 {i < game.tries ? 'text-tie-red' : 'opacity-20 grayscale'}"
						aria-hidden="true"
					/>
				{/each}
			</span>
		</div>

		<div class="relative">
			<button
				type="button"
				class="block w-full overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand text-start shadow-(--shadow-hard) disabled:opacity-100"
				aria-label={m.dragonstack_release()}
				disabled={game.status !== 'playing'}
				bind:this={fieldButton}
				onclick={drop}
			>
				<svg
					bind:this={field}
					viewBox="0 0 {VIEW_WIDTH} {VIEW_HEIGHT}"
					class="block w-full"
					role="img"
					aria-label={m.dragonstack_field_label()}
				>
					<defs>
						<linearGradient id="night-fog" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0" stop-color="#263342" stop-opacity="0.45" />
							<stop offset="1" stop-color="#263342" stop-opacity="0.1" />
						</linearGradient>
					</defs>
					<!-- the dock -->
					<rect
						x="0"
						y={STACK_BASE}
						width={VIEW_WIDTH}
						height={VIEW_HEIGHT - STACK_BASE}
						fill="#7c8c5c"
					/>
					<rect x="0" y={STACK_BASE} width={VIEW_WIDTH} height="1" fill="#111111" />
					<!-- the crane rail -->
					<rect x="0" y="4" width={VIEW_WIDTH} height="2" fill="#111111" opacity="0.85" />
					<rect x="0" y="6" width={VIEW_WIDTH} height="0.8" fill="#111111" opacity="0.2" />

					<!-- the column the container is over -->
					<line
						x1={hangingLeft + width / 2}
						y1={HOOK_Y + LAYER_H}
						x2={hangingLeft + width / 2}
						y2={STACK_BASE}
						stroke="#111111"
						stroke-width="0.5"
						stroke-dasharray="1.5 1.5"
						opacity="0.25"
					/>

					<!-- the stack, keel first -->
					{#each game.layers as layer, index (index)}
						<g
							class="layer"
							class:newest={index > 0 && index === game.layers.length - 1}
							style:--fall="{HOOK_Y - (STACK_BASE - (index + 1) * LAYER_H)}px"
						>
							<rect
								x={layer.left}
								y={STACK_BASE - (index + 1) * LAYER_H}
								width={layer.width}
								height={LAYER_H}
								fill={containerColor(index)}
								stroke="#111111"
								stroke-width="0.6"
							/>
							<rect
								x={layer.left + 0.8}
								y={STACK_BASE - (index + 1) * LAYER_H + 0.8}
								width={Math.max(0, layer.width - 1.6)}
								height="1.1"
								fill="#ffffff"
								opacity="0.32"
							/>
							{#each Array.from({ length: Math.max(1, Math.floor(layer.width / 3.2)) }, (_, rib) => rib) as rib (rib)}
								<line
									x1={layer.left + 1.6 + rib * 3.2}
									y1={STACK_BASE - (index + 1) * LAYER_H + 1.8}
									x2={layer.left + 1.6 + rib * 3.2}
									y2={STACK_BASE - index * LAYER_H - 1.2}
									stroke="#111111"
									stroke-width="0.3"
									opacity="0.28"
								/>
							{/each}
						</g>
					{/each}

					<!-- the hanging container, its spreader and the cable to the trolley -->
					{#if game.status === 'playing'}
						<line
							x1={trolley}
							y1="8"
							x2={hangingLeft + width / 2}
							y2={HOOK_Y}
							stroke="#111111"
							stroke-width="0.7"
						/>
						<rect
							x={trolley - 4}
							y="6"
							width="8"
							height="3"
							fill="#d64541"
							stroke="#111111"
							stroke-width="0.6"
						/>
						<rect
							x={hangingLeft + width / 2 - 3}
							y={HOOK_Y - 2.2}
							width="6"
							height="1.8"
							fill="#111111"
						/>
						<g class="hanging">
							<rect
								x={hangingLeft}
								y={HOOK_Y}
								{width}
								height={LAYER_H}
								fill={containerColor(game.layers.length)}
								stroke="#111111"
								stroke-width="0.6"
							/>
							<rect
								x={hangingLeft + 0.8}
								y={HOOK_Y + 0.8}
								width={Math.max(0, width - 1.6)}
								height="1.1"
								fill="#ffffff"
								opacity="0.4"
							/>
						</g>
					{/if}

					<!-- the piece that fell off, animated once per drop -->
					{#key dropId}
						{#if cut}
							<g class="cut" class:miss={cut.miss}>
								<rect
									x={cut.left}
									y={cut.y}
									width={cut.width}
									height={LAYER_H}
									fill={cut.color}
									stroke="#111111"
									stroke-width="0.6"
								/>
							</g>
						{/if}
					{/key}

					{#if twist.fog}
						<rect
							x="0"
							y="0"
							width={VIEW_WIDTH}
							height={VIEW_HEIGHT}
							fill="url(#night-fog)"
							pointer-events="none"
						/>
					{/if}
				</svg>
			</button>
			{#key introKey}
				<div
					class="intro-card pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
					aria-hidden="true"
				>
					<span
						class="-rotate-3 rounded-xl border-3 border-ink bg-explosion-yellow px-5 py-2 font-display text-2xl font-black uppercase shadow-(--shadow-hard)"
					>
						{m.dragonstack_shift_start()}
					</span>
				</div>
			{/key}
		</div>

		{#if showResult}
			<div
				class="pop-in sticker flex flex-col items-center gap-2 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-4 text-center shadow-(--shadow-hard)"
			>
				<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
					{game.status === 'won' ? m.dragonstack_won() : m.dragonstack_lost()}
				</h2>
				<p class="text-sm font-bold" dir="auto">{m.dragonstack_result({ score })}</p>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button type="button" class="btn-chunky bg-explosion-yellow px-4 py-2" onclick={restart}>
					{m.dragonstack_restart()}
				</button>
			</div>
		{:else}
			<div class="flex flex-wrap items-center justify-center gap-2">
				<RunModifierBadge {modifier} />
				<p class="text-center text-xs leading-snug font-bold opacity-70" dir="auto">
					{m.dragonstack_hint()}
				</p>
			</div>
		{/if}
	</section>
</GameShell>

<style>
	.hanging {
		animation: hang 2.6s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: 50% 0%;
	}
	@keyframes hang {
		0%,
		100% {
			transform: rotate(-0.8deg);
		}
		50% {
			transform: rotate(0.8deg);
		}
	}

	.newest {
		animation: settle 340ms cubic-bezier(0.2, 1.35, 0.4, 1);
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}
	@keyframes settle {
		0% {
			transform: translateY(var(--fall)) scaleY(1.25);
			opacity: 0.45;
		}
		60% {
			transform: translateY(0) scaleY(0.92);
			opacity: 1;
		}
		100% {
			transform: none;
		}
	}

	.intro-card {
		animation: intro-card 1200ms cubic-bezier(0.2, 1.3, 0.4, 1) forwards;
	}
	@keyframes intro-card {
		0% {
			opacity: 0;
			scale: 0.6;
		}
		18% {
			opacity: 1;
			scale: 1.15;
		}
		30% {
			scale: 1;
		}
		75% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			scale: 1.05;
		}
	}

	.cut {
		animation: cut-fall 720ms cubic-bezier(0.3, 0, 0.85, 0.4) forwards;
		transform-box: fill-box;
		transform-origin: 50% 50%;
	}
	@keyframes cut-fall {
		0% {
			transform: none;
			opacity: 1;
		}
		100% {
			transform: translate(6px, 62px) rotate(9deg);
			opacity: 0;
		}
	}
	.cut.miss {
		animation-name: cut-miss;
	}
	@keyframes cut-miss {
		0% {
			transform: none;
			opacity: 1;
		}
		100% {
			transform: translateY(70px) rotate(-12deg);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hanging,
		.newest {
			animation: none;
		}
		.intro-card {
			animation: intro-fade 1200ms ease-out forwards;
		}
		@keyframes intro-fade {
			0%,
			70% {
				opacity: 1;
			}
			100% {
				opacity: 0;
			}
		}
		.cut {
			animation: cut-fade 400ms ease-out forwards;
		}
		@keyframes cut-fade {
			to {
				opacity: 0;
			}
		}
	}
</style>
