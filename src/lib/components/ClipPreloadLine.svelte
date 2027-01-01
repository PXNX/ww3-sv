<!-- A thin progress line while the recorded voice clips are being fetched, with an ETA. -->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { clipPreload } from '#lib/sound/preload.svelte.js';

	let { class: className = '' }: { class?: string } = $props();

	const preload = clipPreload();
	// The first report may be one byte in, so never claim "0 s left" while still loading
	const eta = $derived(Math.max(1, preload.eta ?? 1));
</script>

{#if preload.state === 'loading'}
	<p
		class="pop-in flex min-w-0 flex-col gap-1 text-start text-[0.7rem] leading-tight font-bold {className}"
	>
		<span aria-hidden="true">{m.sound_preload({ percent: preload.percent, eta })}</span>
		<span
			class="block h-1.5 w-full overflow-hidden rounded-full border-2 border-ink bg-paper"
			role="progressbar"
			aria-label={m.sound_preload({ percent: preload.percent, eta })}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={preload.percent}
		>
			<span
				class="block h-full bg-khaki transition-[width] duration-200 motion-reduce:transition-none"
				style:width="{preload.percent}%"
				aria-hidden="true"
			></span>
		</span>
	</p>
{/if}
