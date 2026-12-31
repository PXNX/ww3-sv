<!--
	A small dismissible nudge to install the app, shown only when the browser actually offers to
	(Chromium-based browsers fire `beforeinstallprompt`; Safari and Firefox never do, so the hint
	stays hidden there rather than showing a prompt that would do nothing).
-->
<script lang="ts">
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
		deferredPrompt = null;
		await prompt.prompt();
	}

	function dismiss() {
		dismissed = true;
		localStore().write(DISMISSED_KEY, true);
	}
</script>

{#if deferredPrompt && !dismissed}
	<aside
		class="panel-muted flex w-full min-w-0 flex-wrap items-center gap-2 p-3 text-sm"
		aria-label={m.install_app_hint()}
	>
		<p class="min-w-0 flex-[1_1_11rem] leading-snug font-semibold">{m.install_app_hint()}</p>
		<div class="ms-auto flex shrink-0 items-center gap-2">
			<button type="button" class="btn-chunky min-h-8 px-3 py-1 text-sm" onclick={install}>
				<IconDownload class="size-4" aria-hidden="true" />
				{m.install_app_button()}
			</button>
			<button
				type="button"
				class="btn-chunky grid min-h-8 min-w-8 place-items-center p-1.5 text-sm"
				aria-label={m.install_app_dismiss()}
				title={m.install_app_dismiss()}
				onclick={dismiss}
			>
				<IconX class="size-4" aria-hidden="true" />
			</button>
		</div>
	</aside>
{/if}
