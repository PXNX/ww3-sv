<!--
	The bench band that closes the hearing HUD: a wood-panelled rail with a brass line, two
	microphones and the committee's gavel in the middle. A wide strip, so it is sliced to fill
	whatever width the card has while the gavel stays centred and undistorted. Purely
	decorative.
-->
<script lang="ts">
	import ModelhearingGavel from '#lib/components/ModelhearingGavel.svelte';
	import ModelhearingWitnessMic from '#lib/components/ModelhearingWitnessMic.svelte';

	let { class: className = '' }: { class?: string } = $props();

	const panels = Array.from({ length: 8 }, (_, index) => index * 60 + 6);
</script>

<svg
	class="hearing-bench {className}"
	viewBox="0 0 480 30"
	preserveAspectRatio="xMidYMid slice"
	role="presentation"
	aria-hidden="true"
	focusable="false"
>
	<rect width="480" height="30" fill="#9a6a3a" />
	<path d="M0 4 H480 M0 27 H480" stroke="var(--color-ink)" stroke-width="1" opacity="0.25" />
	<path d="M0 7 H480" stroke="#d9b45a" stroke-width="1.2" opacity="0.7" />

	{#each panels as x (x)}
		<rect
			{x}
			y="9"
			width="48"
			height="14"
			rx="2"
			fill="#8a5a2b"
			stroke="var(--color-ink)"
			stroke-width="1.5"
		/>
	{/each}

	<g transform="translate(154 25) scale(0.72)">
		<ModelhearingWitnessMic />
	</g>
	<g transform="translate(326 25) scale(0.72)">
		<ModelhearingWitnessMic />
	</g>
	<g transform="translate(240 25) scale(0.78)">
		<ModelhearingGavel />
	</g>
</svg>
