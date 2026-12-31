<!-- Shared footer for every screen outside a running game: brand, navigation and legal links. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { APP_NAME } from '#lib/config.js';
	import { m } from '#lib/paraglide/messages.js';
	import { LEGAL_PAGES } from '#lib/legal/pages.js';
	import { LEGAL_HREFS } from '#lib/legal/paths.js';

	const homeHref = resolve('/');
</script>

<footer class="app-footer">
	<div class="app-footer-inner">
		<div class="app-footer-brand">
			<span class="app-footer-brand-row">
				<img src="/brand/app-icon.svg" alt="" width="32" height="32" />
				{APP_NAME}
			</span>
			<p class="app-footer-note">{m.about_fiction_heading()}</p>
		</div>

		<nav aria-label={m.nav_primary()}>
			<p class="app-footer-heading">{m.nav_primary()}</p>
			<ul class="app-footer-links">
				<li><a href={homeHref}>{m.nav_home()}</a></li>
				<li><a href={`${homeHref}#games`}>{m.nav_games()}</a></li>
				<li><a href={resolve('/shop')}>{m.career_shop()}</a></li>
				<li><a href={resolve('/profile')}>{m.profile_title()}</a></li>
				<li><a href={resolve('/settings')}>{m.settings_title()}</a></li>
			</ul>
		</nav>

		<nav aria-labelledby="footer-legal-heading">
			<p id="footer-legal-heading" class="app-footer-heading">{m.about_legal_heading()}</p>
			<ul class="app-footer-links">
				{#each LEGAL_PAGES as page (page.id)}
					<li><a href={LEGAL_HREFS[page.id]}>{page.title()}</a></li>
				{/each}
				<li><a href={resolve('/changelog')}>{m.changelog_title()}</a></li>
			</ul>
		</nav>
	</div>
</footer>
