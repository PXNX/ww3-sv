<!--
	Border Shift inspection close-up: what the papers, the camera or the ground probe actually
	show, drawn as a held-up document, a photo print or a ground readout. The art follows the
	hint (family, psy-op, tunnel crew or an unclear result), while the clue text stays in the
	playfield below. Purely decorative, so it is hidden from screen readers.
-->
<script lang="ts">
	import type { Hint, Tool } from '#lib/game/bordershift/convoys.js';

	let {
		tool,
		hint,
		reducedMotion = false
	}: { tool: Tool; hint: Hint; reducedMotion?: boolean } = $props();

	const uid = $props.id();
	const INK = '#111111';
</script>

<div
	class="bs-inspect relative overflow-hidden rounded-[5px] border-2 border-ink bg-[#f4eddb] shadow-[3px_3px_0_rgba(0,0,0,0.4)]"
	class:calm={reducedMotion}
	aria-hidden="true"
>
	<svg viewBox="0 0 260 96" class="block h-auto w-full" focusable="false">
		<defs>
			<radialGradient id="{uid}-lamp">
				<stop offset="0" stop-color="#f5c83a" stop-opacity="0.6" />
				<stop offset="1" stop-color="#f5c83a" stop-opacity="0" />
			</radialGradient>
			<linearGradient id="{uid}-fog" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#e8eef2" stop-opacity="0.75" />
				<stop offset="1" stop-color="#e8eef2" stop-opacity="0.1" />
			</linearGradient>
			<linearGradient id="{uid}-warm" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#e8b07a" />
				<stop offset="1" stop-color="#b36a4a" />
			</linearGradient>
		</defs>

		{#if tool === 'documents'}
			<!-- The papers: an open passport under a desk lamp -->
			<rect width="260" height="96" fill="#25302a" />
			<ellipse cx="52" cy="6" rx="82" ry="48" fill="url(#{uid}-lamp)" />
			<path d="M8 82 h60 M20 30 v20" stroke="#141b17" stroke-width="1" opacity="0.6" />
			<g transform="rotate(-3 130 58)">
				<rect
					x="52"
					y="22"
					width="156"
					height="62"
					rx="3"
					fill="#efe6cc"
					stroke={INK}
					stroke-width="2.5"
				/>
				<path d="M130 22 V84" stroke={INK} stroke-width="1.5" opacity="0.5" />
				<rect x="62" y="30" width="26" height="32" fill="#cfd8d2" stroke={INK} stroke-width="1.5" />
				<circle cx="75" cy="41" r="6" fill="#b7a68c" stroke={INK} stroke-width="1" />
				<path d="M65 62 q10 -12 20 0" fill="#8a9a8c" stroke={INK} stroke-width="1" />
				<g stroke="#8b8674" stroke-width="1.2" opacity="0.7">
					<path d="M140 32 h56 M140 38 h48 M140 44 h56 M140 50 h40" />
				</g>
				<g stroke="#5c584a" stroke-width="1.5" opacity="0.8">
					<path d="M60 76 h66 M134 76 h66" />
				</g>
				<rect
					x="96"
					y="54"
					width="24"
					height="12"
					rx="2"
					fill="none"
					stroke="#b2453f"
					stroke-width="1.5"
					transform="rotate(-12 108 60)"
				/>
				<ellipse
					cx="160"
					cy="64"
					rx="12"
					ry="7"
					fill="none"
					stroke="#5768a8"
					stroke-width="1.5"
					transform="rotate(9 160 64)"
				/>
			</g>
			<g transform="translate(216 34) rotate(12)">
				<circle r="15" fill="#ffffff" fill-opacity="0.12" stroke={INK} stroke-width="2.5" />
				<circle r="11" fill="none" stroke="#9fb7cc" stroke-width="1.5" />
				<path d="M11 11 L24 24" stroke={INK} stroke-width="4" stroke-linecap="round" />
			</g>

			{#if hint === 'family'}
				<!-- A child's crayon drawing tucked between the pages -->
				<g transform="rotate(6 176 52)">
					<rect
						x="150"
						y="30"
						width="48"
						height="44"
						fill="#fdfaf0"
						stroke={INK}
						stroke-width="1.5"
					/>
					<circle cx="160" cy="40" r="4" fill="#f5c83a" stroke="#e08a2e" stroke-width="1" />
					<path
						d="M160 34 v-2 M160 46 v2 M154 40 h-2 M166 40 h2"
						stroke="#e08a2e"
						stroke-width="1"
					/>
					<path d="M155 62 v-8 l6 -5 l6 5 v8 z" fill="none" stroke="#4f7ac1" stroke-width="1.5" />
					<g stroke="#c1442e" stroke-width="1.5" stroke-linecap="round" fill="none">
						<circle cx="172" cy="52" r="1.8" />
						<path d="M172 54 v6 M169 57 h6 M172 60 l-2 3 M172 60 l2 3" />
					</g>
					<g stroke="#3f8a54" stroke-width="1.5" stroke-linecap="round" fill="none">
						<circle cx="182" cy="54" r="1.5" />
						<path d="M182 56 v5 M180 58 h4 M182 61 l-1.5 2.5 M182 61 l1.5 2.5" />
					</g>
					<g stroke="#c9a227" stroke-width="1.5" stroke-linecap="round" fill="none">
						<circle cx="189" cy="56" r="1.2" />
						<path d="M189 57 v4 M187 59 h4 M189 61 l-1 2 M189 61 l1 2" />
					</g>
				</g>
			{:else if hint === 'psyops'}
				<!-- Four passports, one face, one handwriting -->
				{#each [0, 1, 2, 3] as index (index)}
					<g transform="translate({58 + index * 38} 66) rotate({-8 + index * 5})">
						<rect width="34" height="24" rx="2" fill="#e7dcc0" stroke={INK} stroke-width="1.5" />
						<rect x="3" y="3" width="10" height="12" fill="#c9d2c9" stroke={INK} stroke-width="1" />
						<circle cx="8" cy="7" r="2.5" fill="#b7a68c" />
						<path d="M4 15 q4 -5 8 0" fill="#8a9a8c" />
						<path d="M16 5 h12 M16 8 h10 M16 11 h12" stroke="#8b8674" stroke-width="1" />
						<path d="M16 18 q6 -2 12 0" stroke="#b2453f" stroke-width="1" fill="none" />
					</g>
				{/each}
			{:else if hint === 'tunnel'}
				<!-- A drainage map of the road above, and a work permit -->
				<g transform="rotate(4 190 48)">
					<rect
						x="150"
						y="18"
						width="78"
						height="52"
						fill="#2f4a66"
						stroke={INK}
						stroke-width="2"
					/>
					<g stroke="#bcd6ea" stroke-width="1" opacity="0.8" fill="none">
						<path d="M156 26 h64 M156 32 h50 M156 38 h62 M156 44 h44 M156 50 h64 M156 56 h36" />
						<path d="M170 22 v44 M198 22 v44" stroke-dasharray="3 3" />
						<circle cx="198" cy="50" r="5" stroke="#f5c83a" stroke-width="1.5" />
						<path d="M198 50 v10" stroke="#f5c83a" stroke-dasharray="2 2" />
					</g>
				</g>
				<g transform="rotate(-6 100 70)">
					<rect
						x="70"
						y="58"
						width="52"
						height="26"
						rx="2"
						fill="#f0d98a"
						stroke={INK}
						stroke-width="1.5"
					/>
					<path d="M70 65 h52" stroke={INK} stroke-width="1" opacity="0.5" />
					<path d="M76 72 h26 M76 77 h34" stroke="#6b6248" stroke-width="1.2" />
				</g>
			{:else}
				<!-- Soaked stamps and a cloudy laminate -->
				<path d="M60 20 L96 84 M84 20 L120 84" stroke="#ffffff" stroke-width="8" opacity="0.18" />
				<ellipse cx="96" cy="66" rx="20" ry="10" fill="#8a6a3a" opacity="0.28" />
				<ellipse cx="180" cy="40" rx="16" ry="9" fill="#8a6a3a" opacity="0.22" />
				<path
					d="M62 40 q30 8 60 0 q30 -8 60 0"
					stroke="#ffffff"
					stroke-width="2"
					opacity="0.25"
					fill="none"
				/>
			{/if}
		{:else if tool === 'camera'}
			<!-- The photo: a print on the desk, an older one behind it -->
			<rect width="260" height="96" fill="#2a2f38" />
			<rect
				x="52"
				y="16"
				width="120"
				height="66"
				fill="#ded7c4"
				stroke={INK}
				stroke-width="2"
				transform="rotate(5 112 50)"
			/>
			<g transform="rotate(-4 130 52)">
				<rect
					x="66"
					y="12"
					width="128"
					height="72"
					fill="#f7f2e4"
					stroke={INK}
					stroke-width="2.5"
				/>
				<rect
					x="74"
					y="20"
					width="112"
					height="50"
					fill="#45566b"
					stroke={INK}
					stroke-width="1.5"
				/>

				{#if hint === 'family'}
					<rect x="74" y="20" width="112" height="50" fill="url(#{uid}-warm)" />
					<rect x="78" y="24" width="26" height="18" fill="#3b4a63" stroke={INK} stroke-width="1" />
					<path d="M78 33 h26 M91 24 v18" stroke="#e8e2d2" stroke-width="0.8" opacity="0.5" />
					<circle cx="118" cy="38" r="8" fill="#f6c9a0" stroke={INK} stroke-width="1.5" />
					<path d="M106 66 q12 -16 24 0" fill="#8e5a6a" stroke={INK} stroke-width="1.5" />
					<rect
						x="128"
						y="48"
						width="22"
						height="12"
						rx="2"
						fill="#f3e3c3"
						stroke={INK}
						stroke-width="1.5"
					/>
					<path d="M132 48 v-5 M138 48 v-6 M144 48 v-5" stroke={INK} stroke-width="1" />
					<circle cx="132" cy="42" r="1.2" fill="#f5c83a" />
					<circle cx="138" cy="40" r="1.2" fill="#f5c83a" />
					<circle cx="144" cy="42" r="1.2" fill="#f5c83a" />
					<circle cx="160" cy="42" r="5" fill="#f6c9a0" stroke={INK} stroke-width="1.2" />
					<path d="M154 60 q6 -10 12 0" fill="#4f7ac1" stroke={INK} stroke-width="1.2" />
					<path d="M166 46 l4 -5" stroke={INK} stroke-width="1.5" />
				{:else if hint === 'psyops'}
					<rect x="74" y="20" width="112" height="50" fill="#39424e" />
					<rect
						x="90"
						y="50"
						width="90"
						height="14"
						fill="#5a6572"
						stroke={INK}
						stroke-width="1.5"
					/>
					<rect
						x="96"
						y="60"
						width="12"
						height="6"
						rx="2"
						fill="#2a2f38"
						stroke={INK}
						stroke-width="1"
					/>
					<path d="M140 66 v-22 l6 -6" stroke={INK} stroke-width="2" fill="none" />
					<path d="M136 58 h8" stroke="#f5c83a" stroke-width="2" />
					<path
						d="M92 70 v-10 h6 v10 z M102 70 v-10 h6 v10 z"
						fill="#1f2430"
						stroke={INK}
						stroke-width="1"
					/>
					<g fill="#4b5563" stroke={INK} stroke-width="1">
						<circle cx="118" cy="30" r="5" />
						<path d="M112 36 q6 -4 12 0 l2 16 h-16 z" />
						<circle cx="140" cy="30" r="5" />
						<path d="M134 36 q6 -4 12 0 l2 16 h-16 z" />
					</g>
					<path d="M118 36 v-4 M140 36 v-4" stroke="#e5484d" stroke-width="1.5" />
				{:else if hint === 'tunnel'}
					<rect x="74" y="20" width="112" height="50" fill="#3a3f38" />
					<g fill="#5a6572" stroke={INK} stroke-width="1">
						<rect x="80" y="24" width="30" height="14" rx="2" />
						<rect x="112" y="26" width="22" height="12" rx="2" />
						<circle cx="88" cy="40" r="4" fill="#1f2430" />
						<circle cx="100" cy="40" r="4" fill="#1f2430" />
						<circle cx="124" cy="40" r="4" fill="#1f2430" />
					</g>
					<path d="M74 44 H186" stroke={INK} stroke-width="2" />
					<rect x="74" y="44" width="112" height="26" fill="#5b4632" />
					<rect
						x="138"
						y="44"
						width="18"
						height="26"
						fill="#241d18"
						stroke={INK}
						stroke-width="1.5"
					/>
					<path
						d="M141 48 h12 M141 53 h12 M141 58 h12 M141 63 h12"
						stroke="#a08056"
						stroke-width="1"
					/>
					<circle cx="147" cy="52" r="2" fill="#f6c9a0" />
					<circle cx="147" cy="60" r="2" fill="#f6c9a0" />
					<path d="M120 44 v-8 h8" stroke={INK} stroke-width="2" fill="none" />
					<circle cx="92" cy="50" r="5" fill="none" stroke="#8a5a2b" stroke-width="3" />
				{:else}
					<rect x="74" y="20" width="112" height="50" fill="#3d4652" />
					<circle cx="120" cy="44" r="20" fill="#f5c83a" opacity="0.25" />
					<circle cx="150" cy="40" r="14" fill="#f5c83a" opacity="0.18" />
					<rect x="74" y="20" width="112" height="50" fill="url(#{uid}-fog)" />
				{/if}
			</g>
			<path d="M74 10 v-6 q0 -4 4 -4 q4 0 4 4 v8" fill="none" stroke="#9aa7b8" stroke-width="2.5" />
		{:else}
			<!-- The ground: a cross-section with the probe listening -->
			<rect width="260" height="96" fill="#1d2733" />
			<rect x="0" y="0" width="260" height="30" fill="#33405a" />
			<rect x="0" y="24" width="260" height="8" fill="#3a4250" stroke={INK} stroke-width="1.5" />
			<rect x="0" y="32" width="260" height="64" fill="#4a3a2a" />
			<path
				d="M0 44 q60 6 130 0 t130 4"
				stroke="#6b543c"
				stroke-width="3"
				fill="none"
				opacity="0.7"
			/>
			<path
				d="M0 62 q70 -5 140 2 t120 -2"
				stroke="#3a2c20"
				stroke-width="4"
				fill="none"
				opacity="0.7"
			/>
			<circle cx="42" cy="52" r="2.5" fill="#6b543c" />
			<circle cx="214" cy="70" r="3" fill="#6b543c" />
			<rect
				x="116"
				y="6"
				width="28"
				height="16"
				rx="2"
				fill="#39485a"
				stroke={INK}
				stroke-width="1.5"
			/>
			<rect x="120" y="9" width="20" height="8" fill="#0e1628" />
			<path d="M130 22 V76" stroke={INK} stroke-width="2" />
			<path d="M130 76 l-4 8 h8 z" fill="#e5484d" stroke={INK} stroke-width="1" />

			{#if hint === 'tunnel'}
				<path d="M122 13 l3 -4 l2 7 l3 -3 h8" stroke="#4ade80" stroke-width="1.2" fill="none" />
				<rect x="152" y="32" width="24" height="52" fill="#241d18" stroke={INK} stroke-width="2" />
				<path
					d="M155 38 h18 M155 44 h18 M155 50 h18 M155 56 h18 M155 62 h18"
					stroke="#a08056"
					stroke-width="1"
				/>
				<circle cx="164" cy="42" r="2.5" fill="#f6c9a0" />
				<circle cx="164" cy="55" r="2.5" fill="#f6c9a0" />
				<ellipse cx="164" cy="80" rx="16" ry="6" fill="#241d18" />
			{:else}
				<path d="M122 13 h16" stroke="#4ade80" stroke-width="1.2" />
				<g stroke="#5a6572" stroke-width="2" fill="none">
					<path d="M30 18 H230 M60 18 v7 M100 18 v7 M140 18 v7 M180 18 v7" />
				</g>
				<g fill="#8ea2b8">
					<rect x="52" y="14" width="8" height="3" rx="1" />
					<rect x="150" y="14" width="8" height="3" rx="1" />
				</g>
			{/if}
		{/if}
	</svg>
	<span class="bs-scan pointer-events-none absolute inset-x-0 top-0 h-1/3"></span>
</div>

<style>
	.bs-scan {
		background: linear-gradient(
			180deg,
			transparent 0%,
			rgba(245, 200, 58, 0.18) 48%,
			rgba(245, 200, 58, 0.34) 50%,
			transparent 52%
		);
		animation: bs-scan 3.6s linear infinite;
	}

	@keyframes bs-scan {
		from {
			transform: translateY(-120%);
		}
		to {
			transform: translateY(420%);
		}
	}

	.calm .bs-scan {
		animation: none;
		opacity: 0.35;
	}

	@media (prefers-reduced-motion: reduce) {
		.bs-scan {
			animation: none;
			opacity: 0.35;
		}
	}
</style>
