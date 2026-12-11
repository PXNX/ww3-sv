<!--
	One convoy vehicle for the Border Shift checkpoint, facing the barrier on the right. The six
	drawings follow the six vehicle descriptions: a dented minibus with suitcases, a reefer truck
	with its cooling unit off, a coach with one headlight, two tractors towing bicycles, a painted-
	over surplus van and a hatchback under a mattress. Purely decorative, so it is hidden from
	screen readers; the vehicle text beside the scene carries the meaning.
-->
<script lang="ts">
	import { vehicleTone } from '#lib/game/bordershift/visuals.js';

	let { kind, class: className = 'w-full' }: { kind: number; class?: string } = $props();

	const uid = $props.id();
	const INK = '#111111';
	const tone = $derived(vehicleTone(kind));
</script>

<svg viewBox="0 0 240 120" class="block h-auto {className}" aria-hidden="true" focusable="false">
	<defs>
		<linearGradient id="{uid}-beam" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#f7d774" stop-opacity="0.55" />
			<stop offset="1" stop-color="#f7d774" stop-opacity="0" />
		</linearGradient>
		<radialGradient id="{uid}-glow">
			<stop offset="0" stop-color="#f7d774" stop-opacity="0.85" />
			<stop offset="1" stop-color="#f7d774" stop-opacity="0" />
		</radialGradient>
		<!-- A unit wheel: callers translate and scale it to the axle -->
		<g id="{uid}-wheel">
			<circle r="13" fill="#1b2230" stroke={INK} stroke-width="3" />
			<circle r="5.7" fill="#9aa7b8" stroke={INK} stroke-width="2" />
			<circle r="2.1" fill={INK} />
		</g>
		<!-- A lit headlight with its beam, pointing right from the origin -->
		<g id="{uid}-lamp">
			<path d="M 0 -4 L 52 -24 L 52 18 L 0 4 Z" fill="url(#{uid}-beam)" />
			<circle r="12" fill="url(#{uid}-glow)" />
			<rect
				x="-3"
				y="-4"
				width="7"
				height="8"
				rx="2"
				fill="#f7d774"
				stroke={INK}
				stroke-width="2"
			/>
		</g>
	</defs>

	<ellipse cx="120" cy="112" rx="82" ry="5" fill="#0b1220" opacity="0.45" />

	{#if kind === 0}
		<!-- A dented minibus with three suitcases on the roof -->
		<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
			<rect x="86" y="28" width="26" height="18" rx="2" fill="#b5654a" />
			<rect x="114" y="33" width="22" height="14" rx="2" fill="#5c7a8a" />
			<rect x="138" y="30" width="26" height="17" rx="2" fill="#c9a227" />
			<path d="M94 28 v-4 h10 v4 M122 33 v-3 h6 v3 M146 30 v-4 h10 v4" fill="none" />
		</g>
		<path
			d="M58 102 L58 62 Q58 50 72 48 L150 44 Q176 44 184 62 L190 80 L190 102 Z"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<g fill="#9fb7cc" stroke={INK} stroke-width="2">
			<rect x="68" y="55" width="20" height="16" rx="2" />
			<rect x="92" y="54" width="20" height="16" rx="2" />
			<rect x="116" y="53" width="20" height="16" rx="2" />
			<rect x="140" y="52" width="16" height="16" rx="2" />
			<path d="M162 55 L176 64 L178 72 L160 72 Z" />
		</g>
		<path d="M120 80 l8 -7 l6 8 l-7 6 z" fill="#6b7078" stroke={INK} stroke-width="2" />
		<path d="M104 72 v30 M120 72 v30" stroke={INK} stroke-width="2" opacity="0.55" />
		<path d="M58 86 h132" stroke={tone.accent} stroke-width="4" opacity="0.85" />
		<use href="#{uid}-wheel" x="84" y="99" />
		<use href="#{uid}-wheel" x="164" y="99" />
		<use href="#{uid}-lamp" x="187" y="88" />
	{:else if kind === 1}
		<!-- A refrigerated truck with the cooling unit switched off -->
		<rect
			x="34"
			y="34"
			width="108"
			height="64"
			rx="3"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
		/>
		<path d="M40 44 h96 M40 56 h96 M40 68 h96 M40 80 h96" stroke="#c3d0d8" stroke-width="2" />
		<g transform="translate(118 22)">
			<rect
				x="0"
				y="0"
				width="26"
				height="18"
				rx="2"
				fill="#9aa7b8"
				stroke={INK}
				stroke-width="2"
			/>
			<circle cx="13" cy="9" r="6" fill="#5b6674" stroke={INK} stroke-width="1.5" />
			<path d="M13 4 v10 M8 9 h10" stroke={INK} stroke-width="1.5" opacity="0.7" />
		</g>
		<path
			d="M140 102 L140 58 Q140 52 148 50 L176 48 Q188 48 192 62 L194 80 L194 102 Z"
			fill={tone.shell}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<path d="M150 56 h22 v16 h-24 z" fill="#9fb7cc" stroke={INK} stroke-width="2" />
		<path d="M34 92 h106" stroke={tone.accent} stroke-width="3" opacity="0.7" />
		<use href="#{uid}-wheel" x="60" y="99" />
		<use href="#{uid}-wheel" x="100" y="99" />
		<use href="#{uid}-wheel" x="168" y="99" />
		<use href="#{uid}-lamp" x="192" y="88" />
	{:else if kind === 2}
		<!-- A coach with one working headlight and no timetable -->
		<path
			d="M30 102 L30 58 Q30 46 44 46 L168 46 Q188 46 194 64 L196 82 L196 102 Z"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<g fill="#a9c2d6" stroke={INK} stroke-width="2">
			<rect x="40" y="54" width="20" height="16" rx="2" />
			<rect x="64" y="54" width="20" height="16" rx="2" />
			<rect x="88" y="54" width="20" height="16" rx="2" />
			<rect x="112" y="54" width="20" height="16" rx="2" />
			<rect x="136" y="54" width="20" height="16" rx="2" />
			<path d="M160 54 h16 l10 10 v8 h-28 z" />
		</g>
		<rect
			x="160"
			y="42"
			width="30"
			height="9"
			rx="1"
			fill="#2b3440"
			stroke={INK}
			stroke-width="2"
		/>
		<path d="M30 88 h162" stroke={tone.accent} stroke-width="4" opacity="0.8" />
		<rect x="190" y="92" width="6" height="7" rx="2" fill="#39414d" stroke={INK} stroke-width="2" />
		<use href="#{uid}-wheel" x="76" y="99" />
		<use href="#{uid}-wheel" x="158" y="99" />
		<use href="#{uid}-lamp" x="193" y="84" />
	{:else if kind === 3}
		<!-- Two tractors towing a trailer full of bicycles -->
		<rect
			x="24"
			y="82"
			width="112"
			height="12"
			rx="2"
			fill="#7a5a3a"
			stroke={INK}
			stroke-width="2.5"
		/>
		<g fill="none" stroke={INK} stroke-width="2">
			<circle cx="44" cy="72" r="7" />
			<circle cx="56" cy="72" r="7" />
			<path d="M44 72 L50 64 L56 72 M50 64 h4 M47 64 h6" />
			<circle cx="72" cy="72" r="7" />
			<circle cx="84" cy="72" r="7" />
			<path d="M72 72 L78 64 L84 72 M78 64 h4 M75 64 h6" />
			<circle cx="100" cy="72" r="7" />
			<circle cx="112" cy="72" r="7" />
			<path d="M100 72 L106 64 L112 72 M106 64 h4 M103 64 h6" />
		</g>
		<path d="M136 88 h10" stroke={INK} stroke-width="4" />
		<path
			d="M140 94 L140 62 Q140 58 146 58 L166 56 Q178 58 180 70 L182 94 Z"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<path d="M148 62 h20 v12 h-22 z" fill="#a9c2d6" stroke={INK} stroke-width="2" />
		<path d="M176 58 v-12 h4 v12" fill="none" stroke={INK} stroke-width="3" />
		<path d="M140 80 h42" stroke={tone.accent} stroke-width="3" />
		<g transform="translate(48 103) scale(0.7)"><use href="#{uid}-wheel" /></g>
		<g transform="translate(112 103) scale(0.7)"><use href="#{uid}-wheel" /></g>
		<g transform="translate(150 95) scale(1.3)"><use href="#{uid}-wheel" /></g>
		<g transform="translate(178 103) scale(0.77)"><use href="#{uid}-wheel" /></g>
		<use href="#{uid}-lamp" x="182" y="84" />
	{:else if kind === 4}
		<!-- A military-surplus van, painted over in a hurry -->
		<path
			d="M54 102 L54 58 Q54 48 66 46 L158 46 Q180 46 188 66 L190 82 L190 102 Z"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<path
			d="M70 52 q18 -6 34 2 q14 8 30 0 q10 -5 20 2 l-4 22 q-16 6 -30 -2 q-16 -8 -32 0 q-10 4 -20 -2 z"
			fill={tone.shell}
			opacity="0.85"
		/>
		<path
			d="M78 84 q14 6 28 0 q16 -6 32 0 q12 4 22 -2 l-2 14 q-14 4 -26 -2 q-16 -6 -30 0 q-12 4 -24 -2 z"
			fill="#b7a37a"
			opacity="0.8"
		/>
		<path d="M86 58 v12 M118 62 v8 M150 58 v10" stroke={tone.body} stroke-width="3" opacity="0.9" />
		<path d="M156 54 h22 v14 h-24 z" fill="#9fb7cc" stroke={INK} stroke-width="2" />
		<rect
			x="96"
			y="70"
			width="18"
			height="12"
			fill="none"
			stroke="#d9d2bd"
			stroke-width="2"
			opacity="0.8"
		/>
		<use href="#{uid}-wheel" x="84" y="99" />
		<use href="#{uid}-wheel" x="164" y="99" />
		<use href="#{uid}-lamp" x="188" y="88" />
	{:else}
		<!-- A hatchback with a mattress tied to the roof -->
		<path
			d="M62 102 L62 82 Q62 74 74 72 L88 70 L104 54 Q110 48 122 48 L152 50 Q164 52 168 62 L174 74 L186 78 Q190 80 190 88 L190 102 Z"
			fill={tone.body}
			stroke={INK}
			stroke-width="3"
			stroke-linejoin="round"
		/>
		<path
			d="M96 70 L110 56 Q114 52 122 52 L148 54 Q156 56 158 62 L162 70 Z"
			fill="#a9c2d6"
			stroke={INK}
			stroke-width="2"
		/>
		<path d="M150 54 v16 M120 52 v18" stroke={INK} stroke-width="1.5" opacity="0.5" />
		<g stroke={INK} stroke-width="2">
			<rect x="82" y="32" width="90" height="18" rx="7" fill="#e8e2d2" />
			<path d="M96 33 q4 8 0 16 M120 33 q4 8 0 16 M144 33 q4 8 0 16" fill="none" opacity="0.5" />
			<path
				d="M88 50 q-4 8 2 14 M166 50 q4 8 -2 14"
				fill="none"
				stroke="#b5654a"
				stroke-width="2.5"
			/>
		</g>
		<path d="M62 92 h128" stroke={tone.accent} stroke-width="3" opacity="0.7" />
		<use href="#{uid}-wheel" x="92" y="99" />
		<use href="#{uid}-wheel" x="162" y="99" />
		<use href="#{uid}-lamp" x="188" y="86" />
	{/if}
</svg>
