<!--
	The card a mode shows before its run begins: what to do, and one button that starts it.
	Keeps a mode from dropping the player straight into a live field.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		body,
		button,
		onstart,
		children
	}: {
		title: string;
		body: string;
		button: string;
		onstart: () => void;
		/** Optional art or badge above the title */
		children?: Snippet;
	} = $props();
</script>

<div
	class="sticker my-auto flex w-full flex-col items-center justify-center gap-4 p-6 text-center sm:p-8"
	style:--tilt="-1deg"
>
	{#if children}
		{@render children()}
	{/if}
	<h2 class="font-display text-xl leading-tight font-bold" dir="auto">{title}</h2>
	<p class="max-w-prose text-sm leading-relaxed opacity-80" dir="auto">{body}</p>
	<button
		type="button"
		class="btn-chunky bg-explosion-yellow px-6 py-2 font-display text-lg font-bold"
		onclick={onstart}
	>
		{button}
	</button>
</div>
