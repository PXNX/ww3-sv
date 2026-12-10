<!--
	Level select for Belt & Road, laid out like a chart of eighteen port stamps: three tiers,
	each level a perforated stamp with a harbor seal in its tier's color, its stars and the fewest
	moves so far, and a cancelled stamp with a lock on levels that are not open yet.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { TIERS, type Tier } from '#lib/game/beltroad/board.js';
	import { compassStar } from '#lib/game/beltroad/chart.js';
	import { tierLevels } from '#lib/game/beltroad/levels.js';
	import type { BeltRoadGame } from '#lib/stores/beltroadGame.svelte.js';
	import BeltRoadStars from './BeltRoadStars.svelte';
	import IconAnchor from '~icons/lucide/anchor';
	import IconLock from '~icons/lucide/lock';

	let { game }: { game: BeltRoadGame } = $props();

	const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.3, 0.9];

	const tierName: Record<Tier, () => string> = {
		easy: m.beltroad_tier_easy,
		medium: m.beltroad_tier_medium,
		hard: m.beltroad_tier_hard
	};

	/** The seal color of a tier, so the three blocks read apart at a glance */
	const TIER_TONE: Record<Tier, string> = {
		easy: 'var(--color-khaki)',
		medium: 'var(--color-mustard)',
		hard: 'var(--color-tie-red)'
	};
</script>

<section class="flex flex-col gap-4" aria-labelledby="beltroad-level-select">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div class="flex items-center gap-2.5">
			<svg
				class="h-12 w-12 shrink-0 -rotate-6 sm:h-14 sm:w-14"
				viewBox="0 0 40 40"
				aria-hidden="true"
			>
				<circle
					cx="20"
					cy="20"
					r="18.5"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="20"
					cy="20"
					r="16"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1"
					stroke-dasharray="2 2.5"
					opacity="0.5"
				/>
				<path
					d={compassStar(20, 20, 13)}
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
					stroke-linejoin="round"
				/>
				<path
					d={compassStar(20, 20, 7)}
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
					stroke-linejoin="round"
					transform="rotate(45 20 20)"
				/>
				<circle cx="20" cy="20" r="2.2" fill="var(--color-ink)" />
			</svg>
			<div>
				<h2 id="beltroad-level-select" class="text-2xl leading-tight font-bold">
					{m.beltroad_level_select()}
				</h2>
				<p class="text-sm">{m.beltroad_intro()}</p>
			</div>
		</div>
		<p
			class="flex items-center gap-1.5 rounded-[10px_6px_12px_8px] border-2 border-ink bg-paper px-2.5 py-1 font-display font-bold shadow-[2px_2px_0_var(--color-ink)]"
		>
			<IconAnchor class="size-4" aria-hidden="true" />
			{m.beltroad_total_stars({ stars: game.totalStars, total: game.maxStars })}
		</p>
	</div>

	{#each TIERS as tier (tier)}
		<div class="flex flex-col gap-2">
			<h3 class="flex items-center gap-2 text-xl font-bold">
				<span class="tier-rule" aria-hidden="true"></span>
				{tierName[tier]()}
				<span class="tier-rule flex-1 opacity-40" aria-hidden="true"></span>
			</h3>
			<ol class="grid grid-cols-3 gap-3 sm:grid-cols-6">
				{#each tierLevels(tier) as { level, index } (level.id)}
					{@const unlocked = game.isUnlocked(index)}
					{@const best = unlocked ? game.bestFor(level.id) : null}
					<li class="flex">
						<button
							type="button"
							class="stamp sticker sticker-interactive relative flex min-h-24 w-full flex-col items-center justify-center gap-0.5 px-1 py-2 disabled:cursor-not-allowed disabled:opacity-60"
							style:--tilt="{TILTS[index % TILTS.length]}deg"
							style:--seal={TIER_TONE[tier]}
							disabled={!unlocked}
							aria-label={unlocked
								? `${m.beltroad_level_label({ number: index + 1 })}, ${m.beltroad_level_stars({ stars: game.starsFor(level.id) })}`
								: m.beltroad_level_locked({ number: index + 1 })}
							onclick={() => game.openLevel(index)}
						>
							<span
								class="seal relative grid size-10 place-items-center rounded-full border-2 border-ink"
								aria-hidden="true"
							>
								<span
									class="absolute inset-1 rounded-full border border-dashed border-ink opacity-40"
								></span>
								{#if unlocked}
									<span class="font-display text-xl leading-none font-bold">{index + 1}</span>
								{:else}
									<IconLock class="size-5" />
								{/if}
							</span>
							<span class="text-[0.65rem] font-bold tracking-wide uppercase opacity-70"
								>{level.width} × {level.height}</span
							>
							{#if unlocked}
								<BeltRoadStars stars={game.starsFor(level.id)} class="size-3.5 sm:size-4" />
								{#if best !== null}
									<span class="text-[0.65rem] leading-tight font-bold tabular-nums"
										>{m.beltroad_level_best({ moves: best })}</span
									>
								{/if}
							{:else}
								<span class="cancel absolute inset-0" aria-hidden="true"></span>
							{/if}
						</button>
					</li>
				{/each}
			</ol>
		</div>
	{/each}
</section>

<style>
	.tier-rule {
		width: 1.5rem;
		border-top: 2px dashed var(--color-ink);
		opacity: 0.55;
	}

	/* A postage stamp: half-circle bites along every edge, punched in the page color */
	.stamp {
		background-color: var(--color-paper);
		background-image:
			radial-gradient(circle at 50% 100%, var(--color-sand) 0 2.4px, transparent 2.6px),
			radial-gradient(circle at 50% 0, var(--color-sand) 0 2.4px, transparent 2.6px),
			radial-gradient(circle at 100% 50%, var(--color-sand) 0 2.4px, transparent 2.6px),
			radial-gradient(circle at 0 50%, var(--color-sand) 0 2.4px, transparent 2.6px);
		background-repeat: repeat-x, repeat-x, repeat-y, repeat-y;
		background-size:
			10px 6px,
			10px 6px,
			6px 10px,
			6px 10px;
		background-position: top, bottom, left, right;
	}

	/* The inner rule of the stamp frame */
	.stamp::before {
		content: '';
		position: absolute;
		inset: 5px;
		border: 1px dashed color-mix(in srgb, var(--color-ink) 28%, transparent);
		border-radius: 12px 7px 11px 6px;
		pointer-events: none;
	}

	/* The harbor seal: the tier color behind the level number, knocked a few degrees off */
	.seal {
		rotate: -7deg;
		background: color-mix(in srgb, var(--seal) 34%, var(--color-paper));
		box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--color-ink) 18%, transparent);
	}

	.stamp:disabled .seal {
		background: var(--color-sand);
	}

	/* A cancelled stamp gets two pencil-thin diagonals */
	.cancel {
		border-radius: inherit;
		background:
			linear-gradient(
				45deg,
				transparent 47.6%,
				color-mix(in srgb, var(--color-ink) 26%, transparent) 48% 52%,
				transparent 52.4%
			),
			linear-gradient(
				-45deg,
				transparent 47.6%,
				color-mix(in srgb, var(--color-ink) 26%, transparent) 48% 52%,
				transparent 52.4%
			);
		pointer-events: none;
	}
</style>
