<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import CharacterMascot from '#lib/components/CharacterMascot.svelte';
	import ConvoyCanvas from '#lib/components/ConvoyCanvas.svelte';
	import GameOverModal from '#lib/components/GameOverModal.svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import LivesBar from '#lib/components/LivesBar.svelte';
	import PauseOverlay from '#lib/components/PauseOverlay.svelte';
	import { FUEL_LOW, SHIP_CLASSES } from '#lib/game/convoy/constants.js';
	import { drawConvoyBoard } from '#lib/game/convoy/drawScene.js';
	import { prefersReducedMotion } from '#lib/game/loop.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import { ConvoyGame } from '#lib/stores/convoyGame.svelte.js';
	import { CHARACTER_NAME } from '#lib/theme/character.js';
	import IconPause from '~icons/lucide/pause';
	import IconPlay from '~icons/lucide/play';
	import IconShield from '~icons/lucide/shield';
	import IconMoveHorizontal from '~icons/lucide/move-horizontal';

	const game = new ConvoyGame({ reducedMotion: prefersReducedMotion() });
	let showTutorial = $state(false);

	const shipName = (ship: string) =>
		ship === 'corvette'
			? m.convoy_ship_corvette()
			: ship === 'tug'
				? m.convoy_ship_tug()
				: m.convoy_ship_tanker();
	const shipHint = (ship: string) =>
		ship === 'corvette'
			? m.convoy_ship_corvette_hint()
			: ship === 'tug'
				? m.convoy_ship_tug_hint()
				: m.convoy_ship_tanker_hint();

	onMount(() => {
		game.loadBest();
		showTutorial = firstPlay('convoy');
		return () => game.stopTilt();
	});

	// The mascot sent the gunboats: smug when the tanker is in trouble, sweating when it is not
	const mascotPose = $derived(
		game.hull <= 1 ? 'smug' : game.multiplier >= 1.5 ? 'sweating' : 'idle'
	);
</script>

<GameShell
	title={m.mode_convoy_name()}
	score={game.score}
	best={game.best}
	confirmLeave={game.status === 'running' || game.status === 'paused'}
	immersive
>
	{#snippet actions()}
		{#if game.status === 'running' || game.status === 'paused'}
			<button
				type="button"
				class="btn-chunky px-2 py-1 text-sm sm:px-3"
				aria-label={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				title={game.status === 'paused' ? m.game_resume() : m.game_pause()}
				onclick={() => game.togglePause()}
			>
				{#if game.status === 'paused'}
					<IconPlay class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_resume()}</span>
				{:else}
					<IconPause class="size-4" aria-hidden="true" />
					<span class="hidden sm:inline">{m.game_pause()}</span>
				{/if}
			</button>
		{/if}
	{/snippet}

	<section
		class="pointer-events-none absolute inset-x-2 top-(--hud-top) z-10 flex flex-wrap items-center gap-2 font-display text-sm font-bold"
		aria-label={m.mode_convoy_name()}
	>
		<span
			class="inline-flex items-center rounded-[10px_6px_12px_8px] border-3 border-ink bg-paper px-2 py-0.5 {game.hull <=
			1
				? 'convoy-hull-danger'
				: ''}"
		>
			<LivesBar lives={game.hull} max={game.maxHull} class="text-base" />
		</span>
		<span class="rounded-[6px_12px_8px_10px] border-3 border-ink bg-paper px-2 py-0.5 tabular-nums">
			{m.convoy_distance()}: {m.convoy_distance_value({ distance: game.distance.toFixed(1) })}
		</span>
		<span
			class="rounded-[12px_8px_10px_6px] border-3 border-ink bg-mustard px-2 py-0.5 tabular-nums"
		>
			{m.convoy_barrels()}: {game.barrels}
		</span>
		<span
			class="inline-flex items-center gap-1.5 rounded-[8px_12px_8px_10px] border-3 border-ink bg-paper px-2 py-0.5 tabular-nums {game.fuel <=
			FUEL_LOW
				? 'convoy-low-fuel'
				: ''}"
			role="meter"
			aria-label={m.convoy_fuel()}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(game.fuel)}
		>
			{m.convoy_fuel()}
			<span class="h-2 w-12 overflow-hidden rounded-full border-2 border-ink bg-sand">
				<span
					class="block h-full transition-[width] duration-150 {game.fuel <= FUEL_LOW
						? 'bg-tie-red'
						: 'bg-khaki'}"
					style:width="{game.fuel}%"
				></span>
			</span>
		</span>
		<!-- The bonus chips always take their space (hidden while inactive) so the HUD never shifts -->
		{#key game.multiplier}
			<span
				class={[
					'rotate-2 rounded-[8px_12px_6px_10px] border-3 border-ink bg-explosion-yellow px-2 py-0.5 tabular-nums',
					game.multiplier > 1 ? 'pop-in' : 'invisible'
				]}
				aria-hidden={game.multiplier > 1 ? undefined : 'true'}
			>
				{m.convoy_multiplier()} ×{Math.max(game.multiplier, 1).toFixed(1)}
			</span>
		{/key}
		{#key game.escort}
			<span
				class={[
					'inline-flex items-center gap-1 rounded-[10px_8px_12px_6px] border-3 border-ink bg-sky px-2 py-0.5',
					game.escort ? 'pop-in' : 'invisible'
				]}
				aria-hidden={game.escort ? undefined : 'true'}
			>
				<IconShield class="size-4" aria-hidden="true" />
				{m.convoy_escort()}
			</span>
		{/key}
		{#if game.tiltOn}
			<span
				class="inline-flex items-center gap-1 rounded-[10px_6px_12px_8px] border-3 border-ink bg-sky px-2 py-0.5"
			>
				<IconMoveHorizontal class="size-4" aria-hidden="true" />
				{m.convoy_tilt()}
			</span>
		{/if}
		<CharacterMascot pose={mascotPose} class="ms-auto w-12 -rotate-3" />
	</section>

	<ConvoyCanvas {game}>
		{#if game.status === 'ready'}
			<div
				class="sticker pointer-events-auto flex max-w-xs flex-col items-center gap-3 p-4 text-center"
				style:--tilt="-1.5deg"
			>
				<CharacterMascot pose="smug" class="w-20 rotate-3" />
				<p class="font-display text-lg leading-tight font-bold" dir="auto">
					{m.convoy_intro({ characterName: CHARACTER_NAME[getLocale()] })}
				</p>
				{#if showTutorial}
					<p class="text-sm leading-snug" dir="auto">{m.convoy_how_to()}</p>
					<p class="text-xs leading-snug" dir="auto">{m.convoy_how_to_keys()}</p>
				{/if}
				<div
					class="grid w-full grid-cols-3 gap-1.5"
					role="group"
					aria-label={m.convoy_ship_label()}
				>
					{#each SHIP_CLASSES as ship (ship)}
						<button
							type="button"
							class="btn-chunky flex flex-col items-center gap-0.5 px-1 py-1.5 text-xs {game.ship ===
							ship
								? 'bg-explosion-yellow'
								: 'bg-paper'}"
							aria-pressed={game.ship === ship}
							onclick={() => (game.ship = ship)}
						>
							<span class="font-bold">{shipName(ship)}</span>
							<span class="text-[0.65rem] leading-tight opacity-75">{shipHint(ship)}</span>
						</button>
					{/each}
				</div>
				<button type="button" class="btn-chunky bg-tie-red text-lg" onclick={() => game.start()}>
					<IconPlay class="size-5" aria-hidden="true" />
					{m.convoy_start()}
				</button>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{:else if game.status === 'running'}
			{#if game.nearMisses > 0}
				{#key game.nearMisses}
					<span
						class="convoy-float convoy-callout convoy-near-miss absolute top-[18%] rotate-[-4deg]"
						aria-hidden="true"
					>
						<span
							class="block rounded-md border-3 border-ink bg-explosion-yellow px-2 font-display text-lg font-bold"
							dir="auto"
						>
							{m.convoy_near_miss()}
						</span>
					</span>
				{/key}
			{/if}
			{#if game.shieldSaves > 0}
				{#key game.shieldSaves}
					<span
						class="convoy-float convoy-callout convoy-escort-saved absolute top-[30%] rotate-2"
						role="status"
					>
						<span
							class="block rounded-md border-3 border-ink bg-sky px-2 font-display font-bold"
							dir="auto"
						>
							{m.convoy_escort_saved()}
						</span>
					</span>
				{/key}
			{/if}
		{/if}
	</ConvoyCanvas>
</GameShell>

<GameOverModal
	open={game.status === 'over'}
	score={game.score}
	mode="convoy"
	modeName={m.mode_convoy_name()}
	isNewBest={game.isNewBest}
	drawBoard={(context, x, y, size) => drawConvoyBoard(context, game.runner, x, y, size)}
	onRetry={() => game.start()}
	onRevive={() => game.revive()}
>
	<dl class="grid grid-cols-3 gap-2 text-center">
		<div class="rounded-[10px_6px_12px_8px] border-3 border-ink bg-paper p-2">
			<dt class="text-xs font-bold uppercase">{m.convoy_distance()}</dt>
			<dd class="font-display text-lg font-bold tabular-nums">
				{m.convoy_distance_value({ distance: game.distance.toFixed(1) })}
			</dd>
		</div>
		<div class="rounded-[6px_12px_8px_10px] border-3 border-ink bg-paper p-2">
			<dt class="text-xs font-bold uppercase">{m.convoy_barrels()}</dt>
			<dd class="font-display text-lg font-bold tabular-nums">{game.barrels}</dd>
		</div>
		<div class="rounded-[12px_8px_10px_6px] border-3 border-ink bg-paper p-2">
			<dt class="text-xs font-bold uppercase">{m.convoy_best_distance()}</dt>
			<dd class="font-display text-lg font-bold tabular-nums">
				{m.convoy_distance_value({ distance: (game.bestDistance ?? game.distance).toFixed(1) })}
			</dd>
		</div>
	</dl>
	{#if game.outOfFuel}
		<p class="text-center text-sm font-bold text-tie-red">{m.convoy_out_of_fuel()}</p>
	{/if}
</GameOverModal>

<style>
	/* A quick bounce up and fade for near-miss and escort call-outs */
	@keyframes convoy-float {
		0% {
			scale: 0.5;
			opacity: 0;
		}
		25% {
			scale: 1.15;
			opacity: 1;
		}
		40% {
			scale: 1;
		}
		80% {
			opacity: 1;
		}
		100% {
			translate: 0 -24px;
			opacity: 0;
		}
	}

	.convoy-float {
		animation: convoy-float 900ms var(--ease-spring) both;
	}

	/* A red rim pulse when the hull is down to its last point, and a blinking fuel chip */
	.convoy-hull-danger {
		animation: convoy-danger 1100ms ease-in-out infinite;
	}

	.convoy-low-fuel {
		animation: convoy-fuel 900ms ease-in-out infinite;
	}

	@keyframes convoy-danger {
		50% {
			box-shadow: 0 0 0 3px rgb(229 72 77 / 0.55);
		}
	}

	@keyframes convoy-fuel {
		50% {
			background: #ffd9da;
		}
	}

	/* Speed lines behind a near miss and a sonar echo behind the escort call-out */
	.convoy-callout {
		isolation: isolate;
	}

	.convoy-callout::before,
	.convoy-callout::after {
		content: '';
		position: absolute;
		top: 50%;
		right: -2.6rem;
		left: -2.6rem;
		z-index: -1;
		height: 3px;
		translate: 0 -50%;
		background: repeating-linear-gradient(
			90deg,
			var(--color-paper) 0 0.45rem,
			transparent 0.45rem 0.95rem
		);
		opacity: 0.65;
	}

	.convoy-callout::after {
		right: -1.3rem;
		left: -1.3rem;
		height: 2px;
		opacity: 0.35;
	}

	.convoy-escort-saved::before,
	.convoy-escort-saved::after {
		top: 0;
		right: 0;
		left: 0;
		height: 100%;
		translate: none;
		border: 2px solid var(--color-sky);
		border-radius: 0.375rem;
		background: none;
		opacity: 0.8;
		animation: convoy-sonar 900ms ease-out both;
	}

	.convoy-escort-saved::after {
		animation-delay: 180ms;
	}

	@keyframes convoy-sonar {
		from {
			scale: 1;
			opacity: 0.8;
		}
		to {
			scale: 1.75;
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.convoy-float {
			animation: convoy-float-still 900ms linear both;
		}

		.convoy-hull-danger,
		.convoy-low-fuel,
		.convoy-escort-saved::before,
		.convoy-escort-saved::after {
			animation: none;
		}

		@keyframes convoy-float-still {
			0%,
			80% {
				opacity: 1;
			}
			100% {
				opacity: 0;
			}
		}
	}
</style>
