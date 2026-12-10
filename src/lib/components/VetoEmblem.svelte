<!--
	A generic world-council emblem for the chamber wall: a globe under two laurel branches on a
	brass-rimmed roundel. No real insignia, no lettering: only a made-up seal for the game.
-->
<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();

	const RAYS = Array.from({ length: 9 }, (_, i) => i - 4);
	const LEAVES = [0, 1, 2, 3];
</script>

<svg viewBox="0 0 100 100" class={className} aria-hidden="true">
	<!-- Roundel and brass rim -->
	<circle cx="50" cy="50" r="47" fill="#1d3b2e" stroke="#111111" stroke-width="3" />
	<circle cx="50" cy="50" r="41.5" fill="none" stroke="#d9b45a" stroke-width="2.4" />
	<circle
		cx="50"
		cy="50"
		r="37.5"
		fill="none"
		stroke="#d9b45a"
		stroke-width="1"
		stroke-dasharray="1.5 4"
		opacity="0.8"
	/>

	<!-- Rays behind the globe -->
	{#each RAYS as ray (ray)}
		<line
			x1="50"
			y1="14"
			x2="50"
			y2="20"
			stroke="#d9b45a"
			stroke-width="1.6"
			stroke-linecap="round"
			transform="rotate({ray * 14} 50 46)"
			opacity="0.8"
		/>
	{/each}

	<!-- Globe -->
	<circle cx="50" cy="46" r="18" fill="#e8e1bc" stroke="#111111" stroke-width="2.6" />
	<ellipse cx="50" cy="46" rx="8.5" ry="18" fill="none" stroke="#111111" stroke-width="1.4" />
	<ellipse cx="50" cy="46" rx="18" ry="6.6" fill="none" stroke="#111111" stroke-width="1.4" />
	<path
		d="M32 46 H68 M35.5 36.5 H64.5 M35.5 55.5 H64.5"
		fill="none"
		stroke="#111111"
		stroke-width="1.2"
	/>

	<!-- Laurel branches -->
	<path
		d="M28 72 C16 61 15 39 28 26"
		fill="none"
		stroke="#7c8c5c"
		stroke-width="3.2"
		stroke-linecap="round"
	/>
	<path
		d="M72 72 C84 61 85 39 72 26"
		fill="none"
		stroke="#7c8c5c"
		stroke-width="3.2"
		stroke-linecap="round"
	/>
	{#each LEAVES as leaf (leaf)}
		<ellipse
			cx={25 - leaf * 1.6}
			cy={62 - leaf * 9}
			rx="5.2"
			ry="2.4"
			fill="#8fa26b"
			stroke="#111111"
			stroke-width="1.2"
			transform="rotate({-36 + leaf * 8} {25 - leaf * 1.6} {62 - leaf * 9})"
		/>
		<ellipse
			cx={75 + leaf * 1.6}
			cy={62 - leaf * 9}
			rx="5.2"
			ry="2.4"
			fill="#8fa26b"
			stroke="#111111"
			stroke-width="1.2"
			transform="rotate({36 - leaf * 8} {75 + leaf * 1.6} {62 - leaf * 9})"
		/>
	{/each}

	<!-- A small star at the top -->
	<path
		d="M50 6 L52.4 11 L57.8 11.6 L53.8 15.3 L54.9 20.6 L50 17.8 L45.1 20.6 L46.2 15.3 L42.2 11.6 L47.6 11 Z"
		fill="#f5c83a"
		stroke="#111111"
		stroke-width="1.6"
		stroke-linejoin="round"
	/>
</svg>
