<!--
	Wide-screen navigation rail: the app's primary destinations, a live account summary and the
	theme switch. Shown at 64rem and up; the compact top bar takes over on smaller screens.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { career } from '#lib/game/career/store.svelte.js';
	import { rankLabel } from '#lib/game/career/rankText.js';
	import { m } from '#lib/paraglide/messages.js';
	import { appearance } from '#lib/stores/appearance.svelte.js';
	import { telegram } from '#lib/stores/telegram.svelte.js';
	import Avatar from './Avatar.svelte';
	import IconGamepad from '~icons/lucide/gamepad-2';
	import IconHeartPulse from '~icons/lucide/heart-pulse';
	import IconHouse from '~icons/lucide/house';
	import IconMoon from '~icons/lucide/moon';
	import IconNewspaper from '~icons/lucide/newspaper';
	import IconSettings from '~icons/lucide/settings';
	import IconShoppingBag from '~icons/lucide/shopping-bag';
	import IconSun from '~icons/lucide/sun';
	import IconUser from '~icons/lucide/circle-user-round';

	const account = telegram();
	const careerState = career();
	const look = appearance();

	const path = $derived(page.url.pathname.replace(/\/+$/u, '') || '/');
	const homeHref = resolve('/');
	const playerName = $derived(account.user?.firstName || m.avatar_title());
	const playerRank = $derived(
		m.career_title({ rank: rankLabel(careerState.rank), level: careerState.level })
	);
	const revives = $derived(
		careerState.profile.revives + (account.status === 'verified' ? account.wallet.revives : 0)
	);

	const links = $derived([
		{ href: homeHref, label: m.nav_home(), icon: IconHouse, current: path === '/' },
		{ href: `${homeHref}#games`, label: m.nav_games(), icon: IconGamepad, current: false },
		{
			href: resolve('/shop'),
			label: m.career_shop(),
			icon: IconShoppingBag,
			current: path === '/shop'
		},
		{
			href: resolve('/profile'),
			label: m.profile_title(),
			icon: IconUser,
			current: path === '/profile'
		},
		{
			href: resolve('/settings'),
			label: m.settings_title(),
			icon: IconSettings,
			current: path === '/settings'
		}
	]);

	function toggleTheme() {
		look.set(look.dark ? 'light' : 'dark');
	}
</script>

<aside class="app-rail">
	<a href={homeHref} class="rail-brand">
		<img src="/brand/app-icon.svg" alt="" width="42" height="42" />
		<span class="rail-brand-name">{APP_NAME}</span>
	</a>

	<nav aria-label={m.nav_primary()}>
		<p class="rail-label">{m.nav_primary()}</p>
		<ul class="app-rail-nav">
			{#each links as link (link.label)}
				{@const Icon = link.icon}
				<li>
					<a href={link.href} class="app-nav-link" aria-current={link.current ? 'page' : undefined}>
						<Icon aria-hidden="true" />
						<span>{link.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div class="rail-spacer"></div>

	<div class="rail-account">
		<a href={resolve('/profile')} class="rail-account-card">
			<span class="rail-account-avatar">
				<Avatar size={34} />
			</span>
			<span class="rail-account-meta">
				<span class="rail-account-name">{playerName}</span>
				<span class="rail-account-rank">{playerRank}</span>
			</span>
		</a>
		<div class="rail-stats">
			<span class="rail-stat">
				<IconNewspaper aria-hidden="true" />
				{careerState.profile.coins}
			</span>
			<span class="rail-stat">
				<IconHeartPulse aria-hidden="true" />
				{revives}
			</span>
		</div>
		<button
			type="button"
			class="rail-theme"
			aria-label={m.nav_theme_toggle()}
			title={m.nav_theme_toggle()}
			onclick={toggleTheme}
		>
			{#if look.dark}
				<IconSun aria-hidden="true" />
				{m.settings_theme_light()}
			{:else}
				<IconMoon aria-hidden="true" />
				{m.settings_theme_dark()}
			{/if}
		</button>
	</div>
</aside>
