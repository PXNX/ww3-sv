<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import ErrorScene from '#lib/components/scenery/ErrorScene.svelte';
	import IconHome from '~icons/lucide/house';
	import IconRotate from '~icons/lucide/rotate-ccw';

	const lost = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{m.error_status({ status: page.status })} · {APP_NAME}</title>
</svelte:head>

<main class="page-shell page-shell-narrow grow justify-center">
	<section class="panel mx-auto w-full max-w-3xl overflow-hidden" aria-labelledby="error-title">
		<div class="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
			<div class="border-b-3 border-ink/15 md:border-e-3 md:border-b-0">
				<ErrorScene kind={lost ? 'lost' : 'broken'} />
			</div>

			<div class="flex flex-col gap-4 p-5 sm:p-7 md:justify-center">
				<div>
					<span
						class="pop-in inline-block rotate-2 rounded-[12px_6px_14px_8px] border-3 border-ink bg-banner-slate px-3 py-1 font-display text-sm font-bold text-paper shadow-[3px_3px_0_var(--color-ink)]"
					>
						{m.error_status({ status: page.status })}
					</span>
				</div>

				<div class="flex flex-col gap-2">
					<h1 id="error-title" class="page-title">
						{lost ? m.error_lost_title() : m.error_broken_title()}
					</h1>
					<p class="page-description">
						{lost ? m.error_lost_body() : m.error_broken_body()}
					</p>
				</div>

				<div class="page-intro-actions pt-1">
					<a
						href={resolve('/')}
						class="btn-chunky min-h-11 max-w-full bg-flag-blue px-4 py-2 text-base font-bold"
					>
						<IconHome class="size-5 shrink-0" aria-hidden="true" />
						{m.error_home()}
					</a>
					{#if !lost}
						<button
							type="button"
							class="btn-chunky min-h-11 max-w-full px-4 py-2 text-base font-bold"
							onclick={() => location.reload()}
						>
							<IconRotate class="size-5 shrink-0" aria-hidden="true" />
							{m.error_retry()}
						</button>
					{/if}
				</div>
			</div>
		</div>
	</section>
</main>
