<!--
	Pop the Bubble's playfield: a high-DPI canvas driven by the fixed-step loop. Steering is a
	floating joystick that appears wherever you press (thumb or mouse), with WASD or arrows as the
	keyboard way; Shift or a right click dashes, Space splits the bubble and E throws a chip. The world is a circuit board and
	never mirrors in right-to-left languages. With squad mates in the same world the loop keeps
	running while this player is paused or out.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { avatar } from '#lib/game/avatar/store.svelte.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import {
		cameraFor,
		drawArena,
		loadBrandSprites,
		zoomFor
	} from '#lib/game/popthebubble/render.js';
	import { BubbleMotion } from '#lib/game/popthebubble/motion.js';
	import { playerCenter, totalRadius } from '#lib/game/popthebubble/step.js';
	import type { PopthebubbleGame } from '#lib/stores/popthebubbleGame.svelte.js';

	let { game }: { game: PopthebubbleGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let width = $state(0);
	let height = $state(0);
	let dpr = 1;
	/** Springs and the eased camera, only for drawing */
	const motion = new BubbleMotion();
	let drawnAt = 0;
	let hud: HTMLElement | undefined = $state();
	/** Where the page's own HUD ends, so the map sits below it */
	let inset = { top: 60, right: 8 };

	/** How far the knob can travel from where the stick was placed */
	const STICK_RADIUS = 42;
	const keys = new Set<string>();

	interface Stick {
		active: boolean;
		originX: number;
		originY: number;
		dx: number;
		dy: number;
	}

	/** The floating stick: it appears where the pointer goes down, like the arena sticks */
	let stick = $state<Stick>({ active: false, originX: 0, originY: 0, dx: 0, dy: 0 });
	let stickPointerId: number | null = null;

	function localPoint(event: PointerEvent): { x: number; y: number } {
		const rect = canvas!.getBoundingClientRect();
		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	}

	function onPointerDown(event: PointerEvent): void {
		if (game.status !== 'playing') return;
		if (event.pointerType === 'mouse' && event.button === 2) {
			event.preventDefault();
			game.dash();
			return;
		}
		if (stickPointerId !== null) return;
		event.preventDefault();
		stickPointerId = event.pointerId;
		try {
			canvas!.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic pointers have no capture target
		}
		const point = localPoint(event);
		stick = { active: true, originX: point.x, originY: point.y, dx: 0, dy: 0 };
	}

	function onPointerMove(event: PointerEvent): void {
		if (event.pointerId !== stickPointerId) return;
		const point = localPoint(event);
		let dx = point.x - stick.originX;
		let dy = point.y - stick.originY;
		const length = Math.hypot(dx, dy);
		if (length > STICK_RADIUS) {
			dx = (dx / length) * STICK_RADIUS;
			dy = (dy / length) * STICK_RADIUS;
		}
		stick = { ...stick, dx, dy };
	}

	function onPointerUp(event: PointerEvent): void {
		if (event.pointerId !== stickPointerId) return;
		stickPointerId = null;
		stick = { active: false, originX: 0, originY: 0, dx: 0, dy: 0 };
	}

	/** Steering for this frame: keyboard first, then the joystick. */
	function beforeStep(): void {
		let dx = 0;
		let dy = 0;
		if (keys.has('left')) dx -= 1;
		if (keys.has('right')) dx += 1;
		if (keys.has('up')) dy -= 1;
		if (keys.has('down')) dy += 1;
		if (dx !== 0 || dy !== 0) {
			const length = Math.hypot(dx, dy);
			dx /= length;
			dy /= length;
		} else if (stick.active) {
			dx = stick.dx / STICK_RADIUS;
			dy = stick.dy / STICK_RADIUS;
		}
		game.setDirection(dx, dy);
	}

	function draw(): void {
		if (!canvas || width === 0 || height === 0) return;
		const context = canvas.getContext('2d');
		if (!context) return;
		context.setTransform(dpr, 0, 0, dpr, 0, 0);
		const focus = playerCenter(game.state);
		const now = performance.now();
		const target = zoomFor(totalRadius(game.state));
		if (game.status === 'ready' || game.reducedMotion) motion.reset();
		motion.track(game.state, target, now - drawnAt);
		drawnAt = now;
		const zoom = motion.zoom;
		const camera = cameraFor(focus.x, focus.y, width, height, zoom);
		const shaking = game.shakeMs > 0 && !game.reducedMotion;
		const amplitude = shaking ? (game.shakeMs / 220) * 5 : 0;
		drawArena(context, game.state, {
			width,
			height,
			cameraX: camera.x,
			cameraY: camera.y,
			zoom,
			timeMs: game.timeMs,
			reducedMotion: game.reducedMotion,
			effects: game.effects,
			shakeX: shaking ? Math.sin(game.timeMs / 17) * amplitude : 0,
			shakeY: shaking ? Math.cos(game.timeMs / 23) * amplitude : 0,
			look: avatar().shown,
			motion: game.reducedMotion ? undefined : motion,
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
			if (hud) {
				const style = getComputedStyle(hud);
				inset = {
					top: parseFloat(style.paddingTop) || 0,
					right: parseFloat(style.paddingRight) || 0
				};
			}
			draw();
		});
		observer.observe(canvas);
		void loadBrandSprites().then(draw);
		const stopHidden = onAppHidden(() => game.pause());
		return () => {
			loop.pause();
			observer.disconnect();
			stopHidden();
		};
	});

	// A shared world keeps running for the mates while this player is paused or out
	$effect(() => {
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
		if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
			if (!event.repeat) game.dash();
			return;
		}
		if (event.code === 'Space' || event.code === 'KeyE') {
			// A focused button keeps its own Space and Enter
			if (target?.closest('button, a')) return;
			event.preventDefault();
			if (event.repeat) return;
			if (event.code === 'Space') game.split();
			else game.feed();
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
		stickPointerId = null;
		stick = { active: false, originX: 0, originY: 0, dx: 0, dy: 0 };
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} onblur={onBlur} />

<div class="relative h-full w-full overflow-hidden">
	<canvas
		bind:this={canvas}
		class="block h-full w-full touch-none"
		aria-label={m.popthebubble_playfield_label()}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
		oncontextmenu={(event) => event.preventDefault()}
	></canvas>

	<!-- Only measured: the space the top bar and the readout take -->
	<div
		bind:this={hud}
		class="pointer-events-none invisible absolute inset-0 pt-[calc(var(--hud-top)+0.25rem)] pr-[calc(0.5rem+env(safe-area-inset-right))]"
		aria-hidden="true"
	></div>

	{#if game.status === 'playing'}
		<!-- A quiet hint where the thumb would rest, until the stick is placed -->
		{#if !stick.active}
			<div
				class="pointer-events-none absolute bottom-28 left-8 size-24 rounded-full border-3 border-dashed border-ink/20"
				aria-hidden="true"
			></div>
		{:else}
			<div
				class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper/60 bg-paper/15 backdrop-blur-[1px]"
				style:left="{stick.originX}px"
				style:top="{stick.originY}px"
				style:width="{STICK_RADIUS * 2}px"
				style:height="{STICK_RADIUS * 2}px"
				aria-hidden="true"
			></div>
			<div
				class="pointer-events-none absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-ink bg-flag-blue/85 shadow-[2px_2px_0_var(--color-ink)]"
				style:left="{stick.originX + stick.dx}px"
				style:top="{stick.originY + stick.dy}px"
				aria-hidden="true"
			></div>
		{/if}
	{/if}
</div>
