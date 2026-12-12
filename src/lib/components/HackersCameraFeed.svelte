<!--
	The picture of a security camera feed on a bank's desktop: one hand-drawn scene per hacked
	system, in the mode's phosphor palette. The scenes are pure decoration - the caption under
	the feed says what the camera sees - so the whole drawing is hidden from screen readers.
	Ambient motion (a nodding pumpjack, a spinning centrifuge, a flickering flare) stops under
	reduced motion.
-->
<script lang="ts">
	import type { CameraMode } from '#lib/game/hackers/lore.js';

	let { mode }: { mode: CameraMode } = $props();
</script>

<svg
	viewBox="0 0 320 180"
	class="hk-feed block h-auto w-full"
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<rect width="320" height="180" fill="var(--color-paper)" />

	{#if mode === 'dome'}
		<!-- Iron Dome: a city skyline under interceptor fire, and someone playing table tennis -->
		<g class="scene scene-dome" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round">
			<circle cx="40" cy="24" r="1.6" fill="var(--color-ink)" stroke="none" />
			<circle cx="88" cy="14" r="1.2" fill="var(--color-ink)" stroke="none" />
			<circle cx="150" cy="30" r="1.4" fill="var(--color-ink)" stroke="none" />
			<circle cx="238" cy="18" r="1.6" fill="var(--color-ink)" stroke="none" />
			<circle cx="290" cy="38" r="1.2" fill="var(--color-ink)" stroke="none" />
			<path
				d="M300 12 A12 12 0 0 1 288 24 A14 14 0 0 0 300 12Z"
				fill="var(--color-ink)"
				opacity="0.7"
			/>
			<!-- skyline -->
			<path
				d="M0 132 H28 V112 H44 V132 H60 V104 H72 V132 H96 V118 H112 V132 H132 V100 H146 V132 H170 V120 H186 V132 H214 V108 H228 V132 H252 V116 H268 V132 H320"
				fill="var(--color-explosion-yellow)"
			/>
			<path d="M0 132 H320" stroke-width="2.5" />
			<!-- radar dome -->
			<path d="M60 104 A18 18 0 0 1 84 104Z" fill="var(--color-explosion-yellow)" />
			<path d="M72 104 V118" />
			<path d="M72 84 V90" />
			<!-- interceptor trails -->
			<path d="M118 132 C126 104 140 96 156 74" stroke-dasharray="3 4" />
			<path d="M156 74 l-7 2 l4 6Z" fill="var(--color-ink)" />
			<path d="M196 132 C204 112 216 104 224 80" stroke-dasharray="3 4" />
			<path d="M224 80 l-7 2 l4 6Z" fill="var(--color-ink)" />
			<!-- the ping-pong ball arcing over the dome -->
			<path d="M96 40 Q130 18 164 40" stroke-dasharray="2 5" opacity="0.7" />
			<circle cx="164" cy="40" r="3.4" fill="var(--color-paper)" />
			<path d="M180 56 l10 -4" class="paddle" />
			<ellipse
				cx="192"
				cy="50"
				rx="8"
				ry="6"
				fill="var(--color-explosion-yellow)"
				transform="rotate(-18 192 50)"
			/>
		</g>
	{:else if mode === 'tycoon'}
		<!-- Oil Tycoon: a nodding pumpjack, a derrick and tanks counting barrels -->
		<g
			class="scene scene-tycoon"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="276" cy="26" r="12" fill="var(--color-mustard)" opacity="0.75" stroke="none" />
			<path d="M0 142 H320" stroke-width="2.5" />
			<!-- derrick -->
			<path d="M226 142 L244 52 L262 142" fill="none" />
			<path d="M234 112 L254 112 M230 92 L258 92 M236 132 L252 132 M238 74 L250 74" />
			<path d="M244 52 V40" />
			<!-- tanks -->
			<rect x="268" y="112" width="40" height="30" rx="3" fill="var(--color-explosion-yellow)" />
			<path d="M268 122 H308" />
			<rect x="172" y="120" width="30" height="22" rx="3" fill="var(--color-explosion-yellow)" />
			<!-- barrels -->
			<g fill="var(--color-explosion-yellow)">
				<rect x="40" y="130" width="12" height="12" rx="2" />
				<rect x="54" y="130" width="12" height="12" rx="2" />
				<rect x="47" y="119" width="12" height="11" rx="2" />
			</g>
			<!-- pumpjack, the horse head nods -->
			<g class="pump">
				<path d="M96 142 L110 96 M126 142 L110 96" fill="none" />
				<path d="M110 96 L84 88" />
				<path d="M84 88 q-10 12 0 22 q14 4 18 -8Z" fill="var(--color-explosion-yellow)" />
				<circle cx="110" cy="96" r="3" fill="var(--color-paper)" />
				<path d="M126 142 L142 128" />
				<circle cx="142" cy="128" r="7" fill="var(--color-explosion-yellow)" />
			</g>
			<!-- crude splashing into a bucket -->
			<path d="M128 92 q4 6 0 10 M120 94 q-3 5 2 8" stroke-dasharray="2 3" />
			<path d="M116 108 h16 l-2 8 h-12Z" fill="var(--color-explosion-yellow)" />
		</g>
	{:else if mode === 'chipfab'}
		<!-- Chip Fab: the clean room, a wafer, and a leather jacket supervising -->
		<g
			class="scene scene-chipfab"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 140 H320" stroke-width="2.5" />
			<!-- lithography machines -->
			<g fill="var(--color-explosion-yellow)">
				<rect x="20" y="96" width="54" height="44" rx="4" />
				<rect x="84" y="108" width="40" height="32" rx="4" />
			</g>
			<circle cx="47" cy="118" r="10" fill="var(--color-paper)" class="fab-port" />
			<circle cx="104" cy="124" r="5" fill="var(--color-paper)" />
			<path d="M20 106 H74" />
			<!-- conveyor with wafers -->
			<path d="M10 148 H140" stroke-width="3" />
			<circle cx="30" cy="144" r="3" />
			<circle cx="58" cy="144" r="3" />
			<circle cx="86" cy="144" r="3" />
			<!-- the wafer in a robot arm -->
			<path d="M170 140 V118 L196 106" fill="none" />
			<circle cx="202" cy="104" r="14" fill="var(--color-explosion-yellow)" />
			<path d="M194 98 l16 12 M198 106 h8" opacity="0.8" />
			<!-- the leather jacket on its hook -->
			<path d="M258 60 V48 M250 48 H266" fill="none" />
			<path
				d="M266 48 q14 6 12 22 l-6 30 h-8 l-4 -20 l-4 20 h-8 l-6 -30 q-2 -16 12 -22Z"
				fill="var(--color-explosion-yellow)"
			/>
			<path d="M258 56 l0 30" />
			<!-- a technician in a bunny suit -->
			<g fill="var(--color-explosion-yellow)">
				<circle cx="146" cy="118" r="7" />
				<path d="M139 124 h14 l3 16 h-20Z" />
			</g>
			<path d="M146 128 v10" />
		</g>
	{:else if mode === 'maple'}
		<!-- Maple: a moose at the syrup reserve, a sugar shack and falling leaves -->
		<g
			class="scene scene-maple"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<!-- pines -->
			<g fill="var(--color-explosion-yellow)">
				<path d="M20 140 L34 96 L48 140Z" />
				<path d="M26 118 L34 88 L42 118Z" />
				<path d="M292 140 L306 100 L320 140Z" />
				<path d="M294 122 L306 92 L318 122Z" />
			</g>
			<path d="M0 140 H320" stroke-width="2.5" />
			<!-- sugar shack -->
			<path d="M128 108 L156 84 L184 108Z" fill="var(--color-explosion-yellow)" />
			<rect x="132" y="108" width="48" height="32" fill="var(--color-explosion-yellow)" />
			<rect x="146" y="120" width="16" height="20" fill="var(--color-paper)" />
			<path d="M156 84 v-10 h6 v6" />
			<path d="M162 74 q-4 6 0 10 q4 -4 0 -10Z" class="smoke" fill="var(--color-ink)" />
			<!-- syrup barrels -->
			<g fill="var(--color-explosion-yellow)">
				<rect x="196" y="126" width="14" height="14" rx="2" />
				<rect x="212" y="126" width="14" height="14" rx="2" />
				<rect x="204" y="112" width="14" height="14" rx="2" />
			</g>
			<path d="M196 132 h14 M212 132 h14" />
			<!-- the moose -->
			<g fill="var(--color-explosion-yellow)">
				<ellipse cx="264" cy="118" rx="22" ry="13" />
				<path d="M250 128 v14 M258 128 v14 M270 128 v14 M278 128 v14" fill="none" />
				<path d="M284 112 q10 -2 8 -12 l6 -2 l2 6 q6 -2 6 4 q-2 6 -8 4 l-4 4 q-2 10 -10 8Z" />
			</g>
			<circle cx="292" cy="100" r="1.6" fill="var(--color-ink)" />
			<path d="M286 92 q-6 -6 -12 -2 M288 90 q2 -8 8 -8" fill="none" />
			<!-- pancakes -->
			<g fill="var(--color-explosion-yellow)">
				<ellipse cx="60" cy="132" rx="14" ry="4" />
				<ellipse cx="60" cy="127" rx="14" ry="4" />
				<ellipse cx="60" cy="122" rx="14" ry="4" />
			</g>
			<path d="M52 118 q6 -6 12 -2" fill="none" />
			<!-- falling leaves -->
			<path d="M100 40 q4 -6 8 0 q-4 8 -8 0Z" class="leaf leaf-1" fill="var(--color-mustard)" />
			<path d="M220 50 q4 -6 8 0 q-4 8 -8 0Z" class="leaf leaf-2" fill="var(--color-mustard)" />
			<path d="M60 64 q4 -6 8 0 q-4 8 -8 0Z" class="leaf leaf-3" fill="var(--color-mustard)" />
		</g>
	{:else if mode === 'petrobras'}
		<!-- Petrobras: a platform leaking samba -->
		<g
			class="scene scene-petrobras"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="48" cy="34" r="14" fill="var(--color-mustard)" opacity="0.75" stroke="none" />
			<path d="M0 132 H320" stroke-width="2.5" />
			<!-- waves -->
			<path
				d="M0 146 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"
				fill="none"
				opacity="0.7"
			/>
			<path d="M0 160 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0" fill="none" opacity="0.4" />
			<!-- platform -->
			<path
				d="M196 132 V96 M232 132 V96 M180 96 H248 V120 H180Z"
				fill="var(--color-explosion-yellow)"
			/>
			<path d="M196 120 L214 96 M232 120 L214 96" fill="none" />
			<path d="M214 96 V66" />
			<path d="M214 66 H240" />
			<!-- flare -->
			<g class="flare">
				<path d="M240 66 q6 8 0 16 q-6 -8 0 -16Z" fill="var(--color-ink)" />
			</g>
			<!-- pipeline running to shore -->
			<path d="M180 108 H96 q-10 0 -10 10 v6" fill="none" stroke-width="3" />
			<circle cx="86" cy="128" r="6" fill="var(--color-explosion-yellow)" />
			<!-- the leak: samba notes -->
			<g fill="var(--color-ink)" stroke="none">
				<path d="M100 116 v-10 q6 -4 10 2 v-8" />
				<circle cx="98" cy="117" r="2.6" />
				<circle cx="108" cy="109" r="2.6" />
				<path d="M120 124 v-8 q5 -3 8 1" />
				<circle cx="118" cy="125" r="2.2" />
			</g>
		</g>
	{:else if mode === 'whack'}
		<!-- Whack: the moles have unionised -->
		<g
			class="scene scene-whack"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 138 H320" stroke-width="2.5" />
			<!-- union banner -->
			<path d="M242 138 V84 M272 138 V84 M242 84 H272" fill="none" />
			<rect x="236" y="84" width="42" height="16" rx="2" fill="var(--color-explosion-yellow)" />
			<path d="M242 92 h30" opacity="0.6" stroke-width="1.5" />
			<!-- holes -->
			<ellipse cx="70" cy="138" rx="26" ry="8" fill="var(--color-explosion-yellow)" />
			<ellipse cx="170" cy="142" rx="24" ry="7" fill="var(--color-explosion-yellow)" />
			<!-- mole with a hard hat, peeking -->
			<g class="mole">
				<path d="M52 130 q0 -26 18 -26 q18 0 18 26Z" fill="var(--color-explosion-yellow)" />
				<circle cx="70" cy="114" r="1.8" fill="var(--color-ink)" />
				<path d="M64 120 q6 4 12 0" fill="none" />
				<path d="M58 104 q12 -12 24 0" fill="var(--color-mustard)" />
				<path d="M56 104 h28" />
			</g>
			<!-- mole with a sign -->
			<g transform="translate(170 0)">
				<path d="M-14 134 q0 -22 14 -22 q14 0 14 22Z" fill="var(--color-explosion-yellow)" />
				<circle cx="-4" cy="120" r="1.6" fill="var(--color-ink)" />
				<circle cx="5" cy="120" r="1.6" fill="var(--color-ink)" />
				<path d="M-4 126 h8" fill="none" />
				<path d="M-6 112 V96" fill="none" />
				<rect x="-20" y="82" width="28" height="14" rx="2" fill="var(--color-explosion-yellow)" />
				<path d="M-16 89 h20" stroke-width="1.5" opacity="0.6" />
			</g>
			<!-- mallets left in the grass -->
			<path d="M110 138 L126 112" />
			<rect
				x="120"
				y="100"
				width="18"
				height="12"
				rx="3"
				fill="var(--color-explosion-yellow)"
				transform="rotate(24 129 106)"
			/>
			<path d="M214 138 L226 118" />
			<rect
				x="220"
				y="108"
				width="16"
				height="11"
				rx="3"
				fill="var(--color-explosion-yellow)"
				transform="rotate(18 228 113)"
			/>
			<!-- grass tufts -->
			<path
				d="M28 138 q2 -6 4 0 M96 140 q2 -6 4 0 M140 138 q2 -6 4 0 M292 140 q2 -6 4 0"
				fill="none"
			/>
		</g>
	{:else if mode === 'convoy'}
		<!-- Convoy: tanker no. 7, lost at sea -->
		<g
			class="scene scene-convoy"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="270" cy="30" r="14" fill="var(--color-explosion-yellow)" />
			<circle cx="264" cy="26" r="12" fill="var(--color-paper)" stroke="none" />
			<circle cx="60" cy="22" r="1.4" fill="var(--color-ink)" stroke="none" />
			<circle cx="140" cy="16" r="1.2" fill="var(--color-ink)" stroke="none" />
			<circle cx="200" cy="34" r="1.4" fill="var(--color-ink)" stroke="none" />
			<path d="M0 118 H320" stroke-width="2.5" />
			<path
				d="M0 146 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"
				fill="none"
				opacity="0.6"
			/>
			<path d="M0 164 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0" fill="none" opacity="0.35" />
			<!-- tanker -->
			<g class="ship">
				<path d="M84 118 H236 L224 140 H96Z" fill="var(--color-explosion-yellow)" />
				<path
					d="M120 118 V104 H150 V118 M170 118 V100 H200 V118"
					fill="var(--color-explosion-yellow)"
				/>
				<rect x="104" y="108" width="12" height="10" fill="var(--color-explosion-yellow)" />
				<path d="M220 118 V96 H232 V118" fill="var(--color-explosion-yellow)" />
				<path d="M226 96 V88" />
				<path d="M226 90 q10 2 14 8" opacity="0.6" />
				<circle cx="112" cy="114" r="1.4" fill="var(--color-ink)" stroke="none" />
				<circle cx="128" cy="114" r="1.4" fill="var(--color-ink)" stroke="none" />
				<circle cx="144" cy="114" r="1.4" fill="var(--color-ink)" stroke="none" />
				<path d="M84 118 l-10 -8 M236 118 l10 -8" />
			</g>
			<!-- buoy -->
			<path d="M56 128 q-6 6 0 12 q6 -6 0 -12Z" fill="var(--color-explosion-yellow)" />
			<path d="M56 128 v-10" />
			<circle cx="56" cy="116" r="2" fill="var(--color-mustard)" stroke="none" />
			<!-- question mark over the bow -->
			<path d="M250 74 q14 -10 20 2 q2 8 -8 10 v6" fill="none" />
			<circle cx="262" cy="98" r="2" fill="var(--color-ink)" stroke="none" />
		</g>
	{:else if mode === 'chess'}
		<!-- Chess: the king has been hiding in the corner -->
		<g
			class="scene scene-chess"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<!-- board seen at an angle -->
			<path d="M0 180 L96 96 H320 V180Z" fill="var(--color-explosion-yellow)" />
			<g stroke="none" opacity="0.35" fill="var(--color-paper)">
				<path d="M96 112 L64 140 H112 L136 112Z" />
				<path d="M160 112 L136 140 H184 L208 112Z" />
				<path d="M232 112 L208 140 H256 L280 112Z" />
				<path d="M64 148 L40 168 H88 L112 148Z" />
				<path d="M136 148 L112 168 H160 L184 148Z" />
				<path d="M208 148 L184 168 H232 L256 148Z" />
			</g>
			<path d="M0 180 L96 96 H320" fill="none" />
			<!-- the king, peeking from the corner -->
			<g class="king">
				<path d="M22 96 V72 l-6 -10 h14 l6 10 v24" fill="var(--color-explosion-yellow)" />
				<path d="M16 72 h16" />
				<path d="M24 54 v-8 M20 50 h8" />
				<circle cx="30" cy="66" r="1.6" fill="var(--color-ink)" />
			</g>
			<!-- a pawn and a knight -->
			<g fill="var(--color-explosion-yellow)">
				<path d="M84 150 q-8 -12 2 -18 q-2 -6 4 -8 q6 2 4 8 q10 6 2 18Z" />
				<path d="M210 142 q-4 -18 10 -24 q-8 -2 -4 -10 q10 -4 14 4 q10 6 4 20 l6 10Z" />
			</g>
			<path d="M214 128 q6 -2 8 4" fill="none" />
			<circle cx="222" cy="124" r="1.6" fill="var(--color-ink)" />
			<!-- a fallen rook -->
			<path
				d="M270 158 v-10 h12 v10 M268 148 v-6 h4 v4 h4 v-4 h4 v6"
				fill="var(--color-explosion-yellow)"
			/>
			<!-- sweat drop of the king -->
			<path
				d="M8 60 q-4 6 0 8 q4 -2 0 -8Z"
				fill="var(--color-ink)"
				stroke="none"
				class="king-sweat"
			/>
		</g>
	{:else if mode === 'flamingo'}
		<!-- Flamingo: one bird, one leg, judging you -->
		<g
			class="scene scene-flamingo"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 118 H320" stroke-width="2.5" />
			<ellipse cx="180" cy="132" rx="90" ry="10" fill="var(--color-explosion-yellow)" />
			<!-- reeds -->
			<path d="M30 118 q-4 -40 6 -56 M46 118 q-2 -32 8 -44 M280 118 q4 -36 -6 -50" fill="none" />
			<path d="M36 78 q-8 -6 -2 -12 M54 82 q6 -8 12 -4 M274 80 q-6 -8 -14 -4" fill="none" />
			<!-- the flamingo -->
			<g class="flamingo">
				<path
					d="M150 118 q-6 -26 14 -34 q22 -10 34 6 l-8 10 q-12 -8 -20 -2 q-8 6 -6 20Z"
					fill="var(--color-explosion-yellow)"
				/>
				<path
					d="M156 118 v-42 q0 -18 10 -26 q10 -8 14 2 q4 8 -6 12 q-8 4 -8 14 v40"
					fill="none"
					stroke-width="3"
				/>
				<circle cx="176" cy="52" r="6" fill="var(--color-explosion-yellow)" />
				<path d="M182 52 l10 4 l-10 4Z" fill="var(--color-mustard)" />
				<circle cx="178" cy="50" r="1.4" fill="var(--color-ink)" stroke="none" class="eye" />
				<path d="M156 118 v0 M156 118 h0" />
			</g>
			<!-- one leg, one knee -->
			<path d="M158 118 v-24 q2 10 10 12 q8 2 6 -12" fill="none" />
			<!-- pond ripples -->
			<path
				d="M120 148 q14 -6 28 0 M220 150 q14 -6 28 0 M160 160 q14 -6 28 0"
				fill="none"
				opacity="0.5"
			/>
			<!-- a judging eyebrow -->
			<path d="M170 42 l12 2" />
		</g>
	{:else if mode === 'centrifuge'}
		<!-- Centrifuge: spinning. Still spinning -->
		<g
			class="scene scene-centrifuge"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 142 H320" stroke-width="2.5" />
			<!-- hall walls -->
			<path d="M0 142 V40 H320 V142" fill="none" opacity="0.35" />
			<!-- the machine -->
			<rect x="96" y="60" width="128" height="82" rx="6" fill="var(--color-explosion-yellow)" />
			<circle cx="160" cy="102" r="30" fill="var(--color-paper)" />
			<g class="spin" fill="none">
				<path d="M160 102 m-24 0 a24 24 0 0 1 24 -24" stroke-width="3" />
				<path d="M160 102 m24 0 a24 24 0 0 1 -24 24" stroke-width="3" />
			</g>
			<circle cx="160" cy="102" r="8" fill="var(--color-explosion-yellow)" />
			<!-- gauge on the side -->
			<circle cx="204" cy="76" r="8" fill="var(--color-paper)" />
			<path d="M204 76 l5 -4" class="needle" />
			<!-- warning stripes at the base -->
			<g stroke="none" fill="var(--color-mustard)">
				<path
					d="M96 130 l8 -8 h8 l-8 8Z M120 130 l8 -8 h8 l-8 8Z M144 130 l8 -8 h8 l-8 8Z M168 130 l8 -8 h8 l-8 8Z M192 130 l8 -8 h8 l-8 8Z"
				/>
			</g>
			<!-- pipes feeding it -->
			<path d="M96 92 H48 V138 M224 92 H272 V138" fill="none" />
			<circle cx="48" cy="92" r="4" fill="var(--color-explosion-yellow)" />
			<circle cx="272" cy="92" r="4" fill="var(--color-explosion-yellow)" />
			<!-- a dizzy technician -->
			<g>
				<circle cx="52" cy="120" r="6" fill="var(--color-explosion-yellow)" />
				<path d="M52 126 v12 M46 132 h12" fill="none" />
				<path d="M38 110 q6 -6 12 0 q6 6 12 0" fill="none" class="dizzy" opacity="0.8" />
			</g>
		</g>
	{:else if mode === 'raid'}
		<!-- Raid: the squad, arguing about the hammer -->
		<g
			class="scene scene-raid"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 142 H320" stroke-width="2.5" />
			<circle cx="266" cy="30" r="12" fill="var(--color-explosion-yellow)" />
			<!-- tent -->
			<path d="M18 142 L64 84 L110 142Z" fill="var(--color-explosion-yellow)" />
			<path d="M64 84 V142" opacity="0.5" />
			<path d="M52 142 l12 -30 l12 30" fill="var(--color-paper)" />
			<!-- campfire -->
			<g class="fire">
				<path
					d="M160 142 q-8 -14 2 -22 q2 8 8 10 q8 -10 4 -20 q14 12 10 24 q-2 8 -2 8Z"
					fill="var(--color-mustard)"
				/>
				<path
					d="M164 142 q-4 -8 2 -12 q2 6 6 6 q4 -6 2 -10 q8 8 4 16Z"
					fill="var(--color-ink)"
					stroke="none"
					opacity="0.5"
				/>
			</g>
			<path d="M146 142 l28 -8 M174 142 l-28 -8" fill="none" />
			<!-- the squad -->
			<g fill="var(--color-explosion-yellow)">
				<circle cx="200" cy="112" r="6" />
				<path d="M193 118 h14 v16 h-14Z" />
				<circle cx="224" cy="110" r="6" />
				<path d="M217 116 h14 v18 h-14Z" />
				<circle cx="248" cy="114" r="6" />
				<path d="M241 120 h14 v14 h-14Z" />
			</g>
			<path d="M200 120 l10 6 M224 118 l-8 6" fill="none" />
			<!-- the forgotten hammer -->
			<g fill="var(--color-explosion-yellow)">
				<rect x="92" y="132" width="18" height="8" rx="2" />
				<path d="M100 140 v6" />
			</g>
			<!-- arguing marks -->
			<path d="M210 94 l6 -8 M232 92 l-4 -10 M242 98 l8 -6" fill="none" opacity="0.7" />
			<!-- crate -->
			<rect x="282" y="118" width="26" height="24" rx="2" fill="var(--color-explosion-yellow)" />
			<path d="M282 130 h26 M295 118 v24" opacity="0.6" />
		</g>
	{:else}
		<!-- Fury (Birds): a pelican with a whiteboard, planning something -->
		<g
			class="scene scene-fury"
			stroke="var(--color-ink)"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M0 142 H320" stroke-width="2.5" />
			<!-- windsock -->
			<path d="M300 142 V88" fill="none" />
			<path d="M300 90 l-22 6 l22 6Z" fill="var(--color-mustard)" class="sock" />
			<!-- cage -->
			<path d="M240 142 V116 q0 -14 14 -14 h18 q14 0 14 14 v26" fill="none" />
			<path d="M252 142 V104 M266 142 V102 M280 142 V104" opacity="0.6" />
			<!-- whiteboard -->
			<rect x="132" y="70" width="78" height="54" rx="3" fill="var(--color-explosion-yellow)" />
			<path d="M132 124 l-8 18 M210 124 l8 18" fill="none" />
			<g stroke-width="1.5" opacity="0.8">
				<path d="M142 84 h28 M142 94 h44 M142 104 h20 M170 104 h26" />
				<circle cx="192" cy="86" r="7" fill="none" />
				<path d="M142 114 l6 -6 l6 6 l6 -6" fill="none" />
			</g>
			<!-- the pelican -->
			<g class="pelican">
				<path
					d="M60 142 q-6 -30 12 -40 q-10 -10 0 -22 q12 -12 24 0 q10 10 2 20 q-4 6 -14 6 q10 10 4 36Z"
					fill="var(--color-explosion-yellow)"
				/>
				<path d="M96 84 q14 2 18 12 q-10 4 -20 -2" fill="var(--color-mustard)" />
				<circle cx="92" cy="82" r="1.8" fill="var(--color-ink)" />
			</g>
			<path d="M70 100 q-14 6 -18 20" fill="none" class="wing" />
			<!-- a tiny bird in a cage, plotting -->
			<circle cx="268" cy="124" r="5" fill="var(--color-explosion-yellow)" />
			<circle cx="270" cy="122" r="1.2" fill="var(--color-ink)" stroke="none" />
		</g>
	{/if}
</svg>

<style>
	.hk-feed {
		background: var(--color-paper);
	}

	/* The feed jitters once in a while, like a cheap CCTV stream */
	.hk-feed {
		animation: hk-feed-jitter 4.7s steps(1, end) infinite;
	}

	@keyframes hk-feed-jitter {
		0%,
		93%,
		100% {
			transform: none;
		}
		94% {
			transform: translateY(-1px);
		}
		97% {
			transform: translateX(1px);
		}
	}

	/* ambient motion per scene */
	.pump {
		transform-origin: 110px 96px;
		animation: pump-nod 2.4s ease-in-out infinite;
	}
	@keyframes pump-nod {
		50% {
			transform: rotate(-4deg);
		}
	}

	.spin {
		transform-origin: 160px 102px;
		animation: spin 1.6s linear infinite;
	}

	.needle {
		transform-origin: 204px 76px;
		animation: needle-wobble 1.8s ease-in-out infinite;
	}
	@keyframes needle-wobble {
		50% {
			transform: rotate(14deg);
		}
	}

	.fire {
		transform-origin: 170px 140px;
		animation: fire-flicker 0.9s ease-in-out infinite alternate;
	}
	@keyframes fire-flicker {
		to {
			transform: scaleY(1.08) skewX(-2deg);
		}
	}

	.flare {
		animation: flare-flicker 1.2s ease-in-out infinite alternate;
	}
	@keyframes flare-flicker {
		to {
			opacity: 0.5;
		}
	}

	.ship {
		transform-box: fill-box;
		transform-origin: center;
		animation: ship-bob 5s ease-in-out infinite;
	}
	@keyframes ship-bob {
		50% {
			transform: translateY(2px) rotate(-0.4deg);
		}
	}

	.mole {
		transform-origin: 70px 138px;
		animation: mole-bob 3.2s ease-in-out infinite;
	}
	@keyframes mole-bob {
		50% {
			transform: translateY(-3px);
		}
	}

	.eye {
		animation: eye-blink 4s steps(1, end) infinite;
	}
	@keyframes eye-blink {
		92% {
			opacity: 0;
		}
	}

	.king-sweat {
		animation: sweat-drop 2.8s ease-in infinite;
	}
	@keyframes sweat-drop {
		0% {
			opacity: 0;
			transform: translateY(-2px);
		}
		30% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translateY(6px);
		}
	}

	.leaf {
		transform-box: fill-box;
		transform-origin: center;
		animation: leaf-fall 6s linear infinite;
	}
	.leaf-2 {
		animation-delay: -2s;
	}
	.leaf-3 {
		animation-delay: -4s;
	}
	@keyframes leaf-fall {
		0% {
			transform: translate(0, -10px) rotate(0deg);
			opacity: 0;
		}
		15% {
			opacity: 1;
		}
		100% {
			transform: translate(10px, 70px) rotate(120deg);
			opacity: 0;
		}
	}

	.smoke {
		animation: smoke-rise 3s ease-out infinite;
	}
	@keyframes smoke-rise {
		0% {
			opacity: 0.8;
			transform: translateY(0);
		}
		100% {
			opacity: 0;
			transform: translateY(-14px);
		}
	}

	.dizzy {
		animation: dizzy-float 2s ease-in-out infinite;
	}
	@keyframes dizzy-float {
		50% {
			transform: translateY(-2px);
		}
	}

	.sock {
		transform-origin: 300px 96px;
		animation: sock-wave 2.2s ease-in-out infinite alternate;
	}
	@keyframes sock-wave {
		to {
			transform: skewY(6deg);
		}
	}

	.wing {
		transform-origin: 70px 100px;
		animation: wing-wave 2.6s ease-in-out infinite;
	}
	@keyframes wing-wave {
		50% {
			transform: rotate(-6deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hk-feed,
		.pump,
		.spin,
		.needle,
		.fire,
		.flare,
		.ship,
		.mole,
		.eye,
		.king-sweat,
		.leaf,
		.smoke,
		.dizzy,
		.sock,
		.wing {
			animation: none;
		}
	}
</style>
