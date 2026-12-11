/*
 * Border Shift visual helpers: how the post feels, the radio's voice print and the convoy
 * vehicle palettes. Pure functions with no state, so the components only have to draw.
 */

/** The post's mood: the guard's face and the scene's tint read it together */
export type BorderMood = 'steady' | 'wary' | 'rattled' | 'alarm';

/**
 * Reputation and the radio's campaign together decide the mood. A post that still has its
 * standing is calm; a post that has lost one, two or all of its points (or is being drowned
 * by the radio) turns wary, rattled and finally alarmed.
 */
export function moodFor(reputation: number, max: number, destabilisation: number): BorderMood {
	const share = max > 0 ? Math.max(0, Math.min(1, reputation / max)) : 0;
	const campaign = Math.max(0, Math.min(1, destabilisation));
	if (share <= 0 || campaign >= 0.9) return 'alarm';
	if (share <= 1 / 3 || campaign >= 0.62) return 'rattled';
	if (share <= 2 / 3 || campaign >= 0.34) return 'wary';
	return 'steady';
}

export interface VehicleTone {
	/** The main body colour */
	body: string;
	/** A lighter panel colour for the roof and highlights */
	shell: string;
	/** A stripe or detail colour that belongs to the vehicle */
	accent: string;
}

const VEHICLE_TONES: VehicleTone[] = [
	{ body: '#8b9099', shell: '#b8c0ca', accent: '#c95a4a' },
	{ body: '#e8eef2', shell: '#c3d0d8', accent: '#4a7a9a' },
	{ body: '#b4633f', shell: '#d99a6c', accent: '#f5c83a' },
	{ body: '#5f7a46', shell: '#8fae6a', accent: '#d8a13a' },
	{ body: '#6f7a52', shell: '#98a377', accent: '#9c5a3c' },
	{ body: '#4f6f8a', shell: '#7fa0b8', accent: '#d9c48a' }
];

export function vehicleTone(kind: number): VehicleTone {
	return VEHICLE_TONES[Math.abs(kind) % VEHICLE_TONES.length];
}

/** Deterministic noise in 0..1, so the voice print looks live without storing a history */
function hash(n: number): number {
	const s = Math.sin(n * 12.9898) * 43758.5453;
	return s - Math.floor(s);
}

/**
 * One bar of the radio's voice print, 0..1. `index` is the bar's position, `phase` scrolls with
 * time and `amplitude` is the campaign's volume, so the same moment always draws the same shape.
 */
export function voiceBar(index: number, phase: number, amplitude: number): number {
	const carrier =
		Math.sin(index * 0.51 + phase * 6.7) * 0.5 +
		Math.sin(index * 0.19 - phase * 3.9) * 0.3 +
		Math.sin(index * 1.27 + phase * 10.3) * 0.2;
	const envelope = 0.45 + 0.55 * Math.abs(Math.sin(index * 0.043 + phase * 0.7));
	const crackle = hash(Math.floor(index * 0.7) + Math.floor(phase * 9) * 31) * 0.35;
	const level = Math.max(0, Math.min(1, amplitude));
	return Math.min(1, Math.abs(carrier) * envelope * level + crackle * level * 0.5);
}
