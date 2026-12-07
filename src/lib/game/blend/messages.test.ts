import { expect, it } from 'vitest';
import { missingMessages } from '#lib/testing/messages.js';

it('has messages in every language', () => {
	expect(missingMessages(['blend_', 'mode_blend_'])).toEqual([]);
});
