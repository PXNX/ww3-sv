<!--
	The Caribbean oil coast for El Presidente's level select: Lake Maracaibo with its derricks and
	a pumpjack, a tanker at the terminal, palms, a colonial plaza with a bell tower, an arepa stand
	with a parrot on its awning and a capybara by the shore, under a Catatumbo storm that keeps
	lightning over the water. Purely decorative: hidden from screen readers, no pointer events, and
	every ambient loop stops under reduced motion.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const uid = $props.id();
	const sunRays = [-150, -120, -90, -60, -30, 0, 30];
	const waves = [
		{ y: 138, x: 18, w: 18, delay: '0s' },
		{ y: 150, x: 60, w: 12, delay: '-1.4s' },
		{ y: 143, x: 120, w: 22, delay: '-0.6s' },
		{ y: 160, x: 96, w: 16, delay: '-2.2s' },
		{ y: 146, x: 300, w: 20, delay: '-1s' },
		{ y: 158, x: 340, w: 14, delay: '-1.8s' },
		{ y: 136, x: 250, w: 14, delay: '-2.6s' }
	];
</script>

<svg
	class="pointer-events-none block w-full {className}"
	viewBox="0 0 420 210"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<clipPath id="{uid}-frame">
			<rect x="2" y="2" width="416" height="206" rx="11" />
		</clipPath>
		<linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-paper)" />
			<stop offset="52%" stop-color="var(--color-sand)" />
			<stop offset="100%" stop-color="var(--color-mustard)" stop-opacity="0.55" />
		</linearGradient>
		<linearGradient id="{uid}-sea" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="var(--color-flag-blue)" stop-opacity="0.5" />
			<stop offset="55%" stop-color="var(--color-flag-blue)" stop-opacity="0.75" />
			<stop offset="100%" stop-color="var(--color-banner-slate)" stop-opacity="0.92" />
		</linearGradient>
		<radialGradient id="{uid}-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--color-explosion-yellow)" stop-opacity="0.6" />
			<stop offset="100%" stop-color="var(--color-explosion-yellow)" stop-opacity="0" />
		</radialGradient>
		<pattern id="{uid}-awning" width="12" height="12" patternUnits="userSpaceOnUse">
			<rect width="12" height="12" fill="var(--color-paper)" />
			<rect width="6" height="12" fill="var(--color-tie-red)" />
		</pattern>
		<g id="{uid}-palm">
			<path
				d="M0 0 Q2 -18 0 -34"
				fill="none"
				stroke="currentColor"
				stroke-width="4"
				stroke-linecap="round"
			/>
			<g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round">
				<path d="M0 -34 Q-14 -40 -26 -34" />
				<path d="M0 -34 Q-16 -30 -26 -18" />
				<path d="M0 -34 Q-8 -46 -4 -48" />
				<path d="M0 -34 Q14 -40 26 -34" />
				<path d="M0 -34 Q16 -30 26 -18" />
				<path d="M0 -34 Q8 -46 4 -48" />
			</g>
			<circle cx="0" cy="-32" r="3" fill="currentColor" />
		</g>
		<g id="{uid}-derrick">
			<path
				d="M-11 0 L0 -42 L11 0 Z"
				fill="none"
				stroke="currentColor"
				stroke-width="2.6"
				stroke-linejoin="round"
			/>
			<path
				d="M-8 -10 H8 M-5 -24 H5 M-2 -36 H2 M-8 -10 L5 -24 M8 -10 L-5 -24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
			/>
			<path d="M0 -42 V-50" stroke="currentColor" stroke-width="2.4" />
			<circle cx="0" cy="-52" r="2.2" fill="currentColor" />
		</g>
	</defs>

	<g clip-path="url(#{uid}-frame)">
		<!-- the warm Caribbean sky, its sun and fat sticker clouds -->
		<rect width="420" height="210" fill="url(#{uid}-sky)" />
		<circle cx="366" cy="36" r="38" fill="url(#{uid}-glow)" />
		<g class="vz-sun-rays" transform="translate(366 36)">
			{#each sunRays as angle (angle)}
				<line
					x1={Math.cos((angle * Math.PI) / 180) * 20}
					y1={Math.sin((angle * Math.PI) / 180) * 20}
					x2={Math.cos((angle * Math.PI) / 180) * 26}
					y2={Math.sin((angle * Math.PI) / 180) * 26}
					stroke="var(--color-ink)"
					stroke-width="2"
					stroke-linecap="round"
					opacity="0.55"
				/>
			{/each}
		</g>
		<circle
			cx="366"
			cy="36"
			r="14"
			fill="var(--color-explosion-yellow)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<g transform="translate(48 30)">
			<path
				d="M-28 8 Q-34 -2 -22 -4 Q-22 -16 -10 -12 Q-4 -22 8 -14 Q20 -16 20 -4 Q30 -2 24 8 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>
		<g transform="translate(312 62) scale(0.72)">
			<path
				d="M-28 8 Q-34 -2 -22 -4 Q-22 -16 -10 -12 Q-4 -22 8 -14 Q20 -16 20 -4 Q30 -2 24 8 Z"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		</g>

		<!-- the Catatumbo storm: an ink cloud over the lake, flashing its bolt -->
		<g transform="translate(176 24)">
			<path
				d="M-34 12 Q-42 0 -27 -2 Q-27 -18 -12 -14 Q-5 -26 10 -17 Q24 -19 25 -5 Q37 -2 30 12 Z"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path
				d="M-16 14 Q-20 20 -16 26 M4 14 Q0 20 4 26 M20 14 Q16 20 20 26"
				fill="none"
				stroke="var(--color-flag-blue)"
				stroke-width="2"
				stroke-linecap="round"
				opacity="0.8"
			/>
			<g class="vz-flash" transform="translate(2 14)">
				<path
					d="M0 0 L-8 18 L0 16 L-6 34"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="6"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
				<path
					d="M0 0 L-8 18 L0 16 L-6 34"
					fill="none"
					stroke="var(--color-explosion-yellow)"
					stroke-width="2.8"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
			</g>
		</g>

		<!-- the Perija ridge behind the lake -->
		<path
			d="M0 112 Q40 94 80 106 T160 100 T240 110 T320 98 T420 106 V132 H0 Z"
			fill="var(--color-banner-slate)"
			opacity="0.32"
		/>
		<path
			d="M0 120 Q50 106 100 116 T200 114 T300 120 T420 110 V142 H0 Z"
			fill="var(--color-khaki)"
			opacity="0.4"
		/>

		<!-- Lake Maracaibo -->
		<path
			d="M0 126 Q15 121 30 126 T60 126 T90 126 T120 126 T150 126 T180 126 T210 126 T240 126 T270 126 T300 126 T330 126 T360 126 T390 126 T420 126 V178 H0 Z"
			fill="url(#{uid}-sea)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>
		<g stroke="var(--color-paper)" stroke-width="2" stroke-linecap="round" opacity="0.55">
			{#each waves as wave (wave.y + '-' + wave.x)}
				<g class="vz-wave" style:animation-delay={wave.delay}>
					<path d="M{wave.x} {wave.y} h{wave.w}" />
				</g>
			{/each}
		</g>

		<!-- derricks and a pumpjack standing in the water -->
		<g style="color: var(--color-ink)" opacity="0.9">
			<rect
				x="104"
				y="156"
				width="32"
				height="7"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<use href="#{uid}-derrick" transform="translate(120 156) scale(0.92)" />
			<rect
				x="146"
				y="163"
				width="26"
				height="6"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<use href="#{uid}-derrick" transform="translate(159 163) scale(0.72)" />
			<g transform="translate(196 168)">
				<path
					d="M-12 0 L0 -16 L0 0 M10 0 L0 -16"
					fill="none"
					stroke="var(--color-ink)"
					stroke-width="2.6"
				/>
				<path d="M-18 -20 L14 -14" stroke="var(--color-ink)" stroke-width="3.4" />
				<circle
					cx="0"
					cy="-16"
					r="3"
					fill="var(--color-mustard)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<path d="M14 -14 V-7" stroke="var(--color-ink)" stroke-width="2" />
			</g>
		</g>

		<!-- the tanker at the terminal -->
		<g class="vz-bob">
			<path
				d="M258 160 Q260 174 278 176 H388 Q400 174 402 160 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path d="M266 168 H396" stroke="var(--color-paper)" stroke-width="3" opacity="0.8" />
			<rect
				x="274"
				y="148"
				width="112"
				height="13"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="284"
				y="154"
				width="10"
				height="5"
				rx="1"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<rect
				x="302"
				y="154"
				width="10"
				height="5"
				rx="1"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="1.2"
			/>
			<rect
				x="348"
				y="130"
				width="26"
				height="19"
				rx="2"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			{#each [0, 1] as row (row)}
				{#each [0, 1, 2] as col (col)}
					<rect
						x={352 + col * 6}
						y={134 + row * 6}
						width="4"
						height="4"
						fill="var(--color-flag-blue)"
						stroke="var(--color-ink)"
						stroke-width="1"
					/>
				{/each}
			{/each}
			<rect
				x="365"
				y="118"
				width="9"
				height="13"
				rx="1.5"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<rect x="365" y="121" width="9" height="3" fill="var(--color-tie-red)" />
			<path
				d="M330 148 V112 M330 112 H310 M310 112 V124"
				fill="none"
				stroke="var(--color-ink)"
				stroke-width="2.4"
			/>
			<path d="M310 124 v4" stroke="var(--color-ink)" stroke-width="4" />
			<circle cx="394" cy="166" r="2" fill="var(--color-paper)" />
			<circle cx="380" cy="166" r="2" fill="var(--color-paper)" />
		</g>
		<!-- the jetty and pipeline back to shore -->
		<g>
			<path d="M258 162 H236" stroke="var(--color-ink)" stroke-width="4" />
			<path d="M246 162 V172 M236 162 V172" stroke="var(--color-ink)" stroke-width="2.4" />
			<rect
				x="222"
				y="156"
				width="16"
				height="10"
				rx="2"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
		</g>

		<!-- the sandy shore -->
		<path
			d="M0 178 Q30 168 70 174 T150 172 T230 175 T310 170 T420 174 V210 H0 Z"
			fill="var(--color-sand)"
			stroke="var(--color-ink)"
			stroke-width="2.5"
		/>

		<!-- the colonial plaza and its bell tower -->
		<g transform="translate(58 190)">
			<g transform="translate(3 4)" fill="var(--color-ink)">
				<rect x="-14" y="-42" width="28" height="42" />
				<rect x="-11" y="-68" width="22" height="26" />
				<rect x="-15" y="-72" width="30" height="6" />
				<path d="M-15 -72 L0 -92 L15 -72 Z" />
			</g>
			<rect
				x="-14"
				y="-42"
				width="28"
				height="42"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="-11"
				y="-68"
				width="22"
				height="26"
				fill="var(--color-sand)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-6 -46 V-60 Q0 -66 6 -60 V-46 Z"
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<path d="M0 -62 q-5 4 0 8 q5 -4 0 -8" fill="var(--color-explosion-yellow)" />
			<rect
				x="-15"
				y="-72"
				width="30"
				height="6"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<path
				d="M-15 -72 L0 -92 L15 -72 Z"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path
				d="M0 -92 V-103 M-5 -98 H5"
				stroke="var(--color-ink)"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
			<path
				d="M-7 -12 V-28 Q0 -35 7 -28 V-12 Z"
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<circle
				cx="0"
				cy="-52"
				r="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path d="M0 -52 V-55 M0 -52 L2 -51" stroke="var(--color-ink)" stroke-width="1.4" />
		</g>
		<!-- the arcade beside the tower -->
		<g transform="translate(0 0)">
			<g transform="translate(3 4)" fill="var(--color-ink)">
				<rect x="78" y="158" width="62" height="32" />
				<rect x="74" y="151" width="70" height="8" />
			</g>
			<rect
				x="78"
				y="158"
				width="62"
				height="32"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="74"
				y="151"
				width="70"
				height="8"
				fill="var(--color-tie-red)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			{#each [86, 108, 130] as x (x)}
				<path d="M{x} 190 V172 Q{x + 5} 166 {x + 10} 172 V190 Z" fill="var(--color-ink)" />
			{/each}
		</g>
		<!-- a bunting line from the tower to the arepa stand -->
		<path d="M62 106 Q110 132 160 148" fill="none" stroke="var(--color-ink)" stroke-width="1.6" />
		{#each [{ x: 74, y: 113, color: 'var(--color-explosion-yellow)' }, { x: 89, y: 119, color: 'var(--color-tie-red)' }, { x: 104, y: 125, color: 'var(--color-flag-blue)' }, { x: 119, y: 132, color: 'var(--color-explosion-yellow)' }, { x: 134, y: 138, color: 'var(--color-tie-red)' }, { x: 149, y: 144, color: 'var(--color-flag-blue)' }] as flag (flag.x)}
			<path
				d="M{flag.x} {flag.y} l6 -1 l-3 8 Z"
				fill={flag.color}
				stroke="var(--color-ink)"
				stroke-width="1.2"
				stroke-linejoin="round"
			/>
		{/each}

		<!-- the arepa stand, with a griddle, steam and a parrot on the awning -->
		<g transform="translate(166 198)">
			<g transform="translate(3 4)" fill="var(--color-ink)">
				<rect x="-2" y="-20" width="64" height="20" />
				<rect x="-6" y="-48" width="72" height="10" />
			</g>
			<rect
				x="-2"
				y="-20"
				width="64"
				height="20"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="-2"
				y="-12"
				width="64"
				height="4"
				fill="var(--color-paper)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<path
				d="M4 -48 V-20 M56 -48 V-20"
				stroke="var(--color-ink)"
				stroke-width="3"
				stroke-linecap="round"
			/>
			<path
				d="M-6 -48 H66 L58 -38 H2 Z"
				fill="url(#{uid}-awning)"
				stroke="var(--color-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<ellipse
				cx="30"
				cy="-22"
				rx="22"
				ry="4"
				fill="var(--color-ink)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			<ellipse
				cx="22"
				cy="-25"
				rx="6"
				ry="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<ellipse
				cx="34"
				cy="-26"
				rx="6"
				ry="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<ellipse
				cx="28"
				cy="-31"
				rx="6"
				ry="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			{#each [0, 1] as curl (curl)}
				<path
					class="vz-steam"
					d="M{18 + curl * 14} -34 Q{12 + curl * 14} -38 {18 + curl * 14} -42"
					fill="none"
					stroke="var(--color-ink)"
					stroke-opacity="0.35"
					stroke-width="2.4"
					stroke-linecap="round"
					style:animation-delay="{-curl * 1.6}s"
				/>
			{/each}
			<!-- the parrot perched on the awning corner -->
			<g class="vz-parrot" transform="translate(62 -50)">
				<path
					d="M-2 0 Q-8 10 -4 18 Q2 12 1 2 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<ellipse
					cx="0"
					cy="-4"
					rx="6"
					ry="7"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle
					cx="2"
					cy="-11"
					r="4.6"
					fill="var(--color-khaki)"
					stroke="var(--color-ink)"
					stroke-width="1.8"
				/>
				<circle cx="4" cy="-12" r="1.6" fill="var(--color-paper)" />
				<circle cx="4.5" cy="-12" r="0.7" fill="var(--color-ink)" />
				<path
					d="M6 -10 Q10 -9 7 -6 Q5 -7 5 -9 Z"
					fill="var(--color-tie-red)"
					stroke="var(--color-ink)"
					stroke-width="1.4"
				/>
			</g>
		</g>

		<!-- palms along the shore -->
		<g class="vz-sway" style="color: var(--color-khaki)">
			<use href="#{uid}-palm" transform="translate(16 196) scale(1.05)" />
		</g>
		<g class="vz-sway" style="color: var(--color-khaki); animation-delay: -2.2s">
			<use href="#{uid}-palm" transform="translate(146 200) scale(0.8)" />
		</g>
		<g class="vz-sway" style="color: var(--color-khaki); animation-delay: -4s">
			<use href="#{uid}-palm" transform="translate(404 194) scale(0.95)" />
		</g>

		<!-- a capybara, an oil drum and a flower bush on the sand -->
		<g transform="translate(300 200)">
			<ellipse cx="0" cy="8" rx="22" ry="4" fill="var(--color-ink)" opacity="0.18" />
			<rect
				x="-18"
				y="-10"
				width="34"
				height="16"
				rx="8"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<rect
				x="8"
				y="-20"
				width="18"
				height="16"
				rx="7"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<circle
				cx="11"
				cy="-21"
				r="2.4"
				fill="var(--color-mustard)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
			<circle cx="12" cy="-18" r="1.2" fill="var(--color-ink)" />
			<circle cx="21" cy="-13" r="1.4" fill="var(--color-ink)" />
			<path d="M-12 6 v4 M-2 6 v4 M8 6 v4" stroke="var(--color-ink)" stroke-width="2.4" />
			<ellipse
				cx="20"
				cy="-26"
				rx="6"
				ry="3"
				fill="var(--color-explosion-yellow)"
				stroke="var(--color-ink)"
				stroke-width="1.6"
			/>
		</g>
		<g transform="translate(342 198)">
			<rect
				x="0"
				y="-18"
				width="14"
				height="18"
				rx="2"
				fill="var(--color-banner-slate)"
				stroke="var(--color-ink)"
				stroke-width="2.2"
			/>
			<path d="M0 -12 H14 M0 -5 H14" stroke="var(--color-mustard)" stroke-width="2.4" />
		</g>
		<g transform="translate(248 196)">
			<path
				d="M-10 4 Q-14 -6 -4 -8 Q0 -14 8 -8 Q16 -8 12 4 Z"
				fill="var(--color-khaki)"
				stroke="var(--color-ink)"
				stroke-width="2"
			/>
			{#each [[-6, -4], [2, -8], [8, -2]] as [fx, fy] (fx)}
				<circle cx={fx} cy={fy} r="2.4" fill="var(--color-tie-red)" />
			{/each}
		</g>

		<rect
			x="1.5"
			y="1.5"
			width="417"
			height="207"
			rx="12"
			fill="none"
			stroke="var(--color-ink)"
			stroke-width="3"
		/>
	</g>
</svg>

<style>
	.vz-sun-rays {
		transform-box: fill-box;
		transform-origin: center;
		animation: vz-spin 90s linear infinite;
	}

	.vz-flash {
		animation: vz-flash 6.5s steps(1) infinite;
	}

	.vz-wave {
		animation: vz-wave 4.2s ease-in-out infinite;
	}

	.vz-bob {
		transform-box: fill-box;
		transform-origin: center;
		animation: vz-bob 5.2s ease-in-out infinite;
	}

	.vz-sway {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-sway 6.4s ease-in-out infinite;
	}

	.vz-steam {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-steam 3.8s ease-out infinite;
	}

	.vz-parrot {
		transform-box: fill-box;
		transform-origin: bottom center;
		animation: vz-parrot 2.8s ease-in-out infinite;
	}

	@keyframes vz-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes vz-flash {
		0%,
		100% {
			opacity: 0;
		}
		2%,
		4% {
			opacity: 1;
		}
		3% {
			opacity: 0.3;
		}
		5%,
		8% {
			opacity: 0;
		}
		9% {
			opacity: 0.9;
		}
		10% {
			opacity: 0;
		}
	}

	@keyframes vz-wave {
		50% {
			transform: translateX(5px);
		}
	}

	@keyframes vz-bob {
		50% {
			transform: translateY(-2.5px);
		}
	}

	@keyframes vz-sway {
		50% {
			transform: rotate(2.5deg);
		}
	}

	@keyframes vz-steam {
		0% {
			opacity: 0;
			transform: translateY(2px) scale(0.7);
		}
		30% {
			opacity: 0.85;
		}
		100% {
			opacity: 0;
			transform: translateY(-10px) scale(1.1);
		}
	}

	@keyframes vz-parrot {
		50% {
			transform: translateY(-1.5px) rotate(-3deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.vz-sun-rays,
		.vz-flash,
		.vz-wave,
		.vz-bob,
		.vz-sway,
		.vz-steam,
		.vz-parrot {
			animation: none;
		}
	}
</style>
