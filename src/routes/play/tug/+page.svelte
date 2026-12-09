<!--
	Frontline Tug (backlog 3.16, Russia / Ukraine): a rope across the frontline. The enemy
	pulls all the time, in pulses that surge now and then; tap in time with the drum to pull
	back hardest. Push the line to their end to win the round, lose it and the run ends.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import { juice } from '#lib/game/juice.svelte.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import {
		createTug,
		pull,
		reviveTug,
		stepTug,
		type PullGrade,
		type TugState
	} from '#lib/game/tug/state.js';
	import IconDrum from '~icons/lucide/drum';

	const KEY = ['tug', 'score'] as const;
	const modeName = m.mode_tug_name();

	let game = $state.raw<TugState>(createTug());
	/** The start card shows until the player begins the first run */
	let started = $state(false);
	let score = $state(0);
	let best = $state<number | null>(null);
	let isNewBest = $state(false);
	let showResult = $state(false);
	/** Counts pulls and beats so their pop animations replay */
	let pullKey = $state(0);
	let beatKey = $state(0);
	let lastGrade = $state<PullGrade | null>(null);
	let field = $state<HTMLButtonElement>();

	let frame = 0;

	/** Drives the duel until the run ends; restart starts it again */
	function startLoop() {
		cancelAnimationFrame(frame);
		let last = performance.now();
		frame = requestAnimationFrame(function loop(now: number) {
			const before = game.score;
			const result = stepTug(game, now - last);
			last = now;
			game = result.state;
			for (const event of result.events) {
				if (event.type === 'beat') {
					// The drum is heard as well as seen, so the beat can be played by ear
					beatKey += 1;
					soundManager().play('thud', 0.35);
				} else if (event.type === 'surge') soundManager().play('war-escalate', 0.7);
				else if (event.type === 'round') {
					score = game.score;
					soundManager().play('chime-big');
					if (field) {
						const rect = field.getBoundingClientRect();
						juice.celebrate(
							rect.left + rect.width / 2,
							rect.top + rect.height / 2,
							`+${game.score - before}`
						);
					}
				} else if (event.type === 'over') finish();
			}
			if (game.status === 'playing') frame = requestAnimationFrame(loop);
		});
	}

	onMount(() => {
		best = highscores().get(KEY);
		return () => cancelAnimationFrame(frame);
	});

	function startRun() {
		started = true;
		startLoop();
	}

	function tap() {
		if (!started || game.status !== 'playing') return;
		const result = pull(game);
		game = result.state;
		score = game.score;
		pullKey += 1;
		lastGrade = result.grade;
		const sound = soundManager();
		if (result.grade === 'perfect') {
			sound.play('poll-rally', Math.min(1, game.combo / 8));
			haptic().play(0.45);
			if (field && game.combo > 1) {
				const rect = field.getBoundingClientRect();
				juice.float(`x${game.combo}`, rect.left + rect.width * 0.5, rect.top + rect.height * 0.35);
			}
		} else if (result.grade === 'good') {
			sound.play('click');
			haptic().play(0.2);
		} else {
			sound.play('ui-error');
			haptic().play(0.1);
			juice.shake(4);
		}
	}

	function finish() {
		const result = highscores().submit(KEY, score);
		best = result.best;
		isNewBest = result.isNewBest;
		showResult = true;
	}

	/** Continues a lost run where it broke off */
	function revive() {
		game = reviveTug(game);
		showResult = false;
		startLoop();
	}

	function restart() {
		game = createTug();
		score = 0;
		lastGrade = null;
		isNewBest = false;
		showResult = false;
		startLoop();
	}

	function onKey(event: KeyboardEvent) {
		if (event.key !== ' ' && event.key !== 'Enter') return;
		if (game.status !== 'playing') return;
		// Other controls (the back link, header actions) keep their own Enter and Space
		const target = event.target as HTMLElement | null;
		if (target !== field && target?.closest('button, a, input, textarea, select')) return;
		event.preventDefault();
		// Holding the key down must not auto-fire pulls
		if (event.repeat) return;
		tap();
	}
</script>

<svelte:window onkeydown={onKey} />

<GameShell title={modeName} {score} {best} compact>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-2">
		{#if !started}
			<StartCard
				title={m.tug_start_title()}
				body={m.tug_start_body()}
				button={m.tug_start_button()}
				onstart={startRun}
			/>
		{:else}
			<div
				class="flex items-center justify-between gap-2 rounded-lg border-3 border-ink bg-paper px-3 py-1.5 font-display text-sm font-bold tabular-nums"
			>
				<span dir="auto">{m.tug_round({ round: game.round })}</span>
				{#if game.combo > 0}
					<span class="rounded-full border-2 border-ink bg-explosion-yellow px-2 text-xs">
						{m.tug_combo({ count: game.combo })}
					</span>
				{/if}
				<span dir="auto">{m.tug_beat({ bpm: Math.round(60000 / game.beatLength) })}</span>
			</div>

			<button
				bind:this={field}
				type="button"
				class="relative block w-full touch-manipulation overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink bg-sand text-start shadow-(--shadow-hard)"
				aria-label={m.tug_pull()}
				onclick={tap}
			>
				<div class="tug-field relative h-64 w-full sm:h-72" data-playfield>
					<!-- the two sides of the frontline -->
					<div
						class="tug-side tug-enemy absolute inset-y-0 left-0 w-1/2"
						class:surge={game.surging}
					>
						<span class="tug-blocks">
							{#each Array.from({ length: 5 }, (_, i) => i) as i (i)}
								<span class="tug-block block-enemy" style:--i={i}></span>
							{/each}
						</span>
					</div>
					<div class="tug-side absolute inset-y-0 right-0 w-1/2">
						<span class="tug-blocks tug-blocks-own">
							{#each Array.from({ length: 5 }, (_, i) => i) as i (i)}
								{#key pullKey}
									<span class="tug-block block-own pull-pop" style:--i={i}></span>
								{/key}
							{/each}
						</span>
					</div>

					<!-- the beat -->
					{#key beatKey}
						<span class="beat-ring" style:animation-duration="{game.beatLength}ms"></span>
					{/key}
					<span
						class="absolute top-3 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink bg-paper/90 px-2 py-0.5 font-display text-[0.65rem] font-black tracking-wide uppercase"
					>
						<IconDrum class="inline size-3.5" aria-hidden="true" />
						{m.tug_beat({ bpm: Math.round(60000 / game.beatLength) })}
					</span>

					<!-- the rope and the knot -->
					<span class="tug-rope" aria-hidden="true"></span>
					<span class="tug-knot" style:left="{50 + game.line * 45}%" aria-hidden="true">
						<span class="tug-flag"></span>
					</span>

					{#if lastGrade}
						{#key pullKey}
							<span
								class="tug-grade absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink px-3 py-0.5 font-display text-sm font-black uppercase {lastGrade ===
								'perfect'
									? 'bg-explosion-yellow'
									: lastGrade === 'good'
										? 'bg-paper'
										: 'bg-tie-red text-paper'}"
							>
								{lastGrade === 'perfect'
									? m.tug_grade_perfect()
									: lastGrade === 'good'
										? m.tug_grade_good()
										: m.tug_grade_weak()}
							</span>
						{/key}
					{/if}
				</div>
			</button>

			{#if !showResult}
				<p class="text-center text-xs leading-snug font-bold opacity-70" dir="auto">
					{m.tug_hint()}
				</p>
			{/if}
		{/if}
	</section>

	<GameOverModal
		open={showResult}
		{score}
		mode="tug"
		{modeName}
		{isNewBest}
		title={m.tug_over_title()}
		onRetry={restart}
		onRevive={revive}
	>
		<p class="text-sm font-bold" dir="auto">{m.tug_over_line({ score, round: game.round })}</p>
	</GameOverModal>
</GameShell>

<style>
	.tug-field {
		background: linear-gradient(180deg, oklch(0% 0 0 / 0.06), transparent 45%), var(--color-sand);
	}
	.tug-side {
		transition: background 200ms ease;
	}
	.tug-enemy {
		background: linear-gradient(90deg, oklch(60% 0.18 25 / 0.18), transparent);
	}
	.tug-enemy.surge {
		background: linear-gradient(90deg, oklch(60% 0.18 25 / 0.42), transparent);
	}
	.tug-blocks {
		position: absolute;
		top: 50%;
		display: flex;
		gap: 4px;
		translate: 0 -50%;
	}
	.tug-enemy .tug-blocks {
		right: 8px;
	}
	.tug-blocks-own {
		left: 8px;
	}
	.tug-block {
		display: block;
		width: 10px;
		height: calc(26px + var(--i) * 5px);
		border: 2px solid var(--color-ink);
		border-radius: 5px 3px 4px 2px;
		translate: 0 calc(var(--i) * -2px);
	}
	.block-enemy {
		background: var(--color-tie-red);
		transform-origin: bottom center;
		animation: enemy-lean 1.1s ease-in-out infinite alternate;
		animation-delay: calc(var(--i) * -120ms);
	}
	.block-own {
		background: var(--color-flag-blue);
		transform-origin: bottom center;
	}
	.pull-pop {
		animation: own-pull 260ms cubic-bezier(0.2, 1.4, 0.4, 1);
	}
	@keyframes enemy-lean {
		from {
			rotate: -5deg;
		}
		to {
			rotate: 4deg;
		}
	}
	@keyframes own-pull {
		0% {
			scale: 1 1;
		}
		40% {
			scale: 0.9 1.15;
		}
		100% {
			scale: 1 1;
		}
	}
	.tug-rope {
		position: absolute;
		top: 50%;
		left: 0;
		width: 100%;
		height: 5px;
		margin-top: -2.5px;
		border-top: 2px solid var(--color-ink);
		border-bottom: 2px solid var(--color-ink);
		background: repeating-linear-gradient(
			90deg,
			var(--color-khaki) 0 7px,
			var(--color-sand) 7px 10px
		);
	}
	.tug-knot {
		position: absolute;
		top: 50%;
		width: 22px;
		height: 22px;
		margin: -11px 0 0 -11px;
		border: 3px solid var(--color-ink);
		border-radius: 50%;
		background: var(--color-explosion-yellow);
		transition: left 80ms linear;
	}
	.tug-flag {
		position: absolute;
		top: -14px;
		left: 50%;
		width: 3px;
		height: 14px;
		background: var(--color-ink);
	}
	.tug-flag::after {
		content: '';
		position: absolute;
		top: 0;
		left: 3px;
		width: 12px;
		height: 8px;
		background: var(--color-explosion-yellow);
		border: 1.5px solid var(--color-ink);
	}
	.beat-ring {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 60px;
		height: 60px;
		margin: -30px 0 0 -30px;
		border: 3px solid var(--color-ink);
		border-radius: 50%;
		opacity: 0;
		animation-name: beat-ring;
		animation-iteration-count: infinite;
		animation-timing-function: ease-out;
		pointer-events: none;
	}
	@keyframes beat-ring {
		0% {
			scale: 0.5;
			opacity: 0.55;
		}
		100% {
			scale: 1.7;
			opacity: 0;
		}
	}
	@keyframes beat-flash {
		0% {
			opacity: 0.55;
		}
		30%,
		100% {
			opacity: 0;
		}
	}
	.tug-grade {
		animation: grade-pop 320ms cubic-bezier(0.2, 1.4, 0.4, 1);
	}
	@keyframes grade-pop {
		from {
			scale: 0.6;
			opacity: 0;
		}
		to {
			scale: 1;
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.block-enemy,
		.pull-pop,
		.tug-grade {
			animation: none;
		}
		/* The beat is the game's timing cue: keep it as a plain flash instead of a growing ring */
		.beat-ring {
			animation-name: beat-flash;
		}
		.tug-knot {
			transition: none;
		}
	}
</style>
