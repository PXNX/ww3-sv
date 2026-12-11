<!--
	One Run Comrade thing (an obstacle, a pickup, the drone or the runner) as a small static picture
	for the how-to-play legend and the HUD. It uses the same drawing code as the playfield, so the
	legend always matches. The canvas is 48 x 48 logical units and scaled to whatever CSS size the
	caller gives it, at the device pixel ratio.
-->
<script lang="ts" module>
	export type RunComradeIconKind =
		'ditch' | 'arm' | 'mine' | 'helmet' | 'rice' | 'coin' | 'drone' | 'sunflower' | 'runner';
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import {
		IDLE_POSE,
		drawCoin,
		drawDitch,
		drawDrone,
		drawHelmet,
		drawMine,
		drawRiceBowl,
		drawRunner,
		drawSunflower,
		drawTractorArm
	} from '#lib/game/runcomrade/art.js';

	let {
		kind,
		class: className = 'size-12',
		glow = false
	}: { kind: RunComradeIconKind; class?: string; glow?: boolean } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	onMount(() => {
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		const ratio = window.devicePixelRatio || 1;
		canvas.width = 48 * ratio;
		canvas.height = 48 * ratio;
		context.scale(ratio, ratio);
		if (glow) {
			const cool = kind === 'rice';
			const halo = context.createRadialGradient(24, 24, 2, 24, 24, 24);
			halo.addColorStop(0, cool ? 'rgba(143, 208, 255, 0.42)' : 'rgba(245, 200, 58, 0.4)');
			halo.addColorStop(0.6, cool ? 'rgba(143, 208, 255, 0.14)' : 'rgba(245, 200, 58, 0.14)');
			halo.addColorStop(1, cool ? 'rgba(143, 208, 255, 0)' : 'rgba(245, 200, 58, 0)');
			context.fillStyle = halo;
			context.fillRect(0, 0, 48, 48);
		}
		switch (kind) {
			case 'ditch':
				drawDitch(context, 24, 30, 0.42, 0.6);
				break;
			case 'arm':
				drawTractorArm(context, 22, 44, 0.42, 1.2);
				break;
			case 'mine':
				drawMine(context, 20, 40, 0.8, true);
				break;
			case 'helmet':
				drawHelmet(context, 24, 38, 1.05, glow ? 1 : 0.4);
				break;
			case 'rice':
				drawRiceBowl(context, 24, 42, 0.95, 0.8);
				break;
			case 'coin':
				drawCoin(context, 24, 34, 1.15, 0.6);
				break;
			case 'drone':
				drawDrone(context, 24, 22, 0.45, 0.2);
				break;
			case 'sunflower':
				drawSunflower(context, 24, 46, 0.9, 30, 0.25, 0.35);
				break;
			case 'runner':
				drawRunner(context, 24, 47, 0.48, { ...IDLE_POSE, stride: 1.1, speed: 0 });
				break;
		}
	});
</script>

<canvas bind:this={canvas} class={className} aria-hidden="true" role="presentation"></canvas>
