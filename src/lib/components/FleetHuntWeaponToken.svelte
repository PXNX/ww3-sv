<!--
	The hand-drawn token of a Fleet Hunt weapon: a Neptune missile, a sea drone, a three-shell
	salvo, a depth charge or a sonar pulse. One glyph per weapon, used on the armory buttons and
	the daily ammo manifest; it inherits the text colour and is purely decorative.
-->
<script lang="ts">
	import type { Weapon } from '#lib/game/fleethunt/fleet.js';

	let {
		weapon,
		class: className = ''
	}: {
		weapon: Weapon;
		class?: string;
	} = $props();
</script>

<svg
	viewBox="0 0 24 24"
	class={className}
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke="currentColor"
	stroke-width="1.7"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if weapon === 'neptune'}
		<path d="M21 12 L14 7.2 V10 H7 V14 H14 V16.8 Z" fill="currentColor" fill-opacity="0.18" />
		<path d="M7 10 L4 7 M7 14 L4 17" />
		<path d="M6 12 L2.5 12" />
		<path d="M2.5 10.5 L1 12 L2.5 13.5" />
		<circle cx="15" cy="12" r="1.1" fill="currentColor" fill-opacity="0.6" stroke="none" />
	{:else if weapon === 'usv'}
		<path d="M3 13 L7 8 H16 L21 11.5 L17 17 H7 Z" fill="currentColor" fill-opacity="0.18" />
		<path d="M10 8 V4.2" />
		<circle cx="10" cy="3" r="1" fill="currentColor" fill-opacity="0.5" />
		<circle cx="14.2" cy="12.4" r="1.5" />
		<path d="M3 18 L1 20 M5.5 18.5 L4 20.5" />
	{:else if weapon === 'salvo'}
		{#each [5, 12, 19] as x (x)}
			<path d="M{x} 20 V7" />
			<path d="M{x} 7 L{x - 2} 11 M{x} 7 L{x + 2} 11" />
			<path d="M{x} 20 L{x - 1.5} 22.5 M{x} 20 L{x + 1.5} 22.5" />
			<path d="M{x} 15 L{x - 1.3} 17 M{x} 15 L{x + 1.3} 17" />
		{/each}
	{:else if weapon === 'depth'}
		<path d="M9.5 7 H15.5 L16.5 15.5 Q12.5 19 8.5 15.5 Z" fill="currentColor" fill-opacity="0.18" />
		<path d="M9.5 10 L6.5 8 M15.5 10 L18.5 8" />
		<path d="M8.8 13 H16.2" />
		<path d="M12.5 7 V4.4" />
		<path d="M10.8 4.2 Q12.5 1.4 14.2 4.2" />
	{:else}
		<path d="M7 5 H17 L15 9.5 H9 Z" fill="currentColor" fill-opacity="0.2" />
		<path d="M12 9.5 V11.5" />
		<path d="M8 12 Q12 18 16 12" />
		<path d="M5 15.5 Q12 24 19 15.5" />
	{/if}
</svg>
