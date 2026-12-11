<!--
	The looming "Something": a big shapeless shadow with too many pale eyes, a toothy grin and
	tendrils creeping out of it, growing up behind the dial. Original cartoon menace, bloodless and
	silly; it never touches the needle. The eyes blink and the tendrils sway (held still with
	reduced motion). Pure decoration.
-->
<script lang="ts">
	let {
		still = false,
		class: className = ''
	}: {
		still?: boolean;
		class?: string;
	} = $props();
</script>

<svg viewBox="0 0 220 220" aria-hidden="true" focusable="false" class={className} class:still>
	<defs>
		<radialGradient id="cf-something-aura">
			<stop offset="0" stop-color="#8b4fe0" stop-opacity="0.4" />
			<stop offset="1" stop-color="#8b4fe0" stop-opacity="0" />
		</radialGradient>
	</defs>

	<ellipse cx="110" cy="150" rx="105" ry="75" fill="url(#cf-something-aura)" />

	<!-- Tendrils creeping out of the shadow -->
	<g class="tendrils" fill="#1a1a24" stroke="#111" stroke-width="4" stroke-linejoin="round">
		<path d="M28 186 q-22 -18 -8 -38 q12 2 10 20 q6 -10 12 2 q2 10 -14 16 Z" />
		<path d="M192 186 q22 -18 8 -38 q-12 2 -10 20 q-6 -10 -12 2 q-2 10 14 16 Z" />
		<path d="M32 214 q-12 -6 -6 -16 q10 0 12 10 Z" />
		<path d="M188 214 q12 -6 6 -16 q-10 0 -12 10 Z" />
	</g>

	<!-- The body -->
	<path
		d="M20 220 Q10 140 46 92 Q58 34 110 26 Q162 34 174 92 Q210 140 200 220 Z"
		fill="#1a1a24"
		stroke="#111"
		stroke-width="4"
		stroke-linejoin="round"
	/>
	<path
		d="M44 96 Q36 120 30 150 M176 96 Q184 120 190 150"
		fill="none"
		stroke="#2c2c3a"
		stroke-width="6"
		stroke-linecap="round"
	/>

	<!-- Three pale eyes, blinking together -->
	<g class="eyes">
		<ellipse cx="78" cy="92" rx="16" ry="21" fill="#f4f1d0" />
		<ellipse cx="142" cy="92" rx="16" ry="21" fill="#f4f1d0" />
		<ellipse cx="110" cy="56" rx="7" ry="10" fill="#f4f1d0" opacity="0.9" />
		<circle cx="80" cy="99" r="6" fill="#111" />
		<circle cx="140" cy="99" r="6" fill="#111" />
		<circle cx="110" cy="59" r="3" fill="#111" />
	</g>

	<!-- The grin -->
	<path d="M76 148 Q110 172 144 148 Q132 184 110 184 Q88 184 76 148 Z" fill="#111" />
	<path
		d="M84 154 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7"
		fill="none"
		stroke="#f4f1d0"
		stroke-width="2"
	/>
</svg>

<style>
	.eyes {
		transform-box: fill-box;
		transform-origin: center;
		animation: something-blink 6s infinite;
		animation-play-state: var(--play, running);
	}

	.tendrils {
		transform-box: fill-box;
		transform-origin: center;
		animation: something-sway 4.5s ease-in-out infinite alternate;
		animation-play-state: var(--play, running);
	}

	.still .eyes,
	.still .tendrils {
		animation: none;
	}

	@keyframes something-blink {
		0%,
		92%,
		100% {
			transform: scaleY(1);
		}
		95% {
			transform: scaleY(0.08);
		}
	}

	@keyframes something-sway {
		from {
			transform: rotate(-1.5deg);
		}
		to {
			transform: rotate(1.5deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.eyes,
		.tendrils {
			animation: none;
		}
	}
</style>
