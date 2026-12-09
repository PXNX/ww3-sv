import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';

// The About page was folded into the settings; old links land on its satire note
export function load() {
	redirect(308, `${resolve('/settings')}#about`);
}
