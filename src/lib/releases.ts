// The changelog bundled with the app (no network needed), parsed from CHANGELOG.md at build time.
import changelog from '../../CHANGELOG.md?raw';
import { parseChangelog } from './changelog.js';

/** One entry per UTC day, newest first */
export const days = parseChangelog(changelog);
