import { expect, it } from 'vitest';
import { missingMessages } from '#lib/testing/messages.js';

it('has messages in every language', () => {
	expect(missingMessages(['dragonstack_', 'mode_dragonstack_', 'modifier_'])).toEqual([]);
});
