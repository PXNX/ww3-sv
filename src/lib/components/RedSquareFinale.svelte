<!--
	The finale of the result sheet: the square is empty, the tribune salutes and the firework is
	magnificent. A still illustration of the wall and the tribune sits under a canvas that fires
	the salvo - one rAF loop, capped at two device pixels per CSS pixel, sparks capped and the
	loop cleaned up when the sheet closes or the component is destroyed. Under reduced motion the
	whole salvo is drawn as a single still frame instead of animating.
-->
<script lang="ts">
	import { fireworkShells, STARS, type FireworkShell } from '#lib/game/redsquare/scene.js';

	let {
		active = false,
		reducedMotion = false,
		hits = 0
	}: { active?: boolean; reducedMotion?: boolean; hits?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	const merlons = Array.from({ length: 25 }, (_, index) => index * 8);

	interface Spark {
		x: number;
		y: number;
		vx: number;
		vy: number;
		life: number;
		max: number;
		color: string;
		size: number;
	}

	function palette(): string[] {
		const styles = getComputedStyle(document.documentElement);
		const read = (name: string, fallback: string) =>
			styles.getPropertyValue(name).trim() || fallback;
		return [
			read('--color-explosion-yellow', '#f5c83a'),
			read('--color-tie-red', '#e5484d'),
			read('--color-flag-blue', '#4fa8d8'),
			read('--color-skin', '#f6c9a0'),
			read('--color-khaki', '#7c8c5c'),
			read('--color-mustard', '#ddb93c')
		];
	}

	$effect(() => {
		if (!active || !canvas) return;
		const el = canvas;
		const context = el.getContext('2d');
		if (!context) return;
		const ctx = context;
		const colors = palette();
		const shells = fireworkShells(10 + Math.min(6, Math.floor(hits / 2)));
		let raf = 0;
		let sparks: Spark[] = [];
		let last = performance.now();
		let nextBurst = 0;
		let shellIndex = 0;
		let stopped = false;
		let observer: ResizeObserver | undefined;
		const started = performance.now();

		function sizeOf() {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			const width = Math.max(1, Math.round(el.clientWidth * ratio));
			const height = Math.max(1, Math.round(el.clientHeight * ratio));
			if (el.width !== width || el.height !== height) {
				el.width = width;
				el.height = height;
			}
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			return { width: el.clientWidth, height: el.clientHeight };
		}

		function burst(x: number, y: number, shell: FireworkShell, color: string) {
			const rays = shell.kind === 'ring' ? 26 : shell.rays;
			for (let ray = 0; ray < rays; ray++) {
				const angle = (ray / rays) * Math.PI * 2 + Math.random() * 0.12;
				const speed =
					shell.kind === 'ring'
						? 74
						: shell.kind === 'willow'
							? 26 + Math.random() * 36
							: 55 + Math.random() * 85;
				const life = shell.kind === 'willow' ? 1.9 + Math.random() * 0.8 : 1 + Math.random() * 0.8;
				sparks.push({
					x,
					y,
					vx: Math.cos(angle) * speed,
					vy: Math.sin(angle) * speed,
					life,
					max: life,
					color,
					size: 1.1 + Math.random() * 1.5
				});
			}
			if (sparks.length > 520) sparks.splice(0, sparks.length - 520);
		}

		function drawStill() {
			const { width, height } = sizeOf();
			ctx.clearRect(0, 0, width, height);
			shells.forEach((shell, index) => {
				const x = (shell.x / 100) * width;
				const y = (shell.y / 100) * height;
				const color = colors[index % colors.length];
				ctx.strokeStyle = color;
				ctx.lineWidth = 1.8;
				ctx.globalAlpha = 0.9;
				for (let ray = 0; ray < shell.rays; ray++) {
					const angle = (ray / shell.rays) * Math.PI * 2;
					ctx.beginPath();
					ctx.moveTo(x + Math.cos(angle) * 3, y + Math.sin(angle) * 3);
					ctx.lineTo(
						x + Math.cos(angle) * shell.size * 2.1,
						y + Math.sin(angle) * shell.size * 2.1
					);
					ctx.stroke();
				}
				ctx.fillStyle = color;
				ctx.globalAlpha = 0.55;
				ctx.beginPath();
				ctx.arc(x, y, 2.2, 0, Math.PI * 2);
				ctx.fill();
			});
			ctx.globalAlpha = 1;
		}

		function observeStill() {
			observer?.disconnect();
			observer = new ResizeObserver(() => drawStill());
			observer.observe(el);
		}

		const CELEBRATION_MS = 5200;

		function stopAsStill() {
			if (stopped) return;
			stopped = true;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			drawStill();
			observeStill();
		}

		function frame(now: number) {
			raf = 0;
			if (stopped) return;
			const celebrating = now - started < CELEBRATION_MS;
			if (!celebrating && sparks.length === 0) {
				stopAsStill();
				return;
			}
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const { width, height } = sizeOf();

			// Fade the previous frame instead of clearing it, so sparks leave short trails
			ctx.globalCompositeOperation = 'destination-out';
			ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
			ctx.fillRect(0, 0, width, height);
			ctx.globalCompositeOperation = 'lighter';

			if (celebrating && now >= nextBurst) {
				const shell = shells[shellIndex % shells.length];
				burst(
					(shell.x / 100) * width,
					(shell.y / 100) * height,
					shell,
					colors[shellIndex % colors.length]
				);
				shellIndex += 1;
				nextBurst = now + 480 + Math.random() * 280;
			}

			sparks = sparks.filter((spark) => {
				spark.life -= dt;
				spark.vy += 46 * dt;
				spark.vx *= Math.exp(-0.55 * dt);
				spark.vy *= Math.exp(-0.3 * dt);
				spark.x += spark.vx * dt;
				spark.y += spark.vy * dt;
				if (spark.life <= 0) return false;
				const alpha = Math.max(0, spark.life / spark.max);
				ctx.globalAlpha = alpha;
				ctx.fillStyle = spark.color;
				ctx.beginPath();
				ctx.arc(spark.x, spark.y, spark.size * (0.5 + alpha), 0, Math.PI * 2);
				ctx.fill();
				return true;
			});

			ctx.globalAlpha = 1;
			ctx.globalCompositeOperation = 'source-over';
			if (!stopped) raf = requestAnimationFrame(frame);
		}

		if (reducedMotion) {
			drawStill();
			// The sheet slides in after the effect ran, so a still salvo also redraws on resize
			observeStill();
			return () => observer?.disconnect();
		}
		raf = requestAnimationFrame(frame);
		return () => {
			stopped = true;
			if (raf) cancelAnimationFrame(raf);
			observer?.disconnect();
		};
	});
</script>

<div
	class="finale relative h-36 w-full overflow-hidden rounded-[10px_6px_12px_8px] border-3 border-ink bg-stage sm:h-44"
	aria-hidden="true"
>
	<svg
		class="absolute inset-0 size-full"
		viewBox="0 0 200 80"
		preserveAspectRatio="xMidYMax slice"
		focusable="false"
	>
		<defs>
			<linearGradient id="rs-finale-sky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#101a30" />
				<stop offset="0.65" stop-color="#26314f" />
				<stop offset="1" stop-color="#6a4a4e" />
			</linearGradient>
			<radialGradient id="rs-finale-glow" cx="0.6" cy="0.7" r="0.5">
				<stop offset="0" stop-color="#f5c83a" stop-opacity="0.24" />
				<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
			</radialGradient>
		</defs>

		<rect width="200" height="80" fill="url(#rs-finale-sky)" />
		<rect width="200" height="80" fill="url(#rs-finale-glow)" />

		{#each STARS.slice(0, 16) as star, index (index)}
			<circle cx={star.x * 2} cy={star.y * 1.1} r="0.55" fill="#fff1cf" opacity="0.75" />
		{/each}

		<!-- The Kremlin wall -->
		<rect x="0" y="52" width="200" height="14" fill="#6e2f2a" />
		{#each merlons as x (x)}
			<rect {x} y="49" width="4" height="3" fill="#6e2f2a" />
		{/each}
		<rect x="0" y="52" width="200" height="0.8" fill="#4a211f" />

		<!-- The clock tower -->
		<g>
			<rect x="20" y="30" width="16" height="22" fill="#7a3a32" />
			<rect x="24" y="24" width="8" height="7" fill="#8a3a34" />
			<path d="M18 30 L28 15 L38 30 Z" fill="#33543c" />
			<circle cx="28" cy="35" r="3.4" fill="#f5e9c8" opacity="0.85" />
			<path d="M28 32.5 V35 H30" stroke="#241f1c" stroke-width="0.9" fill="none" />
			<path
				d="M28 15 L29 12 L31 12 L29.4 10.4 L30 7.6 L28 9 L26 7.6 L26.6 10.4 L25 12 L27 12 Z"
				fill="#c8322e"
			/>
		</g>

		<!-- The tribune with the general saluting -->
		<g>
			<rect x="102" y="45" width="76" height="7" fill="#4a3c35" />
			<rect x="110" y="39" width="60" height="6" fill="#5a4a42" />
			<rect x="118" y="35" width="44" height="4" fill="#6b5750" />
			<g fill="#1d1916">
				<circle cx="140" cy="27" r="2.6" />
				<path d="M136 30 L144 30 L147 35 L133 35 Z" />
				<rect x="134" y="34" width="13" height="2" rx="1" />
				<path d="M144 31 L149 26 L150.5 27.5 L146 33 Z" />
			</g>
		</g>

		<!-- The empty square -->
		<rect x="0" y="59" width="200" height="21" fill="#2e2a26" />
		<ellipse cx="140" cy="62" rx="34" ry="3.4" fill="#f5c83a" opacity="0.14" />
		<path d="M0 66 H200 M0 72 H200" stroke="#1d1916" stroke-opacity="0.5" stroke-width="0.5" />
	</svg>

	<canvas bind:this={canvas} class="absolute inset-0 size-full"></canvas>
</div>
