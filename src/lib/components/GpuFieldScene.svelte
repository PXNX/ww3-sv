<!--
	A background scene for the grove: a horizon of hills with a fab on it and graphics cards
	growing like trees. Flat sticker colours, no ids, so it can sit behind any field.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	viewBox="0 0 200 120"
	preserveAspectRatio="xMidYMid slice"
	class={className}
	aria-hidden="true"
>
	<!-- sky and sun -->
	<rect width="200" height="120" fill="#e8e0c0" />
	<circle cx="156" cy="24" r="11" fill="#f0c44c" stroke="#111" stroke-width="2" />
	<!-- far hills -->
	<path d="M0 74 Q 40 52 84 70 T 200 64 V120 H0 Z" fill="#b8c49a" stroke="#111" stroke-width="2" />
	<!-- the fab on the horizon -->
	<g stroke="#111" stroke-width="2">
		<rect x="20" y="52" width="34" height="20" fill="#c8c8d8" />
		<rect x="26" y="44" width="8" height="8" fill="#9aa3aa" />
		<rect x="38" y="46" width="6" height="6" fill="#9aa3aa" />
		<rect x="24" y="58" width="6" height="6" fill="#7dd3fc" />
		<rect x="34" y="58" width="6" height="6" fill="#7dd3fc" />
		<rect x="44" y="58" width="6" height="6" fill="#7dd3fc" />
	</g>
	<!-- near hill -->
	<path d="M0 92 Q 60 72 120 90 T 200 86 V120 H0 Z" fill="#8d9a62" stroke="#111" stroke-width="2" />
	<!-- card trees: a trunk and a little graphics card on top -->
	<g stroke="#111" stroke-width="2">
		<rect x="44" y="86" width="4" height="12" fill="#6a5432" />
		<g transform="translate(36 70) rotate(-6)">
			<rect x="0" y="0" width="22" height="10" rx="2" fill="#3a4a3a" />
			<circle cx="7" cy="5" r="3" fill="#c8d0c0" />
			<circle cx="15" cy="5" r="3" fill="#c8d0c0" />
		</g>
		<rect x="148" y="90" width="4" height="12" fill="#6a5432" />
		<g transform="translate(140 74) rotate(5)">
			<rect x="0" y="0" width="22" height="10" rx="2" fill="#7a3a3a" />
			<circle cx="7" cy="5" r="3" fill="#d8c8c0" />
			<circle cx="15" cy="5" r="3" fill="#d8c8c0" />
		</g>
		<rect x="96" y="96" width="3" height="9" fill="#6a5432" />
		<g transform="translate(90 84) rotate(3)">
			<rect x="0" y="0" width="16" height="8" rx="2" fill="#4a3a6a" />
			<circle cx="8" cy="4" r="2.5" fill="#c8c0d8" />
		</g>
	</g>
</svg>
