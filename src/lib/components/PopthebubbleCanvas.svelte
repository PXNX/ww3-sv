<!--
	Pop the Bubble's playfield: a high-DPI canvas driven by the fixed-step loop. Steering follows
	the mouse, a dragging finger or WASD; Space (or the page's boost button) darts forward at the
	cost of some area. The world is a circuit board and never mirrors in right-to-left languages.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { cameraFor, drawArena, zoomFor } from '#lib/game/popthebubble/render.js';
	import type { PopthebubbleGame } from '#lib/stores/popthebubbleGame.svelte.js';

	let { game }: { game: PopthebubbleGame } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let width = $state(0);
	let height = $state(0);
	let dpr = 1;

	const keys = new Set<string>();
	let mouse = { x: 0, y: 0, active: false };
	let touch: { x: number; y: number } | null = null;
	let pointerKind: 'mouse' | 'touch' | null = null;

	/** Steering for this frame: keyboard first, then the pointer. */
	function beforeStep(): void {
		const player = game.state.player;
		const zoom = zoomFor(player.radius);
		const camera = cameraFor(player.x, player.y, width, height, zoom);
		const screenX = (player.x - camera.x) * zoom + width / 2;
		const screenY = (player.y - camera.y) * zoom + height / 2;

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
		} else {
			const point = touch ?? (mouse.active ? mouse : null);
			if (point) {
				dx = point.x - screenX;
				dy = point.y - screenY;
				const length = Math.hypot(dx, dy);
				if (length > 8) {
					dx /= length;
					dy /= length;
				} else {
					dx = 0;
					dy = 0;
				}
			}
		}
		game.setDirection(dx, dy);
	}

	function draw(): void {
		if (!canvas || width === 0 || height === 0) return;
		const context = canvas.getContext('2d');
		if (!context) return;
		context.setTransform(dpr, 0, 0, dpr, 0, 0);
		const player = game.state.player;
		const zoom = zoomFor(player.radius);
		const camera = cameraFor(player.x, player.y, width, height, zoom);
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
			shakeY: shaking ? Math.cos(game.timeMs / 23) * amplitude : 0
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
		if (game.status === 'playing') loop.start();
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
		if (event.code === 'Space') {
			event.preventDefault();
			game.setBoost(true);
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
		if (event.code === 'Space') game.setBoost(false);
	}

	function onBlur(): void {
		keys.clear();
		game.setBoost(false);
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
			// Synthetic pointers have no capture target
		}
		if (pointerKind === 'touch') touch = point;
		else mouse = { ...point, active: true };
	}

	function onPointerMove(event: PointerEvent): void {
		const point = localPoint(event);
		if (event.pointerType === 'touch') {
			pointerKind = 'touch';
			if (touch) touch = point;
		} else {
			pointerKind = 'mouse';
			mouse = { ...point, active: true };
		}
	}

	function onPointerUp(event: PointerEvent): void {
		if (event.pointerType === 'touch') touch = null;
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} onblur={onBlur} />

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
