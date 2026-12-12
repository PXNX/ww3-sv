<!--
	Drone Works playfield: the contract with its quota and clock, the procurement ledger, the
	resource silos, the hangar shop floor with its twelve build pads and conveyor runs, and one
	panel for whatever pad is selected (build menu on an empty one, repair and demolish on a
	building). The fixed-step loop only ticks the plant; everything here reads the reactive
	copies from the store. The hangar, the pads, the belts and the building illustrations are
	pure decoration around the same buttons, so keyboard and screen-reader use is unchanged.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		BUILDING_IDS,
		BUILDINGS,
		RESOURCES,
		SLOT_COLUMNS,
		SLOT_COUNT
	} from '#lib/game/droneworks/config.js';
	import type { BuildingId } from '#lib/game/droneworks/config.js';
	import { displayAmount, type Building as BuildingState } from '#lib/game/droneworks/state.js';
	import {
		assemblyShare,
		beltReversed,
		BUILDING_ACCENT,
		repairShare,
		RESOURCE_COLOR,
		siloLevel
	} from '#lib/game/droneworks/visuals.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { DroneworksGame } from '#lib/stores/droneworksGame.svelte.js';
	import DroneworksBackdrop from './DroneworksBackdrop.svelte';
	import DroneworksBelt from './DroneworksBelt.svelte';
	import DroneworksBuilding from './DroneworksBuilding.svelte';
	import DroneworksDrone from './DroneworksDrone.svelte';
	import DroneworksHangarScene from './DroneworksHangarScene.svelte';
	import DroneworksLedger from './DroneworksLedger.svelte';
	import DroneworksSiren from './DroneworksSiren.svelte';
	import PauseOverlay from './PauseOverlay.svelte';
	import {
		buildingAbout,
		buildingName,
		droneName,
		droneRecipe,
		resourceName
	} from './droneworksText.js';
	import IconAlertTriangle from '~icons/lucide/triangle-alert';
	import IconClock from '~icons/lucide/clock';
	import IconHourglass from '~icons/lucide/hourglass';
	import IconPlay from '~icons/lucide/play';
	import IconPlus from '~icons/lucide/plus';
	import IconTrash from '~icons/lucide/trash-2';
	import IconWrench from '~icons/lucide/wrench';
	import IconX from '~icons/lucide/x';

	let { game }: { game: DroneworksGame } = $props();

	let field: HTMLDivElement | undefined = $state();
	let selected = $state<number | null>(null);

	/** The shop floor is a grid of pads with conveyor runs between them */
	const rows = Array.from({ length: Math.ceil(SLOT_COUNT / SLOT_COLUMNS) }, (_, index) => index);
	const columns = Array.from({ length: SLOT_COLUMNS }, (_, index) => index);

	/** The return lift switches sides after every row, so the conveyor reads as one snaking line */
	function liftColumn(row: number): number {
		return row % 2 === 0 ? SLOT_COLUMNS * 2 - 1 : 1;
	}

	const loop = createFixedLoop({
		update: (dtMs) => game.update(dtMs),
		render: () => {}
	});

	onMount(() => {
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			stopHidden();
		};
	});

	$effect(() => {
		if (game.status === 'playing') loop.start();
		else loop.pause();
	});

	// A new shift starts with nothing selected
	$effect(() => {
		if (game.status === 'ready') selected = null;
	});

	// The hall jolts whenever a strike lands
	$effect(() => {
		const count = game.hitCount;
		if (count === 0 || !field || game.reducedMotion) return;
		field.animate(
			[
				{ transform: 'translate(0, 0)' },
				{ transform: 'translate(-5px, 2px)' },
				{ transform: 'translate(5px, -2px)' },
				{ transform: 'translate(0, 0)' }
			],
			{ duration: 240, easing: 'ease-out' }
		);
	});

	// The strike siren lights for a moment after every hit, then winds down
	let alarm = $state(false);
	$effect(() => {
		const count = game.hitCount;
		if (count === 0) {
			alarm = false;
			return;
		}
		alarm = true;
		const timer = setTimeout(() => (alarm = false), 1800);
		return () => clearTimeout(timer);
	});

	const building = $derived(selected === null ? null : game.slots[selected]);
	const timeClass = $derived(
		game.timeShare > 0.5
			? 'bg-[#6f8d4b]'
			: game.timeShare > 0.2
				? 'bg-explosion-yellow'
				: 'bg-tie-red'
	);

	/** How far the contract's drone is on an assembly hall's line, 0 elsewhere */
	function assemblyOf(slotBuilding: BuildingState): number {
		return slotBuilding.id === 'assembly' ? assemblyShare(game.drone, slotBuilding.workLeftMs) : 0;
	}

	/** The pad's accessible name, with its condition folded in from the existing messages */
	function slotAria(slot: number, slotBuilding: BuildingState | null): string {
		if (!slotBuilding) return m.droneworks_slot_aria({ index: slot + 1 });
		const name = buildingName(slotBuilding.id);
		if (slotBuilding.condition === 'destroyed') {
			return `${name} – ${m.droneworks_condition_destroyed()}`;
		}
		if (slotBuilding.condition === 'damaged') {
			return `${name} – ${m.droneworks_condition_damaged()}`;
		}
		if (slotBuilding.slowLeftMs > 0) return `${name} – ${m.droneworks_slowed()}`;
		return name;
	}

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target;
		if (target instanceof HTMLElement && target.closest('input, select, textarea')) return;
		if (event.code === 'Escape') {
			if (selected !== null) selected = null;
			else if (game.status === 'playing') game.pause();
			return;
		}
		if (event.code === 'KeyP' && !event.repeat && !(target instanceof HTMLButtonElement)) {
			game.togglePause();
		}
	}

	function select(slot: number) {
		selected = selected === slot ? null : slot;
	}

	function canBuildHere(id: BuildingId): boolean {
		return selected !== null && game.canBuild(selected, id);
	}

	function buildHere(id: BuildingId) {
		if (selected !== null) game.build(selected, id);
	}

	function canRepairHere(): boolean {
		return selected !== null && game.canRepair(selected);
	}

	function repairCostHere(): number {
		return selected === null ? 0 : game.repairCost(selected);
	}

	function repairHere() {
		if (selected !== null) game.repair(selected);
	}

	function demolishHere() {
		if (selected === null) return;
		game.demolish(selected);
		selected = null;
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	bind:this={field}
	data-playfield
	dir="ltr"
	class="relative flex w-full flex-1 flex-col gap-2 overflow-y-auto rounded-2xl border-3 border-ink bg-sand p-2 shadow-[4px_4px_0_var(--color-ink)] select-none sm:p-3"
>
	<!-- The contract: which drone, how many, how long, on a sheet of blueprint paper -->
	<div
		class="relative overflow-hidden rounded-2xl border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
	>
		<div class="blueprint pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative flex items-start justify-between gap-2">
			<div class="min-w-0">
				<p dir="auto" class="font-display text-base leading-tight font-bold">
					{m.droneworks_hud_contract({ n: game.contract + 1 })} ·
					<span class="text-tie-red">{droneName(game.drone)}</span>
				</p>
				<p dir="auto" class="mt-0.5 text-xs leading-tight font-semibold opacity-80">
					{droneRecipe(game.drone)}
				</p>
			</div>
			<div class="flex shrink-0 flex-col items-end gap-0.5">
				<p
					dir="auto"
					class="rounded-xl border-3 border-ink bg-explosion-yellow px-2.5 py-0.5 font-display text-base font-bold tabular-nums"
					aria-label={m.droneworks_aria_time()}
				>
					{m.droneworks_hud_time({ seconds: game.timeLeftSeconds })}
				</p>
				<svg class="h-11 w-16" viewBox="-28 -17 56 34" aria-hidden="true">
					<DroneworksDrone drone={game.drone} reducedMotion={game.reducedMotion} />
				</svg>
			</div>
		</div>
		<div class="relative mt-1.5 flex items-center gap-2">
			<div
				class="relative h-3.5 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-ink bg-sand"
				role="progressbar"
				aria-label={m.droneworks_aria_quota()}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(game.quotaShare * 100)}
			>
				<div
					class="h-full w-full origin-left bg-[#6f8d4b]"
					style:transform="scaleX({game.quotaShare})"
				></div>
				<div
					class="absolute inset-0"
					style:background-image="repeating-linear-gradient(90deg, transparent 0 calc(100% / {game.quota}
					- 1px), rgb(17 17 17 / 0.3) calc(100% / {game.quota} - 1px) calc(100% / {game.quota}))"
				></div>
			</div>
			<p dir="auto" class="shrink-0 font-display text-sm font-bold tabular-nums">
				{m.droneworks_hud_quota({ done: game.delivered, quota: game.quota })}
			</p>
		</div>
		<div class="relative mt-1 flex items-center gap-1.5">
			<IconClock class="size-3 shrink-0 opacity-60" aria-hidden="true" />
			<div class="h-2 w-full overflow-hidden rounded-full border-2 border-ink bg-sand">
				<div
					class="h-full w-full origin-left {timeClass}"
					style:transform="scaleX({game.timeShare})"
				></div>
			</div>
		</div>
	</div>

	<!-- The budget that pays for buildings and repairs -->
	<DroneworksLedger credits={game.credits} spent={game.stats.spent} />

	<!-- The stock, one silo per resource -->
	<div class="grid grid-cols-5 gap-1.5">
		{#each RESOURCES as resource (resource)}
			<div
				class="flex min-w-0 items-center gap-1 rounded-xl border-2 border-ink bg-paper px-1 py-1"
			>
				<span
					class="relative h-7 w-3.5 shrink-0 overflow-hidden rounded-[3px] border-2 border-ink bg-sand"
					aria-hidden="true"
				>
					<span
						class="absolute inset-x-0 bottom-0"
						style:height="{siloLevel(game.stock[resource]) * 100}%"
						style:background={RESOURCE_COLOR[resource]}
					></span>
					<span class="absolute inset-x-0 top-0 h-1 bg-paper/40"></span>
				</span>
				<span class="min-w-0 flex-1">
					<span dir="auto" class="block truncate text-[0.62rem] leading-tight font-bold opacity-70">
						{resourceName(resource)}
					</span>
					<span class="block font-display text-sm leading-tight font-bold tabular-nums">
						{displayAmount(game.stock[resource])}
					</span>
				</span>
			</div>
		{/each}
	</div>

	<!-- Shop floor: a hangar with twelve pads on a serpentine conveyor line -->
	<div
		class="relative overflow-hidden rounded-2xl border-3 border-ink bg-sand shadow-[3px_3px_0_var(--color-ink)]"
	>
		<DroneworksBackdrop reducedMotion={game.reducedMotion} stock={game.stock} />
		<div
			class="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center"
			aria-hidden="true"
		>
			<DroneworksSiren
				alert={alarm}
				reducedMotion={game.reducedMotion}
				class="h-7 w-14 sm:h-8 sm:w-16"
			/>
		</div>
		<div class="relative z-10 px-2 pt-12 pb-6 sm:px-3 sm:pt-14">
			<div class="floor" role="group">
				{#each rows as row (row)}
					{#each columns as col (col)}
						{@const slot = row * SLOT_COLUMNS + col}
						{@const pad = game.slots[slot]}
						<button
							type="button"
							class="pad group relative flex aspect-square min-w-0 flex-col items-stretch overflow-hidden rounded-[9px_5px_8px_6px] border-2 border-ink text-center transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink {pad
								? 'bg-paper'
								: 'border-dashed bg-paper/45'} {pad?.condition === 'destroyed'
								? 'pad-wreck'
								: pad?.condition === 'damaged'
									? 'pad-hit'
									: ''} {selected === slot ? 'z-10 -translate-y-0.5 ring-[3px] ring-ink' : ''}"
							style:--pad-accent={pad ? BUILDING_ACCENT[pad.id] : 'var(--color-ink)'}
							style="grid-row: {row * 2 + 1}; grid-column: {col * 2 + 1}"
							aria-label={slotAria(slot, pad)}
							aria-pressed={selected === slot}
							onclick={() => select(slot)}
						>
							<span class="pad-lamp" aria-hidden="true"></span>
							{#if pad}
								<span
									class="relative mt-1 flex min-h-0 w-full flex-1 items-center justify-center px-0.5"
								>
									<DroneworksBuilding
										id={pad.id}
										condition={pad.condition}
										repair={repairShare(pad.repairLeftMs, pad.repairTotalMs)}
										slowed={pad.slowLeftMs > 0}
										assembly={assemblyOf(pad)}
										drone={game.drone}
										reducedMotion={game.reducedMotion}
										class="h-full w-full"
									/>
								</span>
								{#if pad.repairLeftMs > 0}
									<span
										class="absolute top-1 right-1 z-10 flex size-4 items-center justify-center rounded-full border border-ink bg-[#6f8d4b] text-paper"
										aria-hidden="true"
									>
										<IconWrench class="size-2.5" />
									</span>
								{:else if pad.condition === 'destroyed'}
									<span
										class="absolute top-1 right-1 z-10 flex size-4 items-center justify-center rounded-full border border-ink bg-tie-red text-paper"
										aria-hidden="true"
									>
										<IconX class="size-2.5" />
									</span>
								{:else if pad.condition === 'damaged'}
									<span
										class="absolute top-1 right-1 z-10 flex size-4 items-center justify-center rounded-full border border-ink bg-explosion-yellow text-ink"
										aria-hidden="true"
									>
										<IconAlertTriangle class="size-2.5" />
									</span>
								{:else if pad.slowLeftMs > 0}
									<span
										class="absolute top-1 right-1 z-10 flex size-4 items-center justify-center rounded-full border border-ink bg-explosion-yellow text-ink"
										aria-hidden="true"
									>
										<IconHourglass class="size-2.5" />
									</span>
								{/if}
								<span
									dir="auto"
									class="relative z-10 w-full truncate px-0.5 text-[0.65rem] leading-tight font-bold"
								>
									{buildingName(pad.id)}
								</span>
								{#if pad.repairLeftMs > 0}
									<span
										class="relative z-10 mx-1 mb-0.5 h-1 shrink-0 overflow-hidden rounded-full bg-ink/20"
										aria-hidden="true"
									>
										<span
											class="block h-full origin-left bg-[#6f8d4b]"
											style:transform="scaleX({repairShare(pad.repairLeftMs, pad.repairTotalMs)})"
										></span>
									</span>
								{:else if pad.id === 'assembly' && assemblyOf(pad) > 0}
									<span
										class="relative z-10 mx-1 mb-0.5 h-1 shrink-0 overflow-hidden rounded-full bg-ink/20"
										aria-hidden="true"
									>
										<span
											class="block h-full origin-left bg-explosion-yellow"
											style:width="{assemblyOf(pad) * 100}%"
										></span>
									</span>
								{/if}
							{:else}
								<span
									class="flex flex-1 flex-col items-center justify-center gap-0.5 px-1 opacity-50"
								>
									<IconPlus class="size-5" aria-hidden="true" />
									<span class="text-[0.62rem] leading-tight font-semibold">
										{m.droneworks_empty_slot()}
									</span>
								</span>
							{/if}
							<div class="relative mt-auto h-2 w-full shrink-0" aria-hidden="true">
								<DroneworksBelt
									reducedMotion={game.reducedMotion}
									reverse={beltReversed(slot)}
									class="h-full w-full"
								/>
							</div>
						</button>
						{#if col < SLOT_COLUMNS - 1}
							<div
								class="flex items-end pb-[2px]"
								style="grid-row: {row * 2 + 1}; grid-column: {col * 2 + 2}"
								aria-hidden="true"
							>
								<div class="h-2 w-full">
									<DroneworksBelt
										reducedMotion={game.reducedMotion}
										reverse={beltReversed(slot)}
										class="h-full w-full"
									/>
								</div>
							</div>
						{/if}
					{/each}
					{#if row < rows.length - 1}
						<div
							class="flex justify-center"
							style="grid-row: {row * 2 + 2}; grid-column: {liftColumn(row)}"
							aria-hidden="true"
						>
							<div class="h-full w-2">
								<DroneworksBelt
									vertical={true}
									reverse={row % 2 === 0}
									reducedMotion={game.reducedMotion}
									class="h-full w-full"
								/>
							</div>
						</div>
					{/if}
				{/each}
			</div>
		</div>
		{#if game.delivered > 0 && game.status === 'playing' && !game.reducedMotion}
			{#key game.delivered}
				<svg
					class="takeoff pointer-events-none absolute right-5 bottom-8 z-20 h-10 w-14"
					viewBox="-28 -17 56 34"
					aria-hidden="true"
				>
					<DroneworksDrone drone={game.drone} />
				</svg>
			{/key}
		{/if}
	</div>

	<!-- The selected pad: build menu on an empty one, repair and demolish on a building -->
	{#if selected !== null}
		<div
			class="relative overflow-hidden rounded-2xl border-3 border-ink bg-paper px-3 py-2 shadow-[3px_3px_0_var(--color-ink)]"
		>
			<div class="blueprint pointer-events-none absolute inset-0" aria-hidden="true"></div>
			<span class="tick top-1 left-1 border-t-2 border-l-2" aria-hidden="true"></span>
			<span class="tick top-1 right-1 border-t-2 border-r-2" aria-hidden="true"></span>
			<span class="tick bottom-1 left-1 border-b-2 border-l-2" aria-hidden="true"></span>
			<span class="tick right-1 bottom-1 border-r-2 border-b-2" aria-hidden="true"></span>
			<div class="relative flex items-start justify-between gap-2">
				<div class="flex min-w-0 items-center gap-2">
					{#if building}
						<DroneworksBuilding
							id={building.id}
							condition={building.condition}
							repair={repairShare(building.repairLeftMs, building.repairTotalMs)}
							slowed={building.slowLeftMs > 0}
							assembly={assemblyOf(building)}
							drone={game.drone}
							reducedMotion={game.reducedMotion}
							class="h-9 w-12 shrink-0"
						/>
					{/if}
					<p dir="auto" class="min-w-0 truncate font-display text-sm leading-tight font-bold">
						{building ? buildingName(building.id) : m.droneworks_build_title()}
					</p>
				</div>
				<button
					type="button"
					class="shrink-0 rounded-lg border-2 border-ink bg-sand px-1.5 py-0.5"
					aria-label={m.droneworks_close()}
					onclick={() => (selected = null)}
				>
					<IconX class="size-3.5" aria-hidden="true" />
				</button>
			</div>

			{#if !building}
				<div class="relative mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
					{#each BUILDING_IDS as id (id)}
						<button
							type="button"
							class="build-btn flex flex-col gap-0.5 rounded-xl border-2 border-ink bg-sand px-1.5 py-1 text-start transition-transform hover:-translate-y-0.5 disabled:opacity-45"
							disabled={!canBuildHere(id)}
							onclick={() => buildHere(id)}
						>
							<span class="flex items-center gap-1">
								<DroneworksBuilding
									{id}
									condition="ok"
									reducedMotion={true}
									class="h-7 w-9 shrink-0"
								/>
								<span class="min-w-0">
									<span dir="auto" class="block truncate text-xs leading-tight font-bold">
										{buildingName(id)}
									</span>
									<span class="block text-[0.65rem] leading-tight font-semibold opacity-70">
										{m.droneworks_build_cost({ cost: BUILDINGS[id].cost })}
									</span>
								</span>
							</span>
							<span dir="auto" class="text-[0.62rem] leading-tight opacity-70">
								{buildingAbout(id)}
							</span>
						</button>
					{/each}
				</div>
			{:else}
				<p dir="auto" class="relative mt-1 text-xs leading-snug font-semibold opacity-80">
					{buildingAbout(building.id)}
				</p>
				{#if building.condition !== 'ok' || building.slowLeftMs > 0}
					<p class="relative mt-0.5 text-[0.7rem] leading-tight font-bold text-tie-red">
						{building.condition === 'destroyed'
							? m.droneworks_condition_destroyed()
							: building.condition === 'damaged'
								? m.droneworks_condition_damaged()
								: m.droneworks_slowed()}
					</p>
				{/if}
				<div class="relative mt-1 flex flex-wrap gap-1.5">
					{#if building.condition !== 'ok'}
						{#if building.repairLeftMs > 0}
							<span
								class="rounded-xl border-2 border-ink bg-explosion-yellow/40 px-2 py-1 text-xs font-bold"
							>
								{m.droneworks_repairing({ seconds: Math.ceil(building.repairLeftMs / 1000) })}
							</span>
						{:else}
							<button
								type="button"
								class="btn-chunky gap-1 px-2.5 py-1 text-xs"
								disabled={!canRepairHere()}
								onclick={() => repairHere()}
							>
								<IconWrench class="size-3.5" aria-hidden="true" />
								{m.droneworks_repair_cost({ cost: repairCostHere() })}
							</button>
						{/if}
					{/if}
					<button
						type="button"
						class="btn-chunky gap-1 bg-tie-red px-2.5 py-1 text-xs text-paper"
						onclick={demolishHere}
					>
						<IconTrash class="size-3.5" aria-hidden="true" />
						{m.droneworks_demolish()}
					</button>
				</div>
			{/if}
		</div>
	{/if}

	{#if game.toast && game.status === 'playing'}
		{#key game.toast.id}
			<p
				dir="auto"
				class="notice pointer-events-none absolute inset-x-2 top-[42%] z-10 text-center font-display text-lg leading-tight font-bold text-paper [-webkit-text-stroke:5px_var(--color-ink)] [paint-order:stroke] sm:text-xl"
				aria-live="polite"
			>
				{game.toast.text}
			</p>
		{/key}
	{/if}

	{#key game.hitCount}
		{#if game.hitCount > 0 && game.status === 'playing'}
			<div class="hurt pointer-events-none absolute inset-0 z-10 border-8 border-tie-red"></div>
		{/if}
	{/key}

	{#if game.status === 'ready'}
		<div
			class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-ink/35 p-4"
		>
			<div
				class="sticker pop-in flex w-full max-w-sm flex-col items-center gap-3 p-4 text-center"
				style:--tilt="-1.5deg"
			>
				<DroneworksHangarScene
					drone={game.drone}
					reducedMotion={game.reducedMotion}
					class="w-full"
				/>
				<p dir="auto" class="text-sm leading-snug font-semibold">{m.droneworks_ready_hint()}</p>
				{#if game.best !== null}
					<p class="text-sm font-semibold">{m.droneworks_best({ score: game.best })}</p>
				{/if}
				<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.droneworks_start()}
				</button>
			</div>
		</div>
	{:else if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()} />
	{/if}
</div>

<style>
	.blueprint {
		background-image:
			linear-gradient(
				to right,
				color-mix(in srgb, var(--color-ink) 7%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--color-ink) 7%, transparent) 1px,
				transparent 1px
			);
		background-size: 12px 12px;
		opacity: 0.7;
	}

	.floor {
		--belt: 0.625rem;
		display: grid;
		grid-template-columns:
			minmax(0, 1fr) var(--belt) minmax(0, 1fr) var(--belt) minmax(0, 1fr) var(--belt)
			minmax(0, 1fr);
		grid-template-rows: auto var(--belt) auto var(--belt) auto;
	}

	@media (min-width: 640px) {
		.floor {
			--belt: 0.75rem;
		}
	}

	.pad {
		--pad-accent: var(--color-ink);
		background-image:
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--pad-accent) 14%, transparent),
				transparent 58%
			),
			radial-gradient(
				circle at 50% 0%,
				color-mix(in srgb, var(--pad-accent) 22%, transparent),
				transparent 72%
			);
		touch-action: manipulation;
	}

	.pad-hit {
		background-color: color-mix(in srgb, var(--color-explosion-yellow) 32%, var(--color-paper));
	}

	.pad-wreck {
		background-color: color-mix(in srgb, var(--color-tie-red) 26%, var(--color-paper));
	}

	.pad-lamp {
		position: absolute;
		inset: 0 0 auto;
		height: 3px;
		background: var(--pad-accent);
		opacity: 0.85;
	}

	.tick {
		position: absolute;
		width: 0.55rem;
		height: 0.55rem;
		border-color: var(--color-ink);
		opacity: 0.4;
	}

	.notice {
		animation: notice 1300ms ease-out forwards;
	}

	.takeoff {
		animation: takeoff 1.6s ease-in forwards;
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	@keyframes notice {
		0% {
			opacity: 0;
			transform: scale(0.7);
		}
		12% {
			opacity: 1;
			transform: scale(1.08);
		}
		20% {
			transform: scale(1);
		}
		75% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(-0.75rem);
		}
	}

	@keyframes hurt {
		from {
			opacity: 0.85;
		}
		to {
			opacity: 0;
		}
	}

	@keyframes takeoff {
		0% {
			opacity: 0;
			transform: translate(0, 10px) scale(0.7);
		}
		18% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(26px, -70px) scale(1.05);
		}
	}

	.build-btn:active {
		transform: translateY(0);
	}

	@media (prefers-reduced-motion: reduce) {
		.pad,
		.build-btn {
			transition: none;
		}

		.notice {
			animation: none;
		}

		.takeoff {
			animation: none;
			opacity: 0;
		}

		.hurt {
			animation-duration: 1ms;
		}
	}
</style>
