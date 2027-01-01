<!--
	The sign-in page: what the account is and how to get one. The account is the Telegram
	account. Outside the Mini App (a browser or the installed app) the page gets a sign-in code
	ahead of time, so its button is a plain link to the bot with the code already in it; the
	player confirms in the chat, and the page, polling meanwhile, receives a session the device
	keeps. A player who is already signed in sees who they are and can carry on.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import {
		endpointCode,
		pollWebLogin,
		sessionToken,
		startWebLogin,
		type WebLogin
	} from '#lib/services/telegram.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import IconLoaderCircle from '~icons/lucide/loader-circle';
	import IconSend from '~icons/lucide/send';
	import IconTriangleAlert from '~icons/lucide/triangle-alert';

	/** How often the page asks whether the player confirmed yet */
	const POLL_MS = 2000;

	const account = telegram();

	let login = $state<WebLogin | null>(null);
	let phase = $state<'idle' | 'preparing' | 'ready' | 'waiting' | 'expired' | 'failed'>('idle');
	let pollTimer: ReturnType<typeof setTimeout> | undefined;
	let expiryTimer: ReturnType<typeof setTimeout> | undefined;
	let polling = false;
	let gone = false;

	const signedIn = $derived(account.status === 'verified' && account.user !== null);

	function clearTimers(): void {
		clearTimeout(pollTimer);
		clearTimeout(expiryTimer);
	}

	/** Gets a fresh sign-in code, and a new one before it expires while nobody tapped the button */
	async function prepare(): Promise<void> {
		clearTimers();
		phase = 'preparing';
		try {
			const next = await startWebLogin();
			if (gone) return;
			login = next;
			phase = 'ready';
			expiryTimer = setTimeout(
				() => {
					if (phase === 'ready') void prepare();
					else if (phase === 'waiting') phase = 'expired';
				},
				Math.max(0, next.expiresAt - Date.now() - 5000)
			);
		} catch {
			if (!gone) phase = 'failed';
		}
	}

	async function poll(): Promise<void> {
		if (polling || phase !== 'waiting' || !login) return;
		polling = true;
		clearTimeout(pollTimer);
		try {
			const token = await pollWebLogin(login);
			if (gone) return;
			if (token) {
				clearTimers();
				phase = 'idle';
				login = null;
				await account.signIn(token);
				return;
			}
		} catch (error) {
			if (endpointCode(error) === 'LOGIN_EXPIRED') {
				clearTimers();
				phase = 'expired';
				return;
			}
			// A flaky connection: the next poll tries again
		} finally {
			polling = false;
		}
		if (phase === 'waiting' && !gone) pollTimer = setTimeout(() => void poll(), POLL_MS);
	}

	/** The link opens Telegram in another app or tab; this page waits for the confirmation */
	function opened(): void {
		phase = 'waiting';
		pollTimer = setTimeout(() => void poll(), POLL_MS);
	}

	function cancel(): void {
		void prepare();
	}

	// Coming back from Telegram: ask at once instead of waiting for the next poll
	function onVisible(): void {
		if (document.visibilityState === 'visible') void poll();
	}

	// A code is only fetched once it is clear the device is not signed in already
	$effect(() => {
		if (
			phase === 'idle' &&
			account.status !== 'verified' &&
			account.status !== 'checking' &&
			!sessionToken()
		) {
			void prepare();
		}
	});

	onDestroy(() => {
		gone = true;
		clearTimers();
	});
</script>

<svelte:head>
	<title>{m.login_title()}</title>
</svelte:head>

<svelte:document onvisibilitychange={onVisible} />

<main class="page-shell page-shell-narrow grow justify-center">
	<div class="mx-auto flex w-full max-w-xl flex-col gap-5">
		<div class="login-intro">
			<PageHeader title={m.login_title()} description={m.login_body()} />
		</div>

		<div
			class="panel panel-pad mx-auto flex w-full max-w-md flex-col items-center gap-4 text-center"
		>
			<span
				class="shrink-0 -rotate-3 rounded-[10px_5px_9px_6px] border-3 border-ink bg-flag-blue/25 p-1.5 shadow-[2px_2px_0_var(--color-ink)]"
			>
				<Avatar size={72} />
			</span>

			{#if signedIn && account.user}
				<p class="font-display text-xl leading-tight font-bold" dir="auto" role="status">
					{m.login_signed_in({ name: account.user.firstName })}
				</p>
				<a
					href={resolve('/')}
					class="btn-chunky min-h-11 max-w-full bg-explosion-yellow px-5 py-2 text-base font-bold"
				>
					{m.login_continue()}
				</a>
			{:else if phase === 'waiting' && login}
				<p
					class="flex items-start justify-center gap-2 text-sm leading-snug font-semibold"
					dir="auto"
					role="status"
				>
					<IconLoaderCircle
						class="mt-0.5 size-4 shrink-0 animate-spin motion-reduce:animate-none"
						aria-hidden="true"
					/>
					<span>{m.login_waiting()}</span>
				</p>
				<div class="flex flex-wrap items-center justify-center gap-2">
					<a
						href={login.link}
						target="_blank"
						rel="noopener"
						class="btn-chunky min-h-11 max-w-full items-center gap-2 bg-[#22c3b0] px-4 py-2 text-base font-bold text-[#141414]"
					>
						<IconSend class="size-4 shrink-0" aria-hidden="true" />
						{m.login_open_again()}
					</a>
					<button
						type="button"
						class="btn-chunky min-h-11 max-w-full px-4 py-2 text-base font-bold"
						onclick={cancel}
					>
						{m.login_cancel()}
					</button>
				</div>
			{:else}
				{#if phase === 'expired'}
					<p
						class="flex items-start justify-center gap-2 text-sm leading-snug font-semibold text-tie-red"
						dir="auto"
						role="alert"
					>
						<IconTriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{m.login_expired()}</span>
					</p>
				{:else if phase === 'failed'}
					<p
						class="flex items-start justify-center gap-2 text-sm leading-snug font-semibold text-tie-red"
						dir="auto"
						role="alert"
					>
						<IconTriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
						<span>{m.login_failed()}</span>
					</p>
				{/if}
				{#if phase === 'ready' && login}
					<a
						href={login.link}
						target="_blank"
						rel="noopener"
						onclick={opened}
						class="btn-chunky min-h-11 max-w-full items-center gap-2 bg-[#22c3b0] px-4 py-2 text-base font-bold text-[#141414]"
					>
						<IconSend class="size-4 shrink-0" aria-hidden="true" />
						{m.login_telegram()}
					</a>
				{:else if phase === 'expired' || phase === 'failed'}
					<button
						type="button"
						class="btn-chunky min-h-11 max-w-full bg-explosion-yellow px-4 py-2 text-base font-bold"
						onclick={() => void prepare()}
					>
						{m.login_retry()}
					</button>
				{:else}
					<button
						type="button"
						disabled
						aria-busy="true"
						class="btn-chunky min-h-11 max-w-full items-center gap-2 bg-[#22c3b0] px-4 py-2 text-base font-bold text-[#141414] opacity-60 disabled:cursor-wait"
					>
						<IconLoaderCircle
							class="size-4 shrink-0 animate-spin motion-reduce:animate-none"
							aria-hidden="true"
						/>
						{m.login_telegram()}
					</button>
				{/if}
			{/if}
		</div>
	</div>
</main>

<style>
	.login-intro :global(.page-intro) {
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.login-intro :global(.page-intro-copy) {
		align-items: center;
		text-align: center;
	}
</style>
