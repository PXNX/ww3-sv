<!--
	A small dismissible nudge to install the app, shown only when the browser actually offers to
	(Chromium-based browsers fire `beforeinstallprompt`; Safari and Firefox never do, so the hint
	stays hidden there rather than showing a prompt that would do nothing).
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { localStore } from '#lib/services/storage.js';
	import IconDownload from '~icons/lucide/download';
	import IconX from '~icons/lucide/x';

	interface BeforeInstallPromptEvent extends Event {
		prompt(): Promise<void>;
	}

	const DISMISSED_KEY = 'install-hint-dismissed';

	let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
	let dismissed = $state(localStore().read(DISMISSED_KEY, false));
	let card: HTMLDivElement | undefined = $state();

	const FOCUSABLE =
		'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	function focusAfter(from: HTMLElement | undefined): HTMLElement | undefined {
		if (!from) return undefined;
		const focusables = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
			(element) =>
				element.getClientRects().length > 0 && element.tabIndex >= 0 && !from.contains(element)
		);
		const following = focusables.find((element) =>
			Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
		);
		return (
			following ??
			[...focusables]
				.reverse()
				.find((element) =>
					Boolean(from.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING)
				)
		);
	}

	$effect(() => {
		function onBeforeInstallPrompt(event: Event) {
			event.preventDefault();
			deferredPrompt = event as BeforeInstallPromptEvent;
		}
		function onInstalled() {
			deferredPrompt = null;
		}
		window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
		window.addEventListener('appinstalled', onInstalled);
		return () => {
			window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
			window.removeEventListener('appinstalled', onInstalled);
		};
	});

	async function install() {
		const prompt = deferredPrompt;
		if (!prompt) return;
		const target = focusAfter(card);
		deferredPrompt = null;
		try {
			await prompt.prompt();
		} finally {
			await tick();
			if (target?.isConnected) target.focus();
		}
	}

	async function dismiss() {
		const target = focusAfter(card);
		dismissed = true;
		localStore().write(DISMISSED_KEY, true);
		await tick();
		if (target?.isConnected) target.focus();
	}
</script>

<div role="status" class="contents">
	{#if deferredPrompt && !dismissed}
		<div
			bind:this={card}
			class="sticky z-50 mb-4 inline-block w-full rounded-[14px_8px_12px_9px] border-3 border-ink bg-mustard px-3 py-2 text-sm font-semibold shadow-[4px_4px_0_var(--color-ink)]"
			style:--tilt="-1deg"
		>
			<p class="font-semibold">{m.install_app_hint()}</p>
			<div class="flex shrink-0 items-center gap-2">
				<button type="button" class="btn-chunky px-3 py-1 text-sm" onclick={install}>
					<IconDownload class="size-4" aria-hidden="true" />
					{m.install_app_button()}
				</button>
				<button
					type="button"
					class="btn-chunky px-2 py-1 text-sm"
					aria-label={m.install_app_dismiss()}
					onclick={dismiss}
				>
					<IconX class="size-4" aria-hidden="true" />
				</button>
			</div>
		</div>
	{/if}
</div>
