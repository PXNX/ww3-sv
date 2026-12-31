<!--
	Consistent editorial page masthead: a short kicker, one large title, an optional description and
	optional actions. The page itself keeps the <main> landmark; this component only renders the
	header block inside it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		title,
		eyebrow,
		description,
		actions
	}: {
		title: string;
		eyebrow?: string;
		description?: string;
		actions?: Snippet;
	} = $props();
</script>

<header class="page-intro">
	<div class="page-intro-copy">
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
