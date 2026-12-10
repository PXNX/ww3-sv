/*
 * Colours for the Shahed Shootdown scene. The first block mirrors the design tokens in
 * src/lib/styles/tokens.css; a canvas cannot read Tailwind utilities, so they live here once and
 * are shared by the sky, HUD and machine drawing modules. The second block holds the extra shades
 * the airspace and the smoke need.
 */

// Design tokens
export const INK = '#111111';
export const PAPER = '#ffffff';
export const SAND = '#e8e1bc';
export const KHAKI = '#7c8c5c';
export const TIE_RED = '#e5484d';
export const SKIN = '#f6c9a0';
export const MUSTARD = '#ddb93c';
export const EXPLOSION_YELLOW = '#f5c83a';
export const DRONE_GREY = '#3b4048';
export const BOSS_GREY = '#2c3036';
export const SANDBAG = '#cdbb7e';
export const FLAME = '#f0772f';
export const DISPLAY_FONT = "'Baloo 2', system-ui, sans-serif";

// Scene-only shades
export const SKY_TOP = '#7e91a9';
export const SKY_MID = '#a9b5c0';
export const SKY_LOW = '#d3cfbc';
export const SKY_HORIZON = '#ece2c6';
export const SUN = '#f9f0d4';
export const CLOUD = '#f4f7f9';
export const CLOUD_SHADOW = '#c7d1da';
export const RIDGE_FAR = '#b6c1c0';
export const RIDGE_NEAR = '#93a077';
export const TREELINE = '#75815a';
export const GROUND_DARK = '#c19d2c';
export const GROUND_LIGHT = '#eacd66';
export const SMOKE = '#e4e6ea';
export const DARK_SMOKE = '#6b7480';
export const GLASS = 'rgba(17,17,17,0.3)';
