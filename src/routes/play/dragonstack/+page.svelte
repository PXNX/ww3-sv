<!--
	Dragon Container Stack (backlog 3.16, China): the gantry crane at the Port of Shanghai swings a
	container over the stack. The trolley runs back and forth and the hanging container lags and
	overshoots like a real pendulum; tap the field or press Space to release it. Only the part that
	overlaps the layer below stays, a nearly aligned drop is perfect and loses nothing, and three
	misses end the shift. Ten containers finish the port shift.

	The field is painted as the harbour at dusk: the Pudong skyline with its lit windows, a moored
	container ship below the quay, gulls, port lights and their reflections, and the lattice gantry
	crane the container hangs from. A perfect drop flashes gold, a miss shakes the scene. All of it
	is scenery - the rules live in state.ts.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import DragonstackCrane from '#lib/components/DragonstackCrane.svelte';
	import DragonstackHarbour from '#lib/components/DragonstackHarbour.svelte';
	import DragonstackQuay from '#lib/components/DragonstackQuay.svelte';
	import DragonstackShip from '#lib/components/DragonstackShip.svelte';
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
		type DropKind,
		type Layer
	} from '#lib/game/dragonstack/state.js';
	import { WATER_BOTTOM } from '#lib/game/dragonstack/scene.js';
	import { juice } from '#lib/game/juice.svelte.js';
	import { prefersReducedMotion, createRestingLoop } from '#lib/game/loop.js';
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
	/** Top of the dock the stack stands on; the painted quay sits on the same line */
	const STACK_BASE = WATER_BOTTOM;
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
	/** The whole painted harbour, shaken on a miss */
	let world = $state<SVGGElement>();
	/** The last drop's feedback, keyed so the flash or shake replays even on repeats */
	let flash = $state<{ id: number; kind: DropKind; x: number; y: number } | null>(null);
	/** The painted scene drops its motion when the system asks for less of it */
	let reduced = $state(false);

	let last = 0;
	const playing = $derived(game.status === 'playing');

	const loop = createRestingLoop(
		(now) => {
			const elapsed = last ? now - last : 0;
			last = now;
			game = stepCrane(game, elapsed);
		},
		() => playing && document.visibilityState !== 'hidden'
	);

	function wake() {
		if (loop.resting) last = 0;
		loop.wake();
	}

	$effect(() => {
		// A new shift wakes the crane; over or on the result screen the loop rests
		if (playing) wake();
	});

	onMount(() => {
		best = highscores().get(KEY);
		reduced = prefersReducedMotion();
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') loop.stop();
			else if (playing) wake();
		};
		document.addEventListener('visibilitychange', onVisibility);
		wake();
		return () => {
			loop.stop();
			document.removeEventListener('visibilitychange', onVisibility);
		};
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
		// The landing point of the feedback flash: the new top, or the stack on a miss
		flash = {
			id: dropId,
			kind: result.kind,
			x: result.x + droppedWidth / 2,
			y: STACK_BASE - game.layers.length * LAYER_H
		};

		const sound = soundManager();
		if (result.kind === 'miss') {
			sound.play('ui-error');
			haptic().play(0.9);
			juice.shake(9);
			shakeWorld();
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
		flash = null;
		isNewBest = false;
		showResult = false;
	}

	/** A quick jolt of the painted harbour on a miss; the system's motion setting wins */
	function shakeWorld() {
		if (reduced || !world) return;
		world.animate?.(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: 'translate(-1.1px, 0.5px)' },
				{ transform: 'translate(0.9px, -0.4px)' },
				{ transform: 'translate(-0.6px, 0.3px)' },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 320, easing: 'ease-out' }
		);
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
				dir="ltr"
				data-playfield
				aria-label={m.dragonstack_release()}
				disabled={game.status !== 'playing'}
				bind:this={fieldButton}
				onclick={drop}
			>
				<svg
					bind:this={field}
					viewBox="0 0 {VIEW_WIDTH} {VIEW_HEIGHT}"
					class="block w-full"
					class:reduced
					role="img"
					aria-label={m.dragonstack_field_label()}
				>
					<defs>
						<radialGradient id="dusk-vignette" cx="0.5" cy="0.55" r="0.75">
							<stop offset="0.55" stop-color="#0b0f1e" stop-opacity="0" />
							<stop offset="1" stop-color="#0b0f1e" stop-opacity="0.42" />
						</radialGradient>
						<radialGradient id="perfect-glow">
							<stop offset="0" stop-color="#fff6c9" stop-opacity="0.95" />
							<stop offset="0.45" stop-color="#f5c83a" stop-opacity="0.5" />
							<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
						</radialGradient>
						<linearGradient id="night-fog" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0" stop-color="#263342" stop-opacity="0.45" />
							<stop offset="1" stop-color="#263342" stop-opacity="0.1" />
						</linearGradient>
					</defs>

					<!-- everything the harbour is made of, shaken as one on a miss -->
					<g bind:this={world}>
						<DragonstackHarbour {reduced} />
						<DragonstackShip {reduced} />
						<DragonstackQuay {reduced} />
						<DragonstackCrane {reduced} />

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
							{@const layerY = STACK_BASE - (index + 1) * LAYER_H}
							<g
								class="layer"
								class:newest={index > 0 && index === game.layers.length - 1}
								style:--fall="{HOOK_Y - (STACK_BASE - (index + 1) * LAYER_H)}px"
							>
								<rect
									x={layer.left}
									y={layerY}
									width={layer.width}
									height={LAYER_H}
									fill={containerColor(index)}
									stroke="#111111"
									stroke-width="0.6"
								/>
								<rect
									x={layer.left + 0.8}
									y={layerY + 0.8}
									width={Math.max(0, layer.width - 1.6)}
									height="1.1"
									fill="#ffffff"
									opacity="0.32"
								/>
								<rect
									x={layer.left + 0.6}
									y={layerY + LAYER_H - 1}
									width={Math.max(0, layer.width - 1.2)}
									height="0.5"
									fill="#000000"
									opacity="0.18"
								/>
								{#each Array.from({ length: Math.max(1, Math.floor(layer.width / 3.2)) }, (_, rib) => rib) as rib (rib)}
									<line
										x1={layer.left + 1.6 + rib * 3.2}
										y1={layerY + 1.8}
										x2={layer.left + 1.6 + rib * 3.2}
										y2={layerY + LAYER_H - 1.2}
										stroke="#111111"
										stroke-width="0.3"
										opacity="0.28"
									/>
								{/each}
								<!-- corner castings -->
								<rect
									x={layer.left}
									y={layerY}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={layer.left + layer.width - 0.9}
									y={layerY}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={layer.left}
									y={layerY + LAYER_H - 0.9}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={layer.left + layer.width - 0.9}
									y={layerY + LAYER_H - 0.9}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
							</g>
						{/each}

						<!-- the trolley, its cable and the hanging container -->
						{#if game.status === 'playing'}
							<g class="trolley" transform="translate({trolley} 0)">
								<rect
									x="-4.2"
									y="9.2"
									width="8.4"
									height="2.4"
									rx="0.5"
									fill="#d64541"
									stroke="#111111"
									stroke-width="0.5"
								/>
								<rect x="-3.2" y="9.7" width="3" height="1.3" fill="#ffd27a" opacity="0.9" />
								<circle cx="-2.8" cy="9" r="0.65" fill="#111111" />
								<circle cx="2.8" cy="9" r="0.65" fill="#111111" />
								<rect x="-1" y="11.2" width="2" height="0.8" fill="#111111" />
							</g>
							<line
								x1={trolley}
								y1="11.6"
								x2={hangingLeft + width / 2}
								y2={HOOK_Y - 2.4}
								stroke="#111111"
								stroke-width="0.55"
							/>
							<line
								x1={trolley}
								y1="11.6"
								x2={hangingLeft + width / 2}
								y2={HOOK_Y - 2.4}
								stroke="#cfd6e6"
								stroke-width="0.18"
								opacity="0.6"
							/>
							<g class="hanging">
								<rect
									x={hangingLeft + width / 2 - 3.4}
									y={HOOK_Y - 2.6}
									width="6.8"
									height="1.6"
									rx="0.2"
									fill="#2b2f3a"
									stroke="#111111"
									stroke-width="0.35"
								/>
								<rect
									x={hangingLeft + width / 2 - 4}
									y={HOOK_Y - 3}
									width="8"
									height="0.6"
									fill="#d64541"
									stroke="#111111"
									stroke-width="0.2"
								/>
								<line
									x1={hangingLeft + width / 2 - 3}
									y1={HOOK_Y - 1}
									x2={hangingLeft}
									y2={HOOK_Y}
									stroke="#111111"
									stroke-width="0.3"
								/>
								<line
									x1={hangingLeft + width / 2 + 3}
									y1={HOOK_Y - 1}
									x2={hangingLeft + width}
									y2={HOOK_Y}
									stroke="#111111"
									stroke-width="0.3"
								/>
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
								{#each Array.from({ length: Math.max(1, Math.floor(width / 3.2)) }, (_, rib) => rib) as rib (rib)}
									<line
										x1={hangingLeft + 1.6 + rib * 3.2}
										y1={HOOK_Y + 1.8}
										x2={hangingLeft + 1.6 + rib * 3.2}
										y2={HOOK_Y + LAYER_H - 1.2}
										stroke="#111111"
										stroke-width="0.3"
										opacity="0.28"
									/>
								{/each}
								<rect
									x={hangingLeft}
									y={HOOK_Y}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={hangingLeft + width - 0.9}
									y={HOOK_Y}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={hangingLeft}
									y={HOOK_Y + LAYER_H - 0.9}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
								/>
								<rect
									x={hangingLeft + width - 0.9}
									y={HOOK_Y + LAYER_H - 0.9}
									width="0.9"
									height="0.9"
									fill="#111111"
									opacity="0.5"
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
									<rect
										x={cut.left + 0.6}
										y={cut.y + 0.7}
										width={Math.max(0, cut.width - 1.2)}
										height="1"
										fill="#ffffff"
										opacity="0.3"
									/>
								</g>
							{/if}
						{/key}
					</g>

					<!-- the drop's answer: a gold flash for a perfect landing, a red jolt for a miss -->
					{#if flash}
						{@const f = flash}
						{#key f.id}
							<g class="drop-feedback" pointer-events="none" aria-hidden="true">
								{#if f.kind === 'perfect'}
									<rect
										class="perfect-wash"
										x="0"
										y="0"
										width={VIEW_WIDTH}
										height={VIEW_HEIGHT}
										fill="#f5c83a"
									/>
									<circle cx={f.x} cy={f.y} r="13" fill="url(#perfect-glow)" />
									<g
										class="perfect-rays"
										stroke="#fff3b0"
										stroke-width="0.7"
										stroke-linecap="round"
									>
										<line x1={f.x - 7} y1={f.y} x2={f.x - 3.5} y2={f.y} />
										<line x1={f.x + 3.5} y1={f.y} x2={f.x + 7} y2={f.y} />
										<line x1={f.x} y1={f.y - 7} x2={f.x} y2={f.y - 3.5} />
										<line x1={f.x} y1={f.y + 3.5} x2={f.x} y2={f.y + 7} />
										<line x1={f.x - 5} y1={f.y - 5} x2={f.x - 2.5} y2={f.y - 2.5} />
										<line x1={f.x + 2.5} y1={f.y + 2.5} x2={f.x + 5} y2={f.y + 5} />
										<line x1={f.x - 5} y1={f.y + 5} x2={f.x - 2.5} y2={f.y + 2.5} />
										<line x1={f.x + 2.5} y1={f.y - 2.5} x2={f.x + 5} y2={f.y - 5} />
									</g>
									<circle
										class="perfect-ring"
										cx={f.x}
										cy={f.y}
										r="4.5"
										fill="none"
										stroke="#f5c83a"
										stroke-width="0.8"
									/>
								{:else if f.kind === 'miss'}
									<rect
										class="miss-wash"
										x="0"
										y="0"
										width={VIEW_WIDTH}
										height={VIEW_HEIGHT}
										fill="#e5484d"
									/>
									<g class="miss-crack" stroke="#111111" stroke-width="0.5" stroke-linecap="round">
										<line x1={f.x - 2} y1={f.y} x2={f.x - 5} y2={f.y + 4} />
										<line x1={f.x + 2} y1={f.y} x2={f.x + 5} y2={f.y + 4} />
										<line x1={f.x} y1={f.y} x2={f.x} y2={f.y + 5} />
									</g>
								{/if}
							</g>
						{/key}
					{/if}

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
					<rect
						x="0"
						y="0"
						width={VIEW_WIDTH}
						height={VIEW_HEIGHT}
						fill="url(#dusk-vignette)"
						pointer-events="none"
					/>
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

	/* the answer to a drop */
	.perfect-wash {
		animation: perfect-wash 520ms ease-out forwards;
	}
	@keyframes perfect-wash {
		from {
			opacity: 0.38;
		}
		to {
			opacity: 0;
		}
	}
	.perfect-ring {
		transform-box: fill-box;
		transform-origin: center;
		animation: perfect-ring 520ms cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
	}
	@keyframes perfect-ring {
		from {
			transform: scale(0.4);
			opacity: 1;
		}
		to {
			transform: scale(3.4);
			opacity: 0;
		}
	}
	.perfect-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: perfect-rays 460ms cubic-bezier(0.2, 1.2, 0.4, 1) forwards;
	}
	@keyframes perfect-rays {
		from {
			transform: scale(0.3) rotate(-8deg);
			opacity: 1;
		}
		to {
			transform: scale(1.5) rotate(4deg);
			opacity: 0;
		}
	}
	.miss-wash {
		animation: miss-wash 380ms ease-out forwards;
	}
	@keyframes miss-wash {
		from {
			opacity: 0.25;
		}
		to {
			opacity: 0;
		}
	}
	.miss-crack {
		transform-box: fill-box;
		transform-origin: 50% 0%;
		animation: miss-crack 420ms ease-out forwards;
	}
	@keyframes miss-crack {
		from {
			transform: scale(0.5);
			opacity: 1;
		}
		to {
			transform: scale(1.3);
			opacity: 0;
		}
	}

	/* The motion setting the page read at mount, as well as the media query below */
	.reduced .hanging,
	.reduced .newest {
		animation: none;
	}
	.reduced .perfect-ring,
	.reduced .perfect-rays {
		animation: none;
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.hanging,
		.newest {
			animation: none;
		}
		.perfect-ring,
		.perfect-rays {
			animation: none;
			opacity: 0;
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
