<!--
	The boxfight ring on a canvas, and the player's keyboard controls. One fixed tick per loop
	step drives the fight; the canvas redraws every frame. Mouse and touch controls are the
	buttons on the page, which call the same store methods.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { drawFight } from '#lib/game/boxfight/render.js';
	import { prefersReducedMotion, createFixedLoop } from '#lib/game/loop.js';
	import { TICK_MS } from '#lib/game/boxfight/fight.js';
	import type { MoveId } from '#lib/game/boxfight/moves.js';
	import type { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';

	let { game, names }: { game: BoxfightGame; names: [string, string] } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let width = $state(0);
	let height = $state(0);
	const reducedMotion = prefersReducedMotion();

	/** Keys the page maps to controls; everything else passes through */
	const HELD: Record<string, 'left' | 'right' | 'block'> = {
		ArrowLeft: 'left',
		KeyA: 'left',
		ArrowRight: 'right',
		KeyD: 'right',
		ArrowDown: 'block',
		KeyS: 'block',
		ShiftLeft: 'block',
		ShiftRight: 'block'
	};
	const MOVES: Record<string, MoveId> = {
		KeyJ: 'jab',
		KeyZ: 'jab',
		Digit1: 'jab',
		KeyK: 'hook',
		KeyX: 'hook',
		Digit2: 'hook',
		KeyL: 'grapple',
		KeyC: 'grapple',
		Digit3: 'grapple',
		KeyU: 'super',
		KeyV: 'super',
		Digit4: 'super'
	};

	function onKeyDown(event: KeyboardEvent): void {
		const target = event.target as HTMLElement | null;
		if (target?.closest('input, textarea, select, [contenteditable]')) return;
		if (event.code === 'Space') {
			event.preventDefault();
			if (!event.repeat) game.pressDodge();
			return;
		}
		const held = HELD[event.code];
		if (held) {
			event.preventDefault();
			game.setHeld(held, true);
			return;
		}
		const move = MOVES[event.code];
		if (move) {
			event.preventDefault();
			if (!event.repeat) game.pressMove(move);
		}
	}

	function onKeyUp(event: KeyboardEvent): void {
		const held = HELD[event.code];
		if (held) game.setHeld(held, false);
	}

	function onBlur(): void {
		for (const control of ['left', 'right', 'block'] as const) game.setHeld(control, false);
	}

	const loop = createFixedLoop({
		stepMs: TICK_MS,
		update: () => game.update(),
		render: () => {
			if (!canvas || width === 0 || height === 0) return;
			const context = canvas.getContext('2d');
			if (!context) return;
			drawFight(context, game.fight, {
				width,
				height,
				time: performance.now(),
				reducedMotion,
				names
			});
		}
	});

	onMount(() => {
		const observer = new ResizeObserver(([entry]) => {
			const dpr = Math.min(3, window.devicePixelRatio || 1);
			width = Math.round(entry.contentRect.width);
			height = Math.round(entry.contentRect.height);
			if (!canvas) return;
			canvas.width = Math.round(width * dpr);
			canvas.height = Math.round(height * dpr);
			canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
		});
		if (canvas) observer.observe(canvas);
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('keyup', onKeyUp);
		window.addEventListener('blur', onBlur);
		return () => {
			observer.disconnect();
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('blur', onBlur);
		};
	});

	$effect(() => {
		if (game.paused || game.showResult) loop.pause();
		else loop.start();
	});

	onDestroy(() => loop.pause());
</script>

<canvas
	bind:this={canvas}
	class="h-full w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink bg-paper shadow-[4px_4px_0_var(--color-ink)]"
	aria-label={m.boxfight_canvas_label({ left: names[0], right: names[1] })}
></canvas>
