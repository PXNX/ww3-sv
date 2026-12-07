import { expect, it } from 'vitest';
import { missingMessages } from '#lib/testing/messages.js';

it('has messages in every language', () => {
	expect(missingMessages(['straitmatch_', 'mode_straitmatch_'])).toEqual([]);
});
