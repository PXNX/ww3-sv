<!--
	Frontline Tug (backlog 3.16, Russia / Ukraine): a rope across the frontline. The enemy
	pulls all the time, in pulses that surge now and then; tap in time with the drum to pull
	back hardest. Push the line to their end to win the round, lose it and the run ends.

	The yard is painted scenery: an overcast sky over mud, craters and grass, sandbag walls
	and barbed wire, a standard for each army, soldiers heaving on the rope, and a drum that
	pulses the beat. None of it touches the duel - that lives in state.ts.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import StartCard from '#lib/components/StartCard.svelte';
	import TugDuckboards from '#lib/components/TugDuckboards.svelte';
	import TugFrontLine from '#lib/components/TugFrontLine.svelte';
	import TugSkyWatch from '#lib/components/TugSkyWatch.svelte';
	import TugSmoke from '#lib/components/TugSmoke.svelte';
	import TugTrenchEdge from '#lib/components/TugTrenchEdge.svelte';
	import { juice } from '#lib/game/juice.svelte.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import {
		CLOUDS,
		CRATERS,
		DUST,
		KNOT_SPAN,
		ROPE_Y,
		SANDBAGS,
		TUFTS,
		WIRE_POSTS,
		ropePath,
		ropeYAt,
		tensionOf
	} from '#lib/game/tug/scene.js';
	import {
		createTug,
		pull,
		reviveTug,
		stepTug,
		type PullGrade,
		type TugState
	} from '#lib/game/tug/state.js';
	import { haptic } from '#lib/haptic/haptic.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import { soundManager } from '#lib/sound/soundManager.svelte.js';
	import IconDrum from '~icons/lucide/drum';

	const KEY = ['tug', 'score'] as const;
	const modeName = m.mode_tug_name();
	/** Fixed tones for the scenery, so the painted yard reads the same in both themes */
	const BAG_TONES = ['#cdb887', '#c2ad7c', '#b39d6e'];
	const TUFT_TONES = ['#5f6b3d', '#76824a', '#4d5832'];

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
	/** The painted yard drops its moving pieces when the system asks for less motion */
	let reduced = $state(false);

	let frame = 0;

	/** The knot's place on the rope, how taut the rope is, and the last-stretch ends */
	const knotX = $derived(50 + game.line * KNOT_SPAN);
	const tension = $derived(tensionOf(game.line, game.velocity));
	const rope = $derived(ropePath(knotX, tension));
	const lastStretch = $derived(Math.abs(game.line) >= 0.72);
	/** Knots tied along the rope, pinned onto its curve */
	const KNOTS = [14, 28, 72, 86];
	const ropeKnots = $derived(KNOTS.map((x) => ({ x, y: ropeYAt(x, knotX, tension) })));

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
		reduced = prefersReducedMotion();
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

{#snippet soldier(team: 'enemy' | 'own')}
	<svg
		class="tug-soldier"
		class:soldier-own={team === 'own'}
		class:soldier-enemy={team === 'enemy'}
		viewBox="0 0 48 60"
		aria-hidden="true"
	>
		<path class="rifle" d="M11 36 L29 13" />
		<path class="limb" d="M23 38 L14 54 L8 57" />
		<path class="limb" d="M26 38 L31 51 L39 56" />
		<path class="body" d="M22 40 C17 34 16 27 19 21 L27 20 C30 27 29 34 28 40 Z" />
		<circle class="head" cx="21" cy="15" r="5.2" />
		<path class="helmet" d="M13.5 14 C14 6.5 19 3.5 23 5 C27.5 6.5 29 10.5 28.5 14 Z" />
		<path class="helmet-brim" d="M11.5 14 L30 14 L29 17 L13 17 Z" />
		<path class="limb" d="M25 23 C31 24 36 26 42 28" />
		<path class="limb" d="M24 27 C30 30 35 32 41 34" />
		<circle class="hand" cx="42" cy="28" r="2.3" />
		<circle class="hand" cx="41" cy="34" r="2.3" />
	</svg>
{/snippet}

{#snippet dust()}
	{#each DUST as mote, i (i)}
		<span
			class="dust-mote"
			style:--x="{mote.x}%"
			style:--y="{mote.y}%"
			style:--dx="{mote.dx}px"
			style:--dy="{mote.dy}px"
			style:--size="{mote.size}px"
			style:--delay="{mote.delay}ms"
		></span>
	{/each}
{/snippet}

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
				class="sticker flex items-center justify-between gap-2 px-3 py-1.5 font-display text-sm font-bold tabular-nums"
				style:--tilt="-0.5deg"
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
				class="relative block w-full touch-manipulation overflow-hidden rounded-[18px_10px_16px_8px] border-3 border-ink shadow-(--shadow-hard)"
				aria-label={m.tug_pull()}
				onclick={tap}
			>
				<div
					class="tug-field relative h-64 w-full overflow-hidden select-none sm:h-72"
					class:straining={tension > 0.55}
					class:last-stretch={lastStretch}
					class:losing={game.line <= -0.72}
					class:winning={game.line >= 0.72}
					dir="ltr"
					data-playfield
				>
					<!-- overcast sky, drifting banks and the far treeline -->
					<div class="tug-sky" aria-hidden="true">
						{#each CLOUDS as cloud, i (i)}
							<span
								class="tug-cloud"
								style:--x="{cloud.x}%"
								style:--y="{cloud.y}%"
								style:--scale={cloud.scale}
								style:--speed="{cloud.speed}s"
								style:--opacity={cloud.opacity}
								style:animation-delay="{cloud.speed * -0.4}s"
							></span>
						{/each}
						<svg class="tug-horizon" viewBox="0 0 400 46" preserveAspectRatio="none">
							<path
								d="M0 34 L24 27 L48 31 L76 24 L104 30 L134 22 L168 29 L198 25 L232 31 L266 24 L296 30 L330 26 L362 32 L400 27 L400 46 L0 46 Z"
								fill="#8b9180"
							/>
							<path
								d="M0 40 L30 34 L60 38 L92 32 L126 37 L158 33 L190 39 L224 34 L258 38 L292 33 L326 39 L360 35 L400 38 L400 46 L0 46 Z"
								fill="#737b67"
							/>
							<path
								d="M0 44 Q50 40 100 43 T200 42 T300 44 T400 42 L400 46 L0 46 Z"
								fill="#5c6450"
							/>
						</svg>
					</div>

					<!-- the shelling smoke, a hanging flare and the crows over the line -->
					<div class="tug-smoke-layer" aria-hidden="true"><TugSmoke /></div>
					<div class="tug-sky-watch-layer" aria-hidden="true"><TugSkyWatch /></div>

					<!-- the mud, its shell holes and puddles -->
					<div class="tug-ground" aria-hidden="true">
						<svg class="tug-mud" viewBox="0 0 100 100" preserveAspectRatio="none">
							<defs>
								<linearGradient id="tug-mud-grad" x1="0" y1="0" x2="0" y2="1">
									<stop offset="0" stop-color="#8a7350" />
									<stop offset="0.3" stop-color="#7a6345" />
									<stop offset="1" stop-color="#4a3d2c" />
								</linearGradient>
								<radialGradient id="tug-crater-grad" cx="0.5" cy="0.4" r="0.65">
									<stop offset="0" stop-color="#33291d" />
									<stop offset="0.65" stop-color="#4e4030" />
									<stop offset="1" stop-color="#7c6547" />
								</radialGradient>
							</defs>
							<rect width="100" height="100" fill="url(#tug-mud-grad)" />
							<path
								d="M0 12 Q18 8 36 12 T72 11 T100 14 L100 22 Q80 26 60 22 T0 24 Z"
								fill="#6b5639"
								opacity="0.6"
							/>
							<path
								d="M0 38 Q22 34 44 39 T88 37 T100 41 L100 48 Q74 52 48 47 T0 50 Z"
								fill="#5e4a31"
								opacity="0.5"
							/>
							<path
								d="M0 70 Q30 66 58 71 T100 69 L100 78 Q70 82 38 77 T0 80 Z"
								fill="#3f3424"
								opacity="0.45"
							/>
							{#each CRATERS as crater, i (i)}
								<ellipse
									cx={crater.x}
									cy={crater.y - 0.7}
									rx={crater.rx}
									ry={crater.ry}
									fill="#9c865f"
									opacity="0.55"
								/>
								<ellipse
									cx={crater.x}
									cy={crater.y}
									rx={crater.rx}
									ry={crater.ry}
									fill="url(#tug-crater-grad)"
								/>
								<ellipse
									cx={crater.x}
									cy={crater.y + crater.ry * 0.35}
									rx={crater.rx * 0.55}
									ry={crater.ry * 0.35}
									fill="#2e261b"
									opacity="0.55"
								/>
							{/each}
							<ellipse cx="28" cy="46" rx="8" ry="2.2" fill="#9aa8a4" opacity="0.5" />
							<ellipse cx="70" cy="58" rx="6" ry="1.8" fill="#9aa8a4" opacity="0.4" />
							<ellipse cx="48" cy="84" rx="10" ry="2.4" fill="#9aa8a4" opacity="0.25" />
						</svg>
					</div>

					<!-- the enemy half reddens while they surge -->
					<div class="tug-wash" class:surge={game.surging} aria-hidden="true"></div>

					<!-- grass, sandbag walls and barbed wire -->
					<div class="tug-scatter" aria-hidden="true">
						{#each TUFTS as tuft, i (i)}
							<svg
								class="tug-tuft"
								viewBox="0 0 14 18"
								style:left="{tuft.x}%"
								style:top="{tuft.y}%"
								style:--h="{tuft.h}px"
								style:--lean="{tuft.lean}deg"
								style:--grow={tuft.scale}
								style:--fill={TUFT_TONES[tuft.tone]}
							>
								<path d="M7 18 C6 12 4 7 1 3" />
								<path d="M7 18 C7 11 7 6 7 1" />
								<path d="M7 18 C8 12 10 8 13 5" />
							</svg>
						{/each}
						{#each SANDBAGS as bag, i (i)}
							<span
								class="tug-sandbag"
								style:left="{bag.x}%"
								style:bottom="{bag.y}%"
								style:rotate="{bag.tilt}deg"
								style:--fill={BAG_TONES[bag.tone]}
							></span>
							<span
								class="tug-sandbag"
								style:right="{bag.x}%"
								style:bottom="{bag.y}%"
								style:rotate="{bag.tilt * -1}deg"
								style:--fill={BAG_TONES[bag.tone]}
							></span>
						{/each}
						<div class="tug-wire">
							<span class="wire-strand wire-high"></span>
							<span class="wire-strand wire-low"></span>
							{#each WIRE_POSTS as post, i (i)}
								<span
									class="wire-post"
									style:left="{post.x}%"
									style:height="{post.height}px"
									style:rotate="{post.lean}deg"
								></span>
							{/each}
						</div>
					</div>

					<!-- the centre marker where the line started -->
					<div class="tug-frontline-layer" aria-hidden="true"><TugFrontLine /></div>

					<!-- a standard for each army -->
					<svg class="tug-standard standard-enemy" viewBox="0 0 52 100" aria-hidden="true">
						<g class="standard-shadow" transform="translate(1.8 2.2)">
							<path d="M7 10 V98" />
							<path d="M7 10 C21 6 36 14 49 9 L44 21 L50 33 C36 28 22 35 7 31 Z" />
						</g>
						<line class="pole" x1="6" y1="10" x2="6" y2="98" />
						<path class="pole-tip" d="M6 1 L10 10 L2 10 Z" />
						<circle class="pole-cap" cx="6" cy="10" r="2.6" />
						<path class="pole-wrap" d="M4 38 h4 M4 42 h4 M4 46 h4" />
						<path
							class="cloth cloth-enemy"
							d="M7 10 C21 6 36 14 49 9 L44 21 L50 33 C36 28 22 35 7 31 Z"
						/>
						<path class="cloth-shadow" d="M7 28 C22 34 36 27 50 32 L50 33 C36 28 22 35 7 31 Z" />
						<path class="cloth-mark" d="M15 15 L21 21 L15 27 M28 14 L34 20 L28 26" />
						<path
							class="streamer streamer-enemy"
							d="M7 32 C17 37 26 30 36 34 C29 39 16 37 7 36 Z"
						/>
					</svg>
					<svg class="tug-standard standard-own" viewBox="0 0 52 100" aria-hidden="true">
						<g class="standard-shadow" transform="translate(1.8 2.2)">
							<path d="M7 10 V98" />
							<path d="M7 10 C21 6 36 14 49 9 L44 21 L50 33 C36 28 22 35 7 31 Z" />
						</g>
						<line class="pole" x1="6" y1="10" x2="6" y2="98" />
						<path class="pole-tip" d="M6 1 L10 10 L2 10 Z" />
						<circle class="pole-cap" cx="6" cy="10" r="2.6" />
						<path class="pole-wrap" d="M4 38 h4 M4 42 h4 M4 46 h4" />
						<path
							class="cloth cloth-own"
							d="M7 10 C21 6 36 14 49 9 L44 21 L50 33 C36 28 22 35 7 31 Z"
						/>
						<path class="cloth-shadow" d="M7 28 C22 34 36 27 50 32 L50 33 C36 28 22 35 7 31 Z" />
						<path class="cloth-band" d="M7 21 C21 17 36 24 49 20 L49 26 C36 30 21 23 7 27 Z" />
						<path class="streamer streamer-own" d="M7 32 C17 37 26 30 36 34 C29 39 16 37 7 36 Z" />
					</svg>

					<!-- the ranks heaving on the rope -->
					<span class="tug-fighter fighter-enemy" style:--i={0} class:surge={game.surging}>
						{@render soldier('enemy')}
					</span>
					<span class="tug-fighter fighter-enemy" style:--i={1} class:surge={game.surging}>
						{@render soldier('enemy')}
					</span>
					<span class="tug-fighter fighter-enemy" style:--i={2} class:surge={game.surging}>
						{@render soldier('enemy')}
					</span>
					{#key pullKey}
						<span class="tug-fighter fighter-own" style:--i={0}>
							{@render soldier('own')}
						</span>
						<span class="tug-fighter fighter-own" style:--i={1}>
							{@render soldier('own')}
						</span>
						<span class="tug-fighter fighter-own" style:--i={2}>
							{@render soldier('own')}
						</span>
					{/key}

					<!-- the rope: it bends with the line and strains under the pull -->
					<svg
						class="tug-rope-svg"
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						<path class="rope-outline" d={rope} />
						<path class="rope-body" d={rope} />
						<path class="rope-twist" d={rope} />
						{#each ropeKnots as knot (knot.x)}
							<g transform="translate({knot.x} {knot.y})">
								<path
									class="rope-knot"
									d="M-1.5 0 C-0.8 -1.3 0.8 -1.3 1.5 0 C0.8 1.3 -0.8 1.3 -1.5 0 Z"
								/>
								<path class="rope-knot-fray" d="M1.3 -0.6 L2.2 -1.3 M1.4 0.5 L2.4 1" />
							</g>
						{/each}
					</svg>
					<span class="tug-knot" style:top="{ROPE_Y}%" style:left="{knotX}%" aria-hidden="true">
						<span class="knot-fray"></span>
						<span class="knot-flag"></span>
					</span>

					<!-- the near trench lip and the duckboards over it -->
					<div class="tug-trench-layer" aria-hidden="true"><TugTrenchEdge /></div>
					<div class="tug-duckboards-layer" aria-hidden="true"><TugDuckboards /></div>

					<!-- mud kicked up by a yank -->
					{#if pullKey > 0}
						{#key pullKey}
							<span class="tug-dust" aria-hidden="true">{@render dust()}</span>
						{/key}
					{/if}
					{#if !reduced && game.surging}
						<span class="tug-dust dust-enemy" aria-hidden="true">{@render dust()}</span>
					{/if}

					<!-- the drum, its beat ring and the badge -->
					<div class="tug-drum" aria-hidden="true">
						{#key beatKey}
							<span class="drum-hit" style:animation-duration="{Math.min(320, game.beatLength)}ms"
							></span>
						{/key}
						<svg class="drum" viewBox="0 0 96 66">
							<ellipse cx="48" cy="61" rx="30" ry="4" fill="rgb(0 0 0 / 0.18)" />
							<path class="drum-leg" d="M30 48 L24 62 M66 48 L72 62" />
							<path class="drum-shell" d="M16 26 C16 18 80 18 80 26 L80 46 C80 54 16 54 16 46 Z" />
							<ellipse class="drum-bottom" cx="48" cy="46" rx="32" ry="8" />
							<path
								class="drum-rope"
								d="M20 29 L28 35 L20 42 M32 31 L40 37 L32 43 M44 32 L52 38 L44 44 M56 32 L64 38 L56 44 M68 31 L76 36 L68 42"
							/>
							<path class="drum-strap" d="M22 30 C32 37 64 37 74 30" />
							<ellipse class="drum-skin" cx="48" cy="26" rx="32" ry="8" />
							<path class="drum-rim" d="M16 26 C16 34 80 34 80 26" />
							<circle class="drum-badge" cx="48" cy="40" r="5" />
							<path
								class="drum-badge-mark"
								d="M48 37 L49 39.4 L51.5 40 L49.5 41.8 L50 44.3 L48 43 L46 44.3 L46.5 41.8 L44.5 40 L47 39.4 Z"
							/>
							<path class="drum-stick" d="M24 8 L40 21 M72 8 L56 21" />
							<circle class="drum-tip" cx="40" cy="21" r="2.4" />
							<circle class="drum-tip" cx="56" cy="21" r="2.4" />
						</svg>
					</div>
					{#key beatKey}
						<span class="beat-ring" style:animation-duration="{game.beatLength}ms"></span>
					{/key}

					<span
						class="beat-badge absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-ink bg-paper/90 px-2 py-0.5 font-display text-[0.65rem] font-black tracking-wide uppercase"
					>
						<IconDrum class="inline size-3.5" aria-hidden="true" />
						{m.tug_beat({ bpm: Math.round(60000 / game.beatLength) })}
					</span>

					<!-- the last stretch: the yard goes red when the line is nearly lost, gold when nearly won -->
					<div class="tug-last-stretch" aria-hidden="true"></div>

					{#if lastGrade}
						{#key pullKey}
							<span
								class="tug-grade absolute right-2 bottom-2 rounded-full border-2 border-ink px-3 py-0.5 font-display text-sm font-black uppercase {lastGrade ===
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
		--scene-ink: #24211a;
		--scene-red: #b8433f;
		--scene-blue: #4a7fae;
		--scene-gold: #e6c14d;
		/* The yard is painted daylight in both themes, so its paper and earth tones stay put */
		--scene-paper: #f4ecd6;
		--scene-sand: #d8c393;
		--scene-slate: #6a7c9b;
		isolation: isolate;
		background: #b3b8b4;
	}

	/* ---------------------------------------------------------------- sky and weather */
	.tug-sky {
		position: absolute;
		inset: 0 0 auto;
		height: 56%;
		overflow: hidden;
		background:
			radial-gradient(ellipse 70% 45% at 50% 100%, #dad6c1 0%, transparent 70%),
			linear-gradient(180deg, #8a939b 0%, #aab0ac 55%, #cbcbbd 100%);
	}
	.tug-cloud {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: calc(54px * var(--scale));
		height: calc(16px * var(--scale));
		margin-left: calc(-27px * var(--scale));
		border-radius: 999px;
		background: #eef0e8;
		opacity: var(--opacity);
		box-shadow: inset 0 -4px 0 rgb(105 115 112 / 0.13);
		animation: tug-cloud-drift var(--speed) ease-in-out infinite alternate;
	}
	.tug-cloud::before,
	.tug-cloud::after {
		content: '';
		position: absolute;
		bottom: 3px;
		border-radius: 50%;
		background: inherit;
	}
	.tug-cloud::before {
		left: 12%;
		width: 52%;
		height: 170%;
	}
	.tug-cloud::after {
		right: 10%;
		width: 40%;
		height: 125%;
	}
	@keyframes tug-cloud-drift {
		from {
			translate: -2.4vw 0;
		}
		to {
			translate: 2.4vw 0;
		}
	}
	.tug-horizon {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		width: 100%;
		height: 34%;
	}

	/* the new scenery layers, each a decorative SVG in its own wrapper */
	.tug-smoke-layer {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.tug-smoke-layer :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
	.tug-sky-watch-layer {
		position: absolute;
		top: 3%;
		right: 1%;
		width: min(46%, 230px);
		pointer-events: none;
	}
	.tug-sky-watch-layer :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}
	.tug-frontline-layer {
		position: absolute;
		left: 50%;
		bottom: 8%;
		height: 40%;
		aspect-ratio: 30 / 120;
		translate: -50% 0;
		pointer-events: none;
	}
	.tug-frontline-layer :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
	.tug-trench-layer {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		height: 18%;
		pointer-events: none;
	}
	.tug-trench-layer :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
	.tug-duckboards-layer {
		position: absolute;
		left: 8%;
		right: 8%;
		bottom: 4.5%;
		height: 6%;
		pointer-events: none;
	}
	.tug-duckboards-layer :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* ---------------------------------------------------------------- the mud */
	.tug-ground {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		height: 56%;
		background: #6f5a3d;
	}
	.tug-mud {
		display: block;
		width: 100%;
		height: 100%;
	}

	.tug-wash {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.7;
		transition:
			opacity 200ms ease,
			background 200ms ease;
		background: linear-gradient(
			90deg,
			rgb(184 67 63 / 0.18),
			transparent 45%,
			transparent 55%,
			rgb(74 127 174 / 0.1)
		);
	}
	.tug-wash.surge {
		opacity: 1;
		background: linear-gradient(
			90deg,
			rgb(184 67 63 / 0.45),
			rgb(184 67 63 / 0.08) 50%,
			transparent 70%
		);
	}

	.tug-scatter {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.tug-tuft {
		position: absolute;
		width: 14px;
		height: var(--h);
		overflow: visible;
		translate: -50% -100%;
		rotate: var(--lean);
		scale: var(--grow);
		transform-origin: bottom center;
		color: var(--fill);
	}
	.tug-tuft path {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.tug-sandbag {
		position: absolute;
		width: clamp(14px, 4.2%, 26px);
		aspect-ratio: 2 / 1;
		border: 2px solid #2e2a20;
		border-radius: 999px 999px 8px 8px;
		background: var(--fill);
		box-shadow:
			inset 0 -3px 0 rgb(70 54 30 / 0.28),
			inset 0 2px 0 rgb(255 255 255 / 0.22),
			1px 2px 0 rgb(0 0 0 / 0.18);
	}
	.tug-wire {
		position: absolute;
		inset-inline: 0;
		bottom: 3%;
		height: 30px;
		opacity: 0.82;
	}
	.wire-strand {
		position: absolute;
		inset-inline: -1%;
		height: 9px;
		background:
			repeating-linear-gradient(
				100deg,
				transparent 0 11px,
				#3b372a 11px 12.5px,
				transparent 12.5px 19px
			),
			linear-gradient(#3b372a, #3b372a) center / 100% 1.5px no-repeat;
	}
	.wire-strand.wire-high {
		top: 3px;
	}
	.wire-strand.wire-low {
		top: 13px;
		background:
			repeating-linear-gradient(
				80deg,
				transparent 0 9px,
				#3b372a 9px 10.5px,
				transparent 10.5px 17px
			),
			linear-gradient(#3b372a, #3b372a) center / 100% 1.5px no-repeat;
	}
	.wire-post {
		position: absolute;
		bottom: 0;
		width: 3px;
		border-radius: 2px;
		background: #3b372a;
		transform-origin: bottom center;
	}

	/* ---------------------------------------------------------------- standards */
	.tug-standard {
		position: absolute;
		bottom: 26%;
		height: 46%;
		width: auto;
		aspect-ratio: 52 / 100;
		overflow: visible;
	}
	.standard-enemy {
		left: 2.5%;
	}
	.standard-own {
		right: 2.5%;
		scale: -1 1;
	}
	.tug-standard .pole {
		stroke: #2e2a20;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.tug-standard .pole-cap {
		fill: #2e2a20;
	}
	.standard-shadow path {
		fill: #2e2a20;
		stroke: #2e2a20;
		stroke-width: 3;
		opacity: 0.32;
	}
	.standard-shadow path:first-child {
		fill: none;
	}
	.pole-tip {
		fill: var(--scene-gold);
		stroke: #2e2a20;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.pole-wrap {
		stroke: #2e2a20;
		stroke-width: 1.5;
		opacity: 0.65;
	}
	.tug-standard .cloth {
		stroke: #2e2a20;
		stroke-width: 2;
		stroke-linejoin: round;
		transform-origin: 7px 20px;
		animation: tug-flag-wave 2.4s ease-in-out infinite alternate;
	}
	.cloth-shadow {
		fill: rgb(0 0 0 / 0.16);
	}
	.streamer {
		stroke: #2e2a20;
		stroke-width: 1.5;
		stroke-linejoin: round;
		transform-origin: 7px 33px;
		animation: tug-flag-wave 2.4s ease-in-out -0.8s infinite alternate;
	}
	.streamer-enemy {
		fill: var(--scene-red);
	}
	.streamer-own {
		fill: var(--scene-blue);
	}
	.cloth-enemy {
		fill: var(--scene-red);
	}
	.cloth-own {
		fill: var(--scene-blue);
	}
	.cloth-mark {
		fill: none;
		stroke: #f0dfb4;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.85;
	}
	.cloth-band {
		fill: var(--scene-gold);
		stroke: #2e2a20;
		stroke-width: 1.5;
	}
	@keyframes tug-flag-wave {
		from {
			transform: skewY(1.5deg) scaleX(0.97);
		}
		to {
			transform: skewY(-2deg) scaleX(1.02);
		}
	}

	/* ---------------------------------------------------------------- the pullers */
	.tug-fighter {
		position: absolute;
		bottom: calc(12% + var(--i) * 1.5%);
		height: calc(44% - var(--i) * 6%);
		aspect-ratio: 48 / 60;
		transform-origin: bottom center;
	}
	.fighter-enemy {
		left: calc(2.5% + var(--i) * 12%);
	}
	.fighter-own {
		right: calc(2.5% + var(--i) * 12%);
	}
	.tug-soldier {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
		filter: drop-shadow(2px 2px 0 rgb(46 43 35 / 0.35));
	}
	.soldier-enemy {
		animation: tug-enemy-heave 1.5s ease-in-out infinite alternate;
		animation-delay: calc(var(--i) * -420ms);
	}
	.fighter-enemy.surge .soldier-enemy {
		animation-duration: 0.55s;
	}
	.soldier-own {
		scale: -1 1;
		animation: tug-own-heave 360ms cubic-bezier(0.2, 1.3, 0.4, 1);
	}
	@keyframes tug-enemy-heave {
		from {
			rotate: -2.5deg;
		}
		to {
			rotate: 3deg;
		}
	}
	@keyframes tug-own-heave {
		0% {
			rotate: 5deg;
		}
		55% {
			rotate: -3deg;
		}
		100% {
			rotate: 0deg;
		}
	}
	.tug-soldier .limb,
	.tug-soldier .body {
		fill: none;
		stroke: #2e2b23;
		stroke-width: 5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tug-soldier .rifle {
		fill: none;
		stroke: #2e2b23;
		stroke-width: 2.2;
		stroke-linecap: round;
	}
	.tug-soldier .head {
		fill: #2e2b23;
	}
	.tug-soldier .helmet {
		fill: #4a4536;
		stroke: #2e2b23;
		stroke-width: 1.5;
	}
	.soldier-enemy .helmet {
		fill: #8c3a35;
	}
	.soldier-own .helmet {
		fill: #3e6d96;
	}
	.tug-soldier .helmet-brim {
		fill: #2e2b23;
	}
	.tug-soldier .hand {
		fill: #2e2b23;
	}

	/* ---------------------------------------------------------------- rope and knot */
	.tug-rope-svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.tug-rope-svg path {
		fill: none;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.rope-outline {
		stroke: var(--scene-ink);
		stroke-width: 9;
		opacity: 0.85;
	}
	.rope-body {
		stroke: #c8a76a;
		stroke-width: 6;
	}
	.rope-twist {
		stroke: #8a6a3c;
		stroke-width: 2;
		stroke-dasharray: 3 6;
		opacity: 0.85;
	}
	.tug-rope-svg .rope-knot {
		fill: #8a6a3c;
		stroke: var(--scene-ink);
		stroke-width: 1;
	}
	.tug-rope-svg .rope-knot-fray {
		stroke: #8a6a3c;
		stroke-width: 1;
	}
	.straining .tug-rope-svg {
		animation: tug-rope-jitter 150ms steps(2) infinite;
	}
	@keyframes tug-rope-jitter {
		from {
			translate: 0 0;
		}
		to {
			translate: 0.7px -0.5px;
		}
	}
	.tug-knot {
		position: absolute;
		z-index: 3;
		width: 26px;
		height: 26px;
		margin: -13px 0 0 -13px;
		border: 3px solid var(--scene-ink);
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #f4dc82, var(--scene-gold) 58%, #c7a338);
		box-shadow: 0 2px 0 rgb(0 0 0 / 0.25);
		transition: left 80ms linear;
	}
	.tug-knot::before {
		content: '';
		position: absolute;
		inset: 3px -6px;
		border-top: 3px solid #8a6a3c;
		border-bottom: 3px solid #8a6a3c;
		border-radius: 50%;
		rotate: -18deg;
	}
	.knot-flag {
		position: absolute;
		bottom: 17px;
		left: 50%;
		width: 3px;
		height: 20px;
		background: var(--scene-ink);
	}
	.knot-flag::after {
		content: '';
		position: absolute;
		top: 0;
		left: 3px;
		width: 17px;
		height: 11px;
		border: 2px solid var(--scene-ink);
		background: var(--scene-gold);
		clip-path: polygon(0 0, 100% 0, 78% 50%, 100% 100%, 0 100%);
	}
	.knot-fray {
		position: absolute;
		inset: -9px;
		border: 2px dashed #8a6a3c;
		border-radius: 50%;
		opacity: 0;
		transition: opacity 160ms ease;
		animation: tug-fray-spin 4s linear infinite;
	}
	.straining .knot-fray {
		opacity: 0.75;
	}
	@keyframes tug-fray-spin {
		to {
			rotate: 360deg;
		}
	}

	/* ---------------------------------------------------------------- mud spray */
	.tug-dust {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.dust-enemy {
		transform: scaleX(-1);
	}
	.dust-mote {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: var(--size);
		height: var(--size);
		border-radius: 55% 45% 50% 40%;
		background: #6f5a3d;
		box-shadow: inset 0 -1px 0 rgb(0 0 0 / 0.3);
		opacity: 0;
		animation: tug-dust-fly 640ms cubic-bezier(0.15, 0.7, 0.3, 1) var(--delay) forwards;
	}
	@keyframes tug-dust-fly {
		0% {
			opacity: 0.9;
			translate: 0 0;
			scale: 0.6;
		}
		100% {
			opacity: 0;
			translate: var(--dx) var(--dy);
			scale: 1.15;
		}
	}

	/* ---------------------------------------------------------------- drum and beat */
	.tug-drum {
		position: absolute;
		z-index: 2;
		bottom: 1%;
		left: 50%;
		width: clamp(76px, 19%, 104px);
		translate: -50% 0;
		pointer-events: none;
	}
	.drum {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.drum-hit {
		position: absolute;
		inset: -6%;
		border-radius: 50%;
		background: radial-gradient(circle at 50% 42%, rgb(245 200 58 / 0.6), transparent 62%);
		opacity: 0;
		animation: tug-drum-flash 260ms ease-out forwards;
	}
	@keyframes tug-drum-flash {
		from {
			opacity: 0.85;
			scale: 0.85;
		}
		to {
			opacity: 0;
			scale: 1.2;
		}
	}
	.drum-leg {
		fill: none;
		stroke: #3a3226;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.drum-shell {
		fill: var(--scene-red);
		stroke: var(--scene-ink);
		stroke-width: 3;
	}
	.drum-rope {
		fill: none;
		stroke: #e9d8a6;
		stroke-width: 2;
	}
	.drum-skin {
		fill: #e9d8a6;
		stroke: var(--scene-ink);
		stroke-width: 3;
	}
	.drum-rim {
		fill: none;
		stroke: var(--scene-ink);
		stroke-width: 3;
	}
	.drum-bottom {
		fill: #8c322f;
		stroke: var(--scene-ink);
		stroke-width: 2.5;
	}
	.drum-stick {
		fill: none;
		stroke: #6b5636;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.drum-tip {
		fill: #6b5636;
	}
	.drum-strap {
		fill: none;
		stroke: #6b5636;
		stroke-width: 3;
		opacity: 0.8;
	}
	.drum-badge {
		fill: var(--scene-gold);
		stroke: var(--scene-ink);
		stroke-width: 1.5;
	}
	.drum-badge-mark {
		fill: var(--scene-ink);
	}
	.beat-ring {
		position: absolute;
		left: 50%;
		bottom: 8px;
		width: 60px;
		height: 60px;
		margin-left: -30px;
		border: 3px solid var(--scene-ink);
		border-radius: 50%;
		opacity: 0;
		animation-name: tug-beat-ring;
		animation-iteration-count: infinite;
		animation-timing-function: ease-out;
		pointer-events: none;
	}
	@keyframes tug-beat-ring {
		0% {
			scale: 0.5;
			opacity: 0.55;
		}
		100% {
			scale: 1.7;
			opacity: 0;
		}
	}
	@keyframes tug-beat-flash {
		0% {
			opacity: 0.55;
		}
		30%,
		100% {
			opacity: 0;
		}
	}

	/* ---------------------------------------------------------------- the last stretch */
	.tug-last-stretch {
		position: absolute;
		inset: 0;
		z-index: 4;
		pointer-events: none;
		opacity: 0;
		transition: opacity 260ms ease;
		background: radial-gradient(ellipse at 50% 58%, transparent 42%, rgb(130 25 25 / 0.55) 100%);
	}
	.last-stretch.losing .tug-last-stretch {
		opacity: 1;
		animation: tug-danger-throb 820ms ease-in-out infinite;
	}
	.last-stretch.winning .tug-last-stretch {
		opacity: 1;
		background: radial-gradient(ellipse at 50% 58%, transparent 42%, rgb(245 200 58 / 0.55) 100%);
	}
	@keyframes tug-danger-throb {
		0%,
		100% {
			opacity: 0.5;
		}
		50% {
			opacity: 1;
		}
	}
	.last-stretch.losing .standard-enemy {
		rotate: -5deg;
	}
	.last-stretch.winning .standard-own {
		rotate: 5deg;
	}
	.last-stretch .rope-body {
		stroke: #dcb26b;
	}
	.last-stretch .knot-fray {
		opacity: 1;
		border-color: #c94a45;
	}

	.tug-grade {
		z-index: 5;
		animation: tug-grade-pop 320ms cubic-bezier(0.2, 1.4, 0.4, 1);
	}
	@keyframes tug-grade-pop {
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
		.tug-cloud,
		.soldier-enemy,
		.tug-standard .cloth,
		.streamer,
		.knot-fray,
		.straining .tug-rope-svg,
		.drum-hit {
			animation: none;
		}
		/* Direct feedback stays, shorter and smaller: the pullers still answer a pull */
		.soldier-own {
			animation-duration: 180ms;
		}
		.dust-mote {
			animation-duration: 280ms;
		}
		/* The beat is the game's timing cue: keep it as a plain flash instead of a growing ring */
		.beat-ring {
			animation-name: tug-beat-flash;
		}
		.last-stretch.losing .tug-last-stretch {
			animation: none;
			opacity: 0.8;
		}
		.tug-knot {
			transition: none;
		}
	}
</style>
