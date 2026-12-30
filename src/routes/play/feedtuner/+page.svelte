<!-- Meta's ranking console: promote the posts that pay without pushing the timeline into a flame war. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import FeedtunerControlRoom from '#lib/components/FeedtunerControlRoom.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import {
		ACTIONS,
		createFeed,
		factCheck,
		MAX_OUTRAGE,
		MIN_REACH,
		rank,
		TURNS
	} from '#lib/game/feedtuner/state.js';
	import { createRandom, randomSeed } from '#lib/game/random.js';
	import { m } from '#lib/paraglide/messages.js';
	import { highscores } from '#lib/services/highscore.js';
	import IconEye from '~icons/lucide/eye';
	import IconFlame from '~icons/lucide/flame';
	import IconHeart from '~icons/lucide/heart';
	import IconShieldCheck from '~icons/lucide/shield-check';
	import IconTrendingUp from '~icons/lucide/trending-up';
	import IconTrendingDown from '~icons/lucide/trending-down';
	import IconPause from '~icons/lucide/pause';
	import IconBriefcase from '~icons/lucide/briefcase';
	import IconCat from '~icons/lucide/cat';
	import IconMegaphone from '~icons/lucide/megaphone';
	import IconGauge from '~icons/lucide/gauge';

	const KEY = ['feedtuner', 'score'] as const;
	const modeName = m.mode_feedtuner_name();

	let game = $state(createFeed(createRandom(randomSeed())));
	let best = $state<number | null>(null);
	let isNewBest = $state(false);

	onMount(() => {
		best = highscores().get(KEY);
	});

	const kindText = {
		deal: m.feedtuner_deal,
		outrage: m.feedtuner_outrage,
		cat: m.feedtuner_cat,
		ad: m.feedtuner_ad
	};
	const actionText = {
		promote: m.feedtuner_promote,
		hold: m.feedtuner_hold,
		demote: m.feedtuner_demote
	};
	/** What a post looks like: its icon, its avatar tint and its badge */
	const POST_LOOK = {
		deal: { icon: IconBriefcase, tint: '#7dd3fc' },
		outrage: { icon: IconFlame, tint: '#e5484d' },
		cat: { icon: IconCat, tint: '#f0a0c0' },
		ad: { icon: IconMegaphone, tint: '#f5c518' }
	};
	const ACTION_LOOK = {
		promote: { icon: IconTrendingUp, tone: 'bg-khaki' },
		hold: { icon: IconPause, tone: 'bg-sand' },
		demote: { icon: IconTrendingDown, tone: 'bg-paper' }
	};

	function choose(action: (typeof ACTIONS)[number]) {
		if (game.status !== 'playing') return;
		game = rank(game, action, createRandom(randomSeed()));
		if (game.status !== 'playing') {
			const result = highscores().submit(KEY, game.score);
			best = result.best;
			isNewBest = result.isNewBest;
		}
	}

	function restart() {
		game = createFeed(createRandom(randomSeed()));
		isNewBest = false;
	}
</script>

<GameShell title={modeName} score={game.score} {best}>
	<section class="mx-auto flex w-full max-w-xl flex-col gap-3" data-playfield>
		<p class="text-sm leading-snug" dir="auto">
			{m.feedtuner_goal({ low: MIN_REACH, high: MAX_OUTRAGE })}
		</p>

		<!-- The control room is decoration: on a short screen the cards get the room instead -->
		<div class="room-frame sticker overflow-hidden p-1" style:--tilt="0.6deg">
			<FeedtunerControlRoom class="block w-full rounded-[4px_2px_5px_3px]" />
		</div>

		<!-- The timeline's two dials, with the floor and the ceiling marked -->
		<div
			class="flex flex-col gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-3 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="flex items-center justify-between font-display text-xs font-bold tabular-nums">
				<span class="flex items-center gap-1" dir="auto">
					<IconEye class="size-4" aria-hidden="true" />
					{m.feedtuner_reach({ value: Math.round(game.reach) })}
				</span>
				<span dir="auto">{game.turn} / {TURNS}</span>
				<span
					class="flex items-center gap-1"
					class:text-tie-red={game.outrage >= MAX_OUTRAGE - 15}
					dir="auto"
				>
					<IconFlame class="size-4" aria-hidden="true" />
					{m.feedtuner_outrage_meter({ value: Math.round(game.outrage) })}
				</span>
			</div>
			<div class="flex gap-2" aria-hidden="true">
				<div class="relative h-3 flex-1 overflow-hidden rounded-full border border-ink bg-ink/10">
					<div class="h-full bg-khaki" style:width="{game.reach}%"></div>
					<span class="absolute inset-y-0 w-0.5 bg-tie-red" style:left="{MIN_REACH}%"></span>
				</div>
				<div class="relative h-3 flex-1 overflow-hidden rounded-full border border-ink bg-ink/10">
					<div class="h-full bg-tie-red" style:width="{game.outrage}%"></div>
					<span class="absolute inset-y-0 w-0.5 bg-ink" style:left="{MAX_OUTRAGE}%"></span>
				</div>
			</div>
			<!-- The shift, one dot per post -->
			<div class="flex items-center gap-1" aria-hidden="true">
				{#each Array.from({ length: TURNS }, (_, index) => index) as index (index)}
					<span class="h-1.5 flex-1 rounded-full {index < game.turn ? 'bg-ink' : 'bg-ink/20'}"
					></span>
				{/each}
			</div>
		</div>

		{#if game.status === 'playing' && game.post}
			{@const look = POST_LOOK[game.post.label]}
			{@const PostIcon = look.icon}
			<!-- The post on the timeline -->
			<div
				class="flex flex-col gap-2 rounded-[14px_8px_12px_10px] border-3 border-ink bg-paper p-3 shadow-[3px_3px_0_var(--color-ink)]"
			>
				<div class="flex items-center gap-2">
					<span
						class="grid size-10 shrink-0 place-items-center rounded-full border-3 border-ink"
						style:background={look.tint}
						aria-hidden="true"
					>
						<PostIcon class="size-5" />
					</span>
					<div class="min-w-0 flex-1">
						<p class="font-display text-sm leading-tight font-bold" dir="auto">
							{kindText[game.post.label]()}
						</p>
						<p class="flex items-center gap-2 text-[0.65rem] font-bold opacity-70">
							<span class="flex items-center gap-0.5" dir="auto">
								<IconHeart class="size-3" aria-hidden="true" />
								{game.post.engagement}
							</span>
							<span class="flex items-center gap-0.5" dir="auto">
								<IconFlame class="size-3" aria-hidden="true" />
								{game.post.risk}
							</span>
						</p>
					</div>
					<span
						class="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-explosion-yellow font-display text-xs font-black"
						aria-hidden="true"
					>
						?
					</span>
				</div>
				<p class="text-sm leading-snug font-bold" dir="auto">
					{m.feedtuner_post({
						kind: kindText[game.post.label](),
						engagement: game.post.engagement,
						risk: game.post.risk
					})}
				</p>
				<div class="flex justify-end">
					<button
						type="button"
						class="btn-chunky flex items-center gap-1 bg-khaki px-2.5 py-1.5 text-xs"
						disabled={game.factChecks <= 0}
						onclick={() => (game = factCheck(game))}
					>
						<IconShieldCheck class="size-3.5" aria-hidden="true" />
						{m.feedtuner_factcheck({ count: game.factChecks })}
					</button>
				</div>
			</div>

			<!-- What the ranking does to it -->
			<div class="grid grid-cols-3 gap-2">
				{#each ACTIONS as action (action)}
					{@const actionLook = ACTION_LOOK[action]}
					{@const ActionIcon = actionLook.icon}
					<button
						type="button"
						class="btn-chunky flex flex-col items-center gap-1 {actionLook.tone} px-2 py-2.5 text-sm"
						onclick={() => choose(action)}
					>
						<ActionIcon class="size-5" aria-hidden="true" />
						{actionText[action]()}
					</button>
				{/each}
			</div>

			{#if game.last}
				<p
					class="flex items-center justify-center gap-2 text-center text-sm font-bold tabular-nums"
					dir="auto"
					aria-live="polite"
				>
					<span class="flex items-center gap-1 text-khaki">
						<IconEye class="size-4" aria-hidden="true" />
						{m.feedtuner_last({
							reach: Math.round(game.last.reach),
							outrage: Math.round(game.last.outrage)
						})}
					</span>
				</p>
			{/if}
		{:else}
			<div
				class="sticker flex flex-col gap-3 rounded-[18px_10px_16px_8px] border-3 border-ink bg-paper p-5 shadow-(--shadow-hard)"
			>
				<div class="flex items-center gap-3">
					<span
						class="grid size-14 place-items-center rounded-full border-3 border-ink {game.status ===
						'won'
							? 'bg-khaki'
							: 'bg-tie-red text-paper'}"
					>
						{#if game.status === 'won'}
							<IconGauge class="size-8" aria-hidden="true" />
						{:else}
							<IconFlame class="size-8" aria-hidden="true" />
						{/if}
					</span>
					<h2 class="font-display text-2xl leading-tight font-bold" dir="auto">
						{game.status === 'won' ? m.feedtuner_result_win() : m.feedtuner_result_lose()}
					</h2>
				</div>
				<div class="flex items-center justify-between font-display text-sm font-bold tabular-nums">
					<span class="flex items-center gap-1">
						<IconEye class="size-4" aria-hidden="true" />
						{Math.round(game.reach)}
					</span>
					<span class="flex items-center gap-1">
						<IconFlame class="size-4" aria-hidden="true" />
						{Math.round(game.outrage)}
					</span>
				</div>
				{#if isNewBest}
					<p class="text-sm font-bold text-khaki" dir="auto">{m.game_best()}: {best}</p>
				{/if}
				<button type="button" class="btn-chunky bg-explosion-yellow px-4 py-2" onclick={restart}>
					{m.alignment_restart()}
				</button>
			</div>
		{/if}
	</section>
</GameShell>

<style>
	/* The control room is decoration: on a short screen the cards get the room instead */
	@media (max-height: 620px) {
		.room-frame {
			display: none;
		}
	}
</style>
