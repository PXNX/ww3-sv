<!--
	The radio behind the checkpoint: a battered receiver with a dial that follows the shift and a
	live voice print. The waveform's volume follows the campaign's destabilisation and spikes on
	every wrong call, so the radio visibly gets louder as Europe stops believing itself. Drawn on
	a device-pixel-ratio canvas; reduced motion gets one static frame.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { createRestingLoop } from '#lib/game/loop.js';
	import { voiceBar } from '#lib/game/bordershift/visuals.js';
	import type { BorderShiftGame } from '#lib/stores/bordershiftGame.svelte.js';

	let { game, reducedMotion = false }: { game: BorderShiftGame; reducedMotion?: boolean } =
		$props();

	let canvas: HTMLCanvasElement | undefined = $state();

	onMount(() => {
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const element = canvas;
		let phase = 0.7;
		let last = 0;
		let spike = 0;
		let seenShake = game.shakeCount;
		let visible = true;

		const draw = () => {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			const width = Math.max(1, Math.round(element.clientWidth * ratio));
			const height = Math.max(1, Math.round(element.clientHeight * ratio));
			if (element.width !== width || element.height !== height) {
				element.width = width;
				element.height = height;
			}
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			const w = width / ratio;
			const h = height / ratio;
			ctx.clearRect(0, 0, w, h);

			ctx.fillStyle = 'rgba(245,200,58,0.16)';
			ctx.fillRect(0, h / 2 - 0.5, w, 1);

			const amplitude = Math.min(1, 0.16 + game.destabilisation * 0.7 + spike * 0.45);
			const gap = 5;
			const barWidth = 2.5;
			const count = Math.max(1, Math.floor(w / gap));
			for (let index = 0; index < count; index++) {
				const level = voiceBar(index, phase, amplitude);
				const bar = Math.max(1.5, level * (h - 6));
				const x = index * gap + (gap - barWidth) / 2;
				ctx.fillStyle =
					level > 0.62
						? `rgba(229,72,77,${0.5 + level * 0.5})`
						: `rgba(245,200,58,${0.3 + level * 0.65})`;
				ctx.fillRect(x, h / 2 - bar / 2, barWidth, bar);
			}
		};

		if (reducedMotion) {
			draw();
			return;
		}

		const loop = createRestingLoop(
			(now) => {
				const dt = Math.min(0.06, last ? (now - last) / 1000 : 0);
				last = now;
				phase += dt;
				if (game.shakeCount !== seenShake) {
					seenShake = game.shakeCount;
					spike = 1;
				}
				spike *= Math.exp(-2.2 * dt);
				draw();
			},
			() => visible && document.visibilityState !== 'hidden'
		);

		function wake() {
			if (loop.resting) last = 0;
			loop.wake();
		}

		const observer = new IntersectionObserver(([entry]) => {
			visible = entry?.isIntersecting ?? true;
			if (visible) wake();
			else loop.stop();
		});
		observer.observe(element);

		const onVisibility = () => {
			if (document.visibilityState === 'hidden') loop.stop();
			else if (visible) wake();
		};
		document.addEventListener('visibilitychange', onVisibility);
		wake();

		return () => {
			loop.stop();
			observer.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
		};
	});
</script>

<div
	class="flex items-center gap-2 rounded-md border-3 border-ink bg-[#232c34] px-2 py-1.5"
	class:calm={reducedMotion}
	aria-hidden="true"
>
	<div class="relative h-9 w-14 shrink-0 rounded-sm border-2 border-ink bg-[#3c4a3f]">
		<!-- Speaker grille -->
		<div class="absolute inset-y-1 left-1 grid w-5 grid-cols-3 gap-0.5">
			{#each Array.from({ length: 12 }, (_, index) => index) as dot (dot)}
				<span class="h-0.5 rounded-full bg-ink/50"></span>
			{/each}
		</div>
		<!-- Dial, needle on the current shift -->
		<div class="absolute top-1 right-1 h-2.5 w-6 rounded-sm border border-ink bg-[#e8dfc4]">
			<div
				class="absolute inset-y-0 w-0.5 bg-tie-red"
				style:left="{Math.min(86, 10 + game.wave * 14)}%"
			></div>
		</div>
		<!-- Tuning knob and transmit light -->
		<span class="absolute right-1.5 bottom-1 size-2 rounded-full border border-ink bg-[#8b6b3a]"
		></span>
		<span class="bs-led absolute right-2 bottom-2 size-1 rounded-full bg-tie-red"></span>
		<span class="absolute bottom-1 left-1 h-3 w-0.5 bg-ink/60"></span>
	</div>
	<canvas bind:this={canvas} class="h-8 min-w-0 flex-1"></canvas>
</div>

<style>
	.bs-led {
		animation: bs-led 1.1s steps(2, jump-none) infinite;
	}

	@keyframes bs-led {
		50% {
			opacity: 0.15;
		}
	}

	.calm .bs-led {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.bs-led {
			animation: none;
		}
	}
</style>
