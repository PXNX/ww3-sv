import { json } from '@sveltejs/kit';
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from '#lib/config.js';
import type { RequestHandler } from './$types';

// Generated here rather than kept as a static file so the app name has a single source
export const prerender = true;

const THEME_COLOR = '#e8e1bc';

export const GET: RequestHandler = () =>
	json(
		{
			name: APP_NAME,
			short_name: APP_SHORT_NAME,
			description: APP_DESCRIPTION,
			id: '/',
			start_url: '/',
			scope: '/',
			// Installed, the app opens without any browser bars; standalone where full screen is refused
			display: 'fullscreen',
			display_override: ['fullscreen', 'standalone'],
			orientation: 'any',
			background_color: THEME_COLOR,
			theme_color: THEME_COLOR,
			icons: [
				{ src: '/icons/app-icon-192.webp', sizes: '192x192', type: 'image/webp', purpose: 'any' },
				{ src: '/icons/app-icon-512.webp', sizes: '512x512', type: 'image/webp', purpose: 'any' },
				{
					src: '/icons/app-icon-maskable-512.webp',
					sizes: '512x512',
					type: 'image/webp',
					purpose: 'maskable'
				},
				{ src: '/brand/app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
			],
			prefer_related_applications: false
		},
		{ headers: { 'content-type': 'application/manifest+json' } }
	);
