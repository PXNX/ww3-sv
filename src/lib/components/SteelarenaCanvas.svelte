<!--
	Steel Arena's playfield: a crisp high-DPI canvas driven by the fixed-step loop, with the
	keyboard (WASD or arrows to drive) and two touch sticks (left to drive, right to aim). The aim
	follows the mouse on desktop and the closest enemy when a touch player lets go of the right
	stick. The battlefield never mirrors in right-to-left languages.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { ENEMY_KINDS } from '#lib/game/steelarena/config.js';
	import type { Treader } from '#lib/game/steelarena/decals.js';
	import { cameraFor, drawArena } from '#lib/game/steelarena/render.js';
	import type { SteelarenaGame } from '#lib/stores/steelarenaGame.svelte.js';

	let { game }: { game: SteelarenaGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let width = $state(0);
	let height = $state(0);
	let dpr = 1;
	/** An invisible box padded by the page's HUD and the safe area, read back in pixels */
	let clear: HTMLDivElement | undefined = $state();
	let inset = { top: 60, right: 8 };

	/** How far the thumb has to travel for full speed */
	const STICK_RADIUS = 52;

	interface Stick {
		pointerId: number;
		side: 'move' | 'aim';
		originX: number;
		originY: number;
		x: number;
		y: number;
	}

	let sticks = $state<Stick[]>([]);
	const keys = new Set<string>();
	let mouse = { x: 0, y: 0, active: false };
	let pointerKind: 'mouse' | 'touch' | null = null;
	let aimWorld: { x: number; y: number } | null = null;

	const moveStick = $derived(sticks.find((stick) => stick.side === 'move') ?? null);
	const aimStick = $derived(sticks.find((stick) => stick.side === 'aim') ?? null);

	function stickVector(stick: Stick): { x: number; y: number } {
		const dx = stick.x - stick.originX;
		const dy = stick.y - stick.originY;
		const length = Math.hypot(dx, dy);
		if (length < 1) return { x: 0, y: 0 };
		const scale = Math.min(1, STICK_RADIUS / length);
		return { x: (dx / length) * scale, y: (dy / length) * scale };
	}

	/** Collects this frame's controls into the store just before the rules step */
	function beforeStep(): void {
		const move = moveStick ? stickVector(moveStick) : { x: 0, y: 0 };
		if (move.x !== 0 || move.y !== 0) {
			game.setMove(move.x, move.y);
		} else {
			let x = 0;
			let y = 0;
			if (keys.has('left')) x -= 1;
			if (keys.has('right')) x += 1;
			if (keys.has('up')) y -= 1;
			if (keys.has('down')) y += 1;
			game.setMove(x, y);
		}

		if (aimStick) {
			const aim = stickVector(aimStick);
			game.setAim(aim.x, aim.y);
			aimWorld = null;
		} else if (pointerKind === 'touch') {
			// No aim stick: help the thumb out by aiming at the closest threat
			const angle = game.autoAim();
			game.setAim(Math.cos(angle), Math.sin(angle));
			aimWorld = null;
		} else if (mouse.active && width > 0 && height > 0) {
			const player = game.state.player;
			const camera = cameraFor(player.x, player.y, width, height);
			const wx = mouse.x - width / 2 + camera.x;
			const wy = mouse.y - height / 2 + camera.y;
			aimWorld = { x: wx, y: wy };
			game.setAim(wx - player.x, wy - player.y);
		}
	}

	/** Treads for everything that rolls; drones leave none */
	function* treaders(): Generator<Treader> {
		const { player, enemies } = game.state;
		if (player.hp > 0) yield { key: 'you', ...player };
		for (const enemy of enemies) {
			const { hull } = ENEMY_KINDS[enemy.kind];
			if (hull !== 'drone' && hull !== 'quad') yield { key: `e${enemy.id}`, ...enemy };
		}
		for (const mate of game.mates) yield { key: mate.id, ...mate };
	}

	function draw(): void {
		if (!canvas || width === 0 || height === 0) return;
		const context = canvas.getContext('2d');
		if (!context) return;
		context.setTransform(dpr, 0, 0, dpr, 0, 0);
		const player = game.state.player;
		const camera = cameraFor(player.x, player.y, width, height);
		game.decals.track(treaders(), game.timeMs);
		const shaking = game.shakeMs > 0 && !game.reducedMotion;
		const amplitude = shaking ? (game.shakeMs / 260) * 6 : 0;
		drawArena(context, game.state, {
			width,
			height,
			cameraX: camera.x,
			cameraY: camera.y,
			timeMs: game.timeMs,
			reducedMotion: game.reducedMotion,
			effects: game.effects,
			shakeX: shaking ? Math.sin(game.timeMs / 17) * amplitude : 0,
			shakeY: shaking ? Math.cos(game.timeMs / 23) * amplitude : 0,
			aim: aimWorld,
			mates: game.mates,
			look: avatar().shown,
			decals: game.decals,
			overlay: game.status === 'ready' ? undefined : inset
		});
	}

	const loop = createFixedLoop({
		update: (dtMs) => {
			beforeStep();
			game.update(dtMs);
		},
		render: draw
	});

	onMount(() => {
		if (!canvas) return;
		const observer = new ResizeObserver(([entry]) => {
			dpr = Math.min(2, window.devicePixelRatio || 1);
			width = Math.round(entry.contentRect.width);
			height = Math.round(entry.contentRect.height);
			canvas!.width = Math.round(width * dpr);
			canvas!.height = Math.round(height * dpr);
			if (clear) {
				const style = getComputedStyle(clear);
				inset = {
					top: parseFloat(style.paddingTop) || 0,
					right: parseFloat(style.paddingRight) || 0
				};
			}
			draw();
		});
		observer.observe(canvas);
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			observer.disconnect();
			stopHidden();
		};
	});

	$effect(() => {
		// A shared arena keeps running for the mates while this player is paused or out
		if (game.ticking) loop.start();
		else loop.pause();
		draw();
	});

	// -- Keyboard -------------------------------------------------------------------------------

	const KEY_MAP: Record<string, string> = {
		KeyW: 'up',
		ArrowUp: 'up',
		KeyS: 'down',
		ArrowDown: 'down',
		KeyA: 'left',
		ArrowLeft: 'left',
		KeyD: 'right',
		ArrowRight: 'right'
	};

	function onKeyDown(event: KeyboardEvent): void {
		const target = event.target as HTMLElement | null;
		if (target?.closest('input, textarea, select, [contenteditable]')) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const control = KEY_MAP[event.code];
		if (control) {
			event.preventDefault();
			keys.add(control);
			return;
		}
		if (event.code === 'Space' || event.code === 'ShiftLeft') {
			// A focused button keeps its own space bar
			if (event.repeat || (event.code === 'Space' && target?.closest('button, a'))) return;
			event.preventDefault();
			game.useAbility();
			return;
		}
		if (event.code === 'KeyP' || event.code === 'Escape') {
			if (event.repeat) return;
			event.preventDefault();
			game.togglePause();
		}
	}

	function onKeyUp(event: KeyboardEvent): void {
		const control = KEY_MAP[event.code];
		if (control) keys.delete(control);
	}

	function onBlur(): void {
		keys.clear();
	}

	// -- Pointer --------------------------------------------------------------------------------

	function localPoint(event: PointerEvent): { x: number; y: number } {
		const rect = canvas!.getBoundingClientRect();
		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	}

	function onPointerDown(event: PointerEvent): void {
		pointerKind = event.pointerType === 'touch' ? 'touch' : 'mouse';
		const point = localPoint(event);
		try {
			canvas!.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic pointers (tests, some assistive tools) have no capture target
		}
		if (pointerKind === 'mouse') {
			mouse = { ...point, active: true };
			if (event.button === 2) game.useAbility();
			return;
		}
		sticks = [
			...sticks,
			{
				pointerId: event.pointerId,
				side: point.x < width / 2 ? 'move' : 'aim',
				originX: point.x,
				originY: point.y,
				x: point.x,
				y: point.y
			}
		];
	}

	function onPointerMove(event: PointerEvent): void {
		const point = localPoint(event);
		if (event.pointerType !== 'touch') {
			pointerKind = 'mouse';
			mouse = { ...point, active: true };
			return;
		}
		sticks = sticks.map((stick) =>
			stick.pointerId === event.pointerId ? { ...stick, x: point.x, y: point.y } : stick
		);
	}

	function onPointerUp(event: PointerEvent): void {
		if (event.pointerType !== 'touch') return;
		sticks = sticks.filter((stick) => stick.pointerId !== event.pointerId);
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} onblur={onBlur} />

<div class="relative h-full w-full overflow-hidden">
	<div
		bind:this={clear}
		class="pointer-events-none invisible absolute inset-0 pt-[calc(var(--hud-top)+2.75rem)] pr-[calc(0.5rem+env(safe-area-inset-right))]"
		aria-hidden="true"
	></div>
	<canvas
		bind:this={canvas}
		class="block h-full w-full touch-none"
		aria-label={m.steelarena_playfield_label()}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
		oncontextmenu={(event) => event.preventDefault()}
	></canvas>

	<!-- Touch sticks, drawn where the thumbs landed -->
	<div class="pointer-events-none absolute inset-0" aria-hidden="true">
		{#each sticks as stick (stick.pointerId)}
			{@const vector = stickVector(stick)}
			<div
				class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper/50"
				style:left="{stick.originX}px"
				style:top="{stick.originY}px"
				style:width="{STICK_RADIUS * 2}px"
				style:height="{STICK_RADIUS * 2}px"
			></div>
			<div
				class="absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-ink {stick.side ===
				'move'
					? 'bg-flag-blue/80'
					: 'bg-explosion-yellow/80'}"
				style:left="{stick.originX + vector.x * STICK_RADIUS}px"
				style:top="{stick.originY + vector.y * STICK_RADIUS}px"
			></div>
		{/each}
	</div>
</div>
