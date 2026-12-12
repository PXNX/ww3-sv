<!--
	The Drone Works hangar as a sticker-collage cross-section: a mission board and a propeller
	rack on the left wall, the strike siren over the bay, a paint booth with a drone on its hook,
	and a battery charging wall on the right. On the floor the conveyor carries two half-built
	quadcopters past a fitter, a painter sprays the booth, and crates stencilled with the three
	contract drones wait by the door. Every panel is a tilted paper card with a hard ink shadow.
	Purely decorative: hidden from screen readers, no pointer events, ambient loops stop under
	reduced motion.
-->
<script lang="ts">
	import type { DroneId } from '#lib/game/droneworks/config.js';
	import DroneworksDrone from './DroneworksDrone.svelte';
	import { droneName } from './droneworksText.js';

	let {
		drone = 'flamingo',
		reducedMotion = false,
		class: className = ''
	}: {
		drone?: DroneId;
		reducedMotion?: boolean;
		class?: string;
	} = $props();

	const uid = $props.id();
	const lamps = [64, 350];
	const truss = Array.from(
		{ length: 20 },
		(_, index) => `M${index * 21} 8 L${index * 21 + 10.5} 20 L${index * 21 + 21} 8`
	).join(' ');
	const propSlots = [
		{ x: 0, y: 0 },
		{ x: 1, y: 0 },
		{ x: 2, y: 0 },
		{ x: 0, y: 1 },
		{ x: 1, y: 1 },
		{ x: 2, y: 1 }
	];
	const cells = [8, 12, 6, 10, 14, 7];
	const crateDrone: DroneId[] = ['flamingo', 'freyja', 'pelikan'];
</script>

<svg
	class="hangar {className}"
	class:hangar-calm={reducedMotion}
	viewBox="0 0 420 200"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<pattern id="{uid}-floor" width="28" height="14" patternUnits="userSpaceOnUse">
			<rect width="28" height="14" fill="var(--color-sand)" />
			<path
				d="M0 0 H28 M0 14 H28 M14 0 V14"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				opacity="0.18"
			/>
		</pattern>
		<pattern id="{uid}-hazard" width="14" height="8" patternUnits="userSpaceOnUse">
			<rect width="14" height="8" fill="var(--color-mustard)" />
			<path d="M-2 8 L6 0 M6 8 L14 0" stroke="var(--color-ink)" stroke-width="3" />
		</pattern>
		<pattern id="{uid}-cork" width="7" height="7" patternUnits="userSpaceOnUse">
			<rect width="7" height="7" fill="var(--color-sand)" />
			<circle cx="2" cy="3" r="0.7" fill="var(--color-ink)" opacity="0.25" />
			<circle cx="5" cy="6" r="0.5" fill="var(--color-ink)" opacity="0.2" />
		</pattern>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="var(--color-explosion-yellow)" stop-opacity="0.45" />
			<stop offset="1" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<!-- the hangar wall and its wainscot -->
	<rect width="420" height="152" fill="var(--color-paper)" />
	<rect y="118" width="420" height="34" fill="var(--color-sand)" />
	<path d="M0 118 H420" stroke="var(--color-ink)" stroke-width="2" />
	<g stroke="var(--color-ink)" stroke-width="1" opacity="0.08">
		{#each [42, 84, 126, 168, 252, 294, 336, 378] as x (x)}
			<path d="M{x} 0 V118" />
		{/each}
	</g>

	<!-- the roof truss -->
	<path d="M0 8 H420" stroke="var(--color-ink)" stroke-width="8" />
	<path d="M0 8 H420" stroke="var(--color-banner-slate)" stroke-width="3.5" />
	<path
		d={truss}
		fill="none"
		stroke="var(--color-ink)"
		stroke-width="2.4"
		stroke-linejoin="round"
	/>
	<g fill="var(--color-banner-slate)" stroke="var(--color-ink)" stroke-width="1">
		{#each [42, 126, 210, 294, 378] as x (x)}
			<circle cx={x} cy="8" r="2.2" />
		{/each}
	</g>

	<!-- hanging cone lamps -->
	{#each lamps as x, index (x)}
		<g class="lamp" style:animation-delay="{-index * 1.4}s">
			<path d="M{x} 8 V14" stroke="var(--color-ink)" stroke-width="2.2" />
			<ellipse cx={x} cy="24" rx="18" ry="9" fill="url(#{uid}-glow)" />
			<path
				d="M{x - 10} 20 L{x} 13 L{x + 10} 20 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
				stroke-linejoin="round"
			/>
			<circle
				cx={x}
				cy="19"
				r="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>
	{/each}

	<!-- the mission board, pinned with drone sketches and red string -->
	<g transform="rotate(-2 58 58)">
		<rect x="22" y="30" width="78" height="64" rx="3" fill="var(--color-ink)" />
		<rect
			x="20"
			y="28"
			width="78"
			height="64"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<rect x="24" y="32" width="70" height="56" fill="url(#{uid}-cork)" opacity="0.55" />
		<g transform="rotate(2 40 46)">
			<rect
				x="28"
				y="38"
				width="25"
				height="18"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M32 43 H49 M32 46 H46 M32 49 H48"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.5"
			/>
		</g>
		<g transform="rotate(-3 68 49)">
			<rect
				x="58"
				y="40"
				width="21"
				height="15"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M61 45 H76 M61 48 H73" stroke="var(--color-ink)" stroke-width="1" opacity="0.6" />
		</g>
		<g transform="translate(44 72)" fill="none" stroke="var(--color-ink)" stroke-width="1.4">
			<ellipse rx="10" ry="3.6" />
			<path d="M-6 -2 L-14 -6 M6 -2 L14 -6 M-6 2 L-14 6 M6 2 L14 6" />
			<circle cx="-14" cy="-6" r="3" />
			<circle cx="14" cy="-6" r="3" />
			<circle cx="-14" cy="6" r="3" />
			<circle cx="14" cy="6" r="3" />
		</g>
		<path d="M52 44 L64 60 L78 47" fill="none" stroke="var(--color-tie-red)" stroke-width="1.4" />
		<circle
			cx="52"
			cy="44"
			r="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="64"
			cy="60"
			r="2"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<circle
			cx="78"
			cy="47"
			r="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
	</g>

	<!-- the propeller rack -->
	<g transform="rotate(1.4 148 62)">
		<rect x="112" y="32" width="76" height="64" rx="3" fill="var(--color-ink)" />
		<rect
			x="110"
			y="30"
			width="76"
			height="64"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<rect
			x="114"
			y="34"
			width="68"
			height="10"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<g transform="translate(148 39)" stroke="var(--color-paper)" stroke-width="1.5">
			<ellipse rx="7" ry="1.6" />
			<ellipse rx="1.6" ry="7" />
			<circle r="1.4" fill="var(--color-explosion-yellow)" stroke="none" />
		</g>
		{#each propSlots as prop (prop.x + '-' + prop.y)}
			<g transform="translate({126 + prop.x * 22} {58 + prop.y * 24})">
				<path d="M0 -7 V0" stroke="var(--color-ink)" stroke-width="1.6" />
				<circle cy="1" r="2" fill="var(--color-ink)" />
				<g
					class="prop"
					style:animation-delay="{-((prop.x + prop.y * 3) * 0.23)}s"
					transform="translate(0 4)"
				>
					<ellipse
						rx="9"
						ry="2.2"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1.4"
						transform="rotate(24)"
					/>
					<ellipse
						rx="2.2"
						ry="9"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1.4"
						transform="rotate(24)"
					/>
					<circle
						r="1.6"
						fill="var(--color-explosion-yellow)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
				</g>
			</g>
		{/each}
	</g>

	<!-- the battery charging wall -->
	<g transform="rotate(-1.6 366 65)">
		<rect x="330" y="30" width="76" height="70" rx="3" fill="var(--color-ink)" />
		<rect
			x="328"
			y="28"
			width="76"
			height="70"
			rx="3"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<rect
			x="332"
			y="32"
			width="68"
			height="10"
			rx="2"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M364 34 L359 39 H363 L361 44 L367 38 H363 Z" fill="var(--color-ink)" />
		{#each cells as level, index (index)}
			{@const col = index % 3}
			{@const row = Math.floor(index / 3)}
			<g transform="translate({340 + col * 20} {52 + row * 24})">
				<rect
					x="-7"
					y="-8"
					width="14"
					height="18"
					rx="2"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<rect x="-3" y="-10" width="6" height="3" rx="1" fill="var(--color-ink)" />
				<rect
					class="cell-fill"
					style:animation-delay="{-index * 0.4}s"
					x="-5"
					y={8 - level}
					width="10"
					height={level}
					fill={index % 2 === 0 ? 'var(--color-khaki)' : 'var(--color-flag-blue)'}
				/>
				<path
					d="M-2 -1 L-4 3 H-1 L-3 7"
					stroke="var(--color-explosion-yellow)"
					stroke-width="1.2"
					fill="none"
				/>
			</g>
		{/each}
		<path d="M340 98 q6 12 18 5 t18 3" fill="none" stroke="var(--color-ink)" stroke-width="2.2" />
	</g>

	<!-- the paint booth -->
	<g>
		<path d="M250 152 V76 H322 V152" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<rect
			x="254"
			y="80"
			width="64"
			height="72"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path d="M254 84 H318" stroke="var(--color-ink)" stroke-width="2.6" />
		<g class="curtain">
			<path
				d="M256 84 Q262 118 254 150 L266 150 Q270 118 264 84 Z"
				fill="var(--color-flag-blue)"
				opacity="0.72"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path
				d="M316 84 Q310 118 316 150 L306 150 Q302 118 308 84 Z"
				fill="var(--color-flag-blue)"
				opacity="0.72"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
		</g>
		<g transform="translate(286 118) rotate(-6)">
			<path d="M0 -20 V-8" stroke="var(--color-ink)" stroke-width="1.8" />
			<DroneworksDrone drone="flamingo" progress={1} scale={0.62} {reducedMotion} />
		</g>
		<g class="mist" fill="var(--color-tie-red)" opacity="0.5">
			<circle cx="278" cy="112" r="2.4" />
			<circle cx="272" cy="106" r="1.6" />
			<circle cx="282" cy="104" r="1.2" />
		</g>
		<g transform="translate(272 68)">
			<rect
				width="28"
				height="10"
				rx="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<path d="M5 5 H23" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>
	</g>

	<!-- the wall beacons -->
	{#each [104, 320] as x, index (x)}
		<g transform="translate({x} 108)">
			<path d="M-6 2 H6 L11 12 H-11 Z" fill="var(--color-explosion-yellow)" opacity="0.25" />
			<rect
				x="-7"
				y="-3"
				width="14"
				height="5"
				rx="1.5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path
				class="beacon"
				style:animation-delay="{-index * 0.8}s"
				d="M-6 -3 Q-6 -12 0 -12 Q6 -12 6 -3 Z"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
				stroke-linejoin="round"
			/>
		</g>
	{/each}

	<!-- the strike siren on the beam -->
	<g transform="translate(196 6)">
		<rect
			x="0"
			y="6"
			width="12"
			height="8"
			rx="2"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path
			d="M12 8 H30 L44 2 V22 L30 16 H12 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<ellipse
			cx="44"
			cy="12"
			rx="2.6"
			ry="10"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<path
			class="siren-wave"
			d="M50 6 Q56 12 50 18 M56 2 Q65 12 56 22"
			fill="none"
			stroke="var(--color-tie-red)"
			stroke-width="2"
			stroke-linecap="round"
		/>
	</g>

	<!-- the conveyor with two half-built quadcopters -->
	<g>
		<path
			d="M92 150 V166 M218 150 V166"
			stroke="var(--color-ink)"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<rect
			x="78"
			y="136"
			width="154"
			height="14"
			rx="3"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2.6"
		/>
		<path
			class="tread"
			d="M84 143 H228"
			stroke="var(--color-explosion-yellow)"
			stroke-width="2"
			stroke-dasharray="6 8"
			opacity="0.7"
		/>
		<g transform="translate(122 132)">
			<rect
				x="-16"
				y="10"
				width="32"
				height="4"
				rx="1"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<DroneworksDrone {drone} progress={0.42} scale={0.72} {reducedMotion} />
		</g>
		<g transform="translate(186 130)">
			<rect
				x="-16"
				y="12"
				width="32"
				height="4"
				rx="1"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<DroneworksDrone {drone} progress={0.78} scale={0.72} {reducedMotion} />
		</g>
		<path
			d="M162 136 V114 H176"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
			stroke-linecap="round"
		/>
		<circle
			cx="176"
			cy="114"
			r="3"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
	</g>

	<!-- the fitter -->
	<g transform="translate(54 178)">
		<ellipse cy="1" rx="13" ry="3" fill="var(--color-ink)" opacity="0.14" />
		<path
			d="M-6 0 V-14 M6 0 V-14"
			stroke="var(--color-ink)"
			stroke-width="7"
			stroke-linecap="round"
		/>
		<path
			d="M-6 0 V-14 M6 0 V-14"
			stroke="var(--color-khaki)"
			stroke-width="3.5"
			stroke-linecap="round"
		/>
		<path
			d="M-10 -1 H-3 M3 -1 H10"
			stroke="var(--color-ink)"
			stroke-width="4.5"
			stroke-linecap="round"
		/>
		<path
			d="M-9 -14 Q-11 -34 0 -36 Q11 -34 9 -14 Z"
			fill="var(--color-khaki)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<rect
			x="-6"
			y="-32"
			width="12"
			height="8"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<path d="M-6 -30 L-9 -34 M6 -30 L9 -34" stroke="var(--color-ink)" stroke-width="1.8" />
		<path
			d="M-8 -28 Q-15 -22 -13 -14"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		<path
			d="M-8 -28 Q-15 -22 -13 -14"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="2.6"
			stroke-linecap="round"
		/>
		<g
			transform="translate(-13 -14) rotate(-24)"
			stroke="var(--color-ink)"
			stroke-width="2"
			fill="none"
		>
			<path d="M0 0 H9" />
			<path d="M9 -3 a3.4 3.4 0 1 0 0 6" />
		</g>
		<path
			d="M8 -28 Q14 -24 13 -18"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		<path
			d="M8 -28 Q14 -24 13 -18"
			fill="none"
			stroke="var(--color-khaki)"
			stroke-width="2.6"
			stroke-linecap="round"
		/>
		<circle
			cy="-43"
			r="7.5"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-8 -45 Q0 -54 8 -45 Z"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<path d="M8 -46 H13" stroke="var(--color-ink)" stroke-width="2.2" stroke-linecap="round" />
		<circle cx="-2.5" cy="-43" r="0.9" fill="var(--color-ink)" />
		<circle cx="2.5" cy="-43" r="0.9" fill="var(--color-ink)" />
		<path
			d="M-2 -40 Q0 -38.5 2 -40"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			stroke-linecap="round"
		/>
	</g>

	<!-- the painter -->
	<g transform="translate(238 178)">
		<ellipse cy="1" rx="12" ry="3" fill="var(--color-ink)" opacity="0.14" />
		<path
			d="M-5 0 V-14 M5 0 V-14"
			stroke="var(--color-ink)"
			stroke-width="7"
			stroke-linecap="round"
		/>
		<path
			d="M-5 0 V-14 M5 0 V-14"
			stroke="var(--color-flag-blue)"
			stroke-width="3.5"
			stroke-linecap="round"
		/>
		<path
			d="M-9 -1 H-2 M2 -1 H9"
			stroke="var(--color-ink)"
			stroke-width="4.5"
			stroke-linecap="round"
		/>
		<path
			d="M-8 -14 Q-10 -34 0 -36 Q10 -34 8 -14 Z"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M8 -28 Q17 -27 21 -23"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		<path
			d="M8 -28 Q17 -27 21 -23"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="2.6"
			stroke-linecap="round"
		/>
		<g transform="translate(23 -23) rotate(12)">
			<rect x="-3" y="-3" width="10" height="6" rx="1.5" fill="var(--color-ink)" />
			<path d="M7 0 H13" stroke="var(--color-ink)" stroke-width="2.4" />
			<path d="M-3 3 V8" stroke="var(--color-ink)" stroke-width="2" />
		</g>
		<path
			d="M-8 -28 Q-13 -24 -12 -18"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="5.5"
			stroke-linecap="round"
		/>
		<path
			d="M-8 -28 Q-13 -24 -12 -18"
			fill="none"
			stroke="var(--color-flag-blue)"
			stroke-width="2.6"
			stroke-linecap="round"
		/>
		<circle
			cy="-43"
			r="7.5"
			fill="var(--color-skin)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M-8 -45 Q0 -54 8 -45 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
			stroke-linejoin="round"
		/>
		<rect
			x="-1"
			y="-45"
			width="9"
			height="6"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.6"
		/>
		<circle cx="-2.5" cy="-42" r="0.9" fill="var(--color-ink)" />
		<circle cx="2.5" cy="-42" r="0.9" fill="var(--color-ink)" />
	</g>

	<!-- crates stencilled with the three contract drones -->
	<g transform="translate(330 148)">
		<g transform="rotate(-2 20 30)">
			<rect
				x="0"
				y="16"
				width="40"
				height="30"
				rx="2"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.4"
			/>
			<path
				d="M0 22 H40 M0 40 H40 M20 16 V46"
				stroke="var(--color-mustard)"
				stroke-width="2"
				opacity="0.8"
			/>
			<text class="stencil" x="20" y="35" text-anchor="middle" font-size="5.2" letter-spacing="0.3">
				{droneName(crateDrone[0]).toUpperCase()}
			</text>
		</g>
		<g transform="rotate(2 56 38)">
			<rect
				x="38"
				y="26"
				width="34"
				height="24"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<path
				d="M38 32 H72 M38 44 H72 M55 26 V50"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.4"
			/>
			<text class="stencil" x="55" y="40" text-anchor="middle" font-size="4.6" letter-spacing="0.2">
				{droneName(crateDrone[1]).toUpperCase()}
			</text>
		</g>
		<g transform="rotate(-1 40 8)">
			<rect
				x="20"
				y="0"
				width="36"
				height="20"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<path
				d="M20 5 H56 M20 15 H56 M38 0 V20"
				stroke="var(--color-ink)"
				stroke-width="1.2"
				opacity="0.35"
			/>
			<text class="stencil" x="38" y="12" text-anchor="middle" font-size="4.4" letter-spacing="0.2">
				{droneName(crateDrone[2]).toUpperCase()}
			</text>
		</g>
		<path d="M6 47 H62" stroke="var(--color-ink)" stroke-width="2" opacity="0.35" />
	</g>

	<!-- the floor: planks, hazard tape and workshop clutter -->
	<rect y="152" width="420" height="48" fill="url(#{uid}-floor)" />
	<rect y="152" width="420" height="8" fill="url(#{uid}-hazard)" />
	<path d="M0 152 H420" stroke="var(--color-ink)" stroke-width="3" />
	<path d="M0 160 H420" stroke="var(--color-ink)" stroke-width="2" />
	<ellipse cx="38" cy="190" rx="16" ry="3.4" fill="var(--color-ink)" opacity="0.18" />
	<ellipse cx="200" cy="186" rx="9" ry="2.2" fill="var(--color-ink)" opacity="0.12" />
	<g stroke="var(--color-ink)" stroke-width="1.4" opacity="0.5">
		<path d="M120 168 H300" />
		<path d="M150 182 V196 M270 176 V196" />
	</g>
	<path d="M220 166 q18 9 38 3 t38 -1" fill="none" stroke="var(--color-ink)" stroke-width="2" />
	<g fill="var(--color-ink)">
		<circle cx="310" cy="190" r="1.2" />
		<circle cx="316" cy="186" r="0.9" />
		<circle cx="86" cy="192" r="1" />
	</g>
	<g transform="translate(196 184)">
		<rect
			x="0"
			y="0"
			width="22"
			height="12"
			rx="2"
			fill="var(--color-tie-red)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M5 0 V-3 H17 V0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M0 5 H22" stroke="var(--color-ink)" stroke-width="1.5" />
	</g>
</svg>

<style>
	.stencil {
		font-family: var(--font-display);
		font-weight: 700;
		fill: var(--color-ink);
		opacity: 0.7;
	}

	.lamp {
		transform-box: fill-box;
		transform-origin: top center;
		animation: hangar-sway 5.4s ease-in-out infinite alternate;
	}

	.prop {
		transform-box: fill-box;
		transform-origin: center;
		animation: hangar-prop 4.6s ease-in-out infinite alternate;
	}

	.cell-fill {
		animation: hangar-charge 2.4s ease-in-out infinite;
	}

	.curtain {
		transform-box: fill-box;
		transform-origin: top center;
		animation: hangar-curtain 3.8s ease-in-out infinite alternate;
	}

	.mist {
		animation: hangar-mist 2.2s ease-out infinite;
	}

	.beacon {
		animation: hangar-beacon 2.2s steps(1) infinite;
	}

	.siren-wave {
		animation: hangar-siren 2.8s ease-out infinite;
	}

	.tread {
		animation: hangar-tread 1.1s linear infinite;
	}

	.hangar-calm .lamp,
	.hangar-calm .prop,
	.hangar-calm .cell-fill,
	.hangar-calm .curtain,
	.hangar-calm .mist,
	.hangar-calm .beacon,
	.hangar-calm .siren-wave,
	.hangar-calm .tread {
		animation: none;
	}

	@keyframes hangar-sway {
		from {
			transform: rotate(-1.4deg);
		}
		to {
			transform: rotate(1.4deg);
		}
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
			opacity: 0.55;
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

	@keyframes hangar-siren {
		0% {
			opacity: 0.35;
			transform: scaleX(0.8);
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0.35;
			transform: scaleX(1.1);
		}
	}

	@keyframes hangar-tread {
		to {
			stroke-dashoffset: -14;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.lamp,
		.prop,
		.cell-fill,
		.curtain,
		.mist,
		.beacon,
		.siren-wave,
		.tread {
			animation: none;
		}
	}
</style>
