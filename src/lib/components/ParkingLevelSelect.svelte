<!--
	Level select for Tanker Parking: thirty tilted level cards in three tiers, with stars, the
	fewest moves so far and a lock on levels that are not open yet. Each card is a little berth on
	the water, and a lighthouse badge heads the page.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { TIERS, type Tier } from '#lib/game/parking/board.js';
	import { tierLevels } from '#lib/game/parking/levels.js';
	import type { ParkingGame } from '#lib/stores/parkingGame.svelte.js';
	import ParkingStars from './ParkingStars.svelte';
	import IconLock from '~icons/lucide/lock';

	let { game }: { game: ParkingGame } = $props();

	const TILTS = [-1.6, 1.2, -0.8, 1.8, -1.3, 0.9, -1.9, 1.4];

	const tierName: Record<Tier, () => string> = {
		easy: m.parking_tier_easy,
		medium: m.parking_tier_medium,
		hard: m.parking_tier_hard
	};
</script>

<section class="flex flex-col gap-4" aria-labelledby="parking-level-select">
	<div class="flex flex-wrap items-end justify-between gap-2">
		<div class="flex items-end gap-2">
			<svg class="size-10 shrink-0 sm:size-12" viewBox="0 0 60 60" aria-hidden="true">
				<path d="M 38 17 L 54 11 L 54 23 Z" fill="var(--color-explosion-yellow)" opacity="0.45" />
				<g
					stroke="var(--color-ink)"
					stroke-width="3"
					stroke-linejoin="round"
					stroke-linecap="round"
				>
					<path d="M 20 50 L 24 20 H 36 L 40 50 Z" fill="var(--color-paper)" />
					<path d="M 22 38 H 38 L 39 45 H 21 Z" fill="var(--color-tie-red)" />
					<path d="M 23 27 H 37 L 37.5 33 H 22.5 Z" fill="var(--color-tie-red)" />
					<rect x="22" y="13" width="16" height="8" rx="2" fill="var(--color-explosion-yellow)" />
					<path d="M 26 13 V 8 H 34 V 13" fill="var(--color-tie-red)" />
					<path d="M 30 8 V 4" />
					<path
						d="M 14 51 q 8 -5 16 0 q 8 5 16 0"
						fill="none"
						stroke="var(--color-flag-blue)"
						stroke-width="4"
					/>
					<path
						d="M 11 57 q 9 -5 19 0 q 9 5 19 0"
						fill="none"
						stroke="var(--color-flag-blue)"
						stroke-width="4"
					/>
				</g>
			</svg>
			<div>
				<h2 id="parking-level-select" class="text-2xl font-bold">{m.parking_level_select()}</h2>
				<p>{m.parking_intro()}</p>
			</div>
		</div>
		<p class="rounded-md border-2 border-ink bg-paper px-2 py-0.5 font-display font-bold">
			{m.parking_total_stars({ stars: game.totalStars, total: game.maxStars })}
		</p>
	</div>

	{#each TIERS as tier (tier)}
		<div class="flex flex-col gap-2">
			<h3 class="flex items-center gap-2 text-xl font-bold">
				{tierName[tier]()}
				<svg class="h-2 w-16" viewBox="0 0 64 8" preserveAspectRatio="none" aria-hidden="true">
					<path
						d="M 0 4 q 4 -4 8 0 t 8 0 t 8 0 t 8 0 t 8 0 t 8 0 t 8 0 t 8 0"
						fill="none"
						stroke="var(--color-flag-blue)"
						stroke-width="2.5"
						stroke-linecap="round"
					/>
				</svg>
			</h3>
			<ol class="grid grid-cols-5 gap-2 sm:gap-3">
				{#each tierLevels(tier) as { level, index } (level.id)}
					{@const unlocked = game.isUnlocked(index)}
					{@const best = unlocked ? game.bestFor(level.id) : null}
					<li class="flex">
						<button
							type="button"
							class="sticker sticker-interactive relative flex min-h-20 w-full flex-col items-center justify-center gap-0.5 overflow-hidden p-1 disabled:cursor-not-allowed disabled:bg-sand"
							style:--tilt="{TILTS[index % TILTS.length]}deg"
							disabled={!unlocked}
							aria-label={unlocked
								? `${m.parking_level_label({ number: index + 1 })}, ${m.parking_level_stars({ stars: game.starsFor(level.id) })}`
								: m.parking_level_locked({ number: index + 1 })}
							onclick={() => game.openLevel(index)}
						>
							<span
								class="pointer-events-none absolute inset-x-0 bottom-0 h-2/5"
								aria-hidden="true"
							>
								<svg class="size-full" viewBox="0 0 100 34" preserveAspectRatio="none">
									<path
										d="M0 12 Q 12 6 25 12 T 50 12 T 75 12 T 100 12 V 34 H 0 Z"
										fill="var(--color-flag-blue)"
										opacity="0.35"
									/>
									<path
										d="M0 18 Q 12 12 25 18 T 50 18 T 75 18 T 100 18"
										fill="none"
										stroke="var(--color-ink)"
										stroke-opacity="0.28"
										stroke-width="1.5"
									/>
									<path
										d="M0 25 Q 12 19 25 25 T 50 25 T 75 25 T 100 25"
										fill="none"
										stroke="var(--color-ink)"
										stroke-opacity="0.16"
										stroke-width="1.5"
									/>
									<circle cx="12" cy="29" r="1.6" fill="var(--color-ink)" opacity="0.4" />
									<circle cx="88" cy="29" r="1.6" fill="var(--color-ink)" opacity="0.4" />
								</svg>
							</span>
							<span class="relative z-10 flex flex-col items-center gap-0.5">
								<span class="font-display text-2xl leading-none font-bold">{index + 1}</span>
								{#if unlocked}
									<ParkingStars stars={game.starsFor(level.id)} class="size-3.5 sm:size-4" />
									{#if best !== null}
										<span class="text-xs font-bold tabular-nums"
											>{m.parking_level_best({ moves: best })}</span
										>
									{/if}
								{:else}
									<IconLock class="size-5" aria-hidden="true" />
								{/if}
							</span>
						</button>
					</li>
				{/each}
			</ol>
		</div>
	{/each}
</section>
