<!--
	Shared frame for the four legal pages: a Field HQ header, desktop document navigation, a warning
	that the text is still a template, the readable document itself, the last-updated date and links
	to the other three documents. The warning disappears once the operator data is real; until then
	it is the one thing a visitor must not miss.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { LEGAL_UPDATED } from '#lib/legal/config.js';
	import { LEGAL_PAGES, type LegalPageInfo } from '#lib/legal/pages.js';
	import { LEGAL_HREFS } from '#lib/legal/paths.js';
	import { legalM as m } from '#lib/legal/messages.js';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconFileText from '~icons/lucide/file-text';
	import IconSettings from '~icons/lucide/settings';
	import IconTriangleAlert from '~icons/lucide/triangle-alert';

	interface Props {
		page: LegalPageInfo;
		children: Snippet;
	}

	let { page, children }: Props = $props();

	const others = $derived(LEGAL_PAGES.filter((entry) => entry.id !== page.id));
</script>

<svelte:head>
	<title>{page.title()} | {APP_NAME}</title>
</svelte:head>

<!-- The documents are English-only, so they read left to right even in a Persian or Arabic UI -->
<main lang="en" dir="ltr" class="page-shell">
	<div
		class="mx-auto grid w-full max-w-4xl gap-5 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] xl:gap-8"
	>
		<aside class="hidden lg:sticky lg:top-6 lg:block">
			<nav class="panel-flat flex flex-col gap-1 p-3" aria-labelledby="legal-nav-heading">
				<p
					id="legal-nav-heading"
					class="px-2.5 pt-1 pb-1.5 font-display text-[0.68rem] font-extrabold tracking-[0.14em] uppercase opacity-60"
				>
					{m.about_legal_heading()}
				</p>
				<ul class="flex flex-col gap-1">
					{#each LEGAL_PAGES as entry (entry.id)}
						{@const current = entry.id === page.id}
						<li>
							<a
								href={LEGAL_HREFS[entry.id]}
								aria-current={current ? 'page' : undefined}
								class="flex min-h-10 items-center gap-2 rounded-[10px_6px_9px_7px] border-2 px-2.5 py-2 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-dashed {current
									? 'border-ink bg-explosion-yellow text-[#141414] focus-visible:outline-current'
									: 'border-transparent hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-tie-red'}"
							>
								<IconFileText class="size-4 shrink-0 opacity-70" aria-hidden="true" />
								<span class="min-w-0">{entry.title()}</span>
							</a>
						</li>
					{/each}
				</ul>
				<div class="mt-2 border-t-2 border-dashed border-ink/15 pt-2">
					<a
						href={resolve('/settings')}
						class="flex min-h-10 items-center gap-2 rounded-[10px_6px_9px_7px] border-2 border-transparent px-2.5 py-2 text-sm font-bold transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
					>
						<IconSettings class="size-4 shrink-0 opacity-70" aria-hidden="true" />
						{m.settings_title()}
					</a>
				</div>
			</nav>
		</aside>

		<div class="flex min-w-0 max-w-[70ch] flex-col gap-5">
			<PageHeader
				eyebrow={APP_NAME}
				title={page.title()}
				description={page.summary()}
				backHref={resolve('/settings')}
				backLabel={m.settings_title()}
			/>

			<aside
				class="legal-warning flex items-start gap-3 rounded-[14px_8px_12px_9px] border-3 border-ink bg-mustard px-4 py-3 text-sm font-semibold"
				role="note"
			>
				<IconTriangleAlert class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
				<p>{m.legal_template_notice()}</p>
			</aside>

			<article class="legal-article panel panel-pad flex flex-col gap-4">
				{@render children()}
			</article>

			<div class="flex flex-wrap items-center justify-between gap-2">
				<p class="text-xs font-semibold opacity-60">
					{m.legal_updated({ date: LEGAL_UPDATED })}
				</p>
				<a
					href={resolve('/settings')}
					class="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold underline decoration-2 underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current focus-visible:outline-dashed lg:hidden"
				>
					<IconSettings class="size-4" aria-hidden="true" />
					{m.settings_title()}
				</a>
			</div>

			<nav class="flex flex-col gap-3" aria-labelledby="legal-more-heading">
				<h2 id="legal-more-heading" class="section-title">{m.legal_more_heading()}</h2>
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each others as entry (entry.id)}
						<li>
							<a
								href={LEGAL_HREFS[entry.id]}
								class="flex min-h-12 flex-col gap-1 rounded-[14px_8px_12px_9px] border-2 border-ink/20 bg-paper p-4 transition-colors hover:bg-sand/60 focus-visible:bg-sand/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-tie-red focus-visible:outline-dashed"
							>
								<span class="font-bold underline decoration-2 underline-offset-2">
									{entry.title()}
								</span>
								<span class="text-sm leading-snug opacity-75">{entry.summary()}</span>
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
</main>

<style>
	.legal-warning {
		box-shadow: var(--shadow-hard-small);
	}

	.legal-article :global(h2) {
		font-size: clamp(1.15rem, 1.5vw, 1.35rem);
		line-height: 1.2;
	}

	.legal-article :global(section + section) {
		border-top: 2px dashed color-mix(in oklab, var(--color-ink) 18%, transparent);
		padding-top: 1rem;
	}
</style>
