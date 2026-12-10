<!--
	Building choice before a run: the daily notice pinned to the board and three tilted door
	plates, each with a little floor plan, what the building is made of and the best walk so far.
-->
<script lang="ts">
	import { roomDecor } from '#lib/game/maze/decor.js';
	import { SIZE_IDS, SIZES, type SizeId } from '#lib/game/maze/difficulty.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { MazeGame } from '#lib/stores/mazeGame.svelte.js';
	import IconCalendarDays from '~icons/lucide/calendar-days';
	import IconCalendarX from '~icons/lucide/calendar-x';
	import IconFileText from '~icons/lucide/file-text';
	import IconGrid from '~icons/lucide/layout-grid';
	import IconTrophy from '~icons/lucide/trophy';

	let { game }: { game: MazeGame } = $props();

	const TILTS: Record<SizeId, number> = { small: -1.6, medium: 1.2, large: -0.8 };
	const NAMES: Record<SizeId, () => string> = {
		small: m.maze_size_small,
		medium: m.maze_size_medium,
		large: m.maze_size_large
	};
	const roomsOf = (width: number, height: number) =>
		Array.from({ length: width * height }, (_, room) => room);
</script>

{#snippet plan(width: number, height: number, seed: number)}
	<svg
		viewBox="0 0 {width} {height}"
		class="h-16 w-14 shrink-0 rounded-[3px] border border-ink/40 bg-paper shadow-[2px_2px_0_var(--color-ink)]"
		aria-hidden="true"
	>
		<rect
			x="0.15"
			y="0.15"
			width={width - 0.3}
			height={height - 0.3}
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.12"
		/>
		<!-- One long corridor and a few side offices -->
		<path
			d="M0.5 {height * 0.2} H{width - 1.5} V{height * 0.45} H1.5 V{height * 0.7} H{width - 0.5}"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="0.14"
			stroke-opacity="0.7"
			stroke-linecap="round"
		/>
		{#each Array.from({ length: Math.max(2, Math.floor(width / 2)) }, (_, i) => i) as i (i)}
			<line
				x1={0.8 + i * 1.9}
				y1={0.3}
				x2={0.8 + i * 1.9}
				y2={height * 0.18}
				stroke="var(--color-ink)"
				stroke-width="0.09"
				stroke-opacity="0.5"
			/>
		{/each}
		<!-- Tiny furniture, the same hash as the real floor plan -->
		{#each roomsOf(width, height) as room (room)}
			{@const d = roomDecor(seed, room)}
			{#if d.prop === 'desk' && room % 2 === 0}
				<rect
					x={(room % width) + 0.32}
					y={Math.floor(room / width) + 0.32}
					width="0.32"
					height="0.22"
					rx="0.04"
					fill="var(--color-banner-slate)"
				/>
			{:else if d.prop === 'plant' && room % 3 === 0}
				<circle
					cx={(room % width) + 0.48}
					cy={Math.floor(room / width) + 0.43}
					r="0.18"
					fill="var(--color-khaki)"
				/>
			{/if}
		{/each}
		<!-- The counter and the clerk -->
		<circle
			cx={width - 1}
			cy={height - 1}
			r="0.28"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="0.08"
		/>
		<circle
			cx="0.7"
			cy="0.7"
			r="0.24"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.08"
		/>
	</svg>
{/snippet}

<section class="flex flex-col gap-4" aria-labelledby="maze-size-title">
	<p class="leading-snug" dir="auto">{m.maze_intro()}</p>

	<button
		type="button"
		class="sticker sticker-interactive relative flex w-full flex-col items-start gap-1 overflow-hidden bg-explosion-yellow/70 p-4 text-start active:scale-95"
		style:--tilt="-1deg"
		onclick={() => game.startDaily()}
	>
		<span
			class="pointer-events-none absolute -top-3 -right-3 size-16 rotate-12 rounded-full border-2 border-tie-red/30"
			aria-hidden="true"
		></span>
		<span
			class="pointer-events-none absolute -top-1 -right-1 size-12 rotate-12 rounded-full border border-tie-red/20"
			aria-hidden="true"
		></span>
		<span class="flex w-full items-start justify-between gap-2">
			<span
				class="flex min-w-0 items-center gap-2 text-start font-display text-2xl leading-none font-bold"
				dir="auto"
			>
				<IconCalendarDays class="size-6" aria-hidden="true" />
				{m.maze_daily()}
			</span>
			{@render plan(SIZES.medium.width, SIZES.medium.height, 13)}
		</span>
		<span class="text-sm leading-snug" dir="auto">{m.maze_daily_hint()}</span>
		{#if game.bestFor('medium', true) !== null}
			<span class="mt-1 flex items-center gap-1.5 text-sm font-bold">
				<IconTrophy class="size-4" aria-hidden="true" />
				{m.maze_best_steps({ steps: game.bestFor('medium', true)! })}
			</span>
		{/if}
	</button>

	<h2 id="maze-size-title" class="flex items-center gap-2 text-2xl font-bold" dir="auto">
		<span class="hazard-dot" aria-hidden="true"></span>
		{m.maze_choose_size()}
	</h2>
	<ul class="grid gap-4 sm:grid-cols-3">
		{#each SIZE_IDS as id (id)}
			{@const config = SIZES[id]}
			{@const best = game.bestFor(id)}
			<li class="flex">
				<button
					type="button"
					class="sticker sticker-interactive relative flex w-full flex-col items-start gap-1.5 overflow-hidden p-4 text-start active:scale-95"
					style:--tilt="{TILTS[id]}deg"
					onclick={() => game.start(id)}
				>
					<span
						class="pointer-events-none absolute -right-5 -bottom-5 size-16 rotate-12 rounded-full border-2 border-tie-red/15"
						aria-hidden="true"
					></span>
					<span
						class="pointer-events-none absolute -right-3 -bottom-3 size-12 rotate-12 rounded-full border border-tie-red/10"
						aria-hidden="true"
					></span>
					<span class="flex w-full items-start justify-between gap-2">
						<span
							class="min-w-0 text-start font-display text-2xl leading-none font-bold"
							dir="auto"
						>
							{NAMES[id]()}
						</span>
						{@render plan(config.width, config.height, 3 + SIZE_IDS.indexOf(id) * 5)}
					</span>
					<span class="h-px w-full bg-ink/15"></span>
					<span class="flex items-center gap-1.5 text-sm">
						<IconGrid class="size-4 shrink-0" aria-hidden="true" />
						{m.maze_size_rooms({ rooms: config.width * config.height })}
					</span>
					<span class="flex items-center gap-1.5 text-sm">
						<IconFileText class="size-4 shrink-0" aria-hidden="true" />
						{m.maze_size_documents({ count: config.locks })}
					</span>
					<span class="flex items-center gap-1.5 text-sm">
						<IconCalendarX class="size-4 shrink-0" aria-hidden="true" />
						{m.maze_size_closed({ count: config.closed })}
					</span>
					{#if best !== null}
						<span
							class="mt-1 flex items-center gap-1.5 rounded-[6px_3px_7px_4px] border border-ink/30 bg-explosion-yellow/40 px-2 py-0.5 text-sm font-bold"
						>
							<IconTrophy class="size-4" aria-hidden="true" />
							{m.maze_best_steps({ steps: best })}
						</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</section>
