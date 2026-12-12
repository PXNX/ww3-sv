<!--
	The Sondage Surge map table: the Hexagon on a night-blue board, every département an enamel pin
	with a metal rim, a gloss and a cockade in its holder's colors. Hovering or focusing a free pin
	draws rally lines to the départements a rally would flip, a chip counts them, and a landed rally
	throws confetti inside the pins. Scandals frost a pin over (ice, icicles) and strikes wrap it in
	hazard tape. Sea cells stay empty so the Hexagon reads from the tiles alone. Left to right in
	every language.
-->
<script lang="ts">
	import { tileLabel, SIDE_BACKGROUND } from '#lib/components/sondageText.js';
	import { pinNudge, pinTilt, rallyConfetti } from '#lib/game/sondage/visuals.js';
	import type { CellView } from '#lib/stores/sondageGame.svelte.js';
	import IconBan from '~icons/lucide/ban';
	import IconSnowflake from '~icons/lucide/snowflake';
	import IconStar from '~icons/lucide/star';

	let {
		cells,
		cols,
		hints,
		stamps,
		active,
		onrally,
		preview
	}: {
		cells: readonly CellView[];
		cols: number;
		/** Flips each tile would give you, shown as a chip while it is your move */
		hints: readonly number[];
		/** Per tile: the move that last changed it; a new value replays the burst animation */
		stamps: readonly number[];
		/** True while it is your move and the game is running */
		active: boolean;
		onrally: (index: number) => void;
		/** The tiles that would flip for a rally at an index, outlined while it is hovered or focused */
		preview: (index: number) => number[];
	} = $props();

	let focused = $state<number | null>(null);

	const rows = $derived(Math.ceil(cells.length / cols));
	const flipping = $derived(
		new Set(focused !== null && active && cells[focused]?.owner === null ? preview(focused) : [])
	);
	/** Confetti thrown inside a pin whenever a move lands on it */
	const bursts = $derived(
		cells.map((cell, index) => {
			const stamp = stamps[index] ?? 0;
			return stamp > 0 ? rallyConfetti(stamp * 31 + index, cell.owner, 8, 0.5) : [];
		})
	);
	/** Where a tile sits in the grid, in percent, for the rally lines */
	function center(index: number) {
		const row = Math.floor(index / cols);
		const col = index % cols;
		return {
			x: ((col + 0.5) / cols) * 100,
			y: ((row + 0.5) / Math.max(1, rows)) * 100
		};
	}
	const rallyFrom = $derived(focused !== null ? center(focused) : { x: 0, y: 0 });
</script>

<div
	class="map-frame relative overflow-hidden rounded-[16px_9px_18px_11px] border-3 border-ink bg-[#0b1830] shadow-[3px_3px_0_var(--color-ink)]"
	dir="ltr"
>
	<!-- The sea: a lamp-lit chart with a graticule, a compass and the glow of the Hexagon -->
	<div class="pointer-events-none absolute inset-0" aria-hidden="true">
		<span class="sea-glow absolute inset-0"></span>
		<span class="sea-grid absolute inset-0"></span>
		<svg
			class="compass absolute bottom-1.5 left-1.5 h-7 w-7 text-[#9fc4e8] opacity-50 sm:h-9 sm:w-9"
			viewBox="0 0 100 100"
			fill="none"
			stroke="currentColor"
		>
			<circle cx="50" cy="50" r="44" stroke-width="2" stroke-dasharray="3 5" />
			<path
				d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z"
				fill="currentColor"
				fill-opacity="0.18"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<circle cx="50" cy="50" r="5" fill="currentColor" />
		</svg>
		<span class="screw absolute top-1 left-1"></span>
		<span class="screw absolute top-1 right-1"></span>
		<span class="screw absolute bottom-1 left-1"></span>
		<span class="screw absolute right-1 bottom-1"></span>
	</div>

	<div class="relative p-1.5 sm:p-2">
		<div
			class="relative grid gap-1 select-none sm:gap-1.5"
			style:grid-template-columns="repeat({cols}, minmax(0, 1fr))"
			data-playfield
			style:touch-action="none"
		>
			{#each cells as cell, index (index)}
				{#if cell.name === null}
					<div aria-hidden="true"></div>
				{:else}
					{@const free = cell.owner === null && !cell.blocked}
					{@const hint = active && free ? hints[index] : 0}
					{@const sparks = bursts[index] ?? []}
					<button
						type="button"
						class="pin relative flex aspect-square min-w-0 items-center justify-center overflow-hidden rounded-[10px_7px_11px_8px] border-2 border-ink p-0.5 text-center font-display text-[0.55rem] leading-[1.05] font-bold shadow-[2px_2px_0_var(--color-ink)] sm:text-xs {SIDE_BACKGROUND[
							cell.owner ?? 'free'
						]}"
						class:live={active && free}
						class:ring-4={focused === index && active && free}
						class:ring-explosion-yellow={focused === index && active && free}
						class:outline-4={flipping.has(index)}
						class:outline-explosion-yellow={flipping.has(index)}
						class:z-10={flipping.has(index)}
						style:--tilt="{pinTilt(index)}deg"
						style:--nudge="{pinNudge(index)}px"
						data-owner={cell.owner ?? 'free'}
						tabindex={active && free ? 0 : -1}
						aria-label={tileLabel(cell, hint)}
						aria-disabled={!(active && free)}
						onclick={() => onrally(index)}
						onfocus={() => (focused = index)}
						onblur={() => (focused = null)}
						onpointerenter={() => (focused = index)}
						onpointerleave={() => (focused = null)}
					>
						<!-- The enamel face: a soft radial light, a curved gloss and a metal rim -->
						<span class="face absolute inset-0" aria-hidden="true"></span>
						<span class="gloss absolute inset-x-0 top-0 h-1/2" aria-hidden="true"></span>
						<span class="rim absolute inset-[2px] rounded-[inherit]" aria-hidden="true"></span>

						{#if cell.owner}
							<span
								class="cockade absolute end-0.5 top-0.5 z-10 grid size-2.5 place-items-center rounded-full border border-ink sm:size-3 {cell.owner ===
								'you'
									? 'bg-paper text-tie-red'
									: 'bg-explosion-yellow text-[#1f3a6e]'}"
								aria-hidden="true"
							>
								<IconStar class="size-1.5 sm:size-2" fill="currentColor" stroke-width="0.5" />
							</span>
						{/if}

						<span class="relative z-10 max-w-full px-0.5 break-words hyphens-auto" dir="ltr"
							>{cell.name}</span
						>

						{#if hint > 0}
							<span
								class="absolute end-0.5 top-0.5 z-10 flex min-w-4 items-center justify-center rounded-full border border-ink bg-explosion-yellow px-0.5 py-px text-[0.5rem] leading-none text-ink shadow-[1px_1px_0_var(--color-ink)] sm:text-[0.6rem]"
								aria-hidden="true"
							>
								+{hint}
							</span>
						{/if}

						{#key stamps[index]}
							{#if sparks.length > 0}
								<span class="burst pointer-events-none absolute inset-0 z-20" aria-hidden="true">
									{#each sparks as piece, pieceIndex (pieceIndex)}
										<span
											class="spark"
											class:round={piece.round}
											style:--dx="{piece.dx}px"
											style:--dy="{piece.dy}px"
											style:--spin="{piece.spin}deg"
											style:--size="{piece.size}px"
											style:--delay="{piece.delay}ms"
											style:background={piece.color}
										></span>
									{/each}
								</span>
							{/if}
						{/key}

						{#if cell.blocked}
							<span
								class="strike absolute inset-0 z-20 flex items-center justify-center"
								aria-hidden="true"
							>
								<span class="hazard absolute inset-x-0 top-0 h-1.5"></span>
								<span class="hazard absolute inset-x-0 bottom-0 h-1.5"></span>
								<span
									class="grid size-4 place-items-center rounded-full border border-ink bg-[#fff7e0] text-tie-red shadow-[1px_1px_0_var(--color-ink)] sm:size-5"
								>
									<IconBan class="size-3 sm:size-4" />
								</span>
							</span>
						{:else if cell.frozen}
							<span
								class="frost absolute inset-0 z-20 flex items-end justify-end p-0.5"
								aria-hidden="true"
							>
								<span class="ice-shards absolute inset-0"></span>
								<span class="icicles absolute inset-x-0 bottom-0 h-2"></span>
								<span class="frost-flake relative">
									<IconSnowflake class="size-3.5 text-[#123a5c] sm:size-4" />
								</span>
							</span>
						{/if}
					</button>
				{/if}
			{/each}

			{#if focused !== null && flipping.size > 0}
				<svg
					class="rally-lines pointer-events-none absolute inset-0 z-20 h-full w-full"
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					{#each [...flipping] as target, line (target)}
						{@const to = center(target)}
						<line
							x1={rallyFrom.x}
							y1={rallyFrom.y}
							x2={to.x}
							y2={to.y}
							vector-effect="non-scaling-stroke"
							style:--line-delay="{line * 40}ms"
						/>
						<circle cx={to.x} cy={to.y} r="1.1" vector-effect="non-scaling-stroke" />
					{/each}
				</svg>
			{/if}
		</div>
	</div>
</div>

<style>
	.sea-glow {
		background:
			radial-gradient(ellipse 62% 52% at 50% 46%, rgb(79 168 216 / 0.28), transparent 70%),
			linear-gradient(180deg, #102a4d 0%, #0b1830 55%, #081222 100%);
	}

	.sea-grid {
		background-image:
			linear-gradient(rgb(159 196 232 / 0.09) 1px, transparent 1px),
			linear-gradient(90deg, rgb(159 196 232 / 0.09) 1px, transparent 1px);
		background-size: 22px 22px;
		-webkit-mask-image: radial-gradient(ellipse at center, black 30%, transparent 85%);
		mask-image: radial-gradient(ellipse at center, black 30%, transparent 85%);
	}

	.screw {
		width: 6px;
		height: 6px;
		border-radius: 999px;
		border: 1px solid rgb(159 196 232 / 0.45);
		background: radial-gradient(circle at 35% 30%, #6d86a8, #23334f 65%);
	}

	.pin {
		rotate: var(--tilt);
		translate: 0 var(--nudge);
		transform-origin: center;
		transition:
			rotate 180ms var(--ease-spring),
			translate 180ms var(--ease-spring),
			scale 180ms var(--ease-spring),
			filter 180ms ease;
	}

	.pin.live {
		cursor: pointer;
	}

	.pin.live:hover,
	.pin.live:focus-visible {
		rotate: 0deg;
		translate: 0 -1px;
		scale: 1.06;
		filter: brightness(1.05);
		z-index: 5;
	}

	.face {
		border-radius: inherit;
		background: radial-gradient(circle at 32% 22%, rgb(255 255 255 / 0.5), transparent 55%);
	}

	/* Held départements keep their bloc's enamel in both themes instead of turning navy at night */
	.pin[data-owner='you'] .face {
		background:
			radial-gradient(circle at 32% 22%, rgb(255 255 255 / 0.45), transparent 55%),
			linear-gradient(180deg, #ff6b6f, #c93136);
	}

	.pin[data-owner='rival'] .face {
		background:
			radial-gradient(circle at 32% 22%, rgb(255 255 255 / 0.35), transparent 55%),
			linear-gradient(180deg, #2b4d8c, #16294c);
	}

	.gloss {
		background: linear-gradient(
			180deg,
			rgb(255 255 255 / 0.45),
			rgb(255 255 255 / 0.04) 60%,
			transparent
		);
		clip-path: ellipse(80% 100% at 50% 0%);
	}

	.rim {
		border: 1px solid rgb(255 255 255 / 0.45);
		box-shadow: inset 0 -2px 0 rgb(0 0 0 / 0.18);
	}

	.spark {
		position: absolute;
		left: 50%;
		top: 50%;
		width: calc(var(--size) * 0.7);
		height: var(--size);
		border: 1px solid var(--color-ink);
		border-radius: 1px;
		opacity: 0;
		animation: pin-burst 640ms cubic-bezier(0.16, 0.8, 0.3, 1) forwards;
		animation-delay: var(--delay);
	}

	.spark.round {
		width: var(--size);
		height: var(--size);
		border-radius: 999px;
	}

	@keyframes pin-burst {
		0% {
			opacity: 0;
			translate: -50% -50%;
			rotate: 0deg;
			scale: 0.4;
		}
		15% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: calc(-50% + var(--dx)) calc(-50% + var(--dy));
			rotate: var(--spin);
			scale: 1;
		}
	}

	.hazard {
		background: repeating-linear-gradient(135deg, var(--color-mustard) 0 5px, #111111 5px 10px);
		animation: hazard-slide 1.6s linear infinite;
	}

	@keyframes hazard-slide {
		to {
			background-position: 20px 0;
		}
	}

	.frost {
		background-color: #bfe6ff;
		background-image: linear-gradient(
			155deg,
			rgb(223 243 255 / 0.72),
			rgb(151 206 245 / 0.45) 55%,
			rgb(191 230 255 / 0.6)
		);
		box-shadow: inset 0 0 10px #ffffff;
	}

	.ice-shards {
		background-image:
			linear-gradient(55deg, transparent 46%, rgb(255 255 255 / 0.9) 47% 49%, transparent 50%),
			linear-gradient(-55deg, transparent 46%, rgb(255 255 255 / 0.75) 47% 49%, transparent 50%),
			linear-gradient(120deg, transparent 46%, rgb(255 255 255 / 0.6) 47% 49%, transparent 50%);
		background-size:
			26px 26px,
			32px 32px,
			20px 20px;
		opacity: 0.8;
	}

	.icicles {
		background: repeating-linear-gradient(
			90deg,
			#eaf8ff 0 5px,
			transparent 5px 7px,
			#cdeeff 7px 11px,
			transparent 11px 14px
		);
		clip-path: polygon(
			0 0,
			100% 0,
			100% 30%,
			96% 100%,
			92% 30%,
			87% 85%,
			82% 30%,
			76% 100%,
			70% 30%,
			64% 80%,
			58% 30%,
			51% 100%,
			45% 30%,
			38% 85%,
			31% 30%,
			25% 100%,
			18% 30%,
			12% 80%,
			6% 30%,
			0 30%
		);
	}

	.frost-flake {
		animation: frost-turn 9s linear infinite;
	}

	@keyframes frost-turn {
		to {
			rotate: 360deg;
		}
	}

	.rally-lines line {
		stroke: var(--color-explosion-yellow);
		stroke-width: 2.5;
		stroke-dasharray: 5 4;
		stroke-linecap: round;
		stroke-dashoffset: 0;
		animation: rally-dash 650ms linear infinite;
		animation-delay: var(--line-delay);
	}

	.rally-lines circle {
		fill: var(--color-explosion-yellow);
		stroke: var(--color-ink);
		stroke-width: 1.5;
	}

	@keyframes rally-dash {
		to {
			stroke-dashoffset: -18;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pin,
		.pin.live:hover,
		.pin.live:focus-visible {
			transition: none;
			scale: none;
		}

		.spark,
		.hazard,
		.frost-flake,
		.rally-lines line {
			animation: none;
		}
	}
</style>
