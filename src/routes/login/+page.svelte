<!--
	The sign-in page: what the account is and how to get one. The account is the Telegram
	account, so signing in is opening the game once in Telegram; the device keeps a session
	afterwards and stays signed in in this browser. A player who is already signed in sees who
	they are and can carry on.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import Avatar from '#lib/components/Avatar.svelte';
	import IconArrowLeft from '~icons/lucide/arrow-left';
	import IconSend from '~icons/lucide/send';

	const account = telegram();
</script>

<svelte:head>
	<title>{m.login_title()}</title>
</svelte:head>

<main class="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
	<header class="flex items-center gap-2">
		<a
			href={resolve('/')}
			class="btn-chunky min-h-8 min-w-8 px-2 py-1"
			aria-label={m.game_back()}
			title={m.game_back()}
		>
			<IconArrowLeft class="size-4 rtl:rotate-180" aria-hidden="true" />
		</a>
		<h1 class="font-display text-2xl leading-none font-bold">{m.login_title()}</h1>
	</header>

	<div class="sticker flex flex-col items-center gap-4 p-5 text-center" style:--tilt="-0.8deg">
		<span
			class="shrink-0 -rotate-3 rounded-[10px_5px_9px_6px] border-3 border-ink bg-flag-blue/25 p-1"
		>
			<Avatar size={64} />
		</span>

		{#if account.status === 'verified' && account.user}
			<p class="font-display text-lg leading-tight font-bold" dir="auto">
				{m.login_signed_in({ name: account.user.firstName })}
			</p>
			<a href={resolve('/')} class="btn-chunky bg-explosion-yellow px-4 py-2 text-base font-bold">
				{m.login_continue()}
			</a>
		{:else}
			<p class="text-sm leading-snug font-semibold" dir="auto">{m.login_body()}</p>
			<a
				href="https://t.me/game_ww3_bot"
				target="_blank"
				rel="noopener"
				class="btn-chunky flex items-center gap-2 bg-[#22c3b0] px-4 py-2 text-base font-bold"
			>
				<IconSend class="size-4" aria-hidden="true" />
				{m.profile_telegram_open()}
			</a>
		{/if}
	</div>
</main>
