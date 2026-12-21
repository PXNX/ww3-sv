<!--
	A contender's head on a ladder card, drawn by the same code as the boxer in the ring.
-->
<script lang="ts">
	import type { BoxerLook } from '#lib/game/boxfight/ladder.js';
	import { drawPortrait } from '#lib/game/boxfight/render.js';

	let { look, size = 64 }: { look: BoxerLook; size?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		canvas.width = size * 2;
		canvas.height = size * 2;
		context.setTransform(2, 0, 0, 2, 0, 0);
		drawPortrait(context, look, size);
	});
</script>

<canvas bind:this={canvas} style:width="{size}px" style:height="{size}px" aria-hidden="true"
></canvas>
