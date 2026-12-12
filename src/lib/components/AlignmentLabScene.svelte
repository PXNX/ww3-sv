<!--
	The alignment lab: a whiteboard of reward scribbles over a bench of jars and pipettes, the
	model's brain floating in a bell jar wired to two dials, and the reward printer on the right
	spitting out labels under a paw-with-a-slash sign. Purely decorative: hidden from screen
	readers, no pointer events, and every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const bubbles = [
		{ x: 230, delay: 0, r: 2 },
		{ x: 250, delay: -1.2, r: 1.5 },
		{ x: 240, delay: -2.3, r: 1.2 },
		{ x: 258, delay: -0.6, r: 1.8 }
	];
	const printed = [
		{ y: 60, value: '+1', good: true },
		{ y: 70, value: '−100', good: false },
		{ y: 80, value: '+1', good: true }
	];
</script>

<svg
	class="alignment-scene {className}"
	viewBox="0 0 480 150"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect width="480" height="150" rx="2" />
		</clipPath>
		<pattern id="{uid}-floor" width="32" height="16" patternUnits="userSpaceOnUse">
			<rect width="32" height="16" fill="var(--color-sand)" />
			<path d="M0 0 H32 M0 16 H32" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.16" />
			<path d="M16 0 V16" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.12" />
		</pattern>
		<pattern id="{uid}-hazard" width="12" height="7" patternUnits="userSpaceOnUse">
			<rect width="12" height="7" fill="var(--color-explosion-yellow)" />
			<path d="M-2 7 L5 0 M5 7 L12 0" stroke="var(--color-ink)" stroke-width="2.6" />
		</pattern>
		<radialGradient id="{uid}-lamplight" cx="50%" cy="0%" r="75%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.5" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the lab wall, its tiled floor and the wainscot between them -->
		<rect width="480" height="118" fill="var(--color-paper)" />
		<g stroke="var(--color-ink)" stroke-width="0.8" opacity="0.08">
			{#each [26, 52, 78, 104] as y (y)}
				<path d="M0 {y} H480" />
			{/each}
			{#each [40, 100, 160, 220, 280, 340, 400, 460] as x (x)}
				<path d="M{x} 0 V118" />
			{/each}
		</g>
		<rect y="118" width="480" height="32" fill="url(#{uid}-floor)" />
		<rect
			y="108"
			width="480"
			height="10"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2"
		/>
		<path d="M0 118 H480" stroke="var(--color-ink)" stroke-width="2.5" />

		<!-- the ceiling conduit -->
		<rect
			width="480"
			height="8"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
		<path d="M0 14 H480" stroke="var(--color-ink)" stroke-width="4" />
		<path d="M0 14 H480" stroke="var(--color-banner-slate)" stroke-width="2" />
		{#each [60, 150, 330, 430] as x (x)}
			<rect
				x={x - 3}
				y="11"
				width="6"
				height="7"
				rx="1.5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
		{/each}

		<!-- the pendant lamp over the rig -->
		<g transform="translate(240 0)">
			<path d="M0 8 V20" stroke="var(--color-ink)" stroke-width="2.5" />
			<ellipse class="scene-glow" cx="0" cy="52" rx="52" ry="34" fill="url(#{uid}-lamplight)" />
			<path
				d="M-10 20 H10 L16 31 H-16 Z"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="0"
				cy="32"
				rx="6"
				ry="2"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
		</g>

		<!-- the reward whiteboard -->
		<g transform="translate(16 20) rotate(-1.2)">
			<rect x="3" y="4" width="128" height="72" rx="3" fill="var(--color-ink)" opacity="0.14" />
			<rect
				width="128"
				height="72"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<g stroke="var(--color-flag-blue)" stroke-width="0.8" opacity="0.18">
				{#each [18, 34, 50, 66] as y (y)}
					<path d="M6 {y} H122" />
				{/each}
			</g>
			<text
				x="8"
				y="14"
				font-family="var(--font-display)"
				font-size="9"
				font-weight="700"
				fill="var(--color-ink)">R = +1 − 100</text
			>
			<path
				d="M8 24 L11 27 L17 20"
				fill="none"
				stroke="var(--color-khaki)"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<text
				x="20"
				y="27"
				font-family="var(--font-display)"
				font-size="7.5"
				font-weight="700"
				fill="var(--color-khaki)">helpful ↑</text
			>
			<path
				d="M9 34 L15 40 M15 34 L9 40"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<text
				x="20"
				y="38"
				font-family="var(--font-display)"
				font-size="7.5"
				font-weight="700"
				fill="var(--color-tie-red)">drift ↑</text
			>
			<!-- the reward curve -->
			<path d="M78 62 V34 M78 62 H120" stroke="var(--color-ink)" stroke-width="1.4" />
			<path
				d="M80 58 Q92 56 96 46 Q100 38 112 36"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<circle
				cx="112"
				cy="36"
				r="2.6"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<path
				d="M78 40 H72 M78 48 H72 M78 56 H72"
				stroke="var(--color-ink)"
				stroke-width="1"
				opacity="0.5"
			/>
			<!-- a circled question and arrows -->
			<circle
				cx="32"
				cy="50"
				r="9"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="2"
				stroke-dasharray="3 2"
			/>
			<text
				x="32"
				y="54"
				text-anchor="middle"
				font-family="var(--font-display)"
				font-size="10"
				font-weight="700"
				fill="var(--color-ink)">?</text
			>
			<path d="M43 50 Q52 40 62 46" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
			<path d="M59 42 L63 46 L57 47" fill="none" stroke="var(--color-ink)" stroke-width="1.4" />
			<!-- the sticky note -->
			<g transform="translate(92 44) rotate(4)">
				<rect
					width="24"
					height="17"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.3"
				/>
				<path d="M4 6 H20 M4 10 H16" stroke="var(--color-ink)" stroke-width="1" opacity="0.5" />
			</g>
			<!-- magnets -->
			<circle
				cx="10"
				cy="6"
				r="3.2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
			/>
			<circle
				cx="118"
				cy="67"
				r="3.2"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="1.3"
			/>
			<!-- the marker tray -->
			<rect
				x="-2"
				y="72"
				width="132"
				height="5"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<rect
				x="10"
				y="70"
				width="12"
				height="3.5"
				rx="1.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<rect
				x="26"
				y="70"
				width="12"
				height="3.5"
				rx="1.5"
				fill="var(--color-flag-blue)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
			<rect
				x="42"
				y="70"
				width="12"
				height="3.5"
				rx="1.5"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>

		<!-- the bench under the whiteboard: jars of reward and a pipette rack -->
		<g>
			<rect
				x="10"
				y="102"
				width="156"
				height="6"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M20 108 V140 M156 108 V140" stroke="var(--color-ink)" stroke-width="3" />
			<path d="M20 108 V140 M156 108 V140" stroke="var(--color-banner-slate)" stroke-width="1.5" />
			<!-- jars -->
			{#each [{ x: 28, fill: 'var(--color-khaki)' }, { x: 50, fill: 'var(--color-flag-blue)' }, { x: 72, fill: 'var(--color-tie-red)' }] as jar (jar.x)}
				<g transform="translate({jar.x} 102)">
					<rect
						x="-7"
						y="-18"
						width="14"
						height="18"
						rx="2.5"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="2"
					/>
					<rect x="-5" y="-9" width="10" height="8" rx="1.5" fill={jar.fill} opacity="0.8" />
					<rect
						x="-5"
						y="-21"
						width="10"
						height="4"
						rx="1.5"
						fill="var(--color-banner-slate)"
						stroke="var(--color-ink)"
						stroke-width="1.5"
					/>
					<rect
						x="-4"
						y="-14"
						width="8"
						height="4"
						rx="1"
						fill="var(--color-paper)"
						stroke="var(--color-ink)"
						stroke-width="0.8"
					/>
				</g>
			{/each}
			<!-- the pipette rack -->
			<g transform="translate(108 102)">
				<rect
					x="-12"
					y="-4"
					width="30"
					height="4"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.6"
				/>
				<path d="M-10 0 V-14 M2 0 V-18 M14 0 V-12" stroke="var(--color-ink)" stroke-width="1.4" />
				{#each [{ x: -10, h: 14, fill: 'var(--color-tie-red)' }, { x: 2, h: 18, fill: 'var(--color-flag-blue)' }, { x: 14, h: 12, fill: 'var(--color-khaki)' }] as pipette (pipette.x)}
					<rect
						x={pipette.x - 1.5}
						y={-pipette.h}
						width="3"
						height={pipette.h}
						rx="1.5"
						fill={pipette.fill}
						stroke="var(--color-ink)"
						stroke-width="0.8"
					/>
				{/each}
			</g>
			<!-- a little centrifuge -->
			<g transform="translate(142 102)">
				<rect
					x="-12"
					y="-13"
					width="24"
					height="13"
					rx="3"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<circle
					cx="0"
					cy="-7"
					r="5"
					fill="var(--color-flag-blue)"
					opacity="0.5"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
				<path d="M-3 -7 H3" stroke="var(--color-ink)" stroke-width="1.2" />
			</g>
		</g>

		<!-- the rig: a bench, the brain in its bell jar, wired to two reward dials -->
		<g>
			<rect
				x="186"
				y="104"
				width="112"
				height="6"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M196 110 V142 M288 110 V142" stroke="var(--color-ink)" stroke-width="3" />
			<path d="M196 110 V142 M288 110 V142" stroke="var(--color-banner-slate)" stroke-width="1.5" />

			<!-- the jar -->
			<path
				d="M210 104 V74 Q210 50 242 50 Q274 50 274 74 V104 Z"
				fill="var(--color-flag-blue)"
				opacity="0.16"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M218 92 V76 Q218 58 238 54"
				fill="none"
				stroke="var(--color-paper)"
				stroke-width="2"
				opacity="0.6"
			/>
			<rect
				x="206"
				y="100"
				width="72"
				height="6"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>

			<!-- the brain -->
			<g class="scene-brain">
				<path
					d="M226 92 C218 90 216 80 221 75 C218 67 224 60 231 61 C233 54 244 52 248 58 C252 51 263 53 264 61 C272 60 277 67 273 74 C279 80 276 90 268 92 C263 97 255 97 250 94 C245 98 232 97 226 92 Z"
					fill="#f0a0c0"
					stroke="var(--color-ink)"
					stroke-width="2.2"
				/>
				<path
					d="M232 66 C228 70 230 76 234 78 M246 61 C242 67 244 72 248 76 M260 63 C256 68 258 74 262 77 M238 84 C243 81 247 84 248 88 M254 82 C258 80 262 82 262 86"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="1.1"
					opacity="0.6"
				/>
				<path d="M247 96 V102" stroke="var(--color-ink)" stroke-width="3" />
			</g>

			<!-- electrodes on top, wires down to the dials -->
			<circle
				cx="231"
				cy="57"
				r="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<circle
				cx="258"
				cy="56"
				r="3"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M231 57 C216 48 196 60 192 76"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M258 56 C274 48 292 60 294 76"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path
				d="M231 57 C216 48 196 60 192 76"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="0.8"
			/>
			<path
				d="M258 56 C274 48 292 60 294 76"
				fill="none"
				stroke="var(--color-mustard)"
				stroke-width="0.8"
			/>

			<!-- the dial boxes -->
			{#each [{ x: 180, angle: -30 }, { x: 304, angle: 26 }] as dial, index (index)}
				<g transform="translate({dial.x} 88)">
					<rect
						x="-13"
						y="-13"
						width="26"
						height="26"
						rx="4"
						fill="var(--color-sand)"
						stroke="var(--color-ink)"
						stroke-width="2"
					/>
					<circle r="9" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-width="1.8" />
					<g class="scene-needle" style:--needle={dial.angle + 'deg'}>
						<path
							d="M0 1 V-6"
							stroke="var(--color-tie-red)"
							stroke-width="1.8"
							stroke-linecap="round"
						/>
					</g>
					<circle r="1.5" fill="var(--color-ink)" />
				</g>
			{/each}

			<!-- bubbles in the jar -->
			{#each bubbles as bubble (bubble.x)}
				<circle
					class="scene-bubble"
					cx={bubble.x}
					cy="96"
					r={bubble.r}
					fill="var(--color-paper)"
					opacity="0.6"
					style:animation-delay="{bubble.delay}s"
				/>
			{/each}

			<!-- the big knife switch on the bench -->
			<g transform="translate(206 96)">
				<rect
					x="-5"
					y="-2"
					width="22"
					height="6"
					rx="1.5"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M12 0 L22 -8"
					stroke="var(--color-ink)"
					stroke-width="2.5"
					stroke-linecap="round"
				/>
				<circle
					cx="22"
					cy="-8"
					r="2.5"
					fill="var(--color-explosion-yellow)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>
		</g>

		<!-- the reward printer and its table -->
		<g>
			<rect
				x="336"
				y="104"
				width="120"
				height="6"
				rx="1.5"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path d="M346 110 V142 M448 110 V142" stroke="var(--color-ink)" stroke-width="3" />
			<path d="M346 110 V142 M448 110 V142" stroke="var(--color-banner-slate)" stroke-width="1.5" />
			<rect x="336" y="104" width="120" height="4" fill="url(#{uid}-hazard)" opacity="0.9" />

			<!-- the paper strip with printed reward labels -->
			<g class="scene-paper">
				<path
					d="M370 100 V54 Q370 48 376 48 H418 Q424 48 424 54 V100 Z"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				{#each printed as line (line.y)}
					{#if line.good}
						<path
							d="M377 {line.y - 3} L379 {line.y - 1} L383 {line.y - 6}"
							fill="none"
							stroke="var(--color-khaki)"
							stroke-width="1.6"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					{:else}
						<path
							d="M378 {line.y - 5} L382 {line.y - 1} M382 {line.y - 5} L378 {line.y - 1}"
							fill="none"
							stroke="var(--color-tie-red)"
							stroke-width="1.4"
							stroke-linecap="round"
						/>
					{/if}
					<text
						x="386"
						y={line.y}
						font-family="var(--font-display)"
						font-size="7"
						font-weight="700"
						fill={line.good ? 'var(--color-khaki)' : 'var(--color-tie-red)'}>{line.value}</text
					>
					<path
						d="M376 {line.y + 2} H418"
						stroke="var(--color-ink)"
						stroke-width="0.5"
						stroke-dasharray="2 2"
						opacity="0.4"
					/>
				{/each}
				<path
					d="M370 48 H424"
					stroke="var(--color-ink)"
					stroke-width="1.4"
					stroke-dasharray="3 2"
				/>
			</g>

			<!-- the printer body -->
			<rect
				x="360"
				y="80"
				width="76"
				height="26"
				rx="4"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="366"
				y="85"
				width="34"
				height="14"
				rx="2"
				fill="var(--color-stage)"
				stroke="var(--color-ink)"
				stroke-width="1.5"
			/>
			<text
				x="370"
				y="95"
				font-family="var(--font-display)"
				font-size="6.5"
				font-weight="700"
				fill="#7ff0a0">R(x)</text
			>
			<circle
				cx="412"
				cy="92"
				r="6"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.8"
			/>
			<circle cx="412" cy="92" r="2" fill="var(--color-ink)" />
			<path d="M426 88 H432" stroke="var(--color-ink)" stroke-width="2" />
			<circle
				cx="434"
				cy="88"
				r="2.5"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1"
			/>

			<!-- the warning beacon -->
			<g transform="translate(380 80)">
				<rect x="-5" y="-4" width="10" height="4" fill="var(--color-ink)" />
				<path
					class="scene-beacon"
					d="M-5 -4 Q-5 -12 0 -12 Q5 -12 5 -4 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.5"
				/>
			</g>

			<!-- a stack of printed labels on the table -->
			<g transform="translate(444 101) rotate(-4)">
				<rect
					x="-12"
					y="-5"
					width="24"
					height="5"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
				/>
				<rect
					x="-11"
					y="-9"
					width="24"
					height="5"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="1"
					transform="rotate(3)"
				/>
			</g>
		</g>

		<!-- the paw-with-a-slash sign on the wall -->
		<g transform="translate(452 46) rotate(2.5)">
			<rect
				x="-22"
				y="-18"
				width="44"
				height="36"
				rx="3"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="-17"
				y="-13"
				width="34"
				height="26"
				rx="2"
				fill="none"
				stroke="var(--color-tie-red)"
				stroke-width="1.5"
			/>
			<g fill="var(--color-ink)">
				<ellipse cx="-4" cy="4" rx="7" ry="5.5" />
				<circle cx="-11" cy="-3" r="2.4" />
				<circle cx="-4" cy="-6" r="2.4" />
				<circle cx="3" cy="-3" r="2.4" />
			</g>
			<path
				d="M-13 -10 L13 10"
				stroke="var(--color-tie-red)"
				stroke-width="3"
				stroke-linecap="round"
			/>
			<!-- tape corners -->
			<rect
				x="-25"
				y="-21"
				width="13"
				height="6"
				fill="url(#{uid}-hazard)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				transform="rotate(-8 -25 -21)"
			/>
			<rect
				x="14"
				y="16"
				width="13"
				height="6"
				fill="url(#{uid}-hazard)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
				transform="rotate(-8 14 16)"
			/>
		</g>

		<!-- floor clutter: cables, a stool, a toolbox and dropped labels -->
		<path
			d="M170 140 C210 148 250 132 300 142 C330 148 340 136 352 138"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="4"
		/>
		<path
			d="M170 140 C210 148 250 132 300 142 C330 148 340 136 352 138"
			fill="none"
			stroke="var(--color-mustard)"
			stroke-width="1.8"
		/>

		<g transform="translate(316 126)">
			<ellipse cx="0" cy="14" rx="12" ry="3.5" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="-10"
				y="-2"
				width="20"
				height="6"
				rx="3"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M0 4 V10" stroke="var(--color-ink)" stroke-width="2.5" />
			<path d="M-7 12 H7" stroke="var(--color-ink)" stroke-width="2.5" />
			<circle cx="-7" cy="14" r="2" fill="var(--color-ink)" />
			<circle cx="7" cy="14" r="2" fill="var(--color-ink)" />
		</g>

		<g transform="translate(24 128)">
			<rect
				x="0"
				y="0"
				width="24"
				height="13"
				rx="2"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M5 0 V-3 H19 V0" fill="none" stroke="var(--color-ink)" stroke-width="2" />
			<path d="M0 5 H24" stroke="var(--color-ink)" stroke-width="1.3" />
			<circle
				cx="12"
				cy="9"
				r="1.6"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="0.8"
			/>
		</g>

		{#each [{ x: 74, y: 132, r: -8 }, { x: 90, y: 138, r: 5 }, { x: 322, y: 144, r: -14 }] as label (label.x)}
			<g transform="translate({label.x} {label.y}) rotate({label.r})">
				<rect
					x="-9"
					y="-3"
					width="18"
					height="6"
					rx="1"
					fill="var(--color-paper)"
					stroke="var(--color-ink)"
					stroke-width="0.9"
				/>
				<path d="M-6 0 H5" stroke="var(--color-ink)" stroke-width="0.8" opacity="0.5" />
			</g>
		{/each}

		<rect
			x="1.25"
			y="1.25"
			width="477.5"
			height="147.5"
			rx="2"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
	</g>
</svg>

<style>
	.scene-glow {
		animation: scene-breathe 5s ease-in-out infinite;
	}

	.scene-brain {
		transform-box: fill-box;
		transform-origin: center;
		animation: brain-pulse 3.8s ease-in-out infinite;
	}

	.scene-needle {
		transform-box: fill-box;
		transform-origin: center;
		rotate: var(--needle, 0deg);
		animation: needle-wobble 3.2s ease-in-out infinite;
	}

	.scene-bubble {
		animation: bubble-rise 3.6s ease-in infinite;
	}

	.scene-paper {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: paper-wiggle 4.2s ease-in-out infinite;
	}

	.scene-beacon {
		animation: beacon-blink 1.4s steps(1) infinite;
	}

	@keyframes scene-breathe {
		50% {
			opacity: 0.55;
		}
	}

	@keyframes brain-pulse {
		50% {
			transform: scale(1.04);
		}
	}

	@keyframes needle-wobble {
		0%,
		100% {
			rotate: var(--needle, 0deg);
		}
		50% {
			rotate: calc(var(--needle, 0deg) + 7deg);
		}
	}

	@keyframes bubble-rise {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		25% {
			opacity: 0.6;
		}
		100% {
			transform: translateY(-36px);
			opacity: 0;
		}
	}

	@keyframes paper-wiggle {
		50% {
			transform: rotate(-1deg);
		}
	}

	@keyframes beacon-blink {
		50% {
			opacity: 0.3;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene-glow,
		.scene-brain,
		.scene-needle,
		.scene-bubble,
		.scene-paper,
		.scene-beacon {
			animation: none;
		}
	}
</style>
