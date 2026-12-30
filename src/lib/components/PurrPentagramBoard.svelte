<!--
	Purr Pentagram playfield: one square SVG with the room (rug, candles, window, door), the five
	cats on the points of the star, the lines the player has drawn and the finale glow. A finger held
	inside a cat's circle pets it; dragging out of the circle draws the star stroke. The cats are
	also buttons for the keyboard: Space pets, Enter joins them into the star.

	Everything that moves comes from the game state (the room event, the cats, the finale clock),
	so with reduced motion the same picture is simply drawn without animation. The field never
	mirrors in right-to-left languages and never scrolls (touch-action: none).
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { CAT_RADIUS, FIELD } from '#lib/game/purrpentagram/config.js';
	import { finaleStage } from '#lib/game/purrpentagram/finale.js';
	import { bodyScale } from '#lib/game/purrpentagram/body.js';
	import { flameFlicker } from '#lib/game/purrpentagram/candles.js';
	import { candlePosition, seatPosition, type Point } from '#lib/game/purrpentagram/geometry.js';
	import { age } from '#lib/game/purrpentagram/particles.js';
	import { restlessness } from '#lib/game/purrpentagram/step.js';
	import { roomLook } from '#lib/game/purrpentagram/room.js';
	import { createFixedLoop, onAppHidden } from '#lib/game/loop.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { PurrPentagramGame } from '#lib/stores/purrPentagramGame.svelte.js';
	import { coatText } from '#lib/theme/purrText.js';
	import PauseOverlay from './PauseOverlay.svelte';
	import PurrCat from './PurrCat.svelte';
	import PurrDemonCat from './PurrDemonCat.svelte';
	import PurrRoomLife from './PurrRoomLife.svelte';

	let { game, children }: { game: PurrPentagramGame; children?: Snippet } = $props();

	let svg: SVGSVGElement | undefined = $state();

	const loop = createFixedLoop({ update: (dtMs) => game.update(dtMs), render: () => {} });

	onMount(() => {
		const stopHidden = onAppHidden(() => game.pause());
		// Another tab or app: the finale music must not play on unheard
		const onVisibility = () =>
			document.visibilityState === 'hidden' ? game.suspendAudio() : game.resumeAudio();
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			loop.pause();
			stopHidden();
			document.removeEventListener('visibilitychange', onVisibility);
			game.pointerCancel();
		};
	});

	// The loop runs while the ritual is on, and on through the finale until the player leaves
	$effect(() => {
		if (game.status === 'playing' || game.status === 'won') loop.start();
		else loop.pause();
	});

	const calm = $derived(game.reducedMotion);
	const won = $derived(game.status === 'won');
	const ritual = $derived(game.state);
	const look = $derived(roomLook(ritual.event, calm));
	const stage = $derived(won ? finaleStage(ritual.finaleMs, calm) : null);

	const seats = $derived(ritual.cats.map((cat) => seatPosition(cat.seat)));

	/** The star as drawn so far, or all five lines once the ritual is complete */
	const lines = $derived.by(() => {
		const chain = ritual.chain;
		const result: { from: Point; to: Point }[] = [];
		const point = (id: number) => seats[id];
		for (let i = 0; i + 1 < chain.length; i++) {
			result.push({ from: point(chain[i]), to: point(chain[i + 1]) });
		}
		if (ritual.closed) {
			result.push({ from: point(chain[chain.length - 1]), to: point(chain[0]) });
		}
		return result;
	});

	const CHALK = '#ffd45e';
	const PINK = '#ff4fa3';

	/**
	 * Colour, width and length of one line: chalk-gold while drawing, burning pink in the finale. The
	 * stroke that closes the star is pink from the moment it is drawn, since it is the one that sets
	 * the ritual off.
	 */
	function lineLook(line: { from: Point; to: Point }, index: number) {
		const closing = ritual.closed && index === lines.length - 1;
		if (!stage) {
			return {
				...line,
				color: closing ? PINK : CHALK,
				width: closing ? 9 : 7,
				opacity: 1,
				glow: closing ? 'star-glow' : 'line-glow'
			};
		}
		const burning = index < stage.litLines;
		const growing = stage.igniting?.line === index ? stage.igniting.progress : 0;
		const length = burning ? 1 : growing;
		const pulse = 0.65 + 0.35 * stage.breath;
		return {
			from: line.from,
			to: {
				x: line.from.x + (line.to.x - line.from.x) * length,
				y: line.from.y + (line.to.y - line.from.y) * length
			},
			color: burning ? PINK : growing > 0 ? '#ffb3d9' : closing ? PINK : CHALK,
			width: burning ? 9 + 3 * stage.breath : 7,
			opacity: burning ? pulse : growing > 0 ? 1 : closing ? 0.6 : 0.28,
			glow: burning || growing > 0 ? 'star-glow' : 'line-glow'
		};
	}

	/** Where the cat's body is relative to its seat, lifted by its hop; nothing moves with reduced motion */
	function bodyOffset(index: number) {
		if (calm) return { x: 0, y: 0 };
		const { body } = ritual.cats[index];
		return { x: body.x, y: body.y - body.z };
	}

	function squashOf(index: number) {
		const cat = ritual.cats[index];
		const squash = bodyScale(cat.body, cat.purr);
		// Reduced motion keeps a hint of the squash on a petting, since the player caused it
		if (!calm) return squash;
		const soften = (value: number) => 1 + (value - 1) * 0.35;
		return { x: soften(squash.x), y: soften(squash.y) };
	}

	/** Time for the flicker: the ritual's own clock, so a paused game holds its flames still */
	const clock = $derived(ritual.elapsedMs + ritual.finaleMs);
	const restless = $derived(
		Math.min(1, (restlessness(ritual) - 1) * 1.4 + (ritual.omen ? 0.6 : 0))
	);
	const shakeStyle = $derived(
		calm || game.shake <= 0.01
			? undefined
			: `translate(${(Math.sin(clock * 0.09) * 9 * game.shake).toFixed(1)}px, ${(Math.cos(clock * 0.13) * 7 * game.shake).toFixed(1)}px)`
	);
	/** How lively the pentagram's guide glows: with the cats' mood and every line joined */
	const glow = $derived(
		(ritual.cats.reduce((sum, cat) => sum + cat.purr, 0) / ritual.cats.length) * 0.6 +
			ritual.chain.length * 0.08
	);

	/** The cats look at the red dot, or else at the hand over the board */
	function gazeOf(index: number): Point {
		const at = look.laser ?? game.hand;
		if (!at || won) return { x: 0, y: 0 };
		const dx = at.x - seats[index].x;
		const dy = at.y - (seats[index].y - 38);
		const far = Math.max(60, Math.hypot(dx, dy));
		return { x: dx / far, y: dy / far };
	}

	/** The place of the cat in the star drawn so far (1 to 5), or null while it has not been joined */
	function stepOf(index: number): number | null {
		const place = ritual.chain.indexOf(index);
		return place < 0 ? null : place + 1;
	}

	function catLabel(index: number): string {
		const cat = ritual.cats[index];
		const name = cat.nameShown ? `, ${cat.profile.name}` : '';
		return m.purr_cat_label({ cat: coatText(cat.profile.coat) + name });
	}

	// Pointer: coordinates are mapped from the screen into the 1000-unit field
	function toField(event: PointerEvent): Point | null {
		if (!svg) return null;
		const rect = svg.getBoundingClientRect();
		if (rect.width === 0) return null;
		return {
			x: ((event.clientX - rect.left) / rect.width) * FIELD,
			y: ((event.clientY - rect.top) / rect.height) * FIELD
		};
	}

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
		const point = toField(event);
		if (!point) return;
		if (game.pointerDown(point)) {
			svg?.setPointerCapture(event.pointerId);
			event.preventDefault();
		}
	}

	function onPointerMove(event: PointerEvent) {
		if (!event.isPrimary) return;
		const point = toField(event);
		if (point) game.pointerMove(point);
	}

	function onPointerUp(event: PointerEvent) {
		if (!event.isPrimary) return;
		const point = toField(event);
		if (point) game.pointerUp(point);
		else game.pointerCancel();
	}

	function onCatKey(event: KeyboardEvent, id: number) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Space') {
			event.preventDefault();
			game.keyPet(id);
		} else if (event.code === 'Enter' && !event.repeat) {
			event.preventDefault();
			game.keySelect(id);
		}
	}

	function onKey(event: KeyboardEvent) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const interactive =
			event.target instanceof HTMLElement &&
			event.target.closest('button, a, input, select, textarea, [contenteditable]') !== null;
		if (event.code === 'Escape') {
			if (game.status === 'playing') game.pause();
			else if (game.status === 'paused') game.resume();
		} else if (event.code === 'KeyT' && !event.repeat && !interactive) {
			game.toggleTreat();
		} else if (event.code === 'KeyW' && !event.repeat) {
			game.keyWard();
		} else if (event.code === 'KeyP' && !event.repeat && !interactive) {
			game.togglePause();
		}
	}

	const CANDLES = Array.from({ length: 5 }, (_, i) => ({ ...candlePosition(i), phase: i * 0.37 }));

	function onCandleKey(event: KeyboardEvent, index: number) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.code === 'Enter' || event.code === 'Space') {
			event.preventDefault();
			game.relight(index);
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div data-playfield class="relative w-full select-none">
	<svg
		bind:this={svg}
		viewBox="0 0 {FIELD} {FIELD}"
		class="block aspect-square w-full touch-none rounded-[14px_8px_16px_10px] border-3 border-ink bg-[#150a22] shadow-[4px_4px_0_var(--color-ink)]"
		class:calm
		style:transform={shakeStyle}
		role="group"
		aria-label={m.purr_playfield_label()}
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={() => game.pointerCancel()}
		onpointerleave={() => game.pointerLeave()}
		oncontextmenu={(event) => event.preventDefault()}
	>
		<defs>
			<radialGradient id="rug">
				<stop offset="0" stop-color="#4a2466" />
				<stop offset="0.75" stop-color="#2b1440" />
				<stop offset="1" stop-color="#1b0c2b" />
			</radialGradient>
			<radialGradient id="halo">
				<stop offset="0" stop-color="#ff3fa0" stop-opacity="0.75" />
				<stop offset="0.45" stop-color="#9a2bd6" stop-opacity="0.5" />
				<stop offset="1" stop-color="#4a1580" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="burst">
				<stop offset="0" stop-color="#fff2fb" stop-opacity="0.95" />
				<stop offset="0.5" stop-color="#ff8ad8" stop-opacity="0.5" />
				<stop offset="1" stop-color="#8a2be2" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="hurt">
				<stop offset="0.45" stop-color="#ff1f3d" stop-opacity="0" />
				<stop offset="1" stop-color="#ff1f3d" stop-opacity="0.75" />
			</radialGradient>
			<filter id="purr-glow" x="-30%" y="-30%" width="160%" height="160%">
				<feGaussianBlur stdDeviation="6" result="blur" />
				<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
			</filter>
			<filter id="eye-glow" x="-60%" y="-60%" width="220%" height="220%">
				<feGaussianBlur stdDeviation="3.5" result="blur" />
				<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
			</filter>
			<filter id="line-glow" filterUnits="userSpaceOnUse" x="0" y="0" width={FIELD} height={FIELD}>
				<feGaussianBlur stdDeviation="4" result="blur" />
				<feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
			</filter>
			<filter id="star-glow" filterUnits="userSpaceOnUse" x="0" y="0" width={FIELD} height={FIELD}>
				<feGaussianBlur stdDeviation="10" result="blur" />
				<feMerge>
					<feMergeNode in="blur" /><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" />
				</feMerge>
			</filter>
		</defs>

		<!-- The room -->
		<rect width={FIELD} height={FIELD} fill="#150a22" />
		<circle cx="500" cy="510" r="470" fill="url(#rug)" stroke="#6b3f8c" stroke-width="6" />

		<PurrRoomLife {game} layer="floor" {clock} {glow} {calm} />

		<!-- The window, top left: the curtains billow when a draft comes in -->
		<g transform="translate(24 24)">
			<rect width="150" height="170" rx="6" fill="#1a2a4a" stroke="#6b4a2a" stroke-width="8" />
			<path d="M75 0 V170 M0 85 H150" stroke="#6b4a2a" stroke-width="5" />
			<circle cx="112" cy="40" r="16" fill="#f5f0d0" opacity="0.8" />
			<path
				class="curtain"
				d={`M0 0 H${52 + look.window * 18} Q${34 + look.window * 22} 90 ${44 + look.window * 14} 170 H0 Z`}
				fill="#7a1f3d"
				opacity="0.9"
			/>
			<path
				class="curtain"
				d={`M150 0 H${98 - look.window * 18} Q${116 - look.window * 22} 90 ${106 - look.window * 14} 170 H150 Z`}
				fill="#7a1f3d"
				opacity="0.9"
			/>
			{#if look.window > 0.05}
				<g
					stroke="#bfe3ff"
					stroke-width="3"
					stroke-linecap="round"
					fill="none"
					opacity={look.window * 0.8}
				>
					<path d="M170 60 q40 -14 80 0 t80 0" />
					<path d="M174 100 q40 -14 80 0 t80 0" />
					<path d="M166 140 q40 -14 80 0 t80 0" />
				</g>
			{/if}
		</g>

		<!-- The door, bottom right: it swings open a crack when it creaks -->
		<g transform="translate(852 790)">
			<rect width="124" height="196" rx="4" fill="#1b1030" stroke="#6b4a2a" stroke-width="8" />
			{#if look.door > 0.02}
				<path d="M0 0 H{124 * (1 - 0.55 * look.door)} V196 H0 Z" fill="#3a2410" />
				<path
					d="M{124 * (1 - 0.55 * look.door)} 0 L124 0 V196 H{124 * (1 - 0.55 * look.door)} Z"
					fill="#ffe6a8"
					opacity={0.18 * look.door}
				/>
			{:else}
				<rect x="4" y="4" width="116" height="188" fill="#3a2410" />
			{/if}
			<circle cx={100 * (1 - 0.55 * look.door)} cy="104" r="7" fill="#d9b44a" />
		</g>

		<!-- The pentagram's guide on the rug: it glows with the purrs and the lines drawn -->
		<polygon
			points={[0, 2, 4, 1, 3]
				.map((seat) => `${seatPosition(seat).x},${seatPosition(seat).y}`)
				.join(' ')}
			fill="none"
			stroke="#d9a8ff"
			stroke-width="3"
			stroke-linejoin="round"
			opacity={0.08 + 0.3 * Math.min(1, glow)}
			filter="url(#line-glow)"
		/>

		<!-- An omen: the rim of the rug pulses red shortly before something happens -->
		{#if ritual.omen}
			<circle
				class="omen"
				class:calm
				cx="500"
				cy="510"
				r="470"
				fill="none"
				stroke="#ff4f6a"
				stroke-width="10"
			/>
		{/if}

		<!-- Candles between the cats: tap one that has gone out to light it again -->
		{#each CANDLES as candle, i (i)}
			{@const state = ritual.candles[i]}
			{@const big = stage ? stage.candles + 0.35 * stage.candles * stage.breath : 0}
			{@const level = Math.max(state.level, stage ? stage.candles : 0)}
			{@const flick = calm ? 0.5 : flameFlicker(i, clock, restless)}
			<g
				class="candle"
				role="button"
				tabindex={game.status === 'playing' ? 0 : -1}
				aria-label={m.purr_candle_label({ number: i + 1 })}
				transform="translate({candle.x} {candle.y})"
				onkeydown={(event) => onCandleKey(event, i)}
			>
				<!-- A generous transparent hit area matches CANDLE_TAP_RADIUS so the scaled candle stays easy to tap -->
				<circle class="candle-hit" r="80" fill="transparent" aria-hidden="true" />
				<circle
					class="focus"
					r="46"
					fill="none"
					stroke="#fff"
					stroke-width="4"
					stroke-dasharray="8 8"
				/>
				<rect
					x="-7"
					y="-4"
					width="14"
					height={36 - (1 - state.fuel) * 12}
					rx="3"
					fill="#efe6c8"
					stroke="#8a7a52"
					stroke-width="2"
				/>
				{#if level > 0.04}
					<g
						class="flame"
						transform="scale({(0.4 + 0.6 * level) * (0.94 + 0.12 * flick)} {(0.3 + 0.7 * level) *
							(0.9 + 0.2 * flick)}) skewX({(flick - 0.5) * 10})"
					>
						<ellipse
							cx="0"
							cy="-18"
							rx={7 + big * 7}
							ry={14 + big * 12}
							fill="#ffb347"
							opacity={0.3 + 0.65 * level}
							filter="url(#purr-glow)"
						/>
						<ellipse cx="0" cy="-15" rx="3.5" ry="8" fill="#fff3c4" />
					</g>
				{:else}
					<path
						d="M0 -6 q-8 -14 0 -26 q8 -10 0 -22"
						fill="none"
						stroke="#9a94a8"
						stroke-width="3"
						opacity="0.5"
					/>
				{/if}
				<!-- A faint pool of light on the rug, as big as the flame -->
				<circle cy="-8" r={20 + 38 * level} fill="#ffb347" opacity={0.07 * level} />
			</g>
		{/each}

		<!-- The finale: a halo spreading over the floor and breathing -->
		{#if stage}
			<circle
				cx="500"
				cy="510"
				r="560"
				fill="url(#halo)"
				opacity={stage.halo * (0.55 + 0.45 * stage.breath)}
			/>
		{/if}

		<!-- The star -->
		{#each lines as line, index (index)}
			{@const drawn = lineLook(line, index)}
			<line
				x1={drawn.from.x}
				y1={drawn.from.y}
				x2={drawn.to.x}
				y2={drawn.to.y}
				stroke={drawn.color}
				stroke-width={drawn.width}
				stroke-linecap="round"
				opacity={drawn.opacity}
				filter="url(#{drawn.glow})"
			/>
			{#if !calm && !stage}
				<!-- Light running along the finished stroke -->
				<line
					x1={drawn.from.x}
					y1={drawn.from.y}
					x2={drawn.to.x}
					y2={drawn.to.y}
					stroke="#fff8dc"
					stroke-width="4"
					stroke-linecap="round"
					stroke-dasharray="26 130"
					stroke-dashoffset={-(clock / 5) % 156}
				/>
			{/if}
		{/each}

		<!-- The horned cat that rises in the middle of the finished star -->
		<PurrDemonCat appear={stage?.demon ?? 0} breath={stage?.breath ?? 0} {calm} />

		<!-- The stroke being dragged -->
		{#if game.drag}
			<line
				x1={seats[game.drag.from].x}
				y1={seats[game.drag.from].y}
				x2={game.drag.over !== null ? seats[game.drag.over].x : game.drag.x}
				y2={game.drag.over !== null ? seats[game.drag.over].y : game.drag.y}
				stroke={game.drag.over !== null ? '#ffe9a8' : '#d9a8ff'}
				stroke-width="6"
				stroke-linecap="round"
				stroke-dasharray="4 14"
			/>
		{/if}

		<!-- The cats -->
		{#each ritual.cats as cat, index (cat.profile.id)}
			<g
				class="seat"
				role="button"
				tabindex={game.status === 'playing' ? 0 : -1}
				aria-label={catLabel(index)}
				transform="translate({seats[index].x} {seats[index].y})"
				onkeydown={(event) => onCatKey(event, index)}
			>
				<circle
					class="focus"
					r={CAT_RADIUS + 16}
					fill="none"
					stroke="#ffffff"
					stroke-width="4"
					stroke-dasharray="8 8"
				/>
				<PurrCat
					{cat}
					{calm}
					eyes={stage?.eyes ?? 0}
					anchored={game.anchor === index || game.treatArmed}
					step={stepOf(index)}
					offset={bodyOffset(index)}
					squash={squashOf(index)}
					gaze={gazeOf(index)}
				/>
			</g>
		{/each}

		<!-- Embers, smoke, sparks, hearts and dust -->
		{#each game.particles as particle, i (i)}
			{@const t = age(particle)}
			{#if particle.kind === 'smoke'}
				<circle
					cx={particle.x}
					cy={particle.y}
					r={particle.size * (1 + 2.2 * t)}
					fill="#9a94a8"
					opacity={0.35 * (1 - t)}
				/>
			{:else if particle.kind === 'heart'}
				<text
					x={particle.x}
					y={particle.y}
					font-size={particle.size * 2}
					text-anchor="middle"
					fill="#ff5a8a"
					opacity={1 - t}>♥</text
				>
			{:else if particle.kind === 'fur'}
				<path
					transform="translate({particle.x} {particle.y}) rotate({(particle.span + t * 260) % 360})"
					d="M-{particle.size} 0 q{particle.size} -{particle.size} {particle.size * 2} 0"
					fill="none"
					stroke={particle.color ?? '#c9b8d8'}
					stroke-width="4"
					stroke-linecap="round"
					opacity={0.9 * (1 - t)}
				/>
			{:else if particle.kind === 'glint'}
				<path
					transform="translate({particle.x} {particle.y}) scale({(particle.size / 9) *
						Math.sin(Math.PI * (0.2 + 0.8 * t))})"
					d="M0 -13 L3 -3 L13 0 L3 3 L0 13 L-3 3 L-13 0 L-3 -3 Z"
					fill="#ffe27a"
				/>
			{:else}
				<circle
					cx={particle.x}
					cy={particle.y}
					r={particle.size * (1 - 0.6 * t)}
					fill={particle.kind === 'ember'
						? '#ffb347'
						: particle.kind === 'spark'
							? '#ffe9a8'
							: '#c9b8d8'}
					opacity={(particle.kind === 'dust' ? 0.5 : 0.9) * (1 - t)}
				/>
			{/if}
		{/each}

		<!-- The laser dot -->
		{#if look.laser}
			<circle cx={look.laser.x} cy={look.laser.y} r="13" fill="#ff2030" filter="url(#purr-glow)" />
			<circle cx={look.laser.x} cy={look.laser.y} r="5" fill="#ffd0d0" />
			<circle
				cx={look.laser.x}
				cy={look.laser.y}
				r={30 + (calm ? 0 : (clock / 18) % 26)}
				fill="none"
				stroke="#ff6070"
				stroke-width="4"
				opacity={calm ? 0.6 : 0.8 - ((clock / 18) % 26) / 34}
			/>
		{/if}

		<!-- Darkness and lightning over everything -->
		<rect width={FIELD} height={FIELD} fill="#06020c" opacity={look.dim} pointer-events="none" />
		<rect
			width={FIELD}
			height={FIELD}
			fill="#ffffff"
			opacity={look.flash * 0.7}
			pointer-events="none"
		/>
		<PurrRoomLife {game} layer="air" {clock} {calm} />
		{#if game.hurt > 0}
			<rect
				width={FIELD}
				height={FIELD}
				fill="url(#hurt)"
				opacity={game.hurt}
				pointer-events="none"
			/>
		{/if}
		{#if stage && stage.burst > 0}
			<circle
				cx="500"
				cy="510"
				r="700"
				fill="url(#burst)"
				opacity={stage.burst}
				pointer-events="none"
			/>
		{/if}
	</svg>

	{#if game.status === 'paused'}
		<PauseOverlay onResume={() => game.resume()} />
	{/if}

	{@render children?.()}
</div>

<style>
	.seat {
		outline: none;
		cursor: pointer;
	}

	.focus {
		opacity: 0;
	}

	.seat:focus-visible .focus {
		opacity: 1;
	}

	.candle {
		outline: none;
		cursor: pointer;
	}

	.candle:focus-visible .focus {
		opacity: 1;
	}

	.omen {
		animation: omen 750ms ease-in-out infinite alternate;
	}

	@keyframes omen {
		from {
			opacity: 0.1;
		}
		to {
			opacity: 0.7;
		}
	}

	.omen.calm {
		animation: none;
		opacity: 0.5;
	}

	.curtain {
		transition: d 500ms ease;
	}

	.calm .curtain {
		animation: none;
		transition: none;
	}
</style>
