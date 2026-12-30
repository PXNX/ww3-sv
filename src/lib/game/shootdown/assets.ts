/*
 * Owner-supplied Shahed Shootdown sprites (requirements Section 14, "Shahed Shootdown asset
 * pipeline"). DOM images fall back to a generic placeholder SVG until a file is supplied and
 * listed in SUPPLIED_ASSETS; the commander poses fall back to the hand-drawn inline SVG in
 * ShootdownCommander.svelte, and the canvas draws its own original shapes (render.ts) instead of
 * the placeholders. The launcher and explosions are shared sprites from $lib/theme/sprites.
 */

export type ShootdownAssetId =
	| 'commanderPointing'
	| 'commanderWorried'
	| 'commanderSmug'
	| 'shahed'
	| 'shahedMega'
	| 'missile'
	| 'cloud'
	| 'blimp';

const DIRECTORY = '/assets/shootdown';

const ASSET_FILES: Record<ShootdownAssetId, string> = {
	commanderPointing: 'commander-pointing.webp',
	commanderWorried: 'commander-worried.webp',
	commanderSmug: 'commander-smug.webp',
	shahed: 'shahed.webp',
	shahedMega: 'shahed-mega.webp',
	missile: 'patriot-missile.webp',
	cloud: 'cloud.webp',
	blimp: 'mascot-blimp.webp'
};

/** Assets with a placeholder SVG file; anything else stays null until supplied */
const PLACEHOLDER_FILES: Partial<Record<ShootdownAssetId, string>> = {
	shahed: '_placeholder-shahed.svg',
	shahedMega: '_placeholder-shahed-mega.svg',
	missile: '_placeholder-missile.svg',
	cloud: '_placeholder-cloud.svg',
	blimp: '_placeholder-blimp.svg'
};

/** Add an asset here once its owner-supplied file is in static/assets/shootdown/ */
const SUPPLIED_ASSETS: readonly ShootdownAssetId[] = [];

/** Path of the supplied or placeholder file, or null while a hand-drawn fallback should be used */
export function shootdownAsset(id: ShootdownAssetId): string | null {
	if (SUPPLIED_ASSETS.includes(id)) return `${DIRECTORY}/${ASSET_FILES[id]}`;
	const placeholder = PLACEHOLDER_FILES[id];
	return placeholder ? `${DIRECTORY}/${placeholder}` : null;
}

/**
 * Path of an owner-supplied canvas asset only, or null while the canvas should use its
 * hand-drawn art. The placeholder SVGs are generic stand-ins; the renderer draws richer
 * originals until real art is supplied.
 */
export function suppliedShootdownAsset(id: ShootdownAssetId): string | null {
	return SUPPLIED_ASSETS.includes(id) ? `${DIRECTORY}/${ASSET_FILES[id]}` : null;
}

/** Every supplied canvas sprite, for preloading (the commander is shown as a regular image) */
export const CANVAS_ASSETS: readonly ShootdownAssetId[] = [
	'shahed',
	'shahedMega',
	'missile',
	'cloud',
	'blimp'
];
