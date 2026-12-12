<!--
	The leak patrol's beat: a cutaway of the West Wing. Outside on the left, the neoclassical
	facade with its portico, columns and flag, and the press van on the driveway. Inside: the Oval
	Office desk with the seal, a marble corridor with portraits and chandeliers, and the press
	room with its podium, microphones, backdrop seal and cameras. A sprinkler run crosses the
	ceiling with a valve, a gauge and a drip. Purely decorative: hidden from screen readers, no
	pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	import LeakPatrolGauge from '#lib/components/LeakPatrolGauge.svelte';
	import LeakPatrolPatrolTruck from '#lib/components/LeakPatrolPatrolTruck.svelte';

	let {
		level = 0,
		class: className = ''
	}: {
		/** Leak pressure, 0 to 1: the dial needle and the drip answer to it */
		level?: number;
		class?: string;
	} = $props();

	const uid = $props.id();
	const chandeliers = [160, 272];
	const portraits = [
		{ x: 136, y: 21, w: 30, h: 23 },
		{ x: 177, y: 23, w: 24, h: 19 }
	];
	const mics = [
		{ x: 343, tipX: 336, tipY: 41 },
		{ x: 349, tipX: 347, tipY: 38 },
		{ x: 355, tipX: 357, tipY: 39 },
		{ x: 361, tipX: 365, tipY: 42 }
	];
	const cameras = [
		{ x: 386, y: 63 },
		{ x: 407, y: 65 }
	];
	const columns = [18, 38, 58, 78, 98];
	const brackets = [150, 230, 310, 395];
	const sprinklers = [170, 250, 350];
</script>

<svg
	class="westwing-scene {className}"
	viewBox="0 0 420 96"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="1.5" y="1.5" width="417" height="93" rx="9" />
		</clipPath>
		<pattern id="{uid}-marble" width="16" height="13" patternUnits="userSpaceOnUse">
			<rect width="16" height="13" fill="var(--color-paper)" />
			<rect width="8" height="6.5" fill="var(--color-sand)" />
			<rect x="8" y="6.5" width="8" height="6.5" fill="var(--color-sand)" />
			<path
				d="M0 0 H16 M0 6.5 H16 M0 13 H16 M0 0 V13 M8 0 V13"
				stroke="var(--color-ink)"
				stroke-width="0.5"
				opacity="0.25"
			/>
		</pattern>
		<pattern id="{uid}-carpet" width="6" height="6" patternUnits="userSpaceOnUse">
			<rect width="6" height="6" fill="var(--color-tie-red)" />
			<path d="M0 3 H6" stroke="var(--color-ink)" stroke-width="0.6" opacity="0.3" />
		</pattern>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the sky over the White House, and the lawn -->
		<rect width="128" height="78" fill="var(--color-sky)" />
		<circle
			cx="106"
			cy="13"
			r="6.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path
			d="M14 15 Q14 10 20 10 Q23 5 29 8 Q35 7 35 12 Q40 12 40 15 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linejoin="round"
		/>
		<path
			d="M70 23 Q70 19 75 19 Q77 15 82 17 Q87 17 87 21 Q91 21 91 23 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
			stroke-linejoin="round"
		/>
		<rect y="76" width="128" height="20" fill="var(--color-khaki)" />
		<path
			d="M0 96 Q36 79 128 86 V96 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M0 76 H128" stroke="var(--color-ink)" stroke-width="2" />

		<!-- the White House: the block, the portico with its pediment and columns -->
		<rect x="9" y="35" width="112" height="41" fill="var(--color-ink)" opacity="0.22" />
		<rect
			x="6"
			y="33"
			width="112"
			height="41"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="4"
			y="29"
			width="116"
			height="5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.2"
		/>
		<path
			d="M16 29 L62 13 L108 29 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path
			d="M26 27 L62 16 L98 27 Z"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1.2"
			opacity="0.45"
		/>
		<rect
			x="9"
			y="42"
			width="6"
			height="10"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<rect
			x="109"
			y="42"
			width="6"
			height="10"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path
			d="M54 70 V54 Q54 45 62 45 Q70 45 70 54 V70 Z"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M62 47 V70" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.6" />
		{#each columns as x (x)}
			<rect
				{x}
				y="31"
				width="7"
				height="39"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x={x - 1.5}
				y="29"
				width="10"
				height="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<rect
				x={x - 1.5}
				y="68"
				width="10"
				height="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
			<path d="M{x + 3.5} 34 V65" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.3" />
		{/each}
		<rect
			x="12"
			y="70"
			width="100"
			height="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>
		<rect
			x="8"
			y="74"
			width="108"
			height="4"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1.8"
		/>

		<!-- the flag over the portico -->
		<path d="M62 13 V2" stroke="var(--color-ink)" stroke-width="2" />
		<circle
			cx="62"
			cy="2"
			r="1.6"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>
		<g class="flag-wave">
			<path
				d="M63 3 Q73 1 83 4 L83 12 Q73 9 63 11 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
				stroke-linejoin="round"
			/>
			<path
				d="M64 5.4 Q73 3.6 82 6 M64 7.8 Q73 6 82 8.4 M64 10.2 Q73 8.4 82 10.8"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="1.1"
			/>
			<rect
				x="63"
				y="3"
				width="6"
				height="4.4"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>

		<!-- the press van on the driveway -->
		<g transform="translate(26 93) scale(0.6)">
			<LeakPatrolPatrolTruck />
		</g>

		<!-- the interior: wall, wainscot and marble floor -->
		<rect x="128" width="292" height="96" fill="var(--color-paper)" />
		<g stroke="var(--color-ink)" stroke-width="1" opacity="0.07">
			{#each [144, 162, 180, 198, 216, 234, 252, 270, 288, 306, 324, 342, 360, 378, 396, 414] as x (x)}
				<path d="M{x} 13 V52" />
			{/each}
		</g>
		<rect x="128" y="52" width="292" height="18" fill="var(--color-sand)" />
		<path d="M128 52 H420" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M128 68 H420" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
		<rect x="128" y="70" width="292" height="26" fill="url(#{uid}-marble)" />
		<path d="M128 70 H420" stroke="var(--color-ink)" stroke-width="2.5" />
		<rect x="128" width="292" height="9" fill="var(--color-sand)" />
		<path d="M128 9 H420" stroke="var(--color-ink)" stroke-width="2" />
		<path d="M128 12 H420" stroke="var(--color-ink)" stroke-width="1" opacity="0.3" />

		<!-- the cutaway edge between outside and inside -->
		<path d="M128 0 V96" stroke="var(--color-ink)" stroke-width="3" />

		<!-- the portraits down the corridor -->
		{#each portraits as portrait (portrait.x)}
			<rect
				x={portrait.x + 3}
				y={portrait.y + 3}
				width={portrait.w}
				height={portrait.h}
				fill="var(--color-ink)"
				opacity="0.2"
			/>
			<rect
				x={portrait.x}
				y={portrait.y}
				width={portrait.w}
				height={portrait.h}
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x={portrait.x + 3}
				y={portrait.y + 3}
				width={portrait.w - 6}
				height={portrait.h - 6}
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<circle
				cx={portrait.x + portrait.w / 2}
				cy={portrait.y + 9}
				r="3.6"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
			<path
				d="M{portrait.x + 6} {portrait.y + portrait.h - 5} Q{portrait.x +
					portrait.w / 2} {portrait.y + 10} {portrait.x + portrait.w - 6} {portrait.y +
					portrait.h -
					5} Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		{/each}

		<!-- the marble doorway with its pilasters -->
		<path
			d="M222 70 V36 Q222 22 240 22 Q258 22 258 36 V70 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<path
			d="M228 70 V38 Q228 28 240 28 Q252 28 252 38 V70 Z"
			fill="var(--color-banner-slate)"
			opacity="0.3"
		/>
		<path d="M240 29 V70" stroke="var(--color-ink)" stroke-width="1.2" opacity="0.5" />
		<rect
			x="216"
			y="17"
			width="48"
			height="5"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		{#each [214, 258] as x (x)}
			<rect
				{x}
				y="22"
				width="8"
				height="48"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect
				x={x - 2}
				y="21"
				width="12"
				height="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<rect
				x={x - 2}
				y="66"
				width="12"
				height="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path d="M{x + 4} 27 V64" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.3" />
		{/each}

		<!-- the press room backdrop with the seal -->
		<rect x="305" y="20" width="110" height="34" fill="var(--color-ink)" opacity="0.15" />
		<rect
			x="302"
			y="17"
			width="110"
			height="34"
			rx="2"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<rect
			x="307"
			y="22"
			width="100"
			height="24"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="1"
			opacity="0.3"
		/>
		<circle
			cx="357"
			cy="33"
			r="12.5"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="357"
			cy="33"
			r="9"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.4"
		/>
		<path
			d="M350 34 Q357 26 364 34 M352 37 Q357 32 362 37"
			fill="none"
			stroke="var(--color-paper)"
			stroke-width="1.4"
			stroke-linecap="round"
		/>
		<path
			d="M357 28 l1.3 2.6 2.9 .4 -2.1 2 .5 2.9 -2.6 -1.4 -2.6 1.4 .5 -2.9 -2.1 -2 2.9 -.4 z"
			fill="var(--color-paper)"
		/>

		<!-- the sprinkler run across the ceiling, with the valve, the gauge and a drip -->
		<path d="M128 13 H420" stroke="var(--color-ink)" stroke-width="7" />
		<path d="M128 13 H420" stroke="var(--color-khaki)" stroke-width="4" />
		<path d="M128 11.5 H420" stroke="var(--color-paper)" stroke-width="1" opacity="0.35" />
		{#each brackets as x (x)}
			<rect
				x={x - 3}
				y="9"
				width="6"
				height="8"
				rx="1"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.4"
			/>
		{/each}
		<circle cx="212" cy="13" r="6" fill="none" stroke="var(--color-ink)" stroke-width="3" />
		<circle cx="212" cy="13" r="6" fill="none" stroke="var(--color-tie-red)" stroke-width="1.8" />
		<path d="M204 13 H220 M212 5 V21" stroke="var(--color-ink)" stroke-width="1.4" />
		<circle cx="212" cy="13" r="1.8" fill="var(--color-ink)" />
		{#each sprinklers as x (x)}
			<path d="M{x} 15 V19" stroke="var(--color-ink)" stroke-width="1.8" />
			<rect
				x={x - 3.5}
				y="19"
				width="7"
				height="2"
				rx="1"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}
		<path d="M288 15 V20" stroke="var(--color-ink)" stroke-width="2" />
		<g transform="translate(288 20) scale(0.5)">
			<LeakPatrolGauge {level} />
		</g>
		<g class="drip" style:opacity={0.45 + level * 0.55}>
			<path
				class="drip-drop"
				d="M250 23 q3 5 0 6 q-3 -1 0 -6"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>
		</g>

		<!-- the chandeliers -->
		{#each chandeliers as x (x)}
			<g class="chandelier">
				<path d="M{x} 9 V20" stroke="var(--color-ink)" stroke-width="2" />
				<circle
					cx={x}
					cy="21"
					r="2.2"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<path
					d="M{x - 11} 27 Q{x} 20 {x + 11} 27"
					fill="none"
					stroke="var(--color-mustard)"
					stroke-width="2.5"
				/>
				<path
					d="M{x - 11} 27 Q{x} 20 {x + 11} 27"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="0.8"
					opacity="0.5"
				/>
				{#each [-11, 0, 11] as dx (dx)}
					<rect
						x={x + dx - 1.6}
						y="22"
						width="3.2"
						height="6"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
					<path
						class="candle"
						d="M{x + dx} 22 q2.2 -3 0 -5.4 q-2.2 2.4 0 5.4"
						fill="var(--color-mustard)"
						stroke="var(--color-ink)"
						stroke-width="0.9"
					/>
				{/each}
				<circle
					cx={x - 7}
					cy="29"
					r="1.4"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="0.7"
				/>
				<circle
					cx={x + 7}
					cy="29"
					r="1.4"
					fill="var(--color-flag-blue)"
					stroke="var(--color-ink)"
					stroke-width="0.7"
				/>
			</g>
		{/each}

		<!-- the rugs -->
		<ellipse cx="165" cy="82" rx="38" ry="11" fill="var(--color-flag-blue)" opacity="0.25" />
		<ellipse
			cx="165"
			cy="82"
			rx="38"
			ry="11"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="2"
		/>
		<rect
			x="306"
			y="74"
			width="104"
			height="14"
			rx="3"
			fill="var(--color-tie-red)"
			opacity="0.35"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path
			d="M228 72 H252 L260 96 H220 Z"
			fill="url(#{uid}-carpet)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>

		<!-- the Oval Office desk, with the seal and a lamp -->
		<rect x="137" y="55" width="62" height="13" fill="var(--color-ink)" opacity="0.2" />
		<rect
			x="134"
			y="52"
			width="62"
			height="6"
			rx="1"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<rect
			x="138"
			y="58"
			width="54"
			height="11"
			fill="var(--color-banner-slate)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<circle
			cx="165"
			cy="63.5"
			r="4"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M162 63.5 H168 M165 60.5 V66.5" stroke="var(--color-ink)" stroke-width="0.8" />
		<rect x="140" y="68" width="50" height="2.4" fill="var(--color-ink)" />
		<path d="M148 52 V47" stroke="var(--color-ink)" stroke-width="2" />
		<path
			d="M143 47 H153 L151 41 H145 Z"
			fill="var(--color-mustard)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<rect
			x="176"
			y="47"
			width="11"
			height="4"
			transform="rotate(-6 181 49)"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="1"
		/>

		<!-- the press podium with its microphones -->
		<path
			d="M330 52 H372 L367 70 H335 Z"
			fill="var(--color-paper)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
			stroke-linejoin="round"
		/>
		<path d="M333 57 H369 M334 61 H368" stroke="var(--color-ink)" stroke-width="1" opacity="0.35" />
		<circle
			cx="351"
			cy="63"
			r="4.5"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path
			d="M351 60 l1 2 2.2 .2 -1.7 1.4 .5 2.2 -2 -1.2 -2 1.2 .5 -2.2 -1.7 -1.4 2.2 -.2 z"
			fill="var(--color-paper)"
		/>
		{#each mics as mic (mic.x)}
			<path
				d="M{mic.x} 52 L{mic.tipX} {mic.tipY}"
				stroke="var(--color-ink)"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<rect
				x={mic.tipX - 2}
				y={mic.tipY - 3}
				width="4"
				height="5"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}

		<!-- the press cameras and their flashes -->
		{#each cameras as camera (camera.x)}
			<g>
				<path
					d="M{camera.x} {camera.y} L{camera.x - 7} 70 M{camera.x} {camera.y} L{camera.x +
						7} 70 M{camera.x} {camera.y} L{camera.x} 70"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect
					x={camera.x - 8}
					y={camera.y - 9}
					width="15"
					height="10"
					rx="2"
					fill="var(--color-banner-slate)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx={camera.x + 7}
					cy={camera.y - 4}
					r="3.5"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<circle cx={camera.x + 7} cy={camera.y - 4} r="1.5" fill="var(--color-ink)" />
				<rect
					x={camera.x - 5}
					y={camera.y - 12}
					width="6"
					height="3"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.2"
				/>
				<path
					class="camera-flash"
					d="M{camera.x + 8} {camera.y -
						17} l1.4 3 3.4 .4 -2.5 2.3 .7 3.3 -3 -1.7 -3 1.7 .7 -3.3 -2.5 -2.3 3.4 -.4 z"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="0.8"
				/>
			</g>
		{/each}

		<!-- the puddle under the drip -->
		<ellipse
			cx="250"
			cy="86"
			rx="14"
			ry="3.4"
			fill="var(--color-flag-blue)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<ellipse cx="246" cy="85" rx="5" ry="1" fill="var(--color-paper)" opacity="0.5" />

		<!-- the frame -->
		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="93"
			rx="9"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.westwing-scene {
		display: block;
	}

	.flag-wave {
		transform-box: fill-box;
		transform-origin: left center;
		animation: flag-wave 2.6s ease-in-out infinite alternate;
	}

	.chandelier {
		transform-box: fill-box;
		transform-origin: 50% 0;
		animation: chandelier-sway 4.4s ease-in-out infinite alternate;
	}

	.candle {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: candle-flicker 1.1s ease-in-out infinite alternate;
	}

	.drip-drop {
		transform-box: fill-box;
		transform-origin: center;
		animation: drip-fall 1.8s ease-in infinite;
	}

	.camera-flash {
		transform-box: fill-box;
		transform-origin: center;
		animation: camera-flash 3.2s steps(1) infinite;
	}

	@keyframes flag-wave {
		from {
			transform: skewY(0deg) scaleX(1);
		}
		to {
			transform: skewY(-3deg) scaleX(0.96);
		}
	}

	@keyframes chandelier-sway {
		from {
			transform: rotate(-1.2deg);
		}
		to {
			transform: rotate(1.2deg);
		}
	}

	@keyframes candle-flicker {
		from {
			opacity: 0.7;
			transform: scaleY(0.9);
		}
		to {
			opacity: 1;
			transform: scaleY(1.08);
		}
	}

	@keyframes drip-fall {
		0% {
			transform: translateY(0) scale(0.7);
			opacity: 0;
		}
		20% {
			opacity: 1;
		}
		75% {
			transform: translateY(56px) scale(1);
			opacity: 1;
		}
		100% {
			transform: translateY(60px) scale(0.5);
			opacity: 0;
		}
	}

	@keyframes camera-flash {
		0%,
		86% {
			opacity: 0;
		}
		87%,
		93% {
			opacity: 1;
		}
		94%,
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.flag-wave,
		.chandelier,
		.candle,
		.drip-drop,
		.camera-flash {
			animation: none;
		}

		.camera-flash {
			opacity: 0.5;
		}
	}
</style>
