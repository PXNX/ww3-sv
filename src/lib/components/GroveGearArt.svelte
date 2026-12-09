<!--
	One piece of grove gear as a sticker illustration, different for every level: the
	screwdriver grows from a stubby flathead to a powered torque driver, the lamp from a candle
	to a beacon, the rack from one shelf to a full server rack. Drawn as inline SVG so it stays
	crisp in the shop shelf at any size.
-->
<script lang="ts">
	import type { UpgradeKind } from '#lib/game/grove/state.js';

	let {
		gear,
		level,
		class: className = ''
	}: { gear: UpgradeKind; level: number; class?: string } = $props();

	const ink = '#111111';
</script>

<svg
	viewBox="0 0 64 64"
	class={className}
	aria-hidden="true"
	fill="none"
	stroke={ink}
	stroke-width="2.5"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if gear === 'screwdriver'}
		{#if level <= 1}
			<!-- A stubby flathead, wooden handle -->
			<rect x="19" y="31" width="22" height="23" rx="7" fill="#a06a3a" />
			<path d="M24 38h12M24 44h12" stroke="#7a4a24" stroke-width="2" />
			<rect x="28" y="15" width="4" height="17" fill="#c8c8d0" />
			<rect x="23" y="10" width="14" height="6" rx="1.5" fill="#c8c8d0" />
		{:else if level === 2}
			<!-- A long Phillips, red handle -->
			<rect x="20" y="36" width="20" height="21" rx="8" fill="#e5484d" />
			<path d="M26 42v9M34 42v9" stroke="#a82a30" stroke-width="2" />
			<rect x="28.5" y="17" width="3.5" height="20" fill="#c8c8d0" />
			<path d="M28.5 12h7M30.5 9v8" stroke="#c8c8d0" stroke-width="2.5" />
		{:else if level === 3}
			<!-- A ratchet driver with its ring, yellow grip -->
			<rect x="20" y="38" width="19" height="19" rx="5" fill="#f5c518" />
			<path d="M20 46h19" stroke={ink} stroke-width="2" />
			<circle cx="29.5" cy="33" r="6.5" fill="#9aa3aa" />
			<circle cx="29.5" cy="33" r="2.5" fill="#e8e8f0" />
			<rect x="27" y="16" width="4" height="12" fill="#c8c8d0" />
			<path d="M25 16h8l-1.5-6h-5z" fill="#e0a93c" />
		{:else if level === 4}
			<!-- An electric driver, battery pack and LED -->
			<rect x="15" y="27" width="25" height="24" rx="7" fill="#4a4f5a" />
			<rect x="19" y="47" width="17" height="9" rx="3" fill="#7c5cd8" />
			<circle cx="27" cy="34" r="2.5" fill="#7ff0a0" stroke="none" />
			<rect x="33" y="32" width="6" height="4" rx="1" fill="#e5484d" />
			<path d="M40 33h5l2-2v-4" stroke="#c8c8d0" stroke-width="4" />
			<path d="M47 20l-3 7h4l-2 7" stroke="#f5c518" stroke-width="2" />
		{:else}
			<!-- A precision torque driver, glowing bit -->
			<path d="M17 44l8-14 16-4 5 8-12 12z" fill="#3b2b6e" />
			<rect x="22" y="42" width="12" height="5" rx="2" fill="#7ee0d0" stroke="none" />
			<path d="M41 30l9-9" stroke="#c8c8d0" stroke-width="4" />
			<path d="M50 21l4-4" stroke="#7ee0d0" stroke-width="3" />
			<path d="M54 12v4M58 16h-4M52 6l2 3" stroke="#7ee0d0" stroke-width="1.5" />
			<circle cx="30" cy="38" r="2" fill="#f5c518" stroke="none" />
		{/if}
	{:else if gear === 'light'}
		{#if level <= 1}
			<!-- A candle on a holder -->
			<ellipse cx="32" cy="53" rx="14" ry="4" fill="#9a9488" />
			<rect x="28" y="46" width="8" height="6" fill="#b8a888" />
			<rect x="25" y="24" width="14" height="23" rx="3" fill="#f2ead8" />
			<path d="M32 24v-4" stroke={ink} stroke-width="1.5" />
			<path d="M32 8c5 5 5 9 0 12-5-3-5-7 0-12z" fill="#f5a623" />
			<circle cx="32" cy="14" r="9" fill="#ffce48" opacity="0.25" stroke="none" />
		{:else if level === 2}
			<!-- A torch with a beam -->
			<rect x="14" y="28" width="22" height="12" rx="4" fill="#4a4f5a" />
			<path d="M36 25h6l3 9-3 9h-6z" fill="#f5c518" />
			<path d="M45 24l14-8v32l-14-8z" fill="#ffe27a" opacity="0.5" stroke="none" />
			<circle cx="19" cy="34" r="2" fill="#e5484d" stroke="none" />
		{:else if level === 3}
			<!-- A desk lamp -->
			<ellipse cx="24" cy="53" rx="12" ry="4" fill="#4a4f5a" />
			<path d="M24 50l6-16 12-8" stroke={ink} stroke-width="3.5" />
			<path d="M35 22l8-4 7 12-8 6z" fill="#e5484d" />
			<circle cx="48" cy="33" r="12" fill="#ffce48" opacity="0.4" stroke="none" />
			<path d="M43 33c4-3 8-2 10 2" stroke="#f5c518" stroke-width="2" />
		{:else if level === 4}
			<!-- A spotlight on a tripod -->
			<path d="M32 36v16M32 52l-9 7M32 52l9 7" stroke={ink} stroke-width="2.5" />
			<rect x="20" y="20" width="24" height="18" rx="4" fill="#4a4f5a" />
			<circle cx="32" cy="29" r="6" fill="#ffe27a" />
			<path d="M44 21l14-6M44 29h16M44 37l14 6" stroke="#ffe27a" stroke-width="2.5" opacity="0.8" />
		{:else}
			<!-- A floodlight beacon -->
			<path d="M32 54V38" stroke={ink} stroke-width="3" />
			<ellipse cx="32" cy="55" rx="12" ry="3.5" fill="#9a9488" />
			<rect x="22" y="22" width="20" height="16" rx="4" fill="#f5c518" />
			<circle cx="32" cy="30" r="5.5" fill="#fffdf5" />
			<circle cx="32" cy="30" r="16" fill="#ffce48" opacity="0.25" stroke="none" />
			<circle cx="32" cy="30" r="23" fill="#ffce48" opacity="0.12" stroke="none" />
			<path d="M32 6v6M12 16l5 4M52 16l-5 4" stroke="#ffce48" stroke-width="2.5" />
		{/if}
	{:else}
		{#if level <= 1}
			<!-- One shelf unit -->
			<rect x="14" y="30" width="36" height="12" rx="2" fill="#4a4f5a" />
			<rect x="18" y="33" width="10" height="6" rx="1" fill="#7ff0a0" stroke="none" />
			<rect x="31" y="33" width="10" height="6" rx="1" fill="#7dd3fc" stroke="none" />
			<circle cx="46" cy="36" r="1.8" fill="#f5c518" stroke="none" />
			<path d="M14 42h36" stroke={ink} />
		{:else if level === 2}
			<!-- Three bays -->
			<rect x="14" y="18" width="36" height="34" rx="3" fill="#4a4f5a" />
			{#each [22, 30, 38] as y (y)}
				<rect x="18" {y} width="22" height="5" rx="1" fill="#9aa3aa" />
				<circle
					cx="45"
					cy={y + 2.5}
					r="1.6"
					fill={y === 30 ? '#e5484d' : '#7ff0a0'}
					stroke="none"
				/>
			{/each}
			<path d="M14 52h36" stroke={ink} />
		{:else if level === 3}
			<!-- A half rack with a switch and cables -->
			<rect x="16" y="14" width="32" height="40" rx="3" fill="#3a3f4a" />
			<rect x="20" y="18" width="24" height="6" rx="1" fill="#7dd3fc" />
			{#each [28, 35, 42] as y (y)}
				<rect x="20" {y} width="18" height="4" rx="1" fill="#9aa3aa" />
				<circle cx="42" cy={y + 2} r="1.5" fill="#7ff0a0" stroke="none" />
			{/each}
			<path d="M24 48c4 4 10-4 16 0" stroke="#f5c518" stroke-width="2" />
		{:else if level === 4}
			<!-- A full rack, fans and lights -->
			<rect x="17" y="8" width="30" height="46" rx="3" fill="#3a3f4a" />
			{#each [12, 19, 26, 33, 40] as y (y)}
				<rect x="21" {y} width="17" height="5" rx="1" fill="#9aa3aa" />
				<circle
					cx="42"
					cy={y + 2.5}
					r="1.4"
					fill={y % 2 === 0 ? '#7ff0a0' : '#7dd3fc'}
					stroke="none"
				/>
			{/each}
			<circle cx="29" cy="48" r="3.5" fill="#4a4f5a" />
			<path d="M29 46v4" stroke="#9aa3aa" stroke-width="1.5" />
			<path d="M17 54h30" stroke={ink} />
		{:else}
			<!-- The big one: cooling on top, a glowing card inside -->
			<rect x="15" y="10" width="34" height="46" rx="3" fill="#2a2f3a" />
			<rect x="19" y="5" width="26" height="6" rx="2" fill="#7dd3fc" />
			<path d="M22 5v-3M32 5v-3M42 5v-3" stroke="#7dd3fc" stroke-width="2" />
			<rect x="19" y="15" width="26" height="10" rx="1.5" fill="#4a4f5a" />
			<rect x="22" y="17" width="20" height="6" rx="1" fill="#e5484d" />
			<circle cx="25" cy="20" r="1.8" fill="#fffdf5" stroke="none" />
			{#each [29, 36, 43] as y (y)}
				<rect x="19" {y} width="18" height="4" rx="1" fill="#9aa3aa" />
				<circle cx="42" cy={y + 2} r="1.5" fill="#7ff0a0" stroke="none" />
			{/each}
			<path d="M15 50h34" stroke={ink} />
			<circle cx="32" cy="27" r="12" fill="#e5484d" opacity="0.18" stroke="none" />
		{/if}
	{/if}
</svg>
