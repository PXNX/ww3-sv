<!--
	Raid Campaign: a linear top-down walkable campaign. Walk to story NPCs in order, answer their
	radio call (3 choices from Story Mode), then clear a raid-style combat encounter. 6 missions.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import GameShell from '#lib/components/GameShell.svelte';
	import InteractiveTutorial from '#lib/components/InteractiveTutorial.svelte';
	import { MISSIONS, MISSION_COUNT } from '#lib/game/story/campaign.js';
	import { getMissionLines } from '#lib/game/story/lines.js';
	import { INTERACT_R, MAP_H, MAP_W, NPC_R, PLAYER_R } from '#lib/game/raidcampaign/state.js';
	import { RaidCampaignGame } from '#lib/stores/raidCampaign.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { leaderById } from '#lib/theme/leaders.js';
	import { firstPlay } from '#lib/services/tutorial.js';
	import IconHelp from '~icons/lucide/circle-help';
	import { tutorialSteps } from './tutorial.js';

	const game = new RaidCampaignGame();
	const modeName = m.mode_raidcampaign_name();
	const lines = getMissionLines();

	let canvas: HTMLCanvasElement | undefined = $state();
	let wrap: HTMLDivElement | undefined = $state();
	let showTutorial = $state(false);
	let keys = new Set<string>();
	let rafDraw: number | null = null;
	let stick = $state<{ id: number; bx: number; by: number; dx: number; dy: number } | null>(null);
	let firePointer: number | null = null;

	const hud = $derived(game.hud);
	const activeMission = $derived(hud.dialogueMission ?? hud.mission);
	const activeLines = $derived(activeMission < MISSION_COUNT ? lines[activeMission] : null);
	const activeMissionDef = $derived(activeMission < MISSION_COUNT ? MISSIONS[activeMission] : null);
	const activeLeader = $derived(activeMissionDef ? leaderById(activeMissionDef.character) : null);

	onMount(() => {
		game.load();
		showTutorial = firstPlay('raidcampaign');
		rafDraw = requestAnimationFrame(drawLoop);
		return () => { game.destroy(); if (rafDraw !== null) cancelAnimationFrame(rafDraw); };
	});
	onDestroy(() => { game.destroy(); if (rafDraw !== null) cancelAnimationFrame(rafDraw); });

	function drawLoop() {
		draw();
		rafDraw = requestAnimationFrame(drawLoop);
	}

	function startRun() { game.startNew(); }
	function continueRun() { game.continueFromSave(); }

	function updateKeys() {
		let dx = 0, dy = 0;
		if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
		if (keys.has('arrowright') || keys.has('d')) dx += 1;
		if (keys.has('arrowup') || keys.has('w')) dy -= 1;
		if (keys.has('arrowdown') || keys.has('s')) dy += 1;
		if (stick) { dx = stick.dx / 40; dy = stick.dy / 40; }
		const len = Math.hypot(dx, dy);
		if (len > 1) { dx /= len; dy /= len; }
		game.setMove(dx, dy);
	}

	function onKeyDown(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)) { e.preventDefault(); keys.add(k); updateKeys(); }
		if (k === ' ' || k === 'j') { e.preventDefault(); game.setFiring(true); }
		if (k === 'e' || k === 'enter') {
			if (hud.phase === 'move' && hud.canInteract) { e.preventDefault(); game.interact(); }
		}
	}
	function onKeyUp(e: KeyboardEvent) {
		const k = e.key.toLowerCase();
		keys.delete(k);
		if (k === ' ' || k === 'j') game.setFiring(false);
		updateKeys();
	}

	function stickDown(e: PointerEvent) {
		if (stick) return;
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const cx = rect.left + rect.width / 2;
		const cy = rect.top + rect.height / 2;
		const dx = e.clientX - cx, dy = e.clientY - cy;
		const d = Math.hypot(dx, dy);
		const cap = 40;
		const nd = d > cap ? cap / d : 1;
		stick = { id: e.pointerId, bx: cx, by: cy, dx: dx * nd, dy: dy * nd };
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
		updateKeys();
	}
	function stickMove(e: PointerEvent) {
		if (!stick || e.pointerId !== stick.id) return;
		const dx = e.clientX - stick.bx, dy = e.clientY - stick.by;
		const d = Math.hypot(dx, dy);
		const cap = 40;
		const nd = d > cap ? cap / d : 1;
		stick = { ...stick, dx: dx * nd, dy: dy * nd };
		updateKeys();
	}
	function stickUp(e: PointerEvent) {
		if (!stick || e.pointerId !== stick.id) return;
		stick = null;
		updateKeys();
	}

	function fireDown(e: PointerEvent) { firePointer = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); game.setFiring(true); }
	function fireUp(e: PointerEvent) { if (e.pointerId !== firePointer) return; firePointer = null; game.setFiring(false); }

	function draw() {
		const c = canvas, w = wrap;
		if (!c || !w) return;
		const state = game.state;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const cssW = w.clientWidth, cssH = w.clientHeight;
		if (c.width !== Math.floor(cssW * dpr) || c.height !== Math.floor(cssH * dpr)) {
			c.width = Math.floor(cssW * dpr); c.height = Math.floor(cssH * dpr);
		}
		const ctx = c.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, cssW, cssH);

		const scale = Math.min(cssW / 960, cssH / 640);
		const ox = (cssW - MAP_W * scale) / 2;
		const oy = (cssH - MAP_H * scale) / 2;
		ctx.save();
		ctx.translate(ox, oy);
		ctx.scale(scale, scale);

		// background
		ctx.fillStyle = '#3b4630';
		ctx.fillRect(0, 0, MAP_W, MAP_H);
		ctx.strokeStyle = 'rgba(255,255,255,0.05)';
		for (let x = 0; x <= MAP_W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP_H); ctx.stroke(); }
		for (let y = 0; y <= MAP_H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); ctx.stroke(); }

		// obstacles
		for (const o of state.obstacles) {
			ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
			ctx.fillStyle = '#6b7257'; ctx.fill();
			ctx.strokeStyle = '#2f3528'; ctx.lineWidth = 3; ctx.stroke();
		}

		// npcs
		for (const npc of state.npcs) {
			const done = state.completed.includes(npc.mission);
			const active = npc.mission === state.mission;
			if (!done && !active) continue;
			ctx.beginPath(); ctx.arc(npc.x, npc.y, NPC_R, 0, Math.PI * 2);
			ctx.fillStyle = done ? '#7b8270' : '#f0c44c';
			ctx.fill();
			ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; ctx.stroke();
			const leader = leaderById(npc.character);
			ctx.fillStyle = '#f7f3e8'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
			ctx.fillText(leader.name(), npc.x, npc.y - NPC_R - 10);
			ctx.fillStyle = '#1b1b1b'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textBaseline = 'middle';
			ctx.fillText(done ? '✓' : '!', npc.x, npc.y + 1);
			if (active && hud.canInteract && hud.phase === 'move') {
				ctx.strokeStyle = '#f7f3e8'; ctx.lineWidth = 2;
				ctx.beginPath(); ctx.arc(npc.x, npc.y, INTERACT_R, 0, Math.PI * 2); ctx.stroke();
			}
		}

		// enemies
		for (const e of state.enemies) {
			ctx.beginPath(); ctx.arc(e.x, e.y, 16, 0, Math.PI * 2);
			ctx.fillStyle = '#bf3b30'; ctx.fill();
			ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2; ctx.stroke();
			// hp bar
			const bw = 30, bh = 4;
			ctx.fillStyle = '#1b1b1b'; ctx.fillRect(e.x - bw/2, e.y - 26, bw, bh);
			ctx.fillStyle = '#76c043'; ctx.fillRect(e.x - bw/2, e.y - 26, bw * Math.max(0, e.hp / e.maxHp), bh);
		}

		// bullets
		for (const b of state.bullets) {
			ctx.beginPath(); ctx.arc(b.x, b.y, b.enemy ? 5 : 4, 0, Math.PI * 2);
			ctx.fillStyle = b.enemy ? '#ff8a4c' : '#ffe08a'; ctx.fill();
		}

		// player
		const p = state.player;
		ctx.save();
		ctx.translate(p.x, p.y);
		ctx.rotate(p.facing);
		ctx.fillStyle = '#4da6d8';
		ctx.beginPath(); ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2); ctx.fill();
		ctx.strokeStyle = '#f7f3e8'; ctx.lineWidth = 3; ctx.stroke();
		ctx.fillStyle = '#f7f3e8';
		ctx.fillRect(PLAYER_R - 2, -4, 16, 8);
		ctx.restore();
		// player hp bar
		ctx.fillStyle = '#1b1b1b'; ctx.fillRect(p.x - 24, p.y - PLAYER_R - 14, 48, 6);
		ctx.fillStyle = '#76c043'; ctx.fillRect(p.x - 24, p.y - PLAYER_R - 14, 48 * Math.max(0, p.hp / p.maxHp), 6);

		ctx.restore();
	}

	const phase = $derived(hud.phase);
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} />

<GameShell title={modeName}>
	{#snippet actions()}
		<button type="button" class="btn-chunky px-2 py-1 text-sm sm:px-3" aria-label={m.raidcampaign_tutorial_title()} onclick={() => (showTutorial = true)}>
			<IconHelp class="size-4" aria-hidden="true" />
		</button>
	{/snippet}

	<section class="mx-auto flex w-full max-w-5xl flex-col gap-3 pb-4">
		<div data-tutorial="hud" class="flex flex-wrap items-center gap-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-paper p-2 font-display text-sm font-bold shadow-[3px_3px_0_var(--color-ink)]">
			<span>{m.raidcampaign_mission({ current: Math.min(hud.mission + 1, MISSION_COUNT), total: MISSION_COUNT })}</span>
			<span>•</span>
			<span>{m.raidcampaign_hp({ hp: Math.max(0, Math.ceil(hud.hp)), max: hud.maxHp })}</span>
			<span>•</span>
			<span>{m.raidcampaign_score({ score: hud.score })}</span>
			{#if hud.phase === 'combat'}
				<span>• {m.raidcampaign_enemies({ count: hud.enemies })}</span>
			{/if}
		</div>

		<div data-tutorial="playfield" class="relative overflow-hidden rounded-[12px_6px_14px_8px] border-3 border-ink bg-ink shadow-[3px_3px_0_var(--color-ink)]" style="height: min(62vh, 560px);" bind:this={wrap}>
			<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-label={modeName}></canvas>

			{#if phase === 'intro'}
				<div class="absolute inset-0 flex items-center justify-center bg-black/55 p-4">
					<div class="pop-in max-w-md rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-5 text-center shadow-[4px_4px_0_var(--color-ink)]">
						<h2 class="mb-2 text-2xl font-bold" dir="auto">{modeName}</h2>
						<p class="mb-4 text-sm" dir="auto">{m.raidcampaign_intro()}</p>
						<div class="flex flex-col gap-2">
							<button type="button" class="btn-chunky bg-explosion-yellow" data-tutorial="start" onclick={startRun}>{m.raidcampaign_start()}</button>
							{#if game.save.completed.length > 0 && game.save.completed.length < MISSION_COUNT}
								<button type="button" class="btn-chunky bg-paper" onclick={continueRun}>{m.raidcampaign_continue()}</button>
							{/if}
						</div>
					</div>
				</div>
			{/if}

			{#if phase === 'move' && hud.canInteract}
				<button type="button" class="btn-chunky absolute bottom-3 left-1/2 -translate-x-1/2 bg-explosion-yellow px-4 py-2 font-bold" onclick={() => game.interact()}>{m.raidcampaign_talk()}</button>
			{/if}

			{#if (phase === 'dialogue' || phase === 'debrief') && activeLines && activeLeader}
				<div class="absolute inset-0 flex items-end justify-center bg-black/45 p-3 sm:items-center">
					<div class="pop-in w-full max-w-xl rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-4 shadow-[4px_4px_0_var(--color-ink)]">
						<div class="mb-3 flex items-center gap-3">
							<img src={activeLeader.portrait} alt={activeLeader.name()} class="size-14 rounded-full border-3 border-ink object-cover" width="56" height="56" />
							<div>
								<p class="font-display text-lg font-bold" dir="auto">{activeLeader.name()}</p>
								<p class="text-sm opacity-75" dir="auto">{m.story_call_label({ current: (activeMission ?? 0) + 1, total: MISSION_COUNT })}</p>
							</div>
						</div>
						<p class="mb-3 text-base leading-relaxed" dir="auto">{activeLines.briefing}</p>
						{#if phase === 'dialogue'}
							<div class="flex flex-col gap-2">
								{#each activeLines.options as option, index (index)}
									<button type="button" class="btn-chunky justify-start text-left" dir="auto" onclick={() => game.answer(index)}>{option}</button>
								{/each}
							</div>
						{:else}
							<div class="mb-3 rounded-[10px_6px_12px_8px] border-2 border-ink p-3 {hud.dialogueCorrect ? 'bg-moss/20' : 'bg-tie-red/15'}">
								<p class="font-bold" dir="auto">{hud.dialogueCorrect ? activeLines.right : activeLines.wrong}</p>
								{#if !hud.dialogueCorrect}
									<p class="mt-1 text-sm" dir="auto">{m.raidcampaign_wrong_penalty()}</p>
								{/if}
							</div>
							<button type="button" class="btn-chunky bg-explosion-yellow" onclick={() => game.beginCombat()}>{m.raidcampaign_begin_combat()}</button>
						{/if}
					</div>
				</div>
			{/if}

			{#if phase === 'won'}
				<div class="absolute inset-0 flex items-center justify-center bg-black/55 p-4">
					<div class="pop-in max-w-md rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-5 text-center shadow-[4px_4px_0_var(--color-ink)]">
						<h2 class="mb-2 text-2xl font-bold" dir="auto">{m.raidcampaign_won_title()}</h2>
						<p class="mb-1" dir="auto">{m.raidcampaign_won_body({ score: hud.score })}</p>
						<p class="mb-4 text-sm opacity-75" dir="auto">{m.raidcampaign_won_reward()}</p>
						<button type="button" class="btn-chunky bg-explosion-yellow" onclick={() => game.restart()}>{m.raidcampaign_play_again()}</button>
					</div>
				</div>
			{/if}

			{#if phase === 'lost'}
				<div class="absolute inset-0 flex items-center justify-center bg-black/55 p-4">
					<div class="pop-in max-w-md rounded-[16px_10px_18px_12px] border-3 border-ink bg-paper p-5 text-center shadow-[4px_4px_0_var(--color-ink)]">
						<h2 class="mb-2 text-2xl font-bold" dir="auto">{m.raidcampaign_lost_title()}</h2>
						<p class="mb-4" dir="auto">{m.raidcampaign_lost_body({ mission: Math.min(hud.mission + 1, MISSION_COUNT) })}</p>
						<button type="button" class="btn-chunky bg-explosion-yellow" onclick={() => game.restart()}>{m.raidcampaign_retry()}</button>
					</div>
				</div>
			{/if}
		</div>

		<div class="flex items-center justify-between gap-3 px-1 sm:hidden" data-tutorial="controls">
			<div class="relative size-28 rounded-full border-3 border-ink bg-paper/80 shadow-[3px_3px_0_var(--color-ink)]"
				onpointerdown={stickDown} onpointermove={stickMove} onpointerup={stickUp} onpointercancel={stickUp} role="group" aria-label="Move">
				<div class="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-khaki"
					style="transform: translate(calc(-50% + {stick?.dx ?? 0}px), calc(-50% + {stick?.dy ?? 0}px))"></div>
			</div>
			<div class="flex flex-col gap-2">
				<button type="button" class="btn-chunky bg-explosion-yellow px-5 py-3 font-bold" onpointerdown={fireDown} onpointerup={fireUp} onpointercancel={fireUp}>{m.raidcampaign_fire()}</button>
				{#if hud.phase === 'move' && hud.canInteract}
					<button type="button" class="btn-chunky bg-paper px-5 py-2 font-bold" onclick={() => game.interact()}>{m.raidcampaign_talk()}</button>
				{/if}
			</div>
		</div>
		<p class="hidden text-center text-xs font-bold opacity-70 sm:block" dir="auto">{m.raidcampaign_controls()}</p>
	</section>
</GameShell>

<InteractiveTutorial open={showTutorial} title={m.raidcampaign_tutorial_title()} steps={tutorialSteps()} closeLabel={m.raidcampaign_tutorial_close()} onclose={() => (showTutorial = false)} />
