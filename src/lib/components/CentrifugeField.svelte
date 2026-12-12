<!--
	Centrifuge Spin playfield: a newsroom panic set. A wall of TVs, rotating beacons and a red alert
	wash try to rattle you while the calm anchor keeps sipping his coffee next to the big analog
	dial. The BREAKING chyron and the ticker shout fake headlines; the looming Something creeps up
	behind it all. The one honest signal is the dial itself: when the needle really leaves the safe
	band the gauge goes into alarm and a target reticle snaps around it, so a real drift reads
	differently from a fake scare. A tap anywhere on the field presses Stabilize, and so do Space
	and Enter; the plunger is a real button for keyboard and switch players. Shake, sirens and the
	rest have still fallbacks for reduced motion. The field never mirrors in right-to-left
	languages and never scrolls (touch-action: none).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { crackLines, panicOf } from '#lib/game/centrifuge/visuals.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { CentrifugeGame, Popup } from '#lib/stores/centrifugeGame.svelte.js';
	import CentrifugeBeacon from './CentrifugeBeacon.svelte';
	import CentrifugeChyron from './CentrifugeChyron.svelte';
	import CentrifugeDial from './CentrifugeDial.svelte';
	import CentrifugeFace from './CentrifugeFace.svelte';
	import CentrifugeMenacing from './CentrifugeMenacing.svelte';
	import CentrifugeSet from './CentrifugeSet.svelte';
	import CentrifugeSomething from './CentrifugeSomething.svelte';
	import { calmLine } from './centrifugeText.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import IconPlay from '~icons/lucide/play';

	let { game }: { game: CentrifugeGame } = $props();

	const playing = $derived(game.status === 'playing');
	const still = $derived(game.reducedMotion || !playing);
	const play = $derived(playing ? 'running' : 'paused');

	const siren = $derived(game.scares.find((scare) => scare.kind === 'siren'));
	const banner = $derived(game.scares.find((scare) => scare.kind === 'banner'));
	const shake = $derived(game.scares.find((scare) => scare.kind === 'shake'));
	const something = $derived(game.scares.find((scare) => scare.kind === 'something'));
	const flicker = $derived(game.scares.find((scare) => scare.kind === 'flicker'));

	/** How loud the fake noise is right now, 0 to 1, for the TV wall and the lighting */
	const panic = $derived(panicOf(game.scares));
	/** The one honest signal: the needle really left the band */
	const danger = $derived(game.outOfBand);

	const loop = createFixedLoop({ update: (dtMs) => game.update(dtMs), render: () => {} });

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

	function popupText(popup: Popup): string {
		switch (popup.kind) {
			case 'calm':
				return m.centrifuge_popup_calm({ points: popup.points });
			case 'fix':
				return m.centrifuge_popup_fix({ points: popup.points });
			case 'overreact':
				return `${m.centrifuge_popup_overreact()} -1 ♥`;
			default:
				return `${m.centrifuge_popup_meltdown()} -1 ♥`;
		}
	}

	const isInteractive = (target: EventTarget | null) =>
		target instanceof HTMLElement &&
		target.closest('button, a, input, select, textarea, [contenteditable]') !== null;

	function onKey(event: KeyboardEvent) {
		if (game.status === 'over' || event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
		} else if (isInteractive(event.target) || event.repeat) {
			return;
		} else if (event.code === 'KeyP') {
			game.togglePause();
		} else if (event.code === 'Space' || event.code === 'Enter') {
			event.preventDefault();
			game.press();
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	data-playfield
	dir="ltr"
	class="flex w-full flex-col gap-3 select-none"
	style:touch-action="none"
	role="group"
	aria-label={m.centrifuge_playfield_label()}
	onpointerdown={() => game.press()}
>
	<div class="relative">
		<div
			class="scene relative h-full min-h-[24rem] overflow-hidden rounded-[14px_8px_16px_10px] border-3 border-ink bg-sand shadow-[4px_4px_0_var(--color-ink)]"
			class:shaking={shake && !still}
			class:rumble={shake && game.reducedMotion}
			style:--shake="{shake ? 2 + shake.intensity * 7 : 0}px"
			style:--panic={panic}
			style:--play={play}
		>
			<!-- The newsroom: wall of TVs, studio lamps, cables -->
			<CentrifugeSet
				{panic}
				{danger}
				still={game.reducedMotion}
				class="absolute inset-0 size-full"
			/>

			<!-- The looming Something creeps up behind everything -->
			{#if something}
				<div
					class="loom pointer-events-none absolute inset-x-[12%] top-[8%] bottom-0 z-0"
					class:loom-still={game.reducedMotion}
					style:--dur="{something.durationMs}ms"
					style:--strength={0.35 + something.intensity * 0.45}
				>
					<CentrifugeSomething class="size-full" still={game.reducedMotion} />
				</div>
				<p
					dir="auto"
					class="absolute inset-x-0 bottom-1 z-10 text-center font-display text-sm font-bold text-explosion-yellow"
				>
					{m.centrifuge_scare_something()}
				</p>
			{/if}

			<!-- Studio dust floating in the light -->
			<div class="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
				{#each [1, 2, 3, 4, 5] as i (i)}
					<span
						class="speck absolute rounded-full bg-explosion-yellow/30"
						style="width:{5 + i * 2}px;height:{5 + i * 2}px;left:{10 + i * 15}%;top:{15 +
							i * 12}%;animation: float {6 +
							i}s ease-in-out infinite alternate;animation-delay:-{i * 1.2}s"
					></span>
				{/each}
			</div>

			<!-- Siren wash: red and blue light spilling in from the corners -->
			{#if siren}
				<div
					class="alert-wash pointer-events-none absolute inset-0 z-[8]"
					class:alert-wash-still={still}
					style:--glow={0.3 + siren.intensity * 0.35}
				></div>
			{/if}

			<!-- The real thing: a slow, deep red heartbeat behind the fake strobe -->
			{#if danger}
				<div
					class="danger-wash pointer-events-none absolute inset-0 z-[9]"
					class:danger-wash-still={still}
				></div>
			{/if}

			<!-- Rotating beacons at the top corners -->
			{#if siren}
				<CentrifugeBeacon
					color="red"
					{still}
					class="pointer-events-none absolute start-[1.5%] top-14 z-20 w-[13%] max-w-[58px]"
				/>
				<CentrifugeBeacon
					color="blue"
					{still}
					class="pointer-events-none absolute end-[1.5%] top-14 z-20 w-[13%] max-w-[58px]"
				/>
			{/if}

			<!-- Quick red pulse flicker scare -->
			{#if flicker}
				<div
					class="flicker pointer-events-none absolute inset-0 z-[18] bg-tie-red/25"
					style:--dur="{flicker.durationMs}ms"
					style:animation-play-state={play}
				></div>
			{/if}

			<!-- The console: anchor, dial and the one big button -->
			<div class="relative z-10 flex h-full flex-col justify-end gap-2 p-3 pt-24 pb-11">
				<div class="desk pointer-events-none absolute inset-x-0 bottom-8 h-24"></div>

				<div class="relative flex items-end justify-between gap-2">
					<div class="relative flex w-[38%] flex-col items-center">
						<p
							dir="auto"
							class="mb-1 rounded-[10px_6px_12px_8px] border-2 border-ink bg-paper px-2 py-0.5 text-center font-display text-xs leading-tight font-bold sm:text-sm"
						>
							{calmLine(game.calmScares)}
						</p>
						<CentrifugeFace
							startled={game.startled}
							alt={m.centrifuge_face_label()}
							{still}
							class="w-full"
						/>
					</div>

					<div class="relative flex w-[59%] items-center justify-center">
						<CentrifugeDial
							value={game.dialValue}
							spinning={playing}
							reducedMotion={game.reducedMotion}
							label={m.centrifuge_dial_label()}
							nothingLabel={m.centrifuge_dial_nothing()}
							somethingLabel={m.centrifuge_dial_something()}
							outOfBand={game.outOfBand}
							class="w-full"
						/>
						{#if danger}
							<span class="reticle pointer-events-none absolute inset-2" aria-hidden="true">
								<span class="corner corner-tl"></span>
								<span class="corner corner-tr"></span>
								<span class="corner corner-bl"></span>
								<span class="corner corner-br"></span>
							</span>
						{/if}
					</div>
				</div>

				<button
					type="button"
					class="plunger mx-auto flex w-44 max-w-[75%] flex-col items-center gap-1 disabled:opacity-40"
					disabled={!playing}
					onpointerdown={(event) => event.stopPropagation()}
					onclick={() => game.press()}
				>
					<span class="plunger-ring"><span class="plunger-cap"></span></span>
					<span dir="auto" class="plunger-label">{m.centrifuge_stabilize()}</span>
				</button>
			</div>

			<!-- The menacing ゴゴゴ trembles in the corner as long as any scare is running -->
			{#if game.scares.length > 0}
				<CentrifugeMenacing
					{still}
					class="pointer-events-none absolute start-7 top-[12%] z-[15] w-[15%]"
				/>
			{/if}

			<!-- BREAKING banner, scare chips and the bottom ticker -->
			<CentrifugeChyron
				banner={banner ?? null}
				shake={shake ?? null}
				siren={siren ?? null}
				{still}
			/>

			<!-- Floating notices: points and lost hearts -->
			<div
				class="pointer-events-none absolute inset-x-0 top-1/3 z-30 flex flex-col items-center gap-1"
			>
				{#each game.popups as popup (popup.id)}
					<span
						dir="auto"
						class="popup rounded-md border-2 border-ink px-2 py-0.5 font-display text-base font-bold shadow-[2px_2px_0_var(--color-ink)]"
						class:popup-still={game.reducedMotion}
						class:bg-explosion-yellow={popup.kind === 'fix' || popup.kind === 'calm'}
						class:bg-tie-red={popup.kind === 'overreact' || popup.kind === 'meltdown'}
						class:text-paper={popup.kind === 'overreact' || popup.kind === 'meltdown'}
						style:animation-play-state={play}
					>
						{popupText(popup)}
					</span>
				{/each}
			</div>

			<!-- The feedback layer: a green shockwave for a fix, a red slam and cracks for a heart -->
			<div class="pointer-events-none absolute inset-0 z-[29]">
				{#each game.popups as popup (popup.id)}
					{#if popup.kind === 'fix'}
						<span class="fx-ring" class:fx-still={game.reducedMotion}></span>
						<span class="fx-ring fx-ring-late" class:fx-still={game.reducedMotion}></span>
					{:else if popup.kind === 'calm'}
						<span class="fx-spark" class:fx-still={game.reducedMotion}></span>
					{:else}
						<span
							class="fx-flash"
							class:fx-over={popup.kind === 'overreact'}
							class:fx-melt={popup.kind === 'meltdown'}
							class:fx-still={game.reducedMotion}
						></span>
						<svg
							class="fx-cracks"
							class:fx-still={game.reducedMotion}
							viewBox="0 0 200 200"
							preserveAspectRatio="xMidYMid slice"
							aria-hidden="true"
						>
							{#each crackLines(popup.id * 13 + 5, 8) as d, index (index)}
								<path
									{d}
									fill="none"
									stroke={game.hurtCount % 2 === 0 ? '#f2ecda' : '#ffd9dd'}
									stroke-width={index % 2 === 0 ? 1.2 : 0.7}
									stroke-linecap="round"
								/>
							{/each}
						</svg>
					{/if}
				{/each}
			</div>
		</div>

		<!-- A red flash around the field whenever a heart is lost -->
		{#key game.hurtCount}
			{#if game.hurtCount > 0 && playing}
				<div
					class="hurt pointer-events-none absolute inset-0 z-30 rounded-[14px_8px_16px_10px] border-8 border-tie-red"
				></div>
			{/if}
		{/key}

		{#if game.status === 'ready'}
			<div
				class="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 rounded-[14px_8px_16px_10px] bg-ink/35 p-4"
			>
				<div
					class="sticker pop-in flex w-full max-w-xs flex-col items-center gap-3 p-4 text-center"
					style:--tilt="-1.5deg"
				>
					<p dir="auto" class="text-sm leading-snug font-semibold">{m.centrifuge_ready_hint()}</p>
					{#if game.best !== null}
						<p class="text-sm font-semibold">{m.centrifuge_best({ score: game.best })}</p>
					{/if}
					<button type="button" class="btn-chunky bg-tie-red text-xl" onclick={() => game.start()}>
						<IconPlay class="size-5" aria-hidden="true" />
						{m.centrifuge_start()}
					</button>
				</div>
			</div>
		{:else if game.status === 'paused'}
			<PauseOverlay onResume={() => game.resume()} />
		{/if}
	</div>

	<p class="hidden text-center text-xs font-semibold opacity-70 sm:block" dir="auto">
		{m.centrifuge_keyboard_hint()}
	</p>

	<p class="sr-only" aria-live="polite">
		{#if playing}
			{game.outOfBand ? m.centrifuge_status_drift() : m.centrifuge_status_calm()}
		{/if}
	</p>
</div>

<style>
	.scene {
		/* Keep every z-index inside the scene, so the pause overlay always covers it */
		isolation: isolate;
	}

	.shaking {
		animation: shake 90ms linear infinite alternate;
	}

	/* With reduced motion the screen holds still and gets a zigzag outline instead */
	.rumble {
		outline: 6px dashed var(--color-explosion-yellow);
		outline-offset: -10px;
	}

	.loom {
		opacity: var(--strength);
		animation: loom var(--dur) ease-in forwards;
		animation-play-state: var(--play, running);
	}

	.loom-still {
		animation: none;
		transform: scale(0.95);
	}

	.speck {
		animation-play-state: var(--play, running);
	}

	.alert-wash {
		background:
			radial-gradient(circle at 0% 0%, rgb(229 72 77 / 0.55), transparent 55%),
			radial-gradient(circle at 100% 0%, rgb(79 168 216 / 0.5), transparent 55%),
			radial-gradient(circle at 0% 100%, rgb(79 168 216 / 0.3), transparent 50%),
			radial-gradient(circle at 100% 100%, rgb(229 72 77 / 0.35), transparent 50%);
		opacity: 0;
		animation: alert-wash 1.1s ease-in-out infinite alternate;
		animation-play-state: var(--play, running);
	}

	.alert-wash-still {
		animation: none;
		opacity: calc(var(--glow, 0.4) + 0.1);
	}

	.danger-wash {
		background: radial-gradient(circle at 50% 52%, transparent 30%, rgb(120 8 16 / 0.6) 100%);
		opacity: 0.35;
		animation: danger-heartbeat 1.8s ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.danger-wash-still {
		animation: none;
		opacity: 0.45;
	}

	.desk {
		border-top: 3px solid var(--color-ink);
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, var(--color-banner-slate) 94%, transparent),
			color-mix(in srgb, var(--color-sand) 70%, transparent)
		);
		box-shadow: inset 0 6px 0 rgb(255 255 255 / 0.08);
	}

	.plunger-ring {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 24px;
		padding: 3px;
		border: 3px solid var(--color-ink);
		border-radius: 999px;
		background: linear-gradient(to bottom, #4a1214, #2a0a0b);
		box-shadow: 0 4px 0 var(--color-ink);
		transition:
			transform 80ms,
			box-shadow 80ms;
	}

	.plunger-cap {
		display: block;
		height: 100%;
		border: 2px solid #2a0d0e;
		border-radius: 999px;
		background: radial-gradient(ellipse at 35% 25%, #ff9a9d, #d64545 55%, #8f2226);
	}

	.plunger:active .plunger-ring {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--color-ink);
	}

	.plunger:active .plunger-cap {
		background: radial-gradient(ellipse at 35% 25%, #ffb3b6, #c8393f 55%, #7a1c20);
	}

	.plunger-label {
		font-family: var(--font-display);
		font-size: 0.7rem;
		font-weight: 700;
		letter-spacing: 0.08em;
	}

	.reticle {
		animation: reticle-pulse 1.2s ease-in-out infinite;
		animation-play-state: var(--play, running);
	}

	.corner {
		position: absolute;
		width: 12px;
		height: 12px;
		border: 0 solid var(--color-tie-red);
	}

	.corner-tl {
		top: 0;
		left: 0;
		border-top-width: 3px;
		border-left-width: 3px;
	}

	.corner-tr {
		top: 0;
		right: 0;
		border-top-width: 3px;
		border-right-width: 3px;
	}

	.corner-bl {
		bottom: 0;
		left: 0;
		border-bottom-width: 3px;
		border-left-width: 3px;
	}

	.corner-br {
		bottom: 0;
		right: 0;
		border-bottom-width: 3px;
		border-right-width: 3px;
	}

	.fx-ring {
		position: absolute;
		top: 52%;
		left: 68%;
		width: 90px;
		height: 90px;
		border: 4px solid #57d9a3;
		border-radius: 999px;
		transform: translate(-50%, -50%);
		animation: fx-ring 700ms ease-out forwards;
	}

	.fx-ring-late {
		animation-delay: 120ms;
		border-color: #b8f5d6;
	}

	.fx-spark {
		position: absolute;
		top: 44%;
		left: 20%;
		width: 54px;
		height: 54px;
		border-radius: 999px;
		background: radial-gradient(circle, rgb(87 217 163 / 0.8), transparent 65%);
		transform: translate(-50%, -50%);
		animation: fx-spark 800ms ease-out forwards;
	}

	.fx-flash {
		position: absolute;
		inset: 0;
		animation: fx-flash 600ms ease-out forwards;
	}

	.fx-over {
		background: rgb(229 72 77 / 0.4);
	}

	.fx-melt {
		background: rgb(120 10 20 / 0.55);
	}

	.fx-cracks {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		animation: fx-cracks 900ms ease-out forwards;
	}

	.fx-still {
		animation: none;
		opacity: 0.18;
	}

	.fx-ring.fx-still {
		opacity: 0.5;
		border-width: 6px;
	}

	.popup {
		animation: popup-rise 1200ms ease-out forwards;
	}

	.popup-still {
		animation: none;
	}

	.hurt {
		animation: hurt 420ms ease-out forwards;
	}

	@keyframes shake {
		from {
			transform: translate(calc(var(--shake) * -1), calc(var(--shake) * 0.4)) rotate(-0.4deg);
		}
		to {
			transform: translate(var(--shake), calc(var(--shake) * -0.4)) rotate(0.4deg);
		}
	}

	@keyframes loom {
		from {
			transform: translateY(30%) scale(0.6);
		}
		to {
			transform: translateY(0) scale(1.08);
		}
	}

	@keyframes alert-wash {
		from {
			opacity: 0.15;
		}
		to {
			opacity: 0.55;
		}
	}

	@keyframes danger-heartbeat {
		0%,
		100% {
			opacity: 0.25;
		}
		50% {
			opacity: 0.8;
		}
	}

	@keyframes reticle-pulse {
		0%,
		100% {
			opacity: 0.45;
		}
		50% {
			opacity: 1;
		}
	}

	@keyframes fx-ring {
		from {
			opacity: 0.9;
			transform: translate(-50%, -50%) scale(0.35);
		}
		to {
			opacity: 0;
			transform: translate(-50%, -50%) scale(2.3);
		}
	}

	@keyframes fx-spark {
		from {
			opacity: 0.9;
			transform: translate(-50%, -50%) scale(0.4);
		}
		to {
			opacity: 0;
			transform: translate(-50%, -50%) scale(1.8);
		}
	}

	@keyframes fx-flash {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	@keyframes fx-cracks {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	@keyframes popup-rise {
		from {
			opacity: 1;
			transform: translateY(8px);
		}
		to {
			opacity: 0;
			transform: translateY(-28px);
		}
	}

	/* Floating dust drifts up gently, with different speeds so it never collides */
	@keyframes float {
		from {
			transform: translateY(12%);
			opacity: 0.35;
		}
		to {
			transform: translateY(-16%);
			opacity: 0.7;
		}
	}

	/* Flicker scare: a red pulse that fades out over the scare lifetime */
	.flicker {
		animation: flicker var(--dur) ease-in forwards;
		animation-delay: -80ms;
	}

	@keyframes flicker {
		from {
			opacity: 0.6;
		}
		to {
			opacity: 0;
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

	@media (prefers-reduced-motion: reduce) {
		.hurt {
			animation-duration: 1ms;
		}
		.shaking,
		.loom,
		.alert-wash,
		.danger-wash,
		.reticle,
		.fx-ring,
		.fx-spark,
		.fx-flash,
		.fx-cracks {
			animation: none;
		}
	}
</style>
