<!--
	Effects layer of the Black Sea Fleet Hunt board: a canvas laid over the grid that draws the
	particle world from $lib/game/fleethunt/fx: water ripples, shell arcs and trails, splashes, fire,
	smoke, sonar rings and the sinking ships. It also shakes the board it sits on. The parent owns
	the world and fills it; this component only steps and draws it while something moves, and not
	at all when the player prefers reduced motion. Cells still burning are passed in as `burning`.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { createRestingLoop } from '#lib/game/loop.js';
	import { FxWorld, type Particle } from '#lib/game/fleethunt/fx.js';
	import { COLUMNS, ROWS } from '#lib/game/fleethunt/fleet.js';

	let {
		world,
		burning,
		shakeTarget
	}: {
		world: FxWorld;
		burning: readonly number[];
		shakeTarget?: HTMLElement;
	} = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let burningNow: readonly number[] = [];
	$effect(() => {
		burningNow = burning;
	});

	const PARTICLE_COLORS: Record<Particle['kind'], string> = {
		drop: '255,255,255',
		fire: '255,150,40',
		smoke: '60,60,66',
		bubble: '210,240,255',
		spark: '255,230,120',
		debris: '30,30,30',
		trail: '230,230,230'
	};

	onMount(() => {
		const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (reduced || !canvas) return;
		const context = canvas.getContext('2d');
		if (!context) return;
		const target = canvas;
		let last = 0;
		let visible = true;

		function resize() {
			const ratio = Math.min(window.devicePixelRatio || 1, 2);
			target.width = Math.max(1, Math.round(target.clientWidth * ratio));
			target.height = Math.max(1, Math.round(target.clientHeight * ratio));
		}
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(target);

		function draw(ctx: CanvasRenderingContext2D) {
			const unit = target.width / COLUMNS;
			ctx.clearRect(0, 0, target.width, target.height);
			ctx.save();
			ctx.scale(unit, target.height / ROWS);

			for (const ring of world.rings) {
				const fade = ring.life / ring.max;
				const rgb =
					ring.kind === 'sonar'
						? '125,255,200'
						: ring.kind === 'shock'
							? '255,220,120'
							: '255,255,255';
				ctx.strokeStyle = `rgba(${rgb},${fade * (ring.kind === 'shock' ? 0.85 : 0.55)})`;
				ctx.lineWidth = ring.kind === 'shock' ? 0.14 : 0.05;
				ctx.beginPath();
				ctx.ellipse(ring.x, ring.y, ring.radius, ring.radius * 0.8, 0, 0, Math.PI * 2);
				ctx.stroke();
				if (ring.kind === 'sonar') {
					ctx.strokeStyle = `rgba(${rgb},${fade * 0.28})`;
					ctx.lineWidth = 0.16;
					ctx.stroke();
				}
			}

			for (const sinker of world.sinkers) {
				const fade = Math.max(0, sinker.life / sinker.max);
				ctx.save();
				ctx.translate(sinker.x, sinker.y);
				ctx.rotate(sinker.angle);
				ctx.globalAlpha = Math.min(1, fade * 1.6);
				// Foam where the hull went under
				ctx.strokeStyle = `rgba(210,240,255,${fade * 0.5})`;
				ctx.lineWidth = 0.08;
				ctx.beginPath();
				ctx.ellipse(0, 0, sinker.width / 2 + 0.5, sinker.height / 2 + 0.5, 0, 0, Math.PI * 2);
				ctx.stroke();
				ctx.fillStyle = '#2b3a46';
				ctx.strokeStyle = '#111111';
				ctx.lineWidth = 0.06;
				ctx.beginPath();
				ctx.roundRect(
					-sinker.width / 2,
					-sinker.height / 2,
					sinker.width,
					sinker.height,
					Math.min(sinker.width, sinker.height) / 2.4
				);
				ctx.fill();
				ctx.stroke();
				// A last red glow along the deck
				ctx.fillStyle = `rgba(229,72,77,${fade * 0.55})`;
				ctx.fillRect(-sinker.width / 2 + 0.12, -0.06, sinker.width - 0.24, 0.12);
				ctx.restore();
			}

			for (const particle of world.particles) {
				const fade = Math.max(0, particle.life / particle.max);
				const alpha =
					particle.kind === 'smoke' ? fade * 0.5 : particle.kind === 'bubble' ? fade * 0.8 : fade;
				const glow =
					particle.kind === 'fire' || particle.kind === 'spark' || particle.kind === 'trail';
				ctx.globalCompositeOperation = glow ? 'lighter' : 'source-over';
				ctx.fillStyle = `rgba(${PARTICLE_COLORS[particle.kind]},${alpha})`;
				if (particle.kind === 'drop') {
					// Droplets stretch along the way they were thrown
					ctx.save();
					ctx.translate(particle.x, particle.y);
					ctx.rotate(Math.atan2(particle.vy, particle.vx));
					ctx.beginPath();
					ctx.ellipse(0, 0, particle.size * 2.2, particle.size * 0.7, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
					continue;
				}
				ctx.beginPath();
				ctx.arc(
					particle.x,
					particle.y,
					particle.size * (particle.kind === 'fire' ? fade + 0.4 : 1),
					0,
					Math.PI * 2
				);
				ctx.fill();
			}
			ctx.globalCompositeOperation = 'source-over';

			for (const shell of world.shells) {
				if (shell.wait > 0) continue;
				const t = Math.min(1, shell.elapsed / shell.flight);
				const { x, y } = FxWorld.shellPosition(shell, t);
				const ahead = FxWorld.shellPosition(shell, Math.min(1, t + 0.04));
				const angle = Math.atan2(ahead.y - y, ahead.x - x);
				ctx.save();
				ctx.translate(x, y);
				ctx.rotate(angle);
				ctx.strokeStyle = '#111111';
				ctx.lineWidth = 0.04;
				if (shell.kind === 'charge') {
					ctx.fillStyle = '#111111';
					ctx.beginPath();
					ctx.arc(0, 0, 0.16, 0, Math.PI * 2);
					ctx.fill();
					ctx.stroke();
				} else if (shell.kind === 'drone') {
					ctx.fillStyle = '#f4f0e6';
					ctx.beginPath();
					ctx.roundRect(-0.18, -0.1, 0.36, 0.2, 0.08);
					ctx.fill();
					ctx.stroke();
					ctx.fillStyle = '#111111';
					ctx.beginPath();
					ctx.arc(0, 0, 0.04, 0, Math.PI * 2);
					ctx.fill();
				} else {
					ctx.fillStyle = '#c0392b';
					ctx.beginPath();
					ctx.moveTo(0.24, 0);
					ctx.lineTo(-0.12, -0.08);
					ctx.lineTo(-0.05, 0);
					ctx.lineTo(-0.12, 0.08);
					ctx.closePath();
					ctx.fill();
					ctx.stroke();
					ctx.fillStyle = 'rgba(245,200,58,0.85)';
					ctx.beginPath();
					ctx.arc(-0.17, 0, 0.05, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.restore();
			}
			ctx.restore();
		}

		const loop = createRestingLoop(
			(now) => {
				const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
				last = now;
				if (!visible || document.visibilityState === 'hidden') return;
				world.ambient(dt);
				for (const cell of burningNow) world.burn(cell, dt);
				world.step(dt);
				if (shakeTarget) {
					const offset = world.shakeOffset();
					const size = target.clientWidth / COLUMNS;
					shakeTarget.style.transform =
						world.shake > 0 ? `translate(${offset.x * size}px, ${offset.y * size}px)` : '';
				}
				draw(context!);
			},
			() => visible && document.visibilityState !== 'hidden'
		);

		const intersect = new IntersectionObserver((entries) => {
			visible = entries.some((entry) => entry.isIntersecting);
			if (visible) {
				last = 0;
				loop.wake();
			} else {
				loop.stop();
			}
		});
		intersect.observe(target);

		const onVisibility = () => {
			if (document.visibilityState === 'hidden') {
				loop.stop();
			} else if (visible) {
				last = 0;
				loop.wake();
			}
		};
		document.addEventListener('visibilitychange', onVisibility);

		if (visible && document.visibilityState !== 'hidden') loop.wake();

		return () => {
			loop.stop();
			observer.disconnect();
			intersect.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			if (shakeTarget) shakeTarget.style.transform = '';
		};
	});
</script>

<canvas bind:this={canvas} class="pointer-events-none absolute inset-0 size-full" aria-hidden="true"
></canvas>
