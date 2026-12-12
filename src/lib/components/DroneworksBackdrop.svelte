<!--
	The hangar behind the shop floor, as a warm paper frieze: a trussed roof over a wall of tilted
	workshop cards - a propeller rack, the mission board, the strike-alarm panel, the paint booth
	and the battery charging wall - with conduit, a faded drone stencil and pegboard dressing
	between them. Along the floor the five stock silos glow with their resource colour, so the
	wall of the plant mirrors the strip above it, next to crates stencilled with the contract
	drones, a tool cart and a pallet.
	Purely decorative: no pointer events, hidden from screen readers, and every motion stops under
	reduced motion.
-->
<script lang="ts">
	import { RESOURCES, type ResourceId } from '#lib/game/droneworks/config.js';
	import { RESOURCE_COLOR, siloLevel } from '#lib/game/droneworks/visuals.js';
	import { droneName } from './droneworksText.js';

	let {
		reducedMotion = false,
		stock
	}: { reducedMotion?: boolean; stock?: Partial<Record<ResourceId, number>> } = $props();

	const UID = $props.id();
	const truss = Array.from(
		{ length: 20 },
		(_, index) => `M${index * 20} 7 L${index * 20 + 10} 18 L${index * 20 + 20} 7`
	).join(' ');
	const silos = $derived(
		RESOURCES.map((resource, index) => ({
			resource,
			x: 136 + index * 28,
			level: siloLevel(stock?.[resource] ?? 0)
		}))
	);
	const propSlots = [
		{ x: 0, y: 0 },
		{ x: 1, y: 0 },
		{ x: 2, y: 0 },
		{ x: 0, y: 1 },
		{ x: 1, y: 1 },
		{ x: 2, y: 1 }
	];
	const cells = [9, 6, 11, 7, 12, 8];
	const crateDrone = ['flamingo', 'freyja', 'pelikan'] as const;
</script>

<svg
	class="pointer-events-none absolute inset-0 size-full"
	class:hangar-calm={reducedMotion}
	viewBox="0 0 400 300"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{UID}-ribs" width="10" height="9" patternUnits="userSpaceOnUse">
			<path d="M5 0 V9" stroke="var(--color-ink)" stroke-width="1.6" opacity="0.1" />
		</pattern>
		<pattern id="{UID}-hazard" width="14" height="8" patternUnits="userSpaceOnUse">
			<rect width="14" height="8" fill="var(--color-mustard)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="3" />
		</pattern>
		<pattern id="{UID}-cork" width="7" height="7" patternUnits="userSpaceOnUse">
			<rect width="7" height="7" fill="var(--color-sand)" />
			<circle cx="2" cy="3" r="0.7" fill="var(--color-ink)" opacity="0.25" />
			<circle cx="5" cy="6" r="0.5" fill="var(--color-ink)" opacity="0.2" />
		</pattern>
		<pattern id="{UID}-floor" width="26" height="12" patternUnits="userSpaceOnUse">
			<rect width="26" height="12" fill="var(--color-sand)" />
			<path
				d="M0 0 H26 M0 12 H26 M13 0 V12"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.18"
			/>
		</pattern>
	</defs>

	<!-- the wall, its wainscot and the floor -->
	<rect width="400" height="268" fill="var(--color-paper)" />
	<rect width="400" height="268" fill="url(#{UID}-ribs)" opacity="0.6" />
	<rect y="196" width="400" height="72" fill="var(--color-sand)" />
	<path d="M0 196 H400" stroke="var(--color-ink)" stroke-width="2" opacity="0.5" />
	<rect y="268" width="400" height="32" fill="url(#{UID}-floor)" />
	<rect y="275" width="400" height="7" fill="url(#{UID}-hazard)" opacity="0.9" />
	<path d="M0 268 H400" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M0 282 H400" stroke="var(--color-ink)" stroke-width="1.4" opacity="0.45" />

	<!-- the roof beam and truss -->
	<path d="M0 7 H400" stroke="var(--color-ink)" stroke-width="7" />
	<path d="M0 7 H400" stroke="var(--color-banner-slate)" stroke-width="3" />
	<path
		d={truss}
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.2"
		stroke-linejoin="round"
	/>
	<g fill="var(--color-banner-slate)" stroke="var(--color-ink)" stroke-width="0.8">
		{#each [40, 120, 200, 280, 360] as x (x)}
			<circle cx={x} cy="7" r="2" />
		{/each}
	</g>

	<!-- the propeller rack -->
	<g transform="translate(40 12) rotate(-2 29 14)">
		<rect x="2" y="2" width="58" height="28" rx="2.5" fill="var(--color-ink)" />
		<rect
			width="58"
			height="28"
			rx="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="3"
			y="3"
			width="52"
			height="6"
			rx="1.5"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<g transform="translate(29 6)" stroke="var(--color-paper)" stroke-width="1">
			<ellipse rx="5" ry="1.2" />
			<ellipse rx="1.2" ry="5" />
			<circle r="1" fill="var(--color-explosion-yellow)" stroke="none" />
		</g>
		{#each propSlots as prop (prop.x + '-' + prop.y)}
			<g transform="translate({13 + prop.x * 16} {17 + prop.y * 8})">
				<circle cy="-4" r="1.2" fill="var(--color-ink)" />
				<g
					class="prop"
					style:animation-delay="{-((prop.x + prop.y * 3) * 0.22)}s"
					transform="translate(0 0)"
				>
					<ellipse
						rx="6"
						ry="1.5"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1.1"
						transform="rotate(22)"
					/>
					<ellipse
						rx="1.5"
						ry="6"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1.1"
						transform="rotate(22)"
					/>
					<circle
						r="1.2"
						fill="var(--color-explosion-yellow)"
						stroke="var(--color-ink)"
						stroke-width="0.8"
					/>
				</g>
			</g>
		{/each}
	</g>

	<!-- the mission board -->
	<g transform="translate(104 12) rotate(1.6 28 12)">
		<rect x="2" y="2" width="56" height="24" rx="2.5" fill="var(--color-ink)" />
		<rect
			width="56"
			height="24"
			rx="2.5"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect x="3" y="3" width="50" height="18" fill="url(#{UID}-cork)" opacity="0.6" />
		<g transform="rotate(2 10 8)">
			<rect
				x="5"
				y="5"
				width="12"
				height="9"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.1"
			/>
			<path d="M8 8 H14 M8 11 H13" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.5" />
		</g>
		<g transform="rotate(-3 26 9)">
			<rect
				x="21"
				y="6"
				width="12"
				height="9"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.1"
			/>
			<path d="M24 9 H30 M24 12 H29" stroke="var(--color-ink)" stroke-width="0.7" opacity="0.6" />
		</g>
		<g transform="rotate(1 42 8)">
			<rect
				x="38"
				y="5"
				width="11"
				height="8"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.1"
			/>
			<path d="M41 8 H46 M41 11 H45" stroke="var(--color-paper)" stroke-width="0.7" opacity="0.7" />
		</g>
		<g transform="translate(16 18)" fill="none" stroke="var(--color-ink)" stroke-width="0.9">
			<ellipse rx="5" ry="2" />
			<path d="M-3 -1 L-7 -3 M3 -1 L7 -3 M-3 1 L-7 3 M3 1 L7 3" />
			<circle cx="-7" cy="-3" r="1.5" />
			<circle cx="7" cy="-3" r="1.5" />
			<circle cx="-7" cy="3" r="1.5" />
			<circle cx="7" cy="3" r="1.5" />
		</g>
		<path d="M11 5 L26 15 L43 5" fill="none" stroke="var(--color-tie-red)" stroke-width="0.9" />
		<circle
			cx="11"
			cy="5"
			r="1.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.6"
		/>
		<circle
			cx="26"
			cy="15"
			r="1.2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="0.6"
		/>
		<circle
			cx="43"
			cy="5"
			r="1.2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="0.6"
		/>
	</g>

	<!-- the strike-alarm panel under the siren -->
	<g transform="translate(172 10) rotate(-1 28 12)">
		<rect x="2" y="2" width="56" height="24" rx="2.5" fill="var(--color-ink)" />
		<rect
			width="56"
			height="24"
			rx="2.5"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="4"
			y="4"
			width="48"
			height="4"
			fill="url(#{UID}-hazard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<path d="M8 15 H48" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
		<g transform="translate(28 16)" stroke="var(--color-ink)" stroke-width="1.4" fill="none">
			<path d="M-10 0 H10" />
			<circle cx="-10" cy="0" r="2" fill="var(--color-tie-red)" />
			<circle cx="10" cy="0" r="2" fill="var(--color-khaki)" />
		</g>
		<circle
			class="beacon"
			cx="9"
			cy="17"
			r="2.4"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			class="beacon"
			style:animation-delay="-0.8s"
			cx="47"
			cy="17"
			r="2.4"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>

	<!-- the paint booth -->
	<g transform="translate(232 12) rotate(1.2 28 13)">
		<rect x="2" y="2" width="56" height="26" rx="2.5" fill="var(--color-ink)" />
		<rect
			width="56"
			height="26"
			rx="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="3"
			y="3"
			width="50"
			height="5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.2"
		/>
		<g class="curtain">
			<path
				d="M4 8 Q8 17 4 26 L11 26 Q14 17 10 8 Z"
				fill="var(--color-flag-blue)"
				opacity="0.7"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path
				d="M52 8 Q48 17 52 26 L45 26 Q42 17 46 8 Z"
				fill="var(--color-flag-blue)"
				opacity="0.7"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
		<g transform="translate(28 15)">
			<path d="M0 -5 V0" stroke="var(--color-ink)" stroke-width="1.2" />
			<ellipse
				rx="7"
				ry="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path
				d="M-5 0 L-10 -3 M5 0 L10 -3 M-5 2 L-10 5 M5 2 L10 5"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
		<g class="mist" fill="var(--color-tie-red)" opacity="0.5">
			<circle cx="19" cy="18" r="1.6" />
			<circle cx="15" cy="15" r="1" />
		</g>
	</g>

	<!-- the battery charging wall -->
	<g transform="translate(294 12) rotate(-1.4 33 14)">
		<rect x="2" y="2" width="62" height="28" rx="2.5" fill="var(--color-ink)" />
		<rect
			width="62"
			height="28"
			rx="2.5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.4"
		/>
		<rect
			x="3"
			y="3"
			width="56"
			height="6"
			rx="1.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path d="M29 4 L25 8 H28 L26 12 L31 7 H28 Z" fill="var(--color-ink)" />
		{#each cells as level, index (index)}
			{@const col = index % 3}
			{@const row = Math.floor(index / 3)}
			<g transform="translate({12 + col * 19} {18 + row * 7})">
				<rect
					x="-6"
					y="-3"
					width="12"
					height="6"
					rx="1.4"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<rect x="-2" y="-4" width="4" height="1.4" fill="var(--color-ink)" />
				<rect
					class="cell-fill"
					style:animation-delay="{-index * 0.35}s"
					x="-4.5"
					y={3 - level * 0.42}
					width="9"
					height={level * 0.42}
					fill={index % 2 === 0 ? 'var(--color-khaki)' : 'var(--color-flag-blue)'}
				/>
			</g>
		{/each}
	</g>

	<!-- conduit running down the sides -->
	{#each [7, 393] as x (x)}
		<path d="M{x} 10 V258" stroke="var(--color-ink)" stroke-width="8" />
		<path d="M{x} 10 V258" stroke="var(--color-banner-slate)" stroke-width="4" />
		<path d="M{x - 1.2} 10 V258" stroke="var(--color-paper)" stroke-width="1" opacity="0.4" />
		<path
			d="M{x} 258 q0 10 {x < 200 ? 14 : -14} 10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="8"
		/>
		<path
			d="M{x} 258 q0 10 {x < 200 ? 14 : -14} 10"
			fill="none"
			stroke="var(--color-banner-slate)"
			stroke-width="4"
		/>
	{/each}

	<!-- mid-wall dressing, seen through empty pads -->
	<g opacity="0.55">
		<g transform="translate(48 74) rotate(-3)">
			<rect x="2" y="2" width="34" height="42" fill="var(--color-ink)" opacity="0.4" />
			<rect
				width="34"
				height="42"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect y="5" width="34" height="4" fill="var(--color-tie-red)" />
			<path
				d="M7 18 Q17 6 27 18 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path
				d="M4 24 H30 M4 28 H26 M4 32 H29"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.5"
			/>
			<circle cx="17" cy="38" r="2" fill="var(--color-khaki)" />
		</g>
		<g transform="translate(318 78) rotate(2)">
			<rect x="2" y="2" width="36" height="30" fill="var(--color-ink)" opacity="0.4" />
			<rect
				width="36"
				height="30"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#each [8, 18, 28] as x (x)}
				<path d="M{x} 5 V10" stroke="var(--color-ink)" stroke-width="1.6" />
				<path
					d="M{x - 3} 10 V20"
					stroke="var(--color-banner-slate)"
					stroke-width="2.4"
					stroke-linecap="round"
				/>
			{/each}
			<path d="M3 25 H33" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>
		<g transform="translate(92 62)">
			<circle r="10" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="2.4" />
			<circle r="1.4" fill="var(--color-ink)" />
			<path
				d="M0 0 L0 -6 M0 0 L5 2"
				stroke="var(--color-ink)"
				stroke-width="1.4"
				stroke-linecap="round"
			/>
			{#each [0, 90, 180, 270] as angle (angle)}
				<path
					d="M0 -8.5 L0 -7"
					stroke="var(--color-ink)"
					stroke-width="1"
					transform="rotate({angle})"
				/>
			{/each}
		</g>
		<g transform="translate(352 130)">
			<rect
				x="-5"
				y="-14"
				width="10"
				height="22"
				rx="4"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect x="-3" y="-18" width="6" height="5" rx="1" fill="var(--color-ink)" />
			<path d="M-4 -7 H4" stroke="var(--color-paper)" stroke-width="1.4" opacity="0.6" />
		</g>
		<g transform="translate(200 70)">
			<path d="M0 0 V18" stroke="var(--color-ink)" stroke-width="2" />
			<path
				d="M-6 18 H6 L0 26 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<circle
				cx="0"
				cy="0"
				r="3"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
		</g>
	</g>

	<!-- a faded drone stencil painted on the wall -->
	<g
		transform="translate(200 160)"
		opacity="0.07"
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.4"
	>
		<ellipse rx="34" ry="12" />
		<path d="M-30 -6 L-52 -18 M30 -6 L52 -18 M-30 6 L-52 18 M30 6 L52 18" />
		<circle cx="-52" cy="-18" r="8" />
		<circle cx="52" cy="-18" r="8" />
		<circle cx="-52" cy="18" r="8" />
		<circle cx="52" cy="18" r="8" />
		<path d="M-20 10 L-12 24 H12 L20 10" />
	</g>

	<!-- crates by the wall, stencilled with two of the contract drones -->
	<g transform="translate(42 258)">
		<g transform="rotate(-2 16 20)">
			<rect
				x="0"
				y="8"
				width="32"
				height="24"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M0 13 H32 M0 27 H32 M16 8 V32"
				stroke="var(--color-mustard)"
				stroke-width="1.6"
				opacity="0.8"
			/>
			<text class="stencil" x="16" y="23" text-anchor="middle" font-size="4.4" letter-spacing="0.2">
				{droneName(crateDrone[0]).toUpperCase()}
			</text>
		</g>
		<g transform="rotate(2 42 26)">
			<rect
				x="30"
				y="16"
				width="26"
				height="20"
				rx="1.5"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M30 21 H56 M30 31 H56" stroke="var(--color-ink)" stroke-width="1" opacity="0.4" />
			<text class="stencil" x="43" y="29" text-anchor="middle" font-size="4" letter-spacing="0.1">
				{droneName(crateDrone[1]).toUpperCase()}
			</text>
		</g>
	</g>
	<g transform="translate(320 258)">
		<g transform="rotate(1.5 18 22)">
			<rect
				x="0"
				y="10"
				width="36"
				height="22"
				rx="1.5"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M0 15 H36 M0 27 H36 M18 10 V32"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.35"
			/>
			<text class="stencil" x="18" y="23" text-anchor="middle" font-size="4.4" letter-spacing="0.2">
				{droneName(crateDrone[2]).toUpperCase()}
			</text>
		</g>
	</g>

	<!-- the five stock silos along the floor, glowing with what is in them -->
	{#each silos as silo (silo.resource)}
		<g transform="translate({silo.x} 0)">
			<path d="M0 272 V252" stroke="var(--color-ink)" stroke-width="5" stroke-linecap="round" />
			<path
				d="M0 272 V252"
				stroke="var(--color-banner-slate)"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			<rect
				x="-10"
				y="272"
				width="20"
				height="26"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x="-7"
				y="275"
				width="14"
				height="20"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<rect
				x="-7"
				y={295 - 20 * silo.level}
				width="14"
				height={20 * silo.level}
				rx="1.5"
				fill={RESOURCE_COLOR[silo.resource]}
				opacity="0.85"
			/>
			<rect
				x="-7"
				y={295 - 20 * silo.level}
				width="14"
				height="1.6"
				fill="var(--color-paper)"
				opacity="0.45"
			/>
			<circle
				cx="0"
				cy="270"
				r="2.2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		</g>
	{/each}

	<!-- tool cart, pallet and floor clutter -->
	<g transform="translate(272 262)">
		<rect
			x="0"
			y="4"
			width="26"
			height="20"
			rx="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="2"
			y="8"
			width="22"
			height="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle cx="6" cy="26" r="3" fill="var(--color-ink)" />
		<circle cx="20" cy="26" r="3" fill="var(--color-ink)" />
		<path
			d="M16 4 V-6 L22 -10"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
		/>
		<path d="M22 -10 a2.4 2.4 0 1 0 0 4" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
	</g>
	<g transform="translate(100 282)">
		<rect
			x="0"
			y="0"
			width="24"
			height="8"
			rx="1"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path d="M4 8 V12 M20 8 V12" stroke="var(--color-ink)" stroke-width="2" />
	</g>
	<ellipse cx="180" cy="290" rx="14" ry="2.6" fill="var(--color-ink)" opacity="0.18" />
	<path
		d="M216 292 l9 -3 M225 289 l3 1"
		stroke="var(--color-banner-slate)"
		stroke-width="2"
		stroke-linecap="round"
	/>
	<g fill="var(--color-ink)">
		<circle cx="248" cy="286" r="1" />
		<circle cx="254" cy="291" r="0.8" />
		<circle cx="120" cy="292" r="0.9" />
	</g>

	<!-- steam curling off the floor grate -->
	<g class="hangar-steam" fill="var(--color-paper)" opacity="0.7">
		<circle cx="240" cy="286" r="2.6" />
		<circle cx="246" cy="281" r="1.8" />
	</g>
	<g class="hangar-steam" fill="var(--color-paper)" opacity="0.7" style:animation-delay="-1.8s">
		<circle cx="96" cy="288" r="2.2" />
		<circle cx="101" cy="283" r="1.5" />
	</g>
</svg>

<style>
	.stencil {
		font-family: var(--font-display);
		font-weight: 700;
		fill: var(--color-ink);
		opacity: 0.7;
	}

	.prop {
		transform-box: fill-box;
		transform-origin: center;
		animation: hangar-prop 4.8s ease-in-out infinite alternate;
	}

	.cell-fill {
		animation: hangar-charge 2.6s ease-in-out infinite;
	}

	.curtain {
		transform-box: fill-box;
		transform-origin: top center;
		animation: hangar-curtain 4s ease-in-out infinite alternate;
	}

	.mist {
		animation: hangar-mist 2.4s ease-out infinite;
	}

	.beacon {
		animation: hangar-beacon 2.2s steps(1) infinite;
	}

	.hangar-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: hangar-puff 3.6s ease-out infinite;
	}

	.hangar-calm .prop,
	.hangar-calm .cell-fill,
	.hangar-calm .curtain,
	.hangar-calm .mist,
	.hangar-calm .beacon,
	.hangar-calm .hangar-steam {
		animation: none;
	}

	@keyframes hangar-prop {
		from {
			transform: rotate(-8deg);
		}
		to {
			transform: rotate(8deg);
		}
	}

	@keyframes hangar-charge {
		50% {
			opacity: 0.5;
		}
	}

	@keyframes hangar-curtain {
		from {
			transform: skewX(-1.2deg);
		}
		to {
			transform: skewX(1.2deg);
		}
	}

	@keyframes hangar-mist {
		0% {
			transform: translate(0, 0) scale(0.6);
			opacity: 0;
		}
		30% {
			opacity: 0.55;
		}
		100% {
			transform: translate(6px, -4px) scale(1.2);
			opacity: 0;
		}
	}

	@keyframes hangar-puff {
		0% {
			transform: translateY(3px) scale(0.7);
			opacity: 0;
		}
		35% {
			opacity: 0.55;
		}
		100% {
			transform: translateY(-8px) scale(1.15);
			opacity: 0;
		}
	}

	@keyframes hangar-beacon {
		0%,
		60% {
			opacity: 1;
		}
		61%,
		100% {
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.prop,
		.cell-fill,
		.curtain,
		.mist,
		.beacon,
		.hangar-steam {
			animation: none;
		}
	}
</style>
