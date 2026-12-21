<!--
	The boxfight ring on a canvas, and the player's keyboard controls. One fixed tick per loop
	step drives the fight; the canvas redraws every frame. Mouse and touch controls are the
	buttons on the page, which call the same store methods.
-->
<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { FightStage, type StageOptions } from '#lib/game/boxfight/render.js';
	import { createFixedLoop, onAppHidden, prefersReducedMotion } from '#lib/game/loop.js';
	import { TICK_MS } from '#lib/game/boxfight/fight.js';
	import type { BoxerLook } from '#lib/game/boxfight/ladder.js';
	import type { MoveId } from '#lib/game/boxfight/moves.js';
	import type { BoxfightGame } from '#lib/stores/boxfightGame.svelte.js';

	let {
		game,
		names,
		looks,
		bottomInset
	}: {
		game: BoxfightGame;
		names: [string, string];
		looks: [BoxerLook, BoxerLook];
		/** Height the controls cover at the bottom of the ring */
		bottomInset: number;
	} = $props();

	const stage = new FightStage();
	const words: StageOptions['words'] = {
		counter: m.boxfight_fx_counter(),
		parry: m.boxfight_fx_parry(),
		slip: m.boxfight_fx_slip(),
		guardBreak: m.boxfight_fx_guard_break(),
		rise: m.boxfight_fx_rise(),
		fight: m.boxfight_fx_fight(),
		round: (number) => m.boxfight_round({ number }),
		combo: (count) => m.boxfight_combo({ count })
	};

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

	let bout = -1;

	const loop = createFixedLoop({
		stepMs: TICK_MS,
		update: () => game.update(),
		render: () => {
			if (!canvas || width === 0 || height === 0) return;
			const context = canvas.getContext('2d');
			if (!context) return;
			const options: StageOptions = {
				width,
				height,
				time: performance.now(),
				reducedMotion,
				names,
				looks,
				words,
				bottomInset
			};
			// A new bout is a new state object at the first bell: the old sparks go with the old one
			if (game.bouts !== bout) {
				bout = game.bouts;
				stage.reset();
			}
			stage.react(game.takeFx(), game.fight, options);
			stage.draw(context, game.fight, options);
		}
	});

	onMount(() => {
		const observer = new ResizeObserver(([entry]) => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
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
		const stopHidden = onAppHidden(() => {
			if (!game.showResult) game.setPaused(true);
		});
		return () => {
			stopHidden();
			observer.disconnect();
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			window.removeEventListener('blur', onBlur);
		};
	});

	$effect(() => {
		if (game.paused) loop.pause();
		else loop.start();
	});

	onDestroy(() => loop.pause());
</script>

<canvas
	bind:this={canvas}
	class="block h-full w-full touch-none bg-ink"
	aria-label={m.boxfight_canvas_label({ left: names[0], right: names[1] })}
></canvas>
