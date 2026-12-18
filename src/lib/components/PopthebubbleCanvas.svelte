<!--
	Pop the Bubble's playfield: a high-DPI canvas driven by the fixed-step loop, with a joystick to
	steer (drag it with a thumb or the mouse) and WASD or arrows as the keyboard way. Space or the
	page's boost bar darts forward at the cost of some area. The world is a circuit board and never
	mirrors in right-to-left languages.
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

	/** How far the knob can travel from the center */
	const STICK_RADIUS = 34;

	let stickBase: HTMLDivElement | undefined = $state();
	let stick = $state({ active: false, dx: 0, dy: 0 });
	const keys = new Set<string>();

	function stickCenter(): { x: number; y: number } {
		if (!stickBase) return { x: 0, y: 0 };
		const rect = stickBase.getBoundingClientRect();
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
	}

	function setStick(clientX: number, clientY: number): void {
		const center = stickCenter();
		let dx = clientX - center.x;
		let dy = clientY - center.y;
		const length = Math.hypot(dx, dy);
		if (length > STICK_RADIUS) {
			dx = (dx / length) * STICK_RADIUS;
			dy = (dy / length) * STICK_RADIUS;
		}
		stick = { active: true, dx, dy };
	}

	function onStickDown(event: PointerEvent): void {
		event.preventDefault();
		try {
			stickBase!.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic pointers have no capture target
		}
		setStick(event.clientX, event.clientY);
	}

	function onStickMove(event: PointerEvent): void {
		if (!stick.active) return;
		setStick(event.clientX, event.clientY);
	}

	function onStickUp(): void {
		stick = { active: false, dx: 0, dy: 0 };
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
		onStickUp();
	}
</script>

<svelte:window onkeydown={onKeyDown} onkeyup={onKeyUp} onblur={onBlur} />

<div class="relative h-full w-full overflow-hidden">
	<canvas
		bind:this={canvas}
		class="block h-full w-full touch-none"
		aria-label={m.popthebubble_playfield_label()}
		oncontextmenu={(event) => event.preventDefault()}
	></canvas>

	{#if game.status === 'playing'}
		<div
			bind:this={stickBase}
			class="absolute bottom-28 left-4 z-20 grid size-28 touch-none place-items-center rounded-full border-3 border-ink/35 bg-paper/25 shadow-[inset_0_0_18px_rgba(17,17,17,0.08)] backdrop-blur-[1px] select-none"
			role="group"
			aria-label={m.popthebubble_joystick()}
			onpointerdown={onStickDown}
			onpointermove={onStickMove}
			onpointerup={onStickUp}
			onpointercancel={onStickUp}
		>
			<span class="absolute h-0.5 w-14 rounded bg-ink/10" aria-hidden="true"></span>
			<span class="absolute h-14 w-0.5 rounded bg-ink/10" aria-hidden="true"></span>
			<div
				class="pointer-events-none size-12 rounded-full border-3 border-ink bg-flag-blue/85 shadow-[2px_2px_0_var(--color-ink)]"
				style:transform="translate({stick.dx}px, {stick.dy}px)"
			></div>
		</div>
	{/if}
</div>
