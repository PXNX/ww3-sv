<!--
	Consistent editorial page masthead: a back link to the menu, a short kicker, one large title,
	an optional description and optional actions. The page itself keeps the <main> landmark; this
	component only renders the header block inside it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import IconArrowLeft from '~icons/lucide/arrow-left';

	let {
		title,
		eyebrow,
		description,
		actions,
		backHref = resolve('/'),
		backLabel = m.game_back()
	}: {
		title: string;
		eyebrow?: string;
		description?: string;
		actions?: Snippet;
		backHref?: string;
		backLabel?: string;
	} = $props();
</script>

<header class="page-intro">
	<div class="page-intro-copy">
		<a href={backHref} class="btn-chunky mb-1 self-start px-3 py-1 text-sm">
			<IconArrowLeft class="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
			{backLabel}
		</a>
		{#if eyebrow}
			<p class="page-kicker">{eyebrow}</p>
		{/if}
		<h1 class="page-title">{title}</h1>
		{#if description}
			<p class="page-description">{description}</p>
		{/if}
	</div>
	{#if actions}
		<div class="page-intro-actions">
			{@render actions()}
		</div>
	{/if}
</header>
