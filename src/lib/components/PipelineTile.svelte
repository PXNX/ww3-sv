<!--
	One Pipeline Panic pipe segment drawn as inline SVG: an ink-outlined steel pipe with bolted
	flanges at every arm, a valve wheel or pressure gauge on the joint, dark oil behind a moving
	dashed stream while oil flows, and steam venting from open ends. Broken tiles show a crack, an
	oil puddle, smoke and the oversized wrench with its repair ring. The pipe shape turns with a
	springy quarter turn.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import {
		openings,
		type Direction,
		type Rotation,
		type TileKind
	} from '#lib/game/pipeline/tiles.js';
	import PipelineWrench from './PipelineWrench.svelte';

	let {
		kind,
		rotation,
		filled,
		broken,
		repair,
		repairing,
		reducedMotion,
		inbound = [],
		linked = [],
		delayMs = 0
	}: {
		kind: TileKind;
		rotation: Rotation;
		filled: boolean;
		broken: boolean;
		repair: number;
		repairing: boolean;
		reducedMotion: boolean;
		/** Per arm (in the order of the unrotated shape): oil enters the tile through it */
		inbound?: boolean[];
		/** Per arm (same order): the neighboring pipe is attached and intact */
		linked?: boolean[];
		/** How long oil takes to reach this tile, so a new connection fills the pipes one after another */
		delayMs?: number;
	} = $props();

	const uid = $props.id();
	const metalId = `pipe-metal-${uid}`;

	// Count whole turns so a turn from 270 to 0 degrees keeps spinning forward
	let turns = $state(untrack(() => rotation));
	let last = untrack(() => rotation);
	$effect.pre(() => {
		const next = rotation;
		turns += (next - last + 4) % 4;
		last = next;
	});

	const ENDS: Record<Direction, [number, number]> = {
		0: [50, 0],
		1: [100, 50],
		2: [50, 100],
		3: [0, 50]
	};
	const baseArms = $derived(openings(kind, 0));
	const arms = $derived(baseArms.map((direction) => ENDS[direction]));
	/** Bolts around the joint, in tile units */
	const JOINT_BOLTS: [number, number][] = [
		[-6, -6],
		[6, -6],
		[-6, 6],
		[6, 6]
	];
	const ringLength = 2 * Math.PI * 42;
	const pressurized = $derived(filled && !broken);
	const oil = $derived(filled ? '#343941' : '#e9edf1');
	const fillDelay = $derived(filled && !reducedMotion ? `${delayMs}ms` : '0ms');

	/** A collar across the pipe, three quarters of the way out along an arm */
	function flange([x, y]: [number, number]) {
		const cx = 50 + (x - 50) * 0.78;
		const cy = 50 + (y - 50) * 0.78;
		const vertical = x === 50;
		return {
			x: vertical ? 33 : cx - 5,
			y: vertical ? cy - 5 : 33,
			width: vertical ? 34 : 10,
			height: vertical ? 10 : 34,
			boltA: (vertical ? [39, cy] : [cx, 39]) as [number, number],
			boltB: (vertical ? [61, cy] : [cx, 61]) as [number, number]
		};
	}

	/** Steam escaping an open end: the actual end after rotation, and a short outward drift */
	const vents = $derived(
		baseArms
			.map((base, index) => {
				if (linked[index] !== false || (!filled && !broken)) return null;
				const direction = ((base + rotation) % 4) as Direction;
				const [x, y] = ENDS[direction];
				return {
					key: `${rotation}-${base}`,
					x: 50 + (x - 50) * 0.82,
					y: 50 + (y - 50) * 0.82,
					dx: (x - 50) * 0.22,
					dy: (y - 50) * 0.22
				};
			})
			.filter((vent): vent is NonNullable<typeof vent> => vent !== null)
	);
</script>

<svg viewBox="0 0 100 100" class="pointer-events-none size-full" aria-hidden="true">
	<defs>
		<linearGradient id={metalId} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#e2e6ea" />
			<stop offset="0.45" stop-color="#aeb4be" />
			<stop offset="1" stop-color="#7d8794" />
		</linearGradient>
	</defs>

	<!-- Mounting plate rivets, so every tile reads as a segment of a bolted steel rig -->
	<g fill="var(--color-ink)" opacity="0.16">
		<circle cx="9" cy="9" r="2.2" />
		<circle cx="91" cy="9" r="2.2" />
		<circle cx="9" cy="91" r="2.2" />
		<circle cx="91" cy="91" r="2.2" />
	</g>

	<g
		class="pipe"
		class:animated={!reducedMotion}
		style:transform="rotate({turns * 90}deg)"
		style:transform-origin="50px 50px"
	>
		<!-- Ink silhouette, then the steel body of every arm -->
		{#each arms as [x, y], index (index)}
			<line x1="50" y1="50" x2={x} y2={y} stroke="var(--color-ink)" stroke-width="36" />
		{/each}
		<circle cx="50" cy="50" r="19" fill="var(--color-ink)" />
		{#each arms as [x, y], index (index)}
			<line x1="50" y1="50" x2={x} y2={y} stroke="url(#{metalId})" stroke-width="28" />
		{/each}

		<!-- Bolted flanges where the segments join -->
		{#each arms as [x, y], index (index)}
			{@const collar = flange([x, y])}
			<rect
				x={collar.x}
				y={collar.y}
				width={collar.width}
				height={collar.height}
				rx="2.5"
				fill="url(#{metalId})"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<circle cx={collar.boltA[0]} cy={collar.boltA[1]} r="1.9" fill="var(--color-ink)" />
			<circle cx={collar.boltB[0]} cy={collar.boltB[1]} r="1.9" fill="var(--color-ink)" />
		{/each}

		<!-- The bore: pale steel when dry, dark oil when the line is pressurized -->
		{#each arms as [x, y], index (index)}
			<line
				x1="50"
				y1="50"
				x2={x}
				y2={y}
				class="oil"
				class:animated={!reducedMotion}
				style:stroke={oil}
				style:transition-delay={fillDelay}
				stroke-width="15"
			/>
		{/each}

		<!-- Dashed stream: a wide amber dash with a bright bead running on top of it -->
		{#if pressurized}
			{#each arms as [x, y], index (index)}
				<line
					x1={inbound[index] ? x : 50}
					y1={inbound[index] ? y : 50}
					x2={inbound[index] ? 50 : x}
					y2={inbound[index] ? 50 : y}
					class="flow"
					class:moving={!reducedMotion}
					stroke="#ddb93c"
					stroke-width="7"
					stroke-linecap="round"
					stroke-dasharray="6 12"
				/>
				<line
					x1={inbound[index] ? x : 50}
					y1={inbound[index] ? y : 50}
					x2={inbound[index] ? 50 : x}
					y2={inbound[index] ? 50 : y}
					class="flow fast"
					class:moving={!reducedMotion}
					stroke="#f8e6a0"
					stroke-width="2.5"
					stroke-linecap="round"
					stroke-dasharray="3 15"
				/>
			{/each}
		{/if}

		<!-- The joint: a valve handwheel on a T, a gauge on a cross, a bolted coupling otherwise -->
		<circle
			cx="50"
			cy="50"
			r="14"
			fill="url(#{metalId})"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<circle cx="50" cy="50" r="9" fill={oil} stroke="var(--color-ink)" stroke-width="2" />
		{#if kind === 'tee'}
			<g class="handwheel" class:spinning={pressurized && !reducedMotion}>
				<circle
					cx="50"
					cy="50"
					r="11"
					fill="none"
					stroke="var(--color-mustard)"
					stroke-width="3.5"
				/>
				<path
					d="M50 39 V61 M39 50 H61 M42.5 42.5 L57.5 57.5 M57.5 42.5 L42.5 57.5"
					stroke="var(--color-mustard)"
					stroke-width="2"
				/>
				<circle cx="50" cy="50" r="3.4" fill="var(--color-ink)" />
			</g>
		{:else if kind === 'cross'}
			<g class="dial" class:live={pressurized}>
				<circle
					cx="50"
					cy="50"
					r="11"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2.5"
				/>
				<path
					d="M 50 42 V 45 M 57 50 H 54 M 50 58 V 55 M 43 50 H 46"
					stroke="var(--color-ink)"
					stroke-width="1.6"
					stroke-linecap="round"
					opacity="0.7"
				/>
				<g class="needle" style:transform="rotate({pressurized ? 32 : -38}deg)">
					<line
						x1="50"
						y1="50"
						x2="50"
						y2="42.5"
						stroke="var(--color-tie-red)"
						stroke-width="2.4"
						stroke-linecap="round"
					/>
				</g>
				<circle cx="50" cy="50" r="2" fill="var(--color-ink)" />
			</g>
		{:else}
			<circle cx="50" cy="50" r="3.2" fill="var(--color-ink)" />
			<g fill="var(--color-ink)">
				{#each JOINT_BOLTS as [dx, dy] (dx + ':' + dy)}
					<circle cx={50 + dx} cy={50 + dy} r="1.5" />
				{/each}
			</g>
		{/if}
	</g>

	<!-- Steam venting from every open arm of a pressurized or broken segment -->
	{#each vents as vent (vent.key)}
		<g
			class="vent"
			class:moving={!reducedMotion}
			style:--vent-x="{vent.dx}px"
			style:--vent-y="{vent.dy}px"
		>
			{#each [0, 1, 2] as puff (puff)}
				<circle
					cx={vent.x}
					cy={vent.y}
					r={3 + puff * 0.6}
					fill="#eef2f6"
					stroke="var(--color-ink)"
					stroke-width="1"
					class="puff"
					style:animation-delay="{puff * 320}ms"
				/>
			{/each}
		</g>
	{/each}

	{#if broken}
		<!-- Leak puddle and drips, then the crack across the pipe -->
		<ellipse
			cx="66"
			cy="84"
			rx="22"
			ry="9"
			fill="#2b2f36"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<ellipse cx="60" cy="81" rx="8" ry="2.4" fill="#5b6470" opacity="0.7" />
		<path
			d="M58 62 q4 8 0 12 q-4 -4 0 -12 Z"
			fill="#2b2f36"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
		<path
			d="M22 30 L38 44 L30 52 L50 60 L44 70 L64 78"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="7"
			stroke-linejoin="round"
		/>
		<path
			d="M22 30 L38 44 L30 52 L50 60 L44 70 L64 78"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<g class="smoke" class:moving={!reducedMotion}>
			{#each [0, 1, 2] as puff (puff)}
				<circle
					cx={64 + puff * 5}
					cy="66"
					r={4.5 + puff}
					fill="#2b2f36"
					opacity="0.55"
					class="puff"
					style:animation-delay="{puff * 430}ms"
				/>
			{/each}
		</g>
		<g class:wiggle={repairing && !reducedMotion} style:transform-origin="78px 22px">
			<PipelineWrench x={58} y={2} size={40} />
		</g>
		{#if repair > 0}
			<circle
				cx="50"
				cy="50"
				r="42"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="10"
				stroke-dasharray="{ringLength * repair} {ringLength}"
				transform="rotate(-90 50 50)"
			/>
			<circle
				cx="50"
				cy="50"
				r="42"
				fill="none"
				stroke="#f5c83a"
				stroke-width="5"
				stroke-dasharray="{ringLength * repair} {ringLength}"
				transform="rotate(-90 50 50)"
			/>
		{/if}
	{/if}
</svg>

<style>
	.pipe.animated {
		transition: transform 220ms var(--ease-spring);
	}

	/* The oil colors the pipe in after the oil in front of it, so a new connection fills visibly */
	.oil.animated {
		transition:
			stroke 180ms ease-out,
			fill 180ms ease-out;
	}

	.flow.moving {
		animation: flow 700ms linear infinite;
	}

	.flow.fast.moving {
		animation-duration: 520ms;
	}

	@keyframes flow {
		to {
			stroke-dashoffset: -18;
		}
	}

	.handwheel.spinning {
		transform-box: view-box;
		transform-origin: 50px 50px;
		animation: valve-turn 9s linear infinite;
	}

	@keyframes valve-turn {
		to {
			transform: rotate(360deg);
		}
	}

	.needle {
		transform-box: view-box;
		transform-origin: 50px 50px;
		transition: transform 450ms var(--ease-spring);
	}

	.dial.live .needle {
		animation: gauge-shiver 1.3s ease-in-out infinite;
	}

	@keyframes gauge-shiver {
		0%,
		100% {
			rotate: 0deg;
		}
		35% {
			rotate: 3deg;
		}
		65% {
			rotate: -2deg;
		}
	}

	.puff {
		opacity: 0;
		transform-box: fill-box;
		transform-origin: center;
	}

	.vent.moving .puff {
		animation: vent 1.4s ease-out infinite;
	}

	@keyframes vent {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.5);
		}
		30% {
			opacity: 0.7;
		}
		100% {
			opacity: 0;
			transform: translate(var(--vent-x, 0px), var(--vent-y, -6px)) scale(1.6);
		}
	}

	.smoke.moving .puff {
		animation: smoke 1.9s ease-out infinite;
	}

	@keyframes smoke {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.6);
		}
		35% {
			opacity: 0.55;
		}
		100% {
			opacity: 0;
			transform: translate(-6px, -26px) scale(1.7);
		}
	}

	.wiggle {
		animation: wiggle 300ms ease-in-out infinite alternate;
	}

	@keyframes wiggle {
		from {
			rotate: -12deg;
		}
		to {
			rotate: 12deg;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pipe.animated {
			transition: none;
		}
		.flow.moving,
		.handwheel.spinning,
		.dial.live .needle,
		.vent.moving .puff,
		.smoke.moving .puff,
		.wiggle {
			animation: none;
		}
	}
</style>
