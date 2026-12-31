<!--
	Compact top bar for tablets and phones. The menu button opens a native popover with the same
	primary navigation as the wide rail, plus the account summary and theme switch.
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
	import IconHouse from '~icons/lucide/house';
	import IconMenu from '~icons/lucide/menu';
	import IconMoon from '~icons/lucide/moon';
	import IconSettings from '~icons/lucide/settings';
	import IconShoppingBag from '~icons/lucide/shopping-bag';
	import IconSun from '~icons/lucide/sun';
	import IconUser from '~icons/lucide/circle-user-round';
	import IconX from '~icons/lucide/x';

	const account = telegram();
	const careerState = career();
	const look = appearance();

	let menu: HTMLDivElement | undefined = $state();

	const path = $derived(page.url.pathname.replace(/\/+$/u, '') || '/');
	const homeHref = resolve('/');
	const playerName = $derived(account.user?.firstName || m.avatar_title());
	const playerRank = $derived(
		m.career_title({ rank: rankLabel(careerState.rank), level: careerState.level })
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

	function closeMenu() {
		menu?.hidePopover?.();
	}

	function toggleTheme() {
		look.set(look.dark ? 'light' : 'dark');
	}
</script>

<header class="app-topbar">
	<a href={homeHref} class="topbar-brand">
		<img src="/brand/app-icon.svg" alt="" width="36" height="36" />
		<span class="topbar-brand-name">{APP_NAME}</span>
	</a>
	<div class="topbar-actions">
		<a href={resolve('/profile')} class="topbar-avatar" aria-label={m.profile_title()}>
			<Avatar size={28} />
		</a>
		<button
			type="button"
			class="topbar-icon-button"
			popovertarget="app-mobile-menu"
			popovertargetaction="toggle"
			aria-controls="app-mobile-menu"
			aria-label={m.nav_menu()}
			title={m.nav_menu()}
		>
			<IconMenu aria-hidden="true" />
		</button>
	</div>

	<div id="app-mobile-menu" class="app-mobile-menu" popover="auto" bind:this={menu}>
		<div class="mobile-menu-head">
			<p class="mobile-menu-title">{m.nav_menu()}</p>
			<button
				type="button"
				class="mobile-menu-close"
				aria-label={m.nav_close()}
				onclick={closeMenu}
			>
				<IconX aria-hidden="true" />
			</button>
		</div>

		<nav class="mobile-menu-nav" aria-label={m.nav_primary()}>
			{#each links as link (link.label)}
				{@const Icon = link.icon}
				<a
					href={link.href}
					class="app-nav-link"
					aria-current={link.current ? 'page' : undefined}
					onclick={closeMenu}
				>
					<Icon aria-hidden="true" />
					<span>{link.label}</span>
				</a>
			{/each}
		</nav>

		<a href={resolve('/profile')} class="mobile-account-card" onclick={closeMenu}>
			<span class="mobile-account-avatar">
				<Avatar size={32} />
			</span>
			<span class="rail-account-meta">
				<span class="rail-account-name">{playerName}</span>
				<span class="rail-account-rank">{playerRank}</span>
			</span>
		</a>

		<div class="mobile-menu-foot">
			<button
				type="button"
				class="mobile-theme"
				aria-label={m.nav_theme_toggle()}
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
	</div>
</header>
